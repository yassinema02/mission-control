import { v } from "convex/values";
import { query, mutation } from "./_generated/server";

export const getRecent = query({
  args: { projectId: v.id("projects"), limit: v.optional(v.number()) },
  handler: async (ctx, args) => {
    const limit = args.limit ?? 50;
    return await ctx.db
      .query("activities")
      .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
      .order("desc")
      .take(limit);
  },
});

export const getByAgent = query({
  args: { agentName: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("activities")
      .filter((q) => q.eq(q.field("agentName"), args.agentName))
      .order("desc")
      .take(50);
  },
});

export const getForTask = query({
  args: { taskId: v.id("tasks") },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("activities")
      .filter((q) => q.eq(q.field("taskId"), args.taskId))
      .order("desc")
      .collect();
  },
});

export const log = mutation({
  args: {
    projectId: v.id("projects"),
    agentName: v.string(),
    action: v.string(),
    description: v.string(),
    taskId: v.optional(v.id("tasks")),
    documentId: v.optional(v.id("documents")),
  },
  handler: async (ctx, args) => {
    return await ctx.db.insert("activities", {
      projectId: args.projectId,
      agentName: args.agentName,
      action: args.action,
      description: args.description,
      taskId: args.taskId,
      documentId: args.documentId,
    });
  },
});
