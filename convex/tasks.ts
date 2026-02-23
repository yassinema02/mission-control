import { v } from "convex/values";
import { query, mutation } from "./_generated/server";

export const getAll = query({
  args: { projectId: v.id("projects") },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("tasks")
      .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
      .order("desc")
      .collect();
  },
});

export const getById = query({
  args: { id: v.id("tasks") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.id);
  },
});

export const getByStatus = query({
  args: {
    projectId: v.id("projects"),
    status: v.union(
      v.literal("backlog"),
      v.literal("todo"),
      v.literal("in_progress"),
      v.literal("in_review"),
      v.literal("done"),
      v.literal("blocked")
    ),
  },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("tasks")
      .withIndex("by_project_and_status", (q) =>
        q.eq("projectId", args.projectId).eq("status", args.status)
      )
      .collect();
  },
});

export const getByAssignee = query({
  args: { agentId: v.id("projectAgents") },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("tasks")
      .withIndex("by_assignee", (q) => q.eq("assigneeAgentId", args.agentId))
      .collect();
  },
});

export const getAssignedTo = query({
  args: { instanceName: v.string() },
  handler: async (ctx, args) => {
    const agent = await ctx.db
      .query("projectAgents")
      .withIndex("by_instanceName", (q) =>
        q.eq("instanceName", args.instanceName)
      )
      .first();
    if (!agent) return [];
    return await ctx.db
      .query("tasks")
      .withIndex("by_assignee", (q) => q.eq("assigneeAgentId", agent._id))
      .collect();
  },
});

export const getUnassigned = query({
  args: { projectId: v.id("projects") },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("tasks")
      .withIndex("by_project_and_status", (q) =>
        q.eq("projectId", args.projectId).eq("status", "backlog")
      )
      .collect();
  },
});

export const getSubTasks = query({
  args: { parentTaskId: v.id("tasks") },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("tasks")
      .withIndex("by_parent", (q) => q.eq("parentTaskId", args.parentTaskId))
      .collect();
  },
});

export const getKanbanBoard = query({
  args: { projectId: v.id("projects") },
  handler: async (ctx, args) => {
    const allTasks = await ctx.db
      .query("tasks")
      .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
      .collect();
    const agents = await ctx.db
      .query("projectAgents")
      .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
      .collect();
    const agentMap = Object.fromEntries(agents.map((a) => [a._id, a]));

    const columns: Record<string, Array<Record<string, unknown>>> = {
      backlog: [],
      todo: [],
      in_progress: [],
      in_review: [],
      done: [],
      blocked: [],
    };

    for (const task of allTasks) {
      const assignee = task.assigneeAgentId
        ? agentMap[task.assigneeAgentId]
        : null;
      columns[task.status].push({
        ...task,
        assigneeName: assignee?.displayName ?? null,
        assigneeAgentName: assignee?.agentType ?? null,
      });
    }

    return columns;
  },
});

export const create = mutation({
  args: {
    projectId: v.id("projects"),
    title: v.string(),
    description: v.string(),
    priority: v.union(
      v.literal("low"),
      v.literal("medium"),
      v.literal("high"),
      v.literal("critical")
    ),
    createdBy: v.string(),
    tags: v.optional(v.array(v.string())),
    parentTaskId: v.optional(v.id("tasks")),
  },
  handler: async (ctx, args) => {
    const taskId = await ctx.db.insert("tasks", {
      projectId: args.projectId,
      title: args.title,
      description: args.description,
      status: "backlog",
      priority: args.priority,
      createdBy: args.createdBy,
      tags: args.tags,
      parentTaskId: args.parentTaskId,
    });

    await ctx.db.insert("activities", {
      projectId: args.projectId,
      agentName: args.createdBy,
      action: "task_created",
      description: `Created task: ${args.title}`,
      taskId,
    });

    return taskId;
  },
});

export const assign = mutation({
  args: {
    id: v.id("tasks"),
    assigneeAgentId: v.id("projectAgents"),
  },
  handler: async (ctx, args) => {
    const task = await ctx.db.get(args.id);
    if (!task) throw new Error("Task not found");
    const agent = await ctx.db.get(args.assigneeAgentId);
    if (!agent) throw new Error("Agent not found");

    await ctx.db.patch(args.id, {
      assigneeAgentId: args.assigneeAgentId,
      status: task.status === "backlog" ? "todo" : task.status,
    });

    await ctx.db.insert("notifications", {
      projectId: task.projectId,
      targetAgent: agent.instanceName,
      type: "task_assigned",
      title: `Task assigned: ${task.title}`,
      body: task.description.substring(0, 200),
      relatedTaskId: args.id,
      isRead: false,
      isActioned: false,
    });

    await ctx.db.insert("activities", {
      projectId: task.projectId,
      agentName: "system",
      action: "task_assigned",
      description: `Task "${task.title}" assigned to ${agent.displayName}`,
      taskId: args.id,
    });
  },
});

export const updateStatus = mutation({
  args: {
    id: v.id("tasks"),
    status: v.union(
      v.literal("backlog"),
      v.literal("todo"),
      v.literal("in_progress"),
      v.literal("in_review"),
      v.literal("done"),
      v.literal("blocked")
    ),
    result: v.optional(v.string()),
    blockedReason: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const task = await ctx.db.get(args.id);
    if (!task) throw new Error("Task not found");

    const patch: Record<string, unknown> = { status: args.status };
    if (args.result !== undefined) patch.result = args.result;
    if (args.blockedReason !== undefined)
      patch.blockedReason = args.blockedReason;
    if (args.status === "in_progress" && !task.startedAt)
      patch.startedAt = Date.now();
    if (args.status === "done") patch.completedAt = Date.now();

    await ctx.db.patch(args.id, patch);

    await ctx.db.insert("activities", {
      projectId: task.projectId,
      agentName: "system",
      action: "task_status_changed",
      description: `Task "${task.title}" moved to ${args.status}`,
      taskId: args.id,
    });
  },
});

export const update = mutation({
  args: {
    id: v.id("tasks"),
    title: v.optional(v.string()),
    description: v.optional(v.string()),
    priority: v.optional(
      v.union(
        v.literal("low"),
        v.literal("medium"),
        v.literal("high"),
        v.literal("critical")
      )
    ),
    tags: v.optional(v.array(v.string())),
  },
  handler: async (ctx, args) => {
    const { id, ...fields } = args;
    const patch: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(fields)) {
      if (value !== undefined) patch[key] = value;
    }
    if (Object.keys(patch).length > 0) {
      await ctx.db.patch(id, patch);
    }
  },
});
