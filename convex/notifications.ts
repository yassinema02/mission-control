import { v } from "convex/values";
import { query, mutation } from "./_generated/server";

export const getUnread = query({
  args: { targetAgent: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("notifications")
      .withIndex("by_target_unread", (q) =>
        q.eq("targetAgent", args.targetAgent).eq("isRead", false)
      )
      .collect();
  },
});

export const getAll = query({
  args: { targetAgent: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("notifications")
      .withIndex("by_target", (q) => q.eq("targetAgent", args.targetAgent))
      .order("desc")
      .take(50);
  },
});

export const count = query({
  args: { targetAgent: v.string() },
  handler: async (ctx, args) => {
    const unread = await ctx.db
      .query("notifications")
      .withIndex("by_target_unread", (q) =>
        q.eq("targetAgent", args.targetAgent).eq("isRead", false)
      )
      .collect();
    return unread.length;
  },
});

export const create = mutation({
  args: {
    projectId: v.id("projects"),
    targetAgent: v.string(),
    type: v.union(
      v.literal("mention"),
      v.literal("task_assigned"),
      v.literal("task_updated"),
      v.literal("message_received"),
      v.literal("review_requested"),
      v.literal("system_alert")
    ),
    title: v.string(),
    body: v.optional(v.string()),
    relatedTaskId: v.optional(v.id("tasks")),
    relatedMessageId: v.optional(v.id("messages")),
  },
  handler: async (ctx, args) => {
    return await ctx.db.insert("notifications", {
      projectId: args.projectId,
      targetAgent: args.targetAgent,
      type: args.type,
      title: args.title,
      body: args.body,
      relatedTaskId: args.relatedTaskId,
      relatedMessageId: args.relatedMessageId,
      isRead: false,
      isActioned: false,
    });
  },
});

export const markRead = mutation({
  args: { id: v.id("notifications") },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.id, { isRead: true });
  },
});

export const markActioned = mutation({
  args: { id: v.id("notifications") },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.id, { isActioned: true, isRead: true });
  },
});

export const markAllRead = mutation({
  args: { targetAgent: v.string() },
  handler: async (ctx, args) => {
    const unread = await ctx.db
      .query("notifications")
      .withIndex("by_target_unread", (q) =>
        q.eq("targetAgent", args.targetAgent).eq("isRead", false)
      )
      .collect();
    for (const n of unread) {
      await ctx.db.patch(n._id, { isRead: true });
    }
  },
});
