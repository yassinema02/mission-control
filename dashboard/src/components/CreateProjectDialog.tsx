import { useState } from "react";
import { useMutation } from "convex/react";
import { useNavigate } from "react-router-dom";
import { api } from "../../../convex/_generated/api";
import { AGENT_ICONS } from "../lib/constants";

const AGENT_TYPES = [
  {
    type: "orchestrator" as const,
    label: "Orchestrator",
    description: "Coordinates tasks and delegates work",
    min: 1,
    max: 1,
    default: 1,
  },
  {
    type: "researcher" as const,
    label: "Researcher",
    description: "Gathers information and analyzes data",
    min: 0,
    max: 4,
    default: 0,
  },
  {
    type: "developer" as const,
    label: "Developer",
    description: "Writes code and builds features",
    min: 0,
    max: 4,
    default: 0,
  },
  {
    type: "architect" as const,
    label: "Architect",
    description: "System design, architecture decisions, code reviews",
    min: 0,
    max: 2,
    default: 0,
  },
  {
    type: "ui_designer" as const,
    label: "UI/UX Designer",
    description: "Wireframes, design critique, accessibility audits",
    min: 0,
    max: 2,
    default: 0,
  },
  {
    type: "qa_tester" as const,
    label: "QA Tester",
    description: "Test suites, test plans, edge case analysis",
    min: 0,
    max: 3,
    default: 0,
  },
  {
    type: "technical_writer" as const,
    label: "Technical Writer",
    description: "API docs, user guides, technical documentation",
    min: 0,
    max: 2,
    default: 0,
  },
  {
    type: "data_analyst" as const,
    label: "Data Analyst",
    description: "Data analysis, SQL queries, reports, visualizations",
    min: 0,
    max: 3,
    default: 0,
  },
  {
    type: "seo_expert" as const,
    label: "SEO Expert",
    description: "Content audits, keyword analysis, technical SEO",
    min: 0,
    max: 2,
    default: 0,
  },
  {
    type: "marketing_specialist" as const,
    label: "Marketing Specialist",
    description: "Copywriting, content strategy, campaign planning",
    min: 0,
    max: 2,
    default: 0,
  },
  {
    type: "market_analyst" as const,
    label: "Market Analyst",
    description: "Competitive analysis, market sizing, trend reports",
    min: 0,
    max: 3,
    default: 0,
  },
  {
    type: "cloud_engineer" as const,
    label: "Cloud Engineer",
    description: "IaC, deployment configs, infrastructure planning",
    min: 0,
    max: 2,
    default: 0,
  },
  {
    type: "security_analyst" as const,
    label: "Security Analyst",
    description: "Security reviews, vulnerability assessments, compliance",
    min: 0,
    max: 2,
    default: 0,
  },
];

export default function CreateProjectDialog({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [agentCounts, setAgentCounts] = useState<Record<string, number>>(
    Object.fromEntries(AGENT_TYPES.map((a) => [a.type, a.default]))
  );
  const [isSubmitting, setIsSubmitting] = useState(false);

  const createProject = useMutation(api.projects.create);
  const navigate = useNavigate();

  const resetForm = () => {
    setTitle("");
    setDescription("");
    setAgentCounts(
      Object.fromEntries(AGENT_TYPES.map((a) => [a.type, a.default]))
    );
  };

  const handleCancel = () => {
    resetForm();
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    setIsSubmitting(true);
    try {
      const agents = Object.entries(agentCounts)
        .filter(([, count]) => count > 0)
        .map(([agentType, count]) => ({
          agentType: agentType as (typeof AGENT_TYPES)[number]["type"],
          count,
        }));

      const projectId = await createProject({
        title: title.trim(),
        description: description.trim(),
        agents,
      });

      resetForm();
      onClose();
      navigate(`/projects/${projectId}`);
    } catch (err) {
      console.error("Failed to create project:", err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const totalAgents = Object.values(agentCounts).reduce((a, b) => a + b, 0);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleCancel();
      }}
    >
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl bg-gray-900 p-6 shadow-2xl">
        <h2 className="mb-4 text-lg font-semibold text-gray-100">
          Create New Project
        </h2>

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
              placeholder="Project title..."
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
              placeholder="What is this project about?"
              rows={3}
              className="w-full rounded-lg border border-gray-700 bg-gray-800 px-3 py-2 text-sm text-gray-100 placeholder-gray-500 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
            />
          </div>

          {/* Agent Configuration */}
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-400">
              Agent Team
            </label>
            <div className="space-y-2">
              {AGENT_TYPES.map((agent) => {
                const count = agentCounts[agent.type] ?? agent.default;
                return (
                  <div
                    key={agent.type}
                    className="flex items-center justify-between rounded-lg bg-gray-800 px-3 py-2.5"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="text-lg">
                        {AGENT_ICONS[agent.type] ?? "🤖"}
                      </span>
                      <div>
                        <p className="text-sm font-medium text-gray-200">
                          {agent.label}
                        </p>
                        <p className="text-xs text-gray-500">
                          {agent.description}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setAgentCounts((prev) => ({
                            ...prev,
                            [agent.type]: Math.max(agent.min, count - 1),
                          }))
                        }
                        disabled={count <= agent.min}
                        className="flex h-7 w-7 items-center justify-center rounded-md bg-gray-700 text-sm text-gray-300 transition-colors hover:bg-gray-600 disabled:cursor-not-allowed disabled:opacity-30"
                      >
                        -
                      </button>
                      <span className="w-6 text-center text-sm font-semibold text-gray-100">
                        {count}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setAgentCounts((prev) => ({
                            ...prev,
                            [agent.type]: Math.min(agent.max, count + 1),
                          }))
                        }
                        disabled={count >= agent.max}
                        className="flex h-7 w-7 items-center justify-center rounded-md bg-gray-700 text-sm text-gray-300 transition-colors hover:bg-gray-600 disabled:cursor-not-allowed disabled:opacity-30"
                      >
                        +
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
            <p className="mt-2 text-xs text-gray-500">
              {totalAgents} agent{totalAgents !== 1 ? "s" : ""} will be
              provisioned for this project
            </p>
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
              {isSubmitting ? "Creating..." : "Create Project"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
