import { useQuery } from "convex/react";
import { Link } from "react-router-dom";
import { api } from "../../../convex/_generated/api";
import { useProjectId } from "../hooks/useProjectId";
import { PRIORITY_COLORS, TASK_STATUS_LABELS, AGENT_ICONS } from "../lib/constants";
import { timeAgo } from "../lib/utils";

const STATUS_DOT: Record<string, string> = {
  backlog: "bg-gray-500",
  todo: "bg-blue-500",
  in_progress: "bg-amber-500",
  in_review: "bg-purple-500",
  done: "bg-green-500",
  blocked: "bg-red-500",
};

const STATUS_BG: Record<string, string> = {
  backlog: "bg-gray-500/10 border-gray-700",
  todo: "bg-blue-500/10 border-blue-800",
  in_progress: "bg-amber-500/10 border-amber-800",
  in_review: "bg-purple-500/10 border-purple-800",
  done: "bg-green-500/10 border-green-800",
  blocked: "bg-red-500/10 border-red-800",
};

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

interface CalendarTask {
  _id: string;
  _creationTime: number;
  title: string;
  status: string;
  priority: string;
  startedAt?: number;
  completedAt?: number;
}

function getWeekDates(): Date[] {
  const now = new Date();
  const dayOfWeek = now.getDay();
  const sunday = new Date(now);
  sunday.setDate(now.getDate() - dayOfWeek);
  sunday.setHours(0, 0, 0, 0);
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(sunday);
    d.setDate(sunday.getDate() + i);
    return d;
  });
}

function isSameDay(ts: number, date: Date): boolean {
  const d = new Date(ts);
  return (
    d.getFullYear() === date.getFullYear() &&
    d.getMonth() === date.getMonth() &&
    d.getDate() === date.getDate()
  );
}

export default function CalendarPage() {
  const projectId = useProjectId();
  const tasks = useQuery(api.tasks.getAll, { projectId }) as CalendarTask[] | undefined;
  const agents = useQuery(api.projectAgents.getByProject, { projectId });

  const weekDates = getWeekDates();
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const workingAgents = agents?.filter((a) => a.status === "working") ?? [];
  const nextUp = tasks
    ?.filter((t) => t.status === "backlog" || t.status === "todo")
    .slice(0, 8);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-100">Scheduled Tasks</h1>
          <p className="mt-1 text-sm text-gray-500">
            Weekly calendar view of agent activity
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-gray-500">
          <span>Week</span>
          <span className="rounded bg-gray-800 px-2 py-1 font-medium text-gray-300">
            {weekDates[0].toLocaleDateString("en-US", { month: "short", day: "numeric" })}
            {" — "}
            {weekDates[6].toLocaleDateString("en-US", { month: "short", day: "numeric" })}
          </span>
        </div>
      </div>

      {/* Always Running */}
      <div className="rounded-lg bg-gray-900 p-4">
        <div className="mb-3 flex items-center gap-2">
          <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-green-500" />
          <h2 className="text-sm font-semibold text-gray-300">Always Running</h2>
          <span className="rounded bg-gray-800 px-1.5 py-0.5 text-[10px] text-gray-500">
            Heartbeat check &middot; Every 15 min
          </span>
        </div>
        {agents === undefined ? (
          <div className="h-6 w-48 animate-pulse rounded bg-gray-800" />
        ) : workingAgents.length === 0 ? (
          <p className="text-xs text-gray-600">No agents currently active</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {workingAgents.map((agent) => (
              <span
                key={agent._id}
                className="flex items-center gap-1.5 rounded-full bg-green-950/30 px-3 py-1 text-xs text-green-400"
              >
                <span className="inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-green-400" />
                {AGENT_ICONS[agent.agentType] ?? "🤖"} {agent.displayName}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Weekly Calendar Grid */}
      {!tasks ? (
        <div className="grid grid-cols-7 gap-2">
          {Array.from({ length: 7 }).map((_, i) => (
            <div key={i} className="h-40 animate-pulse rounded-lg bg-gray-900" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-7 gap-2">
          {weekDates.map((date, i) => {
            const isToday = date.getTime() === today.getTime();
            const dayTasks = tasks.filter((t) => {
              const ts = t.startedAt ?? t._creationTime;
              return isSameDay(ts, date);
            });

            return (
              <div
                key={i}
                className={`min-h-[160px] rounded-lg border p-2 ${
                  isToday
                    ? "border-blue-500/50 bg-blue-500/5"
                    : "border-gray-800 bg-gray-950/50"
                }`}
              >
                {/* Day header */}
                <div className="mb-2 flex items-center justify-between">
                  <span
                    className={`text-xs font-medium ${isToday ? "text-blue-400" : "text-gray-500"}`}
                  >
                    {DAY_NAMES[i]}
                  </span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
                      isToday ? "bg-blue-500 text-white" : "text-gray-500"
                    }`}
                  >
                    {date.getDate()}
                  </span>
                </div>

                {/* Tasks */}
                <div className="space-y-1">
                  {dayTasks.slice(0, 4).map((task) => (
                    <Link
                      key={task._id}
                      to={`/projects/${projectId}/tasks/${task._id}`}
                      className={`block rounded border px-1.5 py-1 text-[10px] leading-tight transition-colors hover:brightness-125 ${
                        STATUS_BG[task.status] ?? "bg-gray-800 border-gray-700"
                      }`}
                    >
                      <div className="flex items-center gap-1">
                        <span
                          className={`inline-block h-1.5 w-1.5 flex-shrink-0 rounded-full ${
                            STATUS_DOT[task.status] ?? "bg-gray-500"
                          }`}
                        />
                        <span className="truncate text-gray-300">{task.title}</span>
                      </div>
                    </Link>
                  ))}
                  {dayTasks.length > 4 && (
                    <p className="text-center text-[10px] text-gray-600">
                      +{dayTasks.length - 4} more
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Next Up */}
      <div className="rounded-lg bg-gray-900 p-4">
        <h2 className="mb-3 text-sm font-semibold text-gray-400">Next Up</h2>
        {!nextUp || nextUp.length === 0 ? (
          <p className="py-2 text-center text-xs text-gray-600">No pending tasks</p>
        ) : (
          <div className="space-y-2">
            {nextUp.map((task) => (
              <Link
                key={task._id}
                to={`/projects/${projectId}/tasks/${task._id}`}
                className="flex items-center gap-3 rounded-md bg-gray-800 px-3 py-2 transition-colors hover:bg-gray-700"
              >
                <span
                  className={`inline-block h-2 w-2 flex-shrink-0 rounded-full ${
                    STATUS_DOT[task.status] ?? "bg-gray-500"
                  }`}
                />
                <span className="flex-1 truncate text-sm text-gray-200">{task.title}</span>
                <span
                  className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${
                    PRIORITY_COLORS[task.priority] ?? "bg-gray-700 text-gray-300"
                  }`}
                >
                  {task.priority}
                </span>
                <span className="text-[10px] text-gray-500">
                  {TASK_STATUS_LABELS[task.status] ?? task.status}
                </span>
                <span className="text-[10px] text-gray-600">{timeAgo(task._creationTime)}</span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
