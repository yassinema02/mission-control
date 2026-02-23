import { v } from "convex/values";
import { query, mutation } from "./_generated/server";

export const getAll = query({
  args: {},
  handler: async (ctx) => {
    return await ctx.db.query("agents").collect();
  },
});

export const getByName = query({
  args: { name: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("agents")
      .withIndex("by_name", (q) => q.eq("name", args.name))
      .first();
  },
});

export const getById = query({
  args: { id: v.id("agents") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.id);
  },
});

export const register = mutation({
  args: {
    name: v.string(),
    displayName: v.string(),
    role: v.string(),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("agents")
      .withIndex("by_name", (q) => q.eq("name", args.name))
      .first();
    if (existing) {
      return existing._id;
    }
    return await ctx.db.insert("agents", {
      name: args.name,
      displayName: args.displayName,
      role: args.role,
      status: "offline",
      lastHeartbeat: Date.now(),
    });
  },
});

export const heartbeat = mutation({
  args: { name: v.string() },
  handler: async (ctx, args) => {
    const agent = await ctx.db
      .query("agents")
      .withIndex("by_name", (q) => q.eq("name", args.name))
      .first();
    if (!agent) throw new Error(`Agent not found: ${args.name}`);
    await ctx.db.patch(agent._id, {
      lastHeartbeat: Date.now(),
      status: agent.status === "offline" ? "idle" : agent.status,
    });
  },
});

export const updateStatus = mutation({
  args: {
    name: v.string(),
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
      .query("agents")
      .withIndex("by_name", (q) => q.eq("name", args.name))
      .first();
    if (!agent) throw new Error(`Agent not found: ${args.name}`);
    const patch: Record<string, unknown> = { status: args.status };
    if (args.lastActivity !== undefined) {
      patch.lastActivity = args.lastActivity;
    }
    await ctx.db.patch(agent._id, patch);
  },
});

export const startTask = mutation({
  args: { name: v.string(), taskId: v.id("tasks") },
  handler: async (ctx, args) => {
    const agent = await ctx.db
      .query("agents")
      .withIndex("by_name", (q) => q.eq("name", args.name))
      .first();
    if (!agent) throw new Error(`Agent not found: ${args.name}`);
    await ctx.db.patch(agent._id, {
      status: "working",
      currentTaskId: args.taskId,
    });
  },
});

export const finishTask = mutation({
  args: { name: v.string() },
  handler: async (ctx, args) => {
    const agent = await ctx.db
      .query("agents")
      .withIndex("by_name", (q) => q.eq("name", args.name))
      .first();
    if (!agent) throw new Error(`Agent not found: ${args.name}`);
    await ctx.db.patch(agent._id, {
      status: "idle",
      currentTaskId: undefined,
    });
  },
});
