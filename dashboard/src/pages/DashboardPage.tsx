import AgentStatusCards from "../components/AgentStatusCards";
import ActivityFeed from "../components/ActivityFeed";
import TaskBoardCompact from "../components/TaskBoardCompact";

export default function DashboardPage() {
  return (
    <div className="space-y-6">
      {/* Page header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-100">Dashboard</h1>
        <p className="mt-1 text-sm text-gray-500">
          Real-time overview of your AI team
        </p>
      </div>

      {/* Agent status cards */}
      <AgentStatusCards />

      {/* Bottom row: Activity + Tasks */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <div className="lg:col-span-3">
          <ActivityFeed />
        </div>
        <div className="lg:col-span-2">
          <TaskBoardCompact />
        </div>
      </div>
    </div>
  );
}
