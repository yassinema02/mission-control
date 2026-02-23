import { useState, useMemo } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { useProjectId } from "../hooks/useProjectId";
import { AGENT_ICONS, AGENT_SKILLS } from "../lib/constants";

export function CreateTaskButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-500"
    >
      + New Task
    </button>
  );
}

// --- Suggestion types ---

interface Suggestion {
  title: string;
  description: string;
  priority: "low" | "medium" | "high" | "critical";
  tags: string[];
  icon: string;
  reason: string;
}

// --- Suggestion generator ---

function generateSuggestions(
  resources: Array<{ title: string; resourceType: string; _creationTime: number }> | undefined,
  tasks: Array<{ title: string; status: string; tags?: string[]; priority: string }> | undefined,
  agents: Array<{ agentType: string; displayName: string; status: string }> | undefined
): Suggestion[] {
  const suggestions: Suggestion[] = [];
  const existingTitlesLower = new Set((tasks ?? []).map((t) => t.title.toLowerCase()));
  const taskStatuses = (tasks ?? []).map((t) => t.status);
  const taskTags = new Set((tasks ?? []).flatMap((t) => t.tags ?? []));
  const agentTypes = new Set((agents ?? []).map((a) => a.agentType));

  const add = (s: Suggestion) => {
    // Avoid suggesting something too similar to an existing task
    if (!existingTitlesLower.has(s.title.toLowerCase())) {
      suggestions.push(s);
    }
  };

  // 1) Resource-based suggestions — suggest processing/reviewing recent resources
  const recentResources = (resources ?? [])
    .sort((a, b) => b._creationTime - a._creationTime)
    .slice(0, 5);

  for (const res of recentResources) {
    if (res.resourceType === "github") {
      add({
        title: `Review GitHub repo: ${res.title}`,
        description: `Analyze the GitHub repository "${res.title}" — review code structure, dependencies, documentation quality, and identify potential improvements or integration points.`,
        priority: "medium",
        tags: ["review", "github", "research"],
        icon: "🐙",
        reason: `Based on resource "${res.title}"`,
      });
    } else if (res.resourceType === "document" || res.resourceType === "file") {
      add({
        title: `Summarize and extract insights from: ${res.title}`,
        description: `Read through "${res.title}" and create a structured summary with key takeaways, action items, and relevant context for the team.`,
        priority: "medium",
        tags: ["research", "documentation"],
        icon: "📄",
        reason: `Based on resource "${res.title}"`,
      });
    } else if (res.resourceType === "api") {
      add({
        title: `Evaluate API integration: ${res.title}`,
        description: `Review the API "${res.title}" — assess endpoints, authentication, rate limits, data models, and draft an integration plan.`,
        priority: "medium",
        tags: ["api", "integration", "research"],
        icon: "⚡",
        reason: `Based on resource "${res.title}"`,
      });
    } else if (res.resourceType === "link") {
      add({
        title: `Research and document: ${res.title}`,
        description: `Review the linked resource "${res.title}" and create a brief with key information, relevance to the project, and recommended next steps.`,
        priority: "low",
        tags: ["research", "documentation"],
        icon: "🔗",
        reason: `Based on resource "${res.title}"`,
      });
    }
  }

  // 2) Agent-capability-based suggestions
  if (agentTypes.has("security_analyst") && !taskTags.has("security")) {
    add({
      title: "Run security audit on codebase",
      description: "Perform a comprehensive security review — check for OWASP Top 10 vulnerabilities, review authentication flows, validate input sanitization, and assess dependency security.",
      priority: "high",
      tags: ["security", "audit"],
      icon: "🔒",
      reason: "Security analyst available, no security tasks yet",
    });
  }

  if (agentTypes.has("qa_tester") && !taskTags.has("testing")) {
    add({
      title: "Create test plan and write test suites",
      description: "Design a comprehensive test plan covering unit tests, integration tests, and edge cases. Identify critical paths and write automated test suites for core functionality.",
      priority: "high",
      tags: ["testing", "qa"],
      icon: "🧪",
      reason: "QA tester available, no testing tasks yet",
    });
  }

  if (agentTypes.has("technical_writer") && !taskTags.has("documentation")) {
    add({
      title: "Write project documentation and API reference",
      description: "Create comprehensive documentation including README, setup guide, API reference, architecture overview, and contribution guidelines.",
      priority: "medium",
      tags: ["documentation", "technical-writing"],
      icon: "📝",
      reason: "Technical writer available, no documentation tasks yet",
    });
  }

  if (agentTypes.has("architect") && !taskTags.has("architecture")) {
    add({
      title: "Define system architecture and technical decisions",
      description: "Document the high-level system architecture, make key technology decisions, identify potential bottlenecks, and create an ADR (Architecture Decision Record) template.",
      priority: "high",
      tags: ["architecture", "planning"],
      icon: "🏗️",
      reason: "Architect available, no architecture tasks yet",
    });
  }

  if (agentTypes.has("ui_designer") && !taskTags.has("design")) {
    add({
      title: "Design UI mockups and establish design system",
      description: "Create wireframes for key screens, define a consistent design system (colors, typography, spacing, components), and conduct a UX review of existing interfaces.",
      priority: "medium",
      tags: ["design", "ui", "ux"],
      icon: "🎨",
      reason: "UI designer available, no design tasks yet",
    });
  }

  if (agentTypes.has("cloud_engineer") && !taskTags.has("infrastructure")) {
    add({
      title: "Set up CI/CD pipeline and deployment infrastructure",
      description: "Configure continuous integration and deployment pipeline, set up staging/production environments, configure monitoring and alerting, and document the deployment process.",
      priority: "high",
      tags: ["infrastructure", "devops", "ci-cd"],
      icon: "☁️",
      reason: "Cloud engineer available, no infra tasks yet",
    });
  }

  if (agentTypes.has("data_analyst") && !taskTags.has("analytics")) {
    add({
      title: "Set up analytics and create data dashboards",
      description: "Define key metrics and KPIs, set up data collection, create analytical dashboards, and establish a reporting cadence for project health monitoring.",
      priority: "medium",
      tags: ["analytics", "data"],
      icon: "📊",
      reason: "Data analyst available, no analytics tasks yet",
    });
  }

  if (agentTypes.has("seo_expert") && !taskTags.has("seo")) {
    add({
      title: "Perform SEO audit and keyword research",
      description: "Conduct a technical SEO audit, perform keyword research for target pages, optimize meta tags and content structure, and create an SEO improvement roadmap.",
      priority: "medium",
      tags: ["seo", "marketing"],
      icon: "🔗",
      reason: "SEO expert available, no SEO tasks yet",
    });
  }

  if (agentTypes.has("market_analyst") && !taskTags.has("market-research")) {
    add({
      title: "Conduct competitive analysis and market research",
      description: "Research key competitors, analyze market trends, identify target audience segments, create a SWOT analysis, and document findings in a market research brief.",
      priority: "medium",
      tags: ["market-research", "competitive-analysis"],
      icon: "📈",
      reason: "Market analyst available, no market research tasks yet",
    });
  }

  // 3) Task-status-based suggestions
  const doneCount = taskStatuses.filter((s) => s === "done").length;
  const totalCount = taskStatuses.length;
  const blockedCount = taskStatuses.filter((s) => s === "blocked").length;

  if (blockedCount > 0) {
    add({
      title: "Resolve blocked tasks and remove dependencies",
      description: `There are ${blockedCount} blocked task(s). Review each blocker, identify root causes, and create action plans to unblock progress.`,
      priority: "critical",
      tags: ["blockers", "unblock"],
      icon: "🚧",
      reason: `${blockedCount} task(s) currently blocked`,
    });
  }

  if (doneCount > 3 && !taskTags.has("retrospective")) {
    add({
      title: "Run a sprint retrospective",
      description: `${doneCount} tasks have been completed. Conduct a retrospective — document what went well, what could improve, and capture lessons learned for the team.`,
      priority: "low",
      tags: ["retrospective", "process"],
      icon: "🔄",
      reason: `${doneCount} tasks completed, time for a retro`,
    });
  }

  // 4) Bootstrap suggestions when project is fresh
  if (totalCount < 3) {
    add({
      title: "Define project goals and success criteria",
      description: "Document the project's core objectives, define measurable success criteria, identify key milestones, and create a high-level project roadmap.",
      priority: "high",
      tags: ["planning", "goals"],
      icon: "🎯",
      reason: "New project — start with clear goals",
    });
    add({
      title: "Break down project into epics and milestones",
      description: "Decompose the project into major epics, define milestones with target dates, identify dependencies between workstreams, and create a task hierarchy.",
      priority: "high",
      tags: ["planning", "epics"],
      icon: "📋",
      reason: "New project — create structure",
    });
  }

  if ((resources ?? []).length === 0 && totalCount < 5) {
    add({
      title: "Gather project resources and references",
      description: "Collect all relevant documentation, links, API references, design files, and research materials. Upload them to the Resources tab so agents have full project context.",
      priority: "medium",
      tags: ["resources", "context"],
      icon: "📚",
      reason: "No resources added yet",
    });
  }

  return suggestions.slice(0, 6);
}

// --- Main dialog ---

export default function CreateTaskDialog() {
  const projectId = useProjectId();
  const [isOpen, setIsOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<
    "low" | "medium" | "high" | "critical"
  >("medium");
  const [tagsInput, setTagsInput] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Context queries for suggestions
  const resources = useQuery(api.resources.getByProject, isOpen ? { projectId } : "skip");
  const tasks = useQuery(api.tasks.getAll, isOpen ? { projectId } : "skip");
  const agents = useQuery(api.projectAgents.getByProject, isOpen ? { projectId } : "skip");

  const suggestions = useMemo(
    () => (isOpen ? generateSuggestions(resources ?? undefined, tasks ?? undefined, agents ?? undefined) : []),
    [isOpen, resources, tasks, agents]
  );

  const createTask = useMutation(api.tasks.create);

  const resetForm = () => {
    setTitle("");
    setDescription("");
    setPriority("medium");
    setTagsInput("");
  };

  const handleCancel = () => {
    resetForm();
    setIsOpen(false);
  };

  const applySuggestion = (s: Suggestion) => {
    setTitle(s.title);
    setDescription(s.description);
    setPriority(s.priority);
    setTagsInput(s.tags.join(", "));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    setIsSubmitting(true);
    try {
      const tags = tagsInput
        .split(",")
        .map((t) => t.trim())
        .filter((t) => t.length > 0);

      await createTask({
        projectId,
        title: title.trim(),
        description: description.trim(),
        priority,
        createdBy: "user",
        tags: tags.length > 0 ? tags : undefined,
      });

      resetForm();
      setIsOpen(false);
    } catch (err) {
      console.error("Failed to create task:", err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <CreateTaskButton onClick={() => setIsOpen(true)} />

      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50"
          onClick={(e) => {
            if (e.target === e.currentTarget) handleCancel();
          }}
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-gray-900 p-6 shadow-2xl">
            <h2 className="mb-4 text-lg font-semibold text-gray-100">
              Create New Task
            </h2>

            {/* Suggested tasks */}
            {suggestions.length > 0 && (
              <div className="mb-5">
                <div className="mb-2.5 flex items-center gap-2">
                  <span className="text-xs font-medium text-gray-400">Suggested tasks</span>
                  <span className="rounded-full bg-gray-800 px-1.5 py-0.5 text-[10px] text-gray-500">
                    based on project context
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {suggestions.map((s, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => applySuggestion(s)}
                      className="group rounded-lg border border-gray-800 bg-gray-800/50 p-3 text-left transition-all hover:border-blue-500/50 hover:bg-gray-800"
                    >
                      <div className="flex items-start gap-2">
                        <span className="mt-0.5 text-base">{s.icon}</span>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-medium text-gray-200 line-clamp-2 group-hover:text-blue-300">
                            {s.title}
                          </p>
                          <p className="mt-1 text-[10px] text-gray-500 line-clamp-1">
                            {s.reason}
                          </p>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Title */}
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-400">
                  Title
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Task title..."
                  required
                  className="w-full rounded-lg border border-gray-700 bg-gray-800 px-3 py-2 text-sm text-gray-100 placeholder-gray-500 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                />
              </div>

              {/* Description */}
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-400">
                  Description
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe the task..."
                  rows={4}
                  className="w-full rounded-lg border border-gray-700 bg-gray-800 px-3 py-2 text-sm text-gray-100 placeholder-gray-500 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                />
              </div>

              {/* Priority */}
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-400">
                  Priority
                </label>
                <select
                  value={priority}
                  onChange={(e) =>
                    setPriority(
                      e.target.value as "low" | "medium" | "high" | "critical"
                    )
                  }
                  className="w-full rounded-lg border border-gray-700 bg-gray-800 px-3 py-2 text-sm text-gray-100 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="critical">Critical</option>
                </select>
              </div>

              {/* Tags */}
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-400">
                  Tags
                </label>
                <input
                  type="text"
                  value={tagsInput}
                  onChange={(e) => setTagsInput(e.target.value)}
                  placeholder="Comma-separated tags (e.g. frontend, bug, urgent)"
                  className="w-full rounded-lg border border-gray-700 bg-gray-800 px-3 py-2 text-sm text-gray-100 placeholder-gray-500 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                />
              </div>

              {/* Actions */}
              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleCancel}
                  className="rounded-lg px-4 py-2 text-sm font-medium text-gray-400 transition-colors hover:text-gray-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || !title.trim()}
                  className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isSubmitting ? "Creating..." : "Create Task"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
