import { v } from "convex/values";
import { query, mutation } from "./_generated/server";

const entryTypeValidator = v.union(
  v.literal("decision"),
  v.literal("learning"),
  v.literal("issue"),
  v.literal("reflection"),
  v.literal("journal")
);

const importanceValidator = v.union(
  v.literal("low"),
  v.literal("medium"),
  v.literal("high")
);

export const getByProject = query({
  args: {
    projectId: v.id("projects"),
    entryType: v.optional(entryTypeValidator),
  },
  handler: async (ctx, args) => {
    const all = await ctx.db
      .query("memories")
      .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
      .order("desc")
      .collect();
    if (args.entryType) {
      return all.filter((m) => m.entryType === args.entryType);
    }
    return all;
  },
});

export const getRecent = query({
  args: { projectId: v.id("projects"), limit: v.optional(v.number()) },
  handler: async (ctx, args) => {
    const limit = args.limit ?? 30;
    return await ctx.db
      .query("memories")
      .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
      .order("desc")
      .take(limit);
  },
});

export const create = mutation({
  args: {
    projectId: v.id("projects"),
    agentName: v.string(),
    entryType: entryTypeValidator,
    title: v.string(),
    content: v.string(),
    tags: v.optional(v.array(v.string())),
    importance: importanceValidator,
    relatedTaskId: v.optional(v.id("tasks")),
  },
  handler: async (ctx, args) => {
    const memoryId = await ctx.db.insert("memories", {
      projectId: args.projectId,
      agentName: args.agentName,
      entryType: args.entryType,
      title: args.title,
      content: args.content,
      tags: args.tags,
      importance: args.importance,
      relatedTaskId: args.relatedTaskId,
    });

    await ctx.db.insert("activities", {
      projectId: args.projectId,
      agentName: args.agentName,
      action: "memory_created",
      description: `Logged ${args.entryType}: ${args.title}`,
    });

    return memoryId;
  },
});
