import { v } from "convex/values";
import { query, mutation } from "./_generated/server";

export const getAll = query({
  args: { projectId: v.id("projects") },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("documents")
      .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
      .order("desc")
      .collect();
  },
});

export const getById = query({
  args: { id: v.id("documents") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.id);
  },
});

export const getByType = query({
  args: {
    projectId: v.id("projects"),
    documentType: v.union(
      v.literal("research"),
      v.literal("code"),
      v.literal("plan"),
      v.literal("report"),
      v.literal("note"),
      v.literal("specification")
    ),
  },
  handler: async (ctx, args) => {
    const docs = await ctx.db
      .query("documents")
      .withIndex("by_type", (q) => q.eq("documentType", args.documentType))
      .collect();
    return docs.filter((d) => d.projectId === args.projectId);
  },
});

export const getByCreator = query({
  args: { agentName: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("documents")
      .withIndex("by_creator", (q) => q.eq("createdBy", args.agentName))
      .collect();
  },
});

export const getForTask = query({
  args: { taskId: v.id("tasks") },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("documents")
      .withIndex("by_taskId", (q) => q.eq("taskId", args.taskId))
      .collect();
  },
});

export const create = mutation({
  args: {
    projectId: v.id("projects"),
    title: v.string(),
    content: v.string(),
    documentType: v.union(
      v.literal("research"),
      v.literal("code"),
      v.literal("plan"),
      v.literal("report"),
      v.literal("note"),
      v.literal("specification")
    ),
    createdBy: v.string(),
    taskId: v.optional(v.id("tasks")),
    tags: v.optional(v.array(v.string())),
  },
  handler: async (ctx, args) => {
    const docId = await ctx.db.insert("documents", {
      projectId: args.projectId,
      title: args.title,
      content: args.content,
      documentType: args.documentType,
      createdBy: args.createdBy,
      taskId: args.taskId,
      version: 1,
      tags: args.tags,
    });

    await ctx.db.insert("activities", {
      projectId: args.projectId,
      agentName: args.createdBy,
      action: "document_created",
      description: `Created ${args.documentType}: ${args.title}`,
      taskId: args.taskId,
      documentId: docId,
    });

    return docId;
  },
});

export const update = mutation({
  args: {
    id: v.id("documents"),
    content: v.string(),
    title: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const doc = await ctx.db.get(args.id);
    if (!doc) throw new Error("Document not found");

    const patch: Record<string, unknown> = {
      content: args.content,
      version: doc.version + 1,
    };
    if (args.title !== undefined) patch.title = args.title;
    await ctx.db.patch(args.id, patch);
  },
});

export const remove = mutation({
  args: { id: v.id("documents") },
  handler: async (ctx, args) => {
    await ctx.db.delete(args.id);
  },
});
