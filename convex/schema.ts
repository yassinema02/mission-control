import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  // Agent type registry (read-only catalog of available agent types)
  agents: defineTable({
    name: v.string(),
    displayName: v.string(),
    role: v.string(),
    status: v.union(
      v.literal("idle"),
      v.literal("working"),
      v.literal("offline"),
      v.literal("error")
    ),
    lastHeartbeat: v.number(),
    lastActivity: v.optional(v.string()),
    currentTaskId: v.optional(v.id("tasks")),
  })
    .index("by_name", ["name"])
    .index("by_status", ["status"]),

  // Projects
  projects: defineTable({
    title: v.string(),
    description: v.string(),
    status: v.union(
      v.literal("active"),
      v.literal("paused"),
      v.literal("completed"),
      v.literal("archived")
    ),
    createdBy: v.string(),
  })
    .index("by_status", ["status"]),

  // Agent instances scoped to projects
  projectAgents: defineTable({
    projectId: v.id("projects"),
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
    instanceIndex: v.number(),
    instanceName: v.string(),
    displayName: v.string(),
    status: v.union(
      v.literal("idle"),
      v.literal("working"),
      v.literal("offline"),
      v.literal("error")
    ),
    lastHeartbeat: v.number(),
    lastActivity: v.optional(v.string()),
    currentTaskId: v.optional(v.id("tasks")),
  })
    .index("by_project", ["projectId"])
    .index("by_project_and_type", ["projectId", "agentType"])
    .index("by_instanceName", ["instanceName"])
    .index("by_status", ["status"]),

  tasks: defineTable({
    projectId: v.id("projects"),
    title: v.string(),
    description: v.string(),
    status: v.union(
      v.literal("backlog"),
      v.literal("todo"),
      v.literal("in_progress"),
      v.literal("in_review"),
      v.literal("done"),
      v.literal("blocked")
    ),
    priority: v.union(
      v.literal("low"),
      v.literal("medium"),
      v.literal("high"),
      v.literal("critical")
    ),
    assigneeAgentId: v.optional(v.id("projectAgents")),
    createdBy: v.string(),
    parentTaskId: v.optional(v.id("tasks")),
    tags: v.optional(v.array(v.string())),
    startedAt: v.optional(v.number()),
    completedAt: v.optional(v.number()),
    result: v.optional(v.string()),
    blockedReason: v.optional(v.string()),
  })
    .index("by_project", ["projectId"])
    .index("by_project_and_status", ["projectId", "status"])
    .index("by_status", ["status"])
    .index("by_assignee", ["assigneeAgentId"])
    .index("by_parent", ["parentTaskId"]),

  messages: defineTable({
    projectId: v.id("projects"),
    fromAgent: v.string(),
    toAgent: v.string(),
    taskId: v.optional(v.id("tasks")),
    content: v.string(),
    messageType: v.union(
      v.literal("directive"),
      v.literal("report"),
      v.literal("question"),
      v.literal("comment"),
      v.literal("system"),
      v.literal("user")
    ),
    readBy: v.optional(v.array(v.string())),
  })
    .index("by_project", ["projectId"])
    .index("by_toAgent", ["toAgent"])
    .index("by_taskId", ["taskId"])
    .index("by_fromAgent", ["fromAgent"]),

  activities: defineTable({
    projectId: v.id("projects"),
    agentName: v.string(),
    action: v.string(),
    description: v.string(),
    taskId: v.optional(v.id("tasks")),
    documentId: v.optional(v.id("documents")),
  })
    .index("by_project", ["projectId"]),

  documents: defineTable({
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
    version: v.number(),
    tags: v.optional(v.array(v.string())),
  })
    .index("by_project", ["projectId"])
    .index("by_type", ["documentType"])
    .index("by_creator", ["createdBy"])
    .index("by_taskId", ["taskId"]),

  memories: defineTable({
    projectId: v.id("projects"),
    agentName: v.string(),
    entryType: v.union(
      v.literal("decision"),
      v.literal("learning"),
      v.literal("issue"),
      v.literal("reflection"),
      v.literal("journal")
    ),
    title: v.string(),
    content: v.string(),
    tags: v.optional(v.array(v.string())),
    importance: v.union(
      v.literal("low"),
      v.literal("medium"),
      v.literal("high")
    ),
    relatedTaskId: v.optional(v.id("tasks")),
  })
    .index("by_project", ["projectId"])
    .index("by_agent", ["agentName"])
    .index("by_type", ["entryType"]),

  resources: defineTable({
    projectId: v.id("projects"),
    title: v.string(),
    description: v.optional(v.string()),
    resourceType: v.union(
      v.literal("link"),
      v.literal("github"),
      v.literal("document"),
      v.literal("file"),
      v.literal("note"),
      v.literal("api"),
      v.literal("image")
    ),
    url: v.optional(v.string()),
    content: v.optional(v.string()),
    storageId: v.optional(v.id("_storage")),
    fileName: v.optional(v.string()),
    fileSize: v.optional(v.number()),
    tags: v.optional(v.array(v.string())),
    addedBy: v.string(),
  })
    .index("by_project", ["projectId"])
    .index("by_type", ["resourceType"]),

  agentConfigs: defineTable({
    projectId: v.id("projects"),
    projectAgentId: v.optional(v.id("projectAgents")),
    configType: v.union(
      v.literal("soul"),
      v.literal("identity"),
      v.literal("user"),
      v.literal("agents"),
      v.literal("tools"),
      v.literal("skills"),
      v.literal("heartbeat")
    ),
    content: v.string(),
    lastEditedBy: v.string(),
  })
    .index("by_project", ["projectId"])
    .index("by_project_and_type", ["projectId", "configType"])
    .index("by_agent", ["projectAgentId"])
    .index("by_agent_and_type", ["projectAgentId", "configType"]),

  notifications: defineTable({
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
    isRead: v.boolean(),
    isActioned: v.boolean(),
  })
    .index("by_project", ["projectId"])
    .index("by_target", ["targetAgent"])
    .index("by_target_unread", ["targetAgent", "isRead"]),
});
