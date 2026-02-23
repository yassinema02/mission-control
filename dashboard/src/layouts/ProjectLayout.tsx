import { Routes, Route, NavLink, Link } from "react-router-dom";
import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { useProjectId } from "../hooks/useProjectId";
import { AGENT_ICONS } from "../lib/constants";

import DashboardPage from "../pages/DashboardPage";
import TaskBoardPage from "../pages/TaskBoardPage";
import TaskDetailPage from "../pages/TaskDetailPage";
import DocumentsPage from "../pages/DocumentsPage";
import TeamPage from "../pages/TeamPage";
import MemoryPage from "../pages/MemoryPage";
import CalendarPage from "../pages/CalendarPage";
import ConfigPage from "../pages/ConfigPage";

const DOT_COLORS: Record<string, string> = {
  orchestrator: "bg-blue-500",
  researcher: "bg-emerald-500",
  developer: "bg-violet-500",
};

const STATUS_TEXT_COLORS: Record<string, string> = {
  idle: "text-gray-400",
  working: "text-green-400",
  offline: "text-gray-600",
  error: "text-red-400",
};

export default function ProjectLayout() {
  const projectId = useProjectId();
  const project = useQuery(api.projects.getById, { id: projectId });
  const agents = useQuery(api.projectAgents.getByProject, { projectId });

  const NAV_ITEMS = [
    { to: `/projects/${projectId}`, label: "Dashboard", icon: "📊", end: true },
    { to: `/projects/${projectId}/tasks`, label: "Tasks", icon: "📋", end: false },
    { to: `/projects/${projectId}/calendar`, label: "Calendar", icon: "📅", end: false },
    { to: `/projects/${projectId}/memory`, label: "Memory", icon: "🧠", end: false },
    { to: `/projects/${projectId}/documents`, label: "Documents", icon: "📄", end: false },
    { to: `/projects/${projectId}/team`, label: "Team", icon: "👥", end: false },
    { to: `/projects/${projectId}/config`, label: "Config", icon: "⚙️", end: false },
  ];

  return (
    <div className="flex h-screen w-screen overflow-hidden">
      {/* Sidebar */}
      <aside className="flex w-64 flex-col bg-gray-900 text-gray-100">
        {/* Back to projects */}
        <div className="border-b border-gray-800 px-5 py-3">
          <Link
            to="/projects"
            className="flex items-center gap-1.5 text-xs text-gray-500 transition-colors hover:text-gray-300"
          >
            &larr; All Projects
          </Link>
        </div>

        {/* Project title */}
        <div className="flex items-center gap-2 px-5 py-4">
          <span className="text-xl">📡</span>
          <div className="min-w-0">
            <h1 className="truncate text-sm font-semibold tracking-tight">
              {project?.title ?? "Loading..."}
            </h1>
            {project && (
              <p className="truncate text-xs text-gray-500">
                {project.description}
              </p>
            )}
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-1 px-3">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex items-center rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                  isActive
                    ? "border-l-2 border-blue-500 bg-gray-800 text-white"
                    : "text-gray-400 hover:bg-gray-800 hover:text-gray-200"
                }`
              }
            >
              <span className="text-base">{item.icon}</span>
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* Agent status */}
        <div className="border-t border-gray-800 px-4 py-4">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-500">
            Agents
          </p>
          <div className="space-y-2">
            {agents?.map((agent) => (
              <div key={agent._id} className="flex items-center gap-2">
                <span
                  className={`inline-block h-2 w-2 rounded-full ${
                    DOT_COLORS[agent.agentType] ?? "bg-gray-500"
                  } ${agent.status === "working" ? "animate-pulse" : ""}`}
                />
                <span className="text-xs text-gray-300">
                  {AGENT_ICONS[agent.agentType] ?? "🤖"} {agent.displayName}
                </span>
                <span
                  className={`ml-auto text-xs ${
                    STATUS_TEXT_COLORS[agent.status] ?? "text-gray-500"
                  }`}
                >
                  {agent.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-auto bg-gray-950 p-6 text-gray-100">
        <Routes>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/tasks" element={<TaskBoardPage />} />
          <Route path="/tasks/:id" element={<TaskDetailPage />} />
          <Route path="/calendar" element={<CalendarPage />} />
          <Route path="/memory" element={<MemoryPage />} />
          <Route path="/documents" element={<DocumentsPage />} />
          <Route path="/team" element={<TeamPage />} />
          <Route path="/config" element={<ConfigPage />} />
        </Routes>
      </main>
    </div>
  );
}
