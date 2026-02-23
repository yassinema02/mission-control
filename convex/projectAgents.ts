import { v } from "convex/values";
import { query, mutation } from "./_generated/server";

export const getByProject = query({
  args: { projectId: v.id("projects") },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("projectAgents")
      .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
      .collect();
  },
});

export const getByInstanceName = query({
  args: { instanceName: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("projectAgents")
      .withIndex("by_instanceName", (q) =>
        q.eq("instanceName", args.instanceName)
      )
      .first();
  },
});

export const getById = query({
  args: { id: v.id("projectAgents") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.id);
  },
});

export const getAllActive = query({
  args: {},
  handler: async (ctx) => {
    const activeProjects = await ctx.db
      .query("projects")
      .withIndex("by_status", (q) => q.eq("status", "active"))
      .collect();
    const projectIds = new Set(activeProjects.map((p) => p._id));
    const allAgents = await ctx.db.query("projectAgents").collect();
    return allAgents.filter((a) => projectIds.has(a.projectId));
  },
});

export const heartbeat = mutation({
  args: { instanceName: v.string() },
  handler: async (ctx, args) => {
    const agent = await ctx.db
      .query("projectAgents")
      .withIndex("by_instanceName", (q) =>
        q.eq("instanceName", args.instanceName)
      )
      .first();
    if (!agent)
      throw new Error(`Agent instance not found: ${args.instanceName}`);
    await ctx.db.patch(agent._id, {
      lastHeartbeat: Date.now(),
      status: agent.status === "offline" ? "idle" : agent.status,
    });
  },
});

export const updateStatus = mutation({
  args: {
    instanceName: v.string(),
    status: v.union(
      v.literal("idle"),
      v.literal("working"),
      v.literal("offline"),
      v.literal("error")
    ),
    lastActivity: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const agent = await ctx.db
      .query("projectAgents")
      .withIndex("by_instanceName", (q) =>
        q.eq("instanceName", args.instanceName)
      )
      .first();
    if (!agent)
      throw new Error(`Agent instance not found: ${args.instanceName}`);
    const patch: Record<string, unknown> = { status: args.status };
    if (args.lastActivity !== undefined) patch.lastActivity = args.lastActivity;
    await ctx.db.patch(agent._id, patch);
  },
});

export const startTask = mutation({
  args: { instanceName: v.string(), taskId: v.id("tasks") },
  handler: async (ctx, args) => {
    const agent = await ctx.db
      .query("projectAgents")
      .withIndex("by_instanceName", (q) =>
        q.eq("instanceName", args.instanceName)
      )
      .first();
    if (!agent)
      throw new Error(`Agent instance not found: ${args.instanceName}`);
    await ctx.db.patch(agent._id, {
      status: "working",
      currentTaskId: args.taskId,
    });
  },
});

export const finishTask = mutation({
  args: { instanceName: v.string() },
  handler: async (ctx, args) => {
    const agent = await ctx.db
      .query("projectAgents")
      .withIndex("by_instanceName", (q) =>
        q.eq("instanceName", args.instanceName)
      )
      .first();
    if (!agent)
      throw new Error(`Agent instance not found: ${args.instanceName}`);
    await ctx.db.patch(agent._id, {
      status: "idle",
      currentTaskId: undefined,
    });
  },
});
