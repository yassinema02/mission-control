import { v } from "convex/values";
import { query, mutation } from "./_generated/server";

const resourceTypeValidator = v.union(
  v.literal("link"),
  v.literal("github"),
  v.literal("document"),
  v.literal("file"),
  v.literal("note"),
  v.literal("api"),
  v.literal("image")
);

export const getByProject = query({
  args: {
    projectId: v.id("projects"),
    resourceType: v.optional(resourceTypeValidator),
  },
  handler: async (ctx, args) => {
    const all = await ctx.db
      .query("resources")
      .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
      .order("desc")
      .collect();
    if (args.resourceType) {
      return all.filter((r) => r.resourceType === args.resourceType);
    }
    return all;
  },
});

export const getById = query({
  args: { id: v.id("resources") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.id);
  },
});

export const getFileUrl = query({
  args: { storageId: v.id("_storage") },
  handler: async (ctx, args) => {
    return await ctx.storage.getUrl(args.storageId);
  },
});

export const generateUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    return await ctx.storage.generateUploadUrl();
  },
});

export const create = mutation({
  args: {
    projectId: v.id("projects"),
    title: v.string(),
    description: v.optional(v.string()),
    resourceType: resourceTypeValidator,
    url: v.optional(v.string()),
    content: v.optional(v.string()),
    storageId: v.optional(v.id("_storage")),
    fileName: v.optional(v.string()),
    fileSize: v.optional(v.number()),
    tags: v.optional(v.array(v.string())),
    addedBy: v.string(),
  },
  handler: async (ctx, args) => {
    const resourceId = await ctx.db.insert("resources", {
      projectId: args.projectId,
      title: args.title,
      description: args.description,
      resourceType: args.resourceType,
      url: args.url,
      content: args.content,
      storageId: args.storageId,
      fileName: args.fileName,
      fileSize: args.fileSize,
      tags: args.tags,
      addedBy: args.addedBy,
    });

    await ctx.db.insert("activities", {
      projectId: args.projectId,
      agentName: args.addedBy,
      action: "resource_added",
      description: `Added ${args.resourceType} resource: ${args.title}`,
    });

    return resourceId;
  },
});

export const update = mutation({
  args: {
    id: v.id("resources"),
    title: v.optional(v.string()),
    description: v.optional(v.string()),
    url: v.optional(v.string()),
    content: v.optional(v.string()),
    tags: v.optional(v.array(v.string())),
  },
  handler: async (ctx, args) => {
    const { id, ...fields } = args;
    const updates: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(fields)) {
      if (value !== undefined) updates[key] = value;
    }
    await ctx.db.patch(id, updates);
  },
});

export const remove = mutation({
  args: { id: v.id("resources") },
  handler: async (ctx, args) => {
    const resource = await ctx.db.get(args.id);
    if (resource) {
      // Delete the uploaded file from storage if it exists
      if (resource.storageId) {
        await ctx.storage.delete(resource.storageId);
      }
      await ctx.db.insert("activities", {
        projectId: resource.projectId,
        agentName: resource.addedBy,
        action: "resource_removed",
        description: `Removed resource: ${resource.title}`,
      });
    }
    await ctx.db.delete(args.id);
  },
});
