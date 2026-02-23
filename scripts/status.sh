#!/bin/bash
# Shows the current status of all agents and recent activity.

cd "$(dirname "$0")/.."

echo "=== Agent Status ==="
npx convex run agents:getAll

echo ""
echo "=== Recent Activity (last 10) ==="
npx convex run activities:getRecent '{"limit": 10}'

echo ""
echo "=== Task Board Summary ==="
npx convex run tasks:getKanbanBoard
