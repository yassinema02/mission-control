import { v } from "convex/values";
import { query, mutation } from "./_generated/server";

export const getForAgent = query({
  args: { agentName: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("messages")
      .withIndex("by_toAgent", (q) => q.eq("toAgent", args.agentName))
      .order("desc")
      .take(50);
  },
});

export const getUnread = query({
  args: { agentName: v.string() },
  handler: async (ctx, args) => {
    const messages = await ctx.db
      .query("messages")
      .withIndex("by_toAgent", (q) => q.eq("toAgent", args.agentName))
      .order("desc")
      .take(100);
    return messages.filter(
      (m) => !m.readBy || !m.readBy.includes(args.agentName)
    );
  },
});

export const getForTask = query({
  args: { taskId: v.id("tasks") },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("messages")
      .withIndex("by_taskId", (q) => q.eq("taskId", args.taskId))
      .collect();
  },
});

export const getRecent = query({
  args: { projectId: v.id("projects"), limit: v.optional(v.number()) },
  handler: async (ctx, args) => {
    const limit = args.limit ?? 50;
    return await ctx.db
      .query("messages")
      .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
      .order("desc")
      .take(limit);
  },
});

export const send = mutation({
  args: {
    projectId: v.id("projects"),
    fromAgent: v.string(),
    toAgent: v.string(),
    content: v.string(),
    messageType: v.union(
      v.literal("directive"),
      v.literal("report"),
      v.literal("question"),
      v.literal("comment"),
      v.literal("system"),
      v.literal("user")
    ),
    taskId: v.optional(v.id("tasks")),
  },
  handler: async (ctx, args) => {
    const messageId = await ctx.db.insert("messages", {
      projectId: args.projectId,
      fromAgent: args.fromAgent,
      toAgent: args.toAgent,
      content: args.content,
      messageType: args.messageType,
      taskId: args.taskId,
      readBy: [],
    });

    if (args.toAgent !== "all") {
      await ctx.db.insert("notifications", {
        projectId: args.projectId,
        targetAgent: args.toAgent,
        type: "message_received",
        title: `Message from ${args.fromAgent}`,
        body: args.content.substring(0, 200),
        relatedTaskId: args.taskId,
        relatedMessageId: messageId,
        isRead: false,
        isActioned: false,
      });
    }

    await ctx.db.insert("activities", {
      projectId: args.projectId,
      agentName: args.fromAgent,
      action: "message_sent",
      description: `${args.fromAgent} sent ${args.messageType} to ${args.toAgent}`,
      taskId: args.taskId,
    });

    return messageId;
  },
});

export const markRead = mutation({
  args: { messageId: v.id("messages"), agentName: v.string() },
  handler: async (ctx, args) => {
    const message = await ctx.db.get(args.messageId);
    if (!message) return;
    const readBy = message.readBy ?? [];
    if (!readBy.includes(args.agentName)) {
      readBy.push(args.agentName);
      await ctx.db.patch(args.messageId, { readBy });
    }
  },
});
