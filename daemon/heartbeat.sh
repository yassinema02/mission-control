#!/bin/bash
# Usage: heartbeat.sh <project_id> <instance_name>
# Called by cron to wake a specific agent instance via Claude Code CLI

set -euo pipefail

# Cron runs with minimal PATH — add homebrew and local bin
export PATH="/opt/homebrew/bin:/usr/local/bin:/Users/yassine/.local/bin:$PATH"

# Load homebrew environment if present
[ -f /opt/homebrew/bin/brew ] && eval "$(/opt/homebrew/bin/brew shellenv)" 2>/dev/null || true

# Cron runs with very low file descriptor limit — Claude Code needs more
ulimit -n 2147483646 2>/dev/null || ulimit -n 65536 2>/dev/null || true

# Unset CLAUDECODE env var in case this is invoked from within a Claude session
unset CLAUDECODE

# Set Convex deployment so agents don't need to read .env.local
export CONVEX_DEPLOYMENT="dev:brainy-bass-862"
export CONVEX_URL="https://brainy-bass-862.convex.cloud"

PROJECT_ID="$1"
INSTANCE_NAME="$2"
PROJECT_ROOT="/Users/yassine/Documents/claudecode/mission-control"

# Derive agent type and index from instance name (format: projectId_type_index)
AGENT_TYPE_AND_INDEX="${INSTANCE_NAME#${PROJECT_ID}_}"
AGENT_DIR="${PROJECT_ROOT}/agents/${PROJECT_ID}/${AGENT_TYPE_AND_INDEX}"

LOG_DIR="${PROJECT_ROOT}/daemon/logs/${PROJECT_ID}"
LOG_FILE="${LOG_DIR}/${INSTANCE_NAME}-$(date +%Y%m%d).log"
TIMESTAMP=$(date +"%Y-%m-%d %H:%M:%S")

mkdir -p "$LOG_DIR"

echo "[$TIMESTAMP] Waking ${INSTANCE_NAME}..." >> "$LOG_FILE"

WAKE_PROMPT="You are waking up for your scheduled heartbeat check. Execute your Standard Wake-Up Procedure as defined in your CLAUDE.md. Be concise. If there is no work, just send heartbeat and confirm idle. IMPORTANT: Always cd to /Users/yassine/Documents/claudecode/mission-control before running any npx convex commands."

# Regenerate CLAUDE.md from Convex config docs (dynamic assembly)
cd "$PROJECT_ROOT"
ASSEMBLED=$(npx convex run agentConfigs:assembleClaudeMd "{\"instanceName\": \"${INSTANCE_NAME}\"}" 2>/dev/null || true)
if [ -n "$ASSEMBLED" ] && [ "$ASSEMBLED" != "null" ]; then
  echo "$ASSEMBLED" | python3 -c "import sys,json; print(json.load(sys.stdin))" > "${AGENT_DIR}/CLAUDE.md" 2>/dev/null \
    && echo "[$TIMESTAMP] Regenerated CLAUDE.md from config docs" >> "$LOG_FILE" \
    || echo "[$TIMESTAMP] Warning: Failed to parse assembled CLAUDE.md, using existing" >> "$LOG_FILE"
else
  echo "[$TIMESTAMP] No config docs found, using existing CLAUDE.md" >> "$LOG_FILE"
fi

# Run from agent dir (picks up CLAUDE.md), grant access to project root for Convex
cd "$AGENT_DIR"
claude -p "$WAKE_PROMPT" \
  --add-dir "$PROJECT_ROOT" \
  --permission-mode bypassPermissions \
  >> "$LOG_FILE" 2>&1

EXIT_CODE=$?
TIMESTAMP_END=$(date +"%Y-%m-%d %H:%M:%S")
echo "[$TIMESTAMP_END] ${INSTANCE_NAME} heartbeat completed (exit: $EXIT_CODE)" >> "$LOG_FILE"
echo "---" >> "$LOG_FILE"
