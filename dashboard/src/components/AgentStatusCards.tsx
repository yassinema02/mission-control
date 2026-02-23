import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { AGENT_ICONS, AGENT_BORDER_COLORS, AGENT_DOT_COLORS } from "../lib/constants";
import { timeAgo } from "../lib/utils";
import { useProjectId } from "../hooks/useProjectId";

const statusLabels: Record<string, string> = {
  idle: "Idle",
  working: "Working",
  offline: "Offline",
  error: "Error",
};

const statusTextColors: Record<string, string> = {
  idle: "text-gray-400",
  working: "text-green-400",
  offline: "text-gray-600",
  error: "text-red-400",
};

export default function AgentStatusCards() {
  const projectId = useProjectId();
  const agents = useQuery(api.projectAgents.getByProject, { projectId });

  if (!agents) {
    return (
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="h-32 animate-pulse rounded-lg bg-gray-900"
          />
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {agents.map((agent) => {
        const border = AGENT_BORDER_COLORS[agent.agentType] ?? "border-l-gray-500";
        const dot = AGENT_DOT_COLORS[agent.agentType] ?? "bg-gray-500";
        const icon = AGENT_ICONS[agent.agentType] ?? "🤖";
        const isWorking = agent.status === "working";

        return (
          <div
            key={agent._id}
            className={`rounded-lg border-l-4 bg-gray-900 p-4 ${border}`}
          >
            {/* Header row */}
            <div className="mb-3 flex items-center gap-3">
              <span className="text-2xl">{icon}</span>
              <div className="min-w-0 flex-1">
                <h3 className="truncate text-sm font-semibold text-gray-100">
                  {agent.displayName}
                </h3>
                <p className="truncate text-xs text-gray-500">{agent.agentType}</p>
              </div>
            </div>

            {/* Status row */}
            <div className="mb-2 flex items-center gap-2">
              <span
                className={`inline-block h-2 w-2 rounded-full ${dot} ${
                  isWorking ? "animate-pulse" : ""
                }`}
              />
              <span
                className={`text-xs font-medium ${
                  statusTextColors[agent.status] ?? "text-gray-500"
                }`}
              >
                {statusLabels[agent.status] ?? agent.status}
              </span>
              <span className="ml-auto text-xs text-gray-600">
                {timeAgo(agent.lastHeartbeat)}
              </span>
            </div>

            {/* Last activity */}
            {agent.lastActivity && (
              <p className="truncate text-xs text-gray-500">
                {agent.lastActivity}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}
