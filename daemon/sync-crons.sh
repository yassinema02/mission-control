#!/bin/bash
# Synchronizes cron jobs with the current set of active project agents.
# Run this after creating/modifying a project.

set -euo pipefail

export PATH="/opt/homebrew/bin:/usr/local/bin:/Users/yassine/.local/bin:$PATH"

DAEMON_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_ROOT="$(dirname "$DAEMON_DIR")"
MARKER="# MISSION-CONTROL-HEARTBEAT"

cd "$PROJECT_ROOT"

# Get all active project agents
AGENTS_JSON=$(npx convex run projectAgents:getAllActive 2>/dev/null)

# Parse agents into project_id|instance_name pairs
AGENTS=$(echo "$AGENTS_JSON" | python3 -c "
import sys, json
agents = json.load(sys.stdin)
for a in agents:
    print(f\"{a['projectId']}|{a['instanceName']}\")
" 2>/dev/null || true)

# Generate staggered cron entries
# Each agent gets a unique minute offset within the 15-min cycle
CRON_ENTRIES=""
INDEX=0
while IFS='|' read -r PROJECT_ID INSTANCE_NAME; do
  [ -z "$PROJECT_ID" ] && continue
  MINUTE_OFFSET=$((INDEX % 15))
  MINUTES="${MINUTE_OFFSET},$((MINUTE_OFFSET + 15)),$((MINUTE_OFFSET + 30)),$((MINUTE_OFFSET + 45))"
  CRON_ENTRIES="${CRON_ENTRIES}${MINUTES} * * * * /bin/bash -c 'cat ${DAEMON_DIR}/heartbeat.sh | /bin/bash -s -- ${PROJECT_ID} ${INSTANCE_NAME}' ${MARKER}
"
  INDEX=$((INDEX + 1))
done <<< "$AGENTS"

# Replace cron entries (preserve non-mission-control entries)
(
  crontab -l 2>/dev/null | grep -v "$MARKER" || true
  echo "$CRON_ENTRIES"
) | crontab -

echo "Crons synchronized for ${INDEX} agent instance(s)."
echo ""
echo "Verify with: crontab -l"
