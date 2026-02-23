import { useQuery } from "convex/react";
import { Link } from "react-router-dom";
import { api } from "../../../convex/_generated/api";
import { useProjectId } from "../hooks/useProjectId";

const priorityColors: Record<string, string> = {
  low: "bg-gray-600 text-gray-200",
  medium: "bg-blue-900 text-blue-200",
  high: "bg-orange-900 text-orange-200",
  critical: "bg-red-900 text-red-200",
};

interface TaskItem {
  _id: string;
  title: string;
  priority: string;
  assigneeName: string | null;
}

const COLUMNS = [
  { key: "todo", label: "To Do" },
  { key: "in_progress", label: "In Progress" },
  { key: "in_review", label: "In Review" },
] as const;

export default function TaskBoardCompact() {
  const projectId = useProjectId();
  const board = useQuery(api.tasks.getKanbanBoard, { projectId });

  return (
    <div className="rounded-lg bg-gray-900 p-4">
      {/* Header */}
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-gray-100">Tasks</h2>
        <Link
          to={`/projects/${projectId}/tasks`}
          className="text-xs text-gray-500 transition-colors hover:text-gray-300"
        >
          View All &rarr;
        </Link>
      </div>

      {!board ? (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="h-24 animate-pulse rounded bg-gray-800"
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-3">
          {COLUMNS.map(({ key, label }) => {
            const tasks = (board[key] ?? []) as TaskItem[];
            const displayed = tasks.slice(0, 3);

            return (
              <div key={key}>
                {/* Column header */}
                <div className="mb-2 flex items-center gap-1.5">
                  <h3 className="text-xs font-medium text-gray-400">
                    {label}
                  </h3>
                  <span className="rounded-full bg-gray-800 px-1.5 py-0.5 text-[10px] text-gray-500">
                    {tasks.length}
                  </span>
                </div>

                {/* Task cards */}
                <div className="space-y-1.5">
                  {displayed.length === 0 ? (
                    <p className="py-3 text-center text-[10px] text-gray-700">
                      None
                    </p>
                  ) : (
                    displayed.map((task) => {
                      const pColor =
                        priorityColors[task.priority] ??
                        "bg-gray-700 text-gray-300";

                      return (
                        <Link
                          key={task._id}
                          to={`/projects/${projectId}/tasks/${task._id}`}
                          className="block rounded-md bg-gray-800 px-3 py-2 transition-colors hover:bg-gray-700/70"
                        >
                          <p className="truncate text-sm leading-snug text-gray-200">
                            {task.title}
                          </p>
                          <div className="mt-1 flex items-center gap-1.5">
                            <span
                              className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${pColor}`}
                            >
                              {task.priority}
                            </span>
                            {task.assigneeName && (
                              <span className="truncate text-[10px] text-gray-500">
                                {task.assigneeName}
                              </span>
                            )}
                          </div>
                        </Link>
                      );
                    })
                  )}

                  {tasks.length > 3 && (
                    <p className="pt-0.5 text-center text-[10px] text-gray-600">
                      +{tasks.length - 3} more
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
