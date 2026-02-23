import { useState } from "react";
import { useQuery } from "convex/react";
import { Link } from "react-router-dom";
import { api } from "../../../convex/_generated/api";
import { AGENT_ICONS } from "../lib/constants";
import { timeAgo } from "../lib/utils";
import CreateProjectDialog from "../components/CreateProjectDialog";

const STATUS_COLORS: Record<string, string> = {
  active: "bg-green-500/20 text-green-400",
  paused: "bg-amber-500/20 text-amber-400",
  completed: "bg-blue-500/20 text-blue-400",
  archived: "bg-gray-500/20 text-gray-400",
};

export default function ProjectsPage() {
  const [showCreate, setShowCreate] = useState(false);
  const projects = useQuery(api.projects.getAllWithSummary);

  return (
    <div className="min-h-screen bg-gray-950 p-8 text-gray-100">
      {/* Header */}
      <div className="mx-auto max-w-5xl">
        <div className="mb-8 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-2xl">📡</span>
            <div>
              <h1 className="text-2xl font-bold">Mission Control</h1>
              <p className="text-sm text-gray-500">
                Manage your AI agent projects
              </p>
            </div>
          </div>
          <button
            onClick={() => setShowCreate(true)}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-500"
          >
            + New Project
          </button>
        </div>

        {/* Projects grid */}
        {!projects ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-48 animate-pulse rounded-xl bg-gray-900"
              />
            ))}
          </div>
        ) : projects.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl bg-gray-900 py-20">
            <span className="text-5xl">📂</span>
            <p className="mt-4 text-lg font-medium text-gray-400">
              No projects yet
            </p>
            <p className="mt-1 text-sm text-gray-600">
              Create your first project to get started
            </p>
            <button
              onClick={() => setShowCreate(true)}
              className="mt-6 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-500"
            >
              Create Project
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {projects.map((project) => {
              // Group agents by type for display
              const agentSummary = project.agents.reduce(
                (acc, agent) => {
                  acc[agent.agentType] = (acc[agent.agentType] || 0) + 1;
                  return acc;
                },
                {} as Record<string, number>
              );

              return (
                <Link
                  key={project._id}
                  to={`/projects/${project._id}`}
                  className="group rounded-xl bg-gray-900 p-5 transition-colors hover:bg-gray-800/80"
                >
                  {/* Title + Status */}
                  <div className="mb-2 flex items-start justify-between gap-2">
                    <h3 className="text-base font-semibold text-gray-100 group-hover:text-white">
                      {project.title}
                    </h3>
                    <span
                      className={`flex-shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        STATUS_COLORS[project.status] ??
                        "bg-gray-700 text-gray-300"
                      }`}
                    >
                      {project.status}
                    </span>
                  </div>

                  {/* Description */}
                  <p className="mb-4 line-clamp-2 text-sm text-gray-500">
                    {project.description || "No description"}
                  </p>

                  {/* Agent icons */}
                  <div className="mb-3 flex flex-wrap gap-2">
                    {Object.entries(agentSummary).map(([type, count]) => (
                      <span
                        key={type}
                        className="flex items-center gap-1 rounded-md bg-gray-800 px-2 py-1 text-xs text-gray-400"
                      >
                        <span>{AGENT_ICONS[type] ?? "🤖"}</span>
                        <span>
                          {count}x {type}
                        </span>
                      </span>
                    ))}
                  </div>

                  {/* Footer stats */}
                  <div className="flex items-center gap-3 text-xs text-gray-600">
                    <span>
                      {project.taskCount} task
                      {project.taskCount !== 1 ? "s" : ""}
                    </span>
                    <span>
                      {project.activeTaskCount} active
                    </span>
                    <span className="ml-auto">
                      {timeAgo(project._creationTime)}
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>

      <CreateProjectDialog
        isOpen={showCreate}
        onClose={() => setShowCreate(false)}
      />
    </div>
  );
}
