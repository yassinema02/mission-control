#!/bin/bash
# dispatch.sh — called by launchd every minute.
# Determines which agents should be woken this minute (staggered)
# and runs heartbeat.sh for each.

set -uo pipefail

export PATH="/opt/homebrew/bin:/usr/local/bin:/Users/yassine/.local/bin:$PATH"
[ -f /opt/homebrew/bin/brew ] && eval "$(/opt/homebrew/bin/brew shellenv)" 2>/dev/null || true

ulimit -n 2147483646 2>/dev/null || ulimit -n 65536 2>/dev/null || true

PROJECT_ROOT="/Users/yassine/Documents/claudecode/mission-control"
DAEMON_DIR="${PROJECT_ROOT}/daemon"
DISPATCH_LOG="${DAEMON_DIR}/logs/dispatch.log"

mkdir -p "${DAEMON_DIR}/logs"

CURRENT_MINUTE=$(date +%-M)  # 0-59 without leading zero

cd "$PROJECT_ROOT"

# Get all active agents
AGENTS_JSON=$(npx convex run projectAgents:getAllActive '{}' 2>/dev/null || echo "[]")
if [ "$AGENTS_JSON" = "[]" ] || [ -z "$AGENTS_JSON" ]; then
  exit 0
fi

# Parse into lines: projectId|instanceName
AGENTS=$(echo "$AGENTS_JSON" | python3 -c "
import sys, json
agents = json.load(sys.stdin)
for a in agents:
    print(f\"{a['projectId']}|{a['instanceName']}\")
" 2>/dev/null || true)

# Each agent gets a slot: agent at index N fires at minutes N, N+15, N+30, N+45
INDEX=0
while IFS='|' read -r PROJECT_ID INSTANCE_NAME; do
  [ -z "$PROJECT_ID" ] && continue

  SLOT=$((INDEX % 15))
  if [ $((CURRENT_MINUTE % 15)) -eq $SLOT ]; then
    echo "[$(date '+%Y-%m-%d %H:%M:%S')] Dispatching ${INSTANCE_NAME}" >> "$DISPATCH_LOG"
    # Run heartbeat in background so we can dispatch multiple agents
    bash -c "cat ${DAEMON_DIR}/heartbeat.sh | bash -s -- ${PROJECT_ID} ${INSTANCE_NAME}" &
  fi

  INDEX=$((INDEX + 1))
done <<< "$AGENTS"

# Wait for all background heartbeats to finish
wait
