import { v } from "convex/values";
import { query, mutation } from "./_generated/server";
import { internal } from "./_generated/api";

export const getAll = query({
  args: {},
  handler: async (ctx) => {
    return await ctx.db.query("projects").order("desc").collect();
  },
});

export const getById = query({
  args: { id: v.id("projects") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.id);
  },
});

export const getByStatus = query({
  args: {
    status: v.union(
      v.literal("active"),
      v.literal("paused"),
      v.literal("completed"),
      v.literal("archived")
    ),
  },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("projects")
      .withIndex("by_status", (q) => q.eq("status", args.status))
      .collect();
  },
});

export const getWithAgents = query({
  args: { id: v.id("projects") },
  handler: async (ctx, args) => {
    const project = await ctx.db.get(args.id);
    if (!project) return null;
    const agents = await ctx.db
      .query("projectAgents")
      .withIndex("by_project", (q) => q.eq("projectId", args.id))
      .collect();
    const tasks = await ctx.db
      .query("tasks")
      .withIndex("by_project", (q) => q.eq("projectId", args.id))
      .collect();
    return { ...project, agents, taskCount: tasks.length };
  },
});

export const getAllWithSummary = query({
  args: {},
  handler: async (ctx) => {
    const projects = await ctx.db.query("projects").order("desc").collect();
    const results = [];
    for (const project of projects) {
      const agents = await ctx.db
        .query("projectAgents")
        .withIndex("by_project", (q) => q.eq("projectId", project._id))
        .collect();
      const tasks = await ctx.db
        .query("tasks")
        .withIndex("by_project", (q) => q.eq("projectId", project._id))
        .collect();
      results.push({
        ...project,
        agents,
        taskCount: tasks.length,
        activeTaskCount: tasks.filter(
          (t) => t.status === "in_progress" || t.status === "todo"
        ).length,
      });
    }
    return results;
  },
});

export const create = mutation({
  args: {
    title: v.string(),
    description: v.string(),
    agents: v.array(
      v.object({
        agentType: v.union(
          v.literal("orchestrator"),
          v.literal("researcher"),
          v.literal("developer"),
          v.literal("architect"),
          v.literal("ui_designer"),
          v.literal("qa_tester"),
          v.literal("technical_writer"),
          v.literal("data_analyst"),
          v.literal("seo_expert"),
          v.literal("marketing_specialist"),
          v.literal("market_analyst"),
          v.literal("cloud_engineer"),
          v.literal("security_analyst")
        ),
        count: v.number(),
      })
    ),
  },
  handler: async (ctx, args) => {
    const projectId = await ctx.db.insert("projects", {
      title: args.title,
      description: args.description,
      status: "active",
      createdBy: "user",
    });

    const roleDescriptions: Record<string, string> = {
      orchestrator:
        "Central coordinator — delegates tasks, monitors progress, synthesizes results",
      researcher:
        "Knowledge specialist — gathers information, analyzes data, creates research documents",
      developer:
        "Implementation specialist — writes code, builds features, runs tests",
      architect:
        "System designer — architecture decisions, tech debt analysis, structural code reviews",
      ui_designer:
        "UI/UX specialist — wireframes, design critique, accessibility audits, visual design",
      qa_tester:
        "Quality assurance — test suites, test plans, edge case analysis, bug hunting",
      technical_writer:
        "Documentation specialist — API docs, user guides, READMEs, technical writing",
      data_analyst:
        "Data specialist — analysis scripts, SQL queries, reports, visualizations",
      seo_expert:
        "SEO specialist — content audits, keyword analysis, technical SEO recommendations",
      marketing_specialist:
        "Marketing specialist — copywriting, content strategy, campaign planning",
      market_analyst:
        "Market research — competitive analysis, market sizing, trend reports",
      cloud_engineer:
        "Infrastructure specialist — IaC, deployment configs, cloud architecture planning",
      security_analyst:
        "Security specialist — code reviews, vulnerability assessments, compliance checks",
    };

    for (const agentConfig of args.agents) {
      for (let i = 0; i < agentConfig.count; i++) {
        const instanceName = `${projectId}_${agentConfig.agentType}_${i}`;
        const typeName =
          agentConfig.agentType.charAt(0).toUpperCase() +
          agentConfig.agentType.slice(1);
        const displayName =
          agentConfig.count > 1 ? `${typeName} #${i + 1}` : typeName;

        const agentId = await ctx.db.insert("projectAgents", {
          projectId,
          agentType: agentConfig.agentType,
          instanceIndex: i,
          instanceName,
          displayName,
          status: "offline",
          lastHeartbeat: Date.now(),
        });

        // Seed agent config documents
        await ctx.scheduler.runAfter(0, internal.agentConfigs.seedForAgent, {
          projectId,
          projectAgentId: agentId,
          agentType: agentConfig.agentType,
        });
      }
    }

    // Seed project-level config documents (USER, TOOLS)
    await ctx.scheduler.runAfter(0, internal.agentConfigs.seedProjectLevel, {
      projectId,
    });

    await ctx.db.insert("activities", {
      projectId,
      agentName: "user",
      action: "project_created",
      description: `Created project: ${args.title}`,
    });

    return projectId;
  },
});

export const updateStatus = mutation({
  args: {
    id: v.id("projects"),
    status: v.union(
      v.literal("active"),
      v.literal("paused"),
      v.literal("completed"),
      v.literal("archived")
    ),
  },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.id, { status: args.status });
  },
});
