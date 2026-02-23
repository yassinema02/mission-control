import { useState } from "react";
import { useParams, Link } from "react-router-dom";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";
import {
  TASK_STATUS_LABELS,
  PRIORITY_COLORS,
  AGENT_ICONS,
} from "../lib/constants";
import { timeAgo } from "../lib/utils";
import { useProjectId } from "../hooks/useProjectId";

// --- Explicit Tailwind class maps for dynamic colors ---

const STATUS_BADGE_COLORS: Record<string, string> = {
  backlog: "bg-gray-500/20 text-gray-400",
  todo: "bg-blue-500/20 text-blue-400",
  in_progress: "bg-amber-500/20 text-amber-400",
  in_review: "bg-purple-500/20 text-purple-400",
  done: "bg-green-500/20 text-green-400",
  blocked: "bg-red-500/20 text-red-400",
};

const MESSAGE_TYPE_COLORS: Record<string, string> = {
  directive: "bg-blue-900 text-blue-300",
  report: "bg-green-900 text-green-300",
  question: "bg-amber-900 text-amber-300",
  comment: "bg-gray-700 text-gray-300",
  system: "bg-gray-700 text-gray-400",
  user: "bg-indigo-900 text-indigo-300",
};

const DOC_TYPE_COLORS: Record<string, string> = {
  research: "bg-blue-900 text-blue-300",
  code: "bg-violet-900 text-violet-300",
  plan: "bg-amber-900 text-amber-300",
  report: "bg-green-900 text-green-300",
  note: "bg-gray-700 text-gray-300",
  specification: "bg-cyan-900 text-cyan-300",
};

// --- Loading skeleton ---

function Skeleton() {
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      {/* Left column skeleton */}
      <div className="space-y-4 lg:col-span-2">
        <div className="h-5 w-32 animate-pulse rounded bg-gray-800" />
        <div className="h-8 w-3/4 animate-pulse rounded bg-gray-800" />
        <div className="flex gap-2">
          <div className="h-6 w-20 animate-pulse rounded bg-gray-800" />
          <div className="h-6 w-16 animate-pulse rounded bg-gray-800" />
        </div>
        <div className="space-y-2">
          <div className="h-4 w-full animate-pulse rounded bg-gray-800" />
          <div className="h-4 w-5/6 animate-pulse rounded bg-gray-800" />
          <div className="h-4 w-2/3 animate-pulse rounded bg-gray-800" />
        </div>
        <div className="mt-6 space-y-3">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="h-16 animate-pulse rounded-lg bg-gray-800"
            />
          ))}
        </div>
      </div>
      {/* Right column skeleton */}
      <div className="space-y-4">
        <div className="h-48 animate-pulse rounded-lg bg-gray-800" />
        <div className="h-32 animate-pulse rounded-lg bg-gray-800" />
      </div>
    </div>
  );
}

// --- Main component ---

export default function TaskDetailPage() {
  const projectId = useProjectId();
  const { id } = useParams<{ id: string }>();
  const [commentText, setCommentText] = useState("");
  const [expandedDocs, setExpandedDocs] = useState<Set<string>>(new Set());

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const taskId = id as any;

  const task = useQuery(api.tasks.getById, id ? { id: taskId } : "skip");
  const messages = useQuery(
    api.messages.getForTask,
    id ? { taskId } : "skip"
  );
  const documents = useQuery(
    api.documents.getForTask,
    id ? { taskId } : "skip"
  );
  const subTasks = useQuery(
    api.tasks.getSubTasks,
    id ? { parentTaskId: taskId } : "skip"
  );

  const sendMessage = useMutation(api.messages.send);

  // --- Handlers ---

  const handleSendComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim() || !id) return;
    await sendMessage({
      projectId,
      fromAgent: "user",
      toAgent: "all",
      content: commentText.trim(),
      messageType: "comment",
      taskId: taskId,
    });
    setCommentText("");
  };

  const toggleDoc = (docId: string) => {
    setExpandedDocs((prev) => {
      const next = new Set(prev);
      if (next.has(docId)) {
        next.delete(docId);
      } else {
        next.add(docId);
      }
      return next;
    });
  };

  // --- Loading state ---

  if (task === undefined) {
    return <Skeleton />;
  }

  // --- Not found state ---

  if (task === null) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <div className="rounded-lg bg-gray-900 p-8 text-center">
          <p className="text-lg font-semibold text-gray-200">Task not found</p>
          <p className="mt-2 text-sm text-gray-500">
            The task you are looking for does not exist or has been deleted.
          </p>
          <Link
            to={`/projects/${projectId}/tasks`}
            className="mt-4 inline-block rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            Back to Tasks
          </Link>
        </div>
      </div>
    );
  }

  // --- Sort messages chronologically (oldest first) ---

  const sortedMessages = messages
    ? [...messages].sort((a, b) => a._creationTime - b._creationTime)
    : [];

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      {/* ===== Left column ===== */}
      <div className="space-y-6 lg:col-span-2">
        {/* Back button */}
        <Link
          to={`/projects/${projectId}/tasks`}
          className="inline-flex items-center gap-1 text-sm text-gray-400 transition-colors hover:text-gray-200"
        >
          &larr; Back to Tasks
        </Link>

        {/* Title */}
        <h1 className="text-2xl font-bold text-gray-100">{task.title}</h1>

        {/* Status + Priority badges */}
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold ${
              STATUS_BADGE_COLORS[task.status] ?? "bg-gray-700 text-gray-300"
            }`}
          >
            {TASK_STATUS_LABELS[task.status] ?? task.status}
          </span>
          <span
            className={`rounded px-2 py-0.5 text-xs font-medium ${
              PRIORITY_COLORS[task.priority] ?? "bg-gray-700 text-gray-300"
            }`}
          >
            {task.priority}
          </span>
        </div>

        {/* Description */}
        {task.description && (
          <div className="rounded-lg bg-gray-900 p-4">
            <h2 className="mb-2 text-sm font-semibold text-gray-400">
              Description
            </h2>
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-gray-300">
              {task.description}
            </p>
          </div>
        )}

        {/* Tags */}
        {task.tags && task.tags.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {task.tags.map((tag) => (
              <span
                key={tag}
                className="rounded-full bg-gray-800 px-3 py-1 text-xs text-gray-400"
              >
                {tag}
              </span>
            ))}
          </div>
        )}

        {/* Result section */}
        {task.result && (
          <div className="rounded-lg border border-green-800/50 bg-green-950/30 p-4">
            <h2 className="mb-2 text-sm font-semibold text-green-400">
              Result
            </h2>
            <p className="whitespace-pre-wrap text-sm text-green-200">
              {task.result}
            </p>
          </div>
        )}

        {/* Blocked reason */}
        {task.blockedReason && (
          <div className="rounded-lg border border-red-800/50 bg-red-950/30 p-4">
            <h2 className="mb-2 text-sm font-semibold text-red-400">
              Blocked Reason
            </h2>
            <p className="whitespace-pre-wrap text-sm text-red-200">
              {task.blockedReason}
            </p>
          </div>
        )}

        {/* Sub-tasks */}
        {subTasks && subTasks.length > 0 && (
          <div className="rounded-lg bg-gray-900 p-4">
            <h2 className="mb-3 text-sm font-semibold text-gray-400">
              Sub-tasks ({subTasks.length})
            </h2>
            <div className="space-y-2">
              {subTasks.map((sub) => (
                <Link
                  key={sub._id}
                  to={`/projects/${projectId}/tasks/${sub._id}`}
                  className="flex items-center justify-between rounded-md bg-gray-800 px-3 py-2 transition-colors hover:bg-gray-750"
                >
                  <span className="text-sm text-gray-200">{sub.title}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      STATUS_BADGE_COLORS[sub.status] ??
                      "bg-gray-700 text-gray-300"
                    }`}
                  >
                    {TASK_STATUS_LABELS[sub.status] ?? sub.status}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* Comment thread */}
        <div className="rounded-lg bg-gray-900 p-4">
          <h2 className="mb-4 text-sm font-semibold text-gray-400">
            Comments ({sortedMessages.length})
          </h2>

          {/* Messages list */}
          {sortedMessages.length === 0 ? (
            <p className="py-4 text-center text-sm text-gray-600">
              No comments yet. Start the conversation below.
            </p>
          ) : (
            <div className="mb-4 space-y-3">
              {sortedMessages.map((msg) => (
                <div
                  key={msg._id}
                  className="rounded-lg bg-gray-800 p-3"
                >
                  {/* Header: agent + type + timestamp */}
                  <div className="mb-1 flex items-center gap-2">
                    <span className="text-sm">
                      {AGENT_ICONS[msg.fromAgent] ?? "👤"}
                    </span>
                    <span className="text-xs font-medium text-gray-300">
                      {msg.fromAgent}
                    </span>
                    <span
                      className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${
                        MESSAGE_TYPE_COLORS[msg.messageType] ??
                        "bg-gray-700 text-gray-300"
                      }`}
                    >
                      {msg.messageType}
                    </span>
                    <span className="ml-auto text-[10px] text-gray-600">
                      {timeAgo(msg._creationTime)}
                    </span>
                  </div>
                  {/* Content */}
                  <p className="whitespace-pre-wrap text-sm leading-relaxed text-gray-300">
                    {msg.content}
                  </p>
                </div>
              ))}
            </div>
          )}

          {/* Comment input form */}
          <form onSubmit={handleSendComment} className="space-y-2">
            <textarea
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder="Write a comment..."
              rows={3}
              className="w-full resize-none rounded-md border border-gray-700 bg-gray-800 px-3 py-2 text-sm text-gray-200 placeholder-gray-500 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={!commentText.trim()}
                className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Send Comment
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* ===== Right column (sidebar) ===== */}
      <div className="space-y-4">
        {/* Details panel */}
        <div className="rounded-lg bg-gray-900 p-4">
          <h2 className="mb-3 text-sm font-semibold text-gray-400">Details</h2>
          <dl className="space-y-3">
            {/* Status */}
            <div className="flex items-center justify-between">
              <dt className="text-xs text-gray-500">Status</dt>
              <dd>
                <span
                  className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                    STATUS_BADGE_COLORS[task.status] ??
                    "bg-gray-700 text-gray-300"
                  }`}
                >
                  {TASK_STATUS_LABELS[task.status] ?? task.status}
                </span>
              </dd>
            </div>

            {/* Priority */}
            <div className="flex items-center justify-between">
              <dt className="text-xs text-gray-500">Priority</dt>
              <dd>
                <span
                  className={`rounded px-2 py-0.5 text-xs font-medium ${
                    PRIORITY_COLORS[task.priority] ??
                    "bg-gray-700 text-gray-300"
                  }`}
                >
                  {task.priority}
                </span>
              </dd>
            </div>

            {/* Assignee */}
            <div className="flex items-center justify-between">
              <dt className="text-xs text-gray-500">Assignee</dt>
              <dd className="text-xs text-gray-300">
                {task.assigneeAgentId ? (
                  <AssigneeName agentId={task.assigneeAgentId} />
                ) : (
                  <span className="text-gray-600">Unassigned</span>
                )}
              </dd>
            </div>

            {/* Created by */}
            <div className="flex items-center justify-between">
              <dt className="text-xs text-gray-500">Created by</dt>
              <dd className="text-xs text-gray-300">{task.createdBy}</dd>
            </div>

            {/* Created */}
            <div className="flex items-center justify-between">
              <dt className="text-xs text-gray-500">Created</dt>
              <dd className="text-xs text-gray-300">
                {timeAgo(task._creationTime)}
              </dd>
            </div>

            {/* Started */}
            {task.startedAt && (
              <div className="flex items-center justify-between">
                <dt className="text-xs text-gray-500">Started</dt>
                <dd className="text-xs text-gray-300">
                  {timeAgo(task.startedAt)}
                </dd>
              </div>
            )}

            {/* Completed */}
            {task.completedAt && (
              <div className="flex items-center justify-between">
                <dt className="text-xs text-gray-500">Completed</dt>
                <dd className="text-xs text-gray-300">
                  {timeAgo(task.completedAt)}
                </dd>
              </div>
            )}
          </dl>
        </div>

        {/* Documents panel */}
        <div className="rounded-lg bg-gray-900 p-4">
          <h2 className="mb-3 text-sm font-semibold text-gray-400">
            Documents
          </h2>
          {!documents || documents.length === 0 ? (
            <p className="py-2 text-center text-xs text-gray-600">
              No documents yet
            </p>
          ) : (
            <div className="space-y-2">
              {documents.map((doc) => (
                <div key={doc._id} className="rounded-md bg-gray-800">
                  <button
                    onClick={() => toggleDoc(doc._id)}
                    className="flex w-full items-center justify-between px-3 py-2 text-left"
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-gray-200">
                        {doc.title}
                      </span>
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${
                          DOC_TYPE_COLORS[doc.documentType] ??
                          "bg-gray-700 text-gray-300"
                        }`}
                      >
                        {doc.documentType}
                      </span>
                    </div>
                    <span className="text-xs text-gray-500">
                      {expandedDocs.has(doc._id) ? "▾" : "▸"}
                    </span>
                  </button>
                  {expandedDocs.has(doc._id) && (
                    <div className="border-t border-gray-700 px-3 py-2">
                      <pre className="max-h-64 overflow-auto whitespace-pre-wrap text-xs leading-relaxed text-gray-400">
                        {doc.content}
                      </pre>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// --- Helper component to resolve agent name from ID ---

function AssigneeName({ agentId }: { agentId: string }) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const agent = useQuery(api.projectAgents.getById, { id: agentId as any });

  if (agent === undefined) {
    return <span className="animate-pulse text-gray-600">Loading...</span>;
  }
  if (agent === null) {
    return <span className="text-gray-600">Unknown</span>;
  }

  return (
    <span className="flex items-center gap-1">
      <span>{AGENT_ICONS[agent.agentType] ?? "👤"}</span>
      <span>{agent.displayName}</span>
    </span>
  );
}
