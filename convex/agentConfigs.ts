import { v } from "convex/values";
import { query, mutation, internalMutation } from "./_generated/server";
import {
  AGENT_DEFAULTS,
  PROJECT_DEFAULTS,
  DATABASE_COMMANDS,
  ORCHESTRATOR_EXTRA_COMMANDS,
} from "./agentConfigDefaults";

const configTypeValidator = v.union(
  v.literal("soul"),
  v.literal("identity"),
  v.literal("user"),
  v.literal("agents"),
  v.literal("tools"),
  v.literal("skills"),
  v.literal("heartbeat")
);

// ── Queries ──────────────────────────────────────────────────

export const getByAgent = query({
  args: { projectAgentId: v.id("projectAgents") },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("agentConfigs")
      .withIndex("by_agent", (q) => q.eq("projectAgentId", args.projectAgentId))
      .collect();
  },
});

export const getProjectLevel = query({
  args: { projectId: v.id("projects") },
  handler: async (ctx, args) => {
    const all = await ctx.db
      .query("agentConfigs")
      .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
      .collect();
    return all.filter((c) => !c.projectAgentId);
  },
});

export const getForAssembly = query({
  args: { projectAgentId: v.id("projectAgents") },
  handler: async (ctx, args) => {
    const agent = await ctx.db.get(args.projectAgentId);
    if (!agent) return [];

    const agentConfigs = await ctx.db
      .query("agentConfigs")
      .withIndex("by_agent", (q) => q.eq("projectAgentId", args.projectAgentId))
      .collect();

    const projectConfigs = await ctx.db
      .query("agentConfigs")
      .withIndex("by_project", (q) => q.eq("projectId", agent.projectId))
      .collect();
    const projectLevel = projectConfigs.filter((c) => !c.projectAgentId);

    return [...agentConfigs, ...projectLevel];
  },
});

// ── Mutations ────────────────────────────────────────────────

export const upsert = mutation({
  args: {
    projectId: v.id("projects"),
    projectAgentId: v.optional(v.id("projectAgents")),
    configType: configTypeValidator,
    content: v.string(),
  },
  handler: async (ctx, args) => {
    // Find existing
    const existing = await ctx.db
      .query("agentConfigs")
      .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
      .collect();

    const match = existing.find(
      (c) =>
        c.configType === args.configType &&
        (args.projectAgentId
          ? c.projectAgentId === args.projectAgentId
          : !c.projectAgentId)
    );

    if (match) {
      await ctx.db.patch(match._id, {
        content: args.content,
        lastEditedBy: "user",
      });
      return match._id;
    }

    return await ctx.db.insert("agentConfigs", {
      projectId: args.projectId,
      projectAgentId: args.projectAgentId,
      configType: args.configType,
      content: args.content,
      lastEditedBy: "user",
    });
  },
});

export const seedForAgent = internalMutation({
  args: {
    projectId: v.id("projects"),
    projectAgentId: v.id("projectAgents"),
    agentType: v.string(),
  },
  handler: async (ctx, args) => {
    const defaults = AGENT_DEFAULTS[args.agentType];
    if (!defaults) return;

    const agentConfigTypes = [
      "soul",
      "identity",
      "agents",
      "skills",
      "heartbeat",
    ] as const;

    for (const configType of agentConfigTypes) {
      await ctx.db.insert("agentConfigs", {
        projectId: args.projectId,
        projectAgentId: args.projectAgentId,
        configType,
        content: defaults[configType],
        lastEditedBy: "system",
      });
    }
  },
});

export const seedProjectLevel = internalMutation({
  args: { projectId: v.id("projects") },
  handler: async (ctx, args) => {
    for (const [configType, content] of Object.entries(PROJECT_DEFAULTS)) {
      await ctx.db.insert("agentConfigs", {
        projectId: args.projectId,
        configType: configType as "user" | "tools",
        content,
        lastEditedBy: "system",
      });
    }
  },
});

export const resetToDefault = mutation({
  args: {
    id: v.id("agentConfigs"),
  },
  handler: async (ctx, args) => {
    const config = await ctx.db.get(args.id);
    if (!config) throw new Error("Config not found");

    let defaultContent: string | undefined;

    if (config.projectAgentId) {
      // Agent-scoped — look up agent type
      const agent = await ctx.db.get(config.projectAgentId);
      if (agent) {
        const defaults = AGENT_DEFAULTS[agent.agentType];
        if (defaults) {
          defaultContent =
            defaults[config.configType as keyof typeof defaults];
        }
      }
    } else {
      // Project-scoped
      defaultContent = PROJECT_DEFAULTS[config.configType];
    }

    if (defaultContent !== undefined) {
      await ctx.db.patch(args.id, {
        content: defaultContent,
        lastEditedBy: "system",
      });
    }
  },
});

// ── Assembly ─────────────────────────────────────────────────

export const assembleClaudeMd = query({
  args: { instanceName: v.string() },
  handler: async (ctx, args) => {
    // Resolve agent
    const agent = await ctx.db
      .query("projectAgents")
      .withIndex("by_instanceName", (q) =>
        q.eq("instanceName", args.instanceName)
      )
      .first();
    if (!agent) return null;

    const project = await ctx.db.get(agent.projectId);
    if (!project) return null;

    // Fetch all configs for this agent
    const agentConfigs = await ctx.db
      .query("agentConfigs")
      .withIndex("by_agent", (q) => q.eq("projectAgentId", agent._id))
      .collect();

    // Fetch project-level configs
    const allProjectConfigs = await ctx.db
      .query("agentConfigs")
      .withIndex("by_project", (q) => q.eq("projectId", agent.projectId))
      .collect();
    const projectConfigs = allProjectConfigs.filter((c) => !c.projectAgentId);

    // Build lookup maps
    const agentCfg = Object.fromEntries(
      agentConfigs.map((c) => [c.configType, c.content])
    );
    const projectCfg = Object.fromEntries(
      projectConfigs.map((c) => [c.configType, c.content])
    );

    // Build team roster
    const teamAgents = await ctx.db
      .query("projectAgents")
      .withIndex("by_project", (q) => q.eq("projectId", agent.projectId))
      .collect();

    const teamRoster = teamAgents
      .map(
        (a) =>
          `- **${a.displayName}** (\`${a.instanceName}\`): ${a.agentType}`
      )
      .join("\n");

    // Find orchestrator instance name
    const orchestrator = teamAgents.find(
      (a) => a.agentType === "orchestrator"
    );
    const orchestratorInstance = orchestrator?.instanceName ?? "";

    // Build collaboration section
    const sameType = teamAgents.filter(
      (a) =>
        a.agentType === agent.agentType &&
        a.instanceName !== agent.instanceName
    );
    let collaborationSection = "";
    if (sameType.length > 0) {
      const peers = sameType.map((a) => a.instanceName).join(", ");
      collaborationSection = `
## Collaboration Protocol (Multiple ${agent.agentType}s)
You are one of ${sameType.length + 1} ${agent.agentType} agents on this project.
Your peers: ${peers}
- Coordinate with your peers via messages before starting work to avoid duplication
- When finishing a task, check if peers have related findings to incorporate
- Use document versioning to build on each other's work
- Send messages to peers to compare results and discuss findings`;
    }

    // Agent directory path
    const agentDir = `/Users/yassine/Documents/claudecode/mission-control/agents/${agent.projectId}/${agent.agentType}_${agent.instanceIndex}`;

    // Database commands — orchestrator gets extra commands
    let dbCommands = DATABASE_COMMANDS;
    if (agent.agentType === "orchestrator") {
      dbCommands += "\n" + ORCHESTRATOR_EXTRA_COMMANDS;
    }

    // Assemble sections in order
    const sections = [
      agentCfg.identity ?? "",
      agentCfg.soul ?? "",
      projectCfg.user ?? "",
      `## Team\n${teamRoster}`,
      collaborationSection,
      agentCfg.agents ?? "",
      dbCommands,
      projectCfg.tools ?? "",
      agentCfg.heartbeat ?? "",
      agentCfg.skills ?? "",
    ].filter(Boolean);

    let assembled = sections.join("\n\n");

    // Template variable substitution
    assembled = assembled
      .replace(/\{\{INSTANCE_NAME\}\}/g, agent.instanceName)
      .replace(/\{\{DISPLAY_NAME\}\}/g, agent.displayName)
      .replace(/\{\{PROJECT_ID\}\}/g, agent.projectId)
      .replace(/\{\{PROJECT_TITLE\}\}/g, project.title)
      .replace(/\{\{AGENT_TYPE\}\}/g, agent.agentType)
      .replace(
        /\{\{INSTANCE_INDEX\}\}/g,
        String(agent.instanceIndex)
      )
      .replace(/\{\{AGENT_DIR\}\}/g, agentDir)
      .replace(
        /\{\{ORCHESTRATOR_INSTANCE\}\}/g,
        orchestratorInstance
      );

    return assembled;
  },
});

// ── Admin: seed configs for pre-existing projects ───────────

export const seedExistingProjects = mutation({
  args: {},
  handler: async (ctx) => {
    const projects = await ctx.db.query("projects").collect();
    let seededAgents = 0;
    let seededProjects = 0;

    for (const project of projects) {
      // Check if project-level configs exist
      const projectConfigs = (
        await ctx.db
          .query("agentConfigs")
          .withIndex("by_project", (q) => q.eq("projectId", project._id))
          .collect()
      ).filter((c) => !c.projectAgentId);

      if (projectConfigs.length === 0) {
        for (const [configType, content] of Object.entries(PROJECT_DEFAULTS)) {
          await ctx.db.insert("agentConfigs", {
            projectId: project._id,
            configType: configType as "user" | "tools",
            content,
            lastEditedBy: "system",
          });
        }
        seededProjects++;
      }

      // Check each agent
      const agents = await ctx.db
        .query("projectAgents")
        .withIndex("by_project", (q) => q.eq("projectId", project._id))
        .collect();

      for (const agent of agents) {
        const agentConfigs = await ctx.db
          .query("agentConfigs")
          .withIndex("by_agent", (q) => q.eq("projectAgentId", agent._id))
          .collect();

        if (agentConfigs.length === 0) {
          const defaults = AGENT_DEFAULTS[agent.agentType];
          if (!defaults) continue;

          const agentConfigTypes = [
            "soul",
            "identity",
            "agents",
            "skills",
            "heartbeat",
          ] as const;

          for (const configType of agentConfigTypes) {
            await ctx.db.insert("agentConfigs", {
              projectId: project._id,
              projectAgentId: agent._id,
              configType,
              content: defaults[configType],
              lastEditedBy: "system",
            });
          }
          seededAgents++;
        }
      }
    }

    return { seededProjects, seededAgents };
  },
});
