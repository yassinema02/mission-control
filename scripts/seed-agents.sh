#!/bin/bash
# Seeds the Convex database with the 3 agents.
# Run this AFTER `npx convex dev --once --configure=new` has been completed.

cd "$(dirname "$0")/.."

echo "Seeding agents..."

npx convex run agents:register '{"name": "orchestrator", "displayName": "Orchestrator", "role": "Central coordinator — delegates tasks, monitors progress, synthesizes results"}'
npx convex run agents:register '{"name": "researcher", "displayName": "Researcher", "role": "Knowledge specialist — gathers information, analyzes data, creates research documents"}'
npx convex run agents:register '{"name": "developer", "displayName": "Developer", "role": "Implementation specialist — writes code, builds features, runs tests"}'

echo ""
echo "Agents seeded. Verify:"
npx convex run agents:getAll
