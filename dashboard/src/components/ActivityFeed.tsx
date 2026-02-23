import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { AGENT_ICONS } from "../lib/constants";
import { timeAgo } from "../lib/utils";
import { useProjectId } from "../hooks/useProjectId";

const actionBadgeColors: Record<string, string> = {
  task_created: "bg-blue-900 text-blue-300",
  task_assigned: "bg-blue-900 text-blue-300",
  task_status_changed: "bg-amber-900 text-amber-300",
  task_delegated: "bg-blue-900 text-blue-300",
  message_sent: "bg-emerald-900 text-emerald-300",
  document_created: "bg-violet-900 text-violet-300",
  review_requested: "bg-orange-900 text-orange-300",
  project_created: "bg-green-900 text-green-300",
  system_alert: "bg-red-900 text-red-300",
};

const actionLabels: Record<string, string> = {
  task_created: "Task Created",
  task_assigned: "Assigned",
  task_status_changed: "Status Changed",
  task_delegated: "Delegated",
  message_sent: "Message",
  document_created: "Document",
  review_requested: "Review",
  project_created: "Project Created",
  system_alert: "Alert",
};

export default function ActivityFeed() {
  const projectId = useProjectId();
  const activities = useQuery(api.activities.getRecent, {
    projectId,
    limit: 30,
  });

  return (
    <div className="rounded-lg bg-gray-900 p-4">
      {/* Header */}
      <div className="mb-4 flex items-center gap-2">
        <h2 className="text-sm font-semibold text-gray-100">Activity Feed</h2>
        {activities && (
          <span className="rounded-full bg-gray-800 px-2 py-0.5 text-xs text-gray-400">
            {activities.length}
          </span>
        )}
      </div>

      {/* List */}
      {!activities ? (
        <div className="space-y-3">
          {[0, 1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-10 animate-pulse rounded bg-gray-800"
            />
          ))}
        </div>
      ) : activities.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 text-gray-600">
          <span className="mb-2 text-2xl">📭</span>
          <p className="text-sm">No activity yet</p>
        </div>
      ) : (
        <div className="max-h-96 space-y-1 overflow-y-auto pr-1">
          {activities.map((activity) => {
            const icon = AGENT_ICONS[activity.agentName] ?? "⚙️";
            const badgeColor =
              actionBadgeColors[activity.action] ?? "bg-gray-800 text-gray-400";
            const label = actionLabels[activity.action] ?? activity.action;

            return (
              <div
                key={activity._id}
                className="flex items-start gap-3 rounded-md px-2 py-2 transition-colors hover:bg-gray-800/50"
              >
                <span className="mt-0.5 text-base">{icon}</span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm leading-snug text-gray-300">
                    {activity.description}
                  </p>
                  <div className="mt-1 flex items-center gap-2">
                    <span
                      className={`inline-block rounded px-1.5 py-0.5 text-[10px] font-medium ${badgeColor}`}
                    >
                      {label}
                    </span>
                    <span className="text-[10px] text-gray-600">
                      {timeAgo(activity._creationTime)}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
