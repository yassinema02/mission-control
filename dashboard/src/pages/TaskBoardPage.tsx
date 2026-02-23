import { useQuery } from "convex/react";
import { useNavigate } from "react-router-dom";
import { api } from "../../../convex/_generated/api";
import { TASK_STATUS_ORDER, TASK_STATUS_LABELS, PRIORITY_COLORS } from "../lib/constants";
import { timeAgo } from "../lib/utils";
import { useProjectId } from "../hooks/useProjectId";
import CreateTaskDialog from "../components/CreateTaskDialog";

// --- Explicit class maps for column header accent colors ---

const COLUMN_HEADER_BG: Record<string, string> = {
  backlog: "bg-gray-500/20",
  todo: "bg-blue-500/20",
  in_progress: "bg-amber-500/20",
  in_review: "bg-purple-500/20",
  done: "bg-green-500/20",
  blocked: "bg-red-500/20",
};

const COLUMN_HEADER_TEXT: Record<string, string> = {
  backlog: "text-gray-400",
  todo: "text-blue-400",
  in_progress: "text-amber-400",
  in_review: "text-purple-400",
  done: "text-green-400",
  blocked: "text-red-400",
};

const COLUMN_COUNT_BG: Record<string, string> = {
  backlog: "bg-gray-700 text-gray-300",
  todo: "bg-blue-900 text-blue-300",
  in_progress: "bg-amber-900 text-amber-300",
  in_review: "bg-purple-900 text-purple-300",
  done: "bg-green-900 text-green-300",
  blocked: "bg-red-900 text-red-300",
};

const COLUMN_BORDER_TOP: Record<string, string> = {
  backlog: "border-t-gray-500",
  todo: "border-t-blue-500",
  in_progress: "border-t-amber-500",
  in_review: "border-t-purple-500",
  done: "border-t-green-500",
  blocked: "border-t-red-500",
};

// --- Task item interface matching the kanban board query return shape ---

interface KanbanTask {
  _id: string;
  _creationTime: number;
  title: string;
  description: string;
  status: string;
  priority: string;
  assigneeName: string | null;
  assigneeAgentName: string | null;
  tags?: string[];
  createdBy: string;
}

function StatItem({ label, value, color }: { label: string; value: string | number; color?: string }) {
  return (
    <div className="flex flex-col">
      <span className={`text-lg font-bold ${color ?? "text-gray-100"}`}>{value}</span>
      <span className="text-xs text-gray-500">{label}</span>
    </div>
  );
}

export default function TaskBoardPage() {
  const projectId = useProjectId();
  const board = useQuery(api.tasks.getKanbanBoard, { projectId });
  const navigate = useNavigate();

  return (
    <div className="flex h-full flex-col">
      {/* Header */}
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-100">Task Board</h1>
          <p className="mt-1 text-sm text-gray-500">
            Track and manage tasks across your agent workforce
          </p>
        </div>
        <CreateTaskDialog />
      </div>

      {/* Stats Header */}
      {board && (() => {
        const allTasks = Object.values(board).flat() as KanbanTask[];
        const total = allTasks.length;
        const inProgress = (board.in_progress as KanbanTask[]).length;
        const done = (board.done as KanbanTask[]).length;
        const completionPct = total > 0 ? Math.round((done / total) * 100) : 0;
        const oneWeekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
        const thisWeek = allTasks.filter((t) => t._creationTime >= oneWeekAgo).length;
        return (
          <div className="mb-4 flex items-center gap-8 rounded-lg bg-gray-900/50 px-5 py-3">
            <StatItem label="This Week" value={thisWeek} />
            <StatItem label="In Progress" value={inProgress} color="text-amber-400" />
            <StatItem label="Total" value={total} />
            <StatItem label="Completion" value={`${completionPct}%`} color="text-green-400" />
          </div>
        );
      })()}

      {/* Board */}
      {!board ? (
        <div className="flex flex-1 gap-4 overflow-x-auto pb-4">
          {TASK_STATUS_ORDER.map((status) => (
            <div
              key={status}
              className="min-w-[280px] flex-1 rounded-lg bg-gray-900/50 p-3"
            >
              <div className="mb-3 h-6 w-24 animate-pulse rounded bg-gray-800" />
              <div className="space-y-2">
                {[0, 1, 2].map((i) => (
                  <div
                    key={i}
                    className="h-20 animate-pulse rounded-lg bg-gray-800"
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="flex flex-1 gap-4 overflow-x-auto pb-4">
          {TASK_STATUS_ORDER.map((status) => {
            const tasks = (board[status] ?? []) as KanbanTask[];

            // Sort done column by creation time descending (most recent first)
            const sortedTasks =
              status === "done"
                ? [...tasks].sort(
                    (a, b) => b._creationTime - a._creationTime
                  )
                : tasks;

            return (
              <div
                key={status}
                className={`flex min-w-[280px] flex-1 flex-col rounded-lg border-t-2 bg-gray-900/50 p-3 ${COLUMN_BORDER_TOP[status] ?? "border-t-gray-500"}`}
              >
                {/* Column header */}
                <div className="mb-3 flex items-center gap-2">
                  <div
                    className={`rounded-md px-2.5 py-1 ${COLUMN_HEADER_BG[status] ?? ""}`}
                  >
                    <span
                      className={`text-xs font-semibold ${COLUMN_HEADER_TEXT[status] ?? "text-gray-400"}`}
                    >
                      {TASK_STATUS_LABELS[status] ?? status}
                    </span>
                  </div>
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-medium ${COLUMN_COUNT_BG[status] ?? "bg-gray-700 text-gray-300"}`}
                  >
                    {tasks.length}
                  </span>
                </div>

                {/* Task cards */}
                <div
                  className={`flex-1 space-y-2 overflow-y-auto ${status === "done" ? "max-h-[600px]" : ""}`}
                >
                  {sortedTasks.length === 0 ? (
                    <p className="py-8 text-center text-xs text-gray-600">
                      No tasks
                    </p>
                  ) : (
                    sortedTasks.map((task) => (
                      <div
                        key={task._id}
                        onClick={() =>
                          navigate(
                            `/projects/${projectId}/tasks/${task._id}`
                          )
                        }
                        className="cursor-pointer rounded-lg bg-gray-800 p-3 transition-colors hover:bg-gray-750"
                      >
                        {/* Title */}
                        <p className="text-sm font-medium leading-snug text-gray-200">
                          {task.title}
                        </p>

                        {/* Priority + Assignee row */}
                        <div className="mt-2 flex items-center gap-2">
                          <span
                            className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${PRIORITY_COLORS[task.priority] ?? "bg-gray-700 text-gray-300"}`}
                          >
                            {task.priority}
                          </span>
                          {task.assigneeName && (
                            <span className="truncate text-xs text-gray-500">
                              {task.assigneeName}
                            </span>
                          )}
                        </div>

                        {/* Tags */}
                        {task.tags && task.tags.length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-1">
                            {task.tags.map((tag) => (
                              <span
                                key={tag}
                                className="rounded bg-gray-700 px-1.5 py-0.5 text-xs text-gray-400"
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                        )}

                        {/* Created time */}
                        <p className="mt-2 text-[10px] text-gray-600">
                          {timeAgo(task._creationTime)}
                        </p>
                      </div>
                    ))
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
