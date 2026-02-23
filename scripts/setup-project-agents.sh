#!/bin/bash
# Usage: setup-project-agents.sh <project_id>
# Creates agent instance directories and generates CLAUDE.md files from templates.

set -euo pipefail

export PATH="/opt/homebrew/bin:/usr/local/bin:/Users/yassine/.local/bin:$PATH"

PROJECT_ID="$1"
PROJECT_ROOT="/Users/yassine/Documents/claudecode/mission-control"
TEMPLATES_DIR="${PROJECT_ROOT}/agents/templates"

cd "$PROJECT_ROOT"

# Fetch project info
PROJECT_JSON=$(npx convex run projects:getById "{\"id\": \"${PROJECT_ID}\"}" 2>/dev/null)
PROJECT_TITLE=$(echo "$PROJECT_JSON" | python3 -c "import sys,json; print(json.load(sys.stdin)['title'])")

# Fetch project agents
AGENTS_JSON=$(npx convex run projectAgents:getByProject "{\"projectId\": \"${PROJECT_ID}\"}" 2>/dev/null)

# Parse agents into arrays
AGENT_COUNT=$(echo "$AGENTS_JSON" | python3 -c "import sys,json; print(len(json.load(sys.stdin)))")

echo "Setting up ${AGENT_COUNT} agents for project: ${PROJECT_TITLE} (${PROJECT_ID})"

# Build team roster
TEAM_ROSTER=""
ORCHESTRATOR_INSTANCE=""
for i in $(seq 0 $((AGENT_COUNT - 1))); do
  AGENT_TYPE=$(echo "$AGENTS_JSON" | python3 -c "import sys,json; print(json.load(sys.stdin)[$i]['agentType'])")
  INSTANCE_NAME=$(echo "$AGENTS_JSON" | python3 -c "import sys,json; print(json.load(sys.stdin)[$i]['instanceName'])")
  DISPLAY_NAME=$(echo "$AGENTS_JSON" | python3 -c "import sys,json; print(json.load(sys.stdin)[$i]['displayName'])")
  TEAM_ROSTER="${TEAM_ROSTER}- **${DISPLAY_NAME}** (\`${INSTANCE_NAME}\`): ${AGENT_TYPE}\n"
  if [ "$AGENT_TYPE" = "orchestrator" ]; then
    ORCHESTRATOR_INSTANCE="$INSTANCE_NAME"
  fi
done

# Create directories and CLAUDE.md for each agent
for i in $(seq 0 $((AGENT_COUNT - 1))); do
  AGENT_TYPE=$(echo "$AGENTS_JSON" | python3 -c "import sys,json; print(json.load(sys.stdin)[$i]['agentType'])")
  INSTANCE_NAME=$(echo "$AGENTS_JSON" | python3 -c "import sys,json; print(json.load(sys.stdin)[$i]['instanceName'])")
  DISPLAY_NAME=$(echo "$AGENTS_JSON" | python3 -c "import sys,json; print(json.load(sys.stdin)[$i]['displayName'])")
  INSTANCE_INDEX=$(echo "$AGENTS_JSON" | python3 -c "import sys,json; print(json.load(sys.stdin)[$i]['instanceIndex'])")

  # Directory name: agentType_instanceIndex
  DIR_NAME="${AGENT_TYPE}_${INSTANCE_INDEX}"
  AGENT_DIR="${PROJECT_ROOT}/agents/${PROJECT_ID}/${DIR_NAME}"

  mkdir -p "${AGENT_DIR}/workspace"

  # Build collaboration section for multi-instance types
  COLLABORATION_SECTION=""
  SAME_TYPE_COUNT=$(echo "$AGENTS_JSON" | python3 -c "
import sys,json
agents = json.load(sys.stdin)
count = sum(1 for a in agents if a['agentType'] == '${AGENT_TYPE}')
print(count)
")
  if [ "$SAME_TYPE_COUNT" -gt 1 ]; then
    PEER_LIST=$(echo "$AGENTS_JSON" | python3 -c "
import sys,json
agents = json.load(sys.stdin)
peers = [a['instanceName'] for a in agents if a['agentType'] == '${AGENT_TYPE}' and a['instanceName'] != '${INSTANCE_NAME}']
print(', '.join(peers))
")
    COLLABORATION_SECTION="
## Collaboration Protocol (Multiple ${AGENT_TYPE}s)
You are one of ${SAME_TYPE_COUNT} ${AGENT_TYPE} agents on this project.
Your peers: ${PEER_LIST}
- Coordinate with your peers via messages before starting work to avoid duplication
- When finishing a task, check if peers have related findings to incorporate
- Use document versioning to build on each other's work
- Send messages to peers to compare results and discuss findings"
  fi

  # Generate CLAUDE.md from template
  TEMPLATE="${TEMPLATES_DIR}/${AGENT_TYPE}.CLAUDE.md.template"
  if [ ! -f "$TEMPLATE" ]; then
    echo "WARNING: No template found for agent type: ${AGENT_TYPE}"
    continue
  fi

  sed \
    -e "s|{{INSTANCE_NAME}}|${INSTANCE_NAME}|g" \
    -e "s|{{DISPLAY_NAME}}|${DISPLAY_NAME}|g" \
    -e "s|{{PROJECT_ID}}|${PROJECT_ID}|g" \
    -e "s|{{PROJECT_TITLE}}|${PROJECT_TITLE}|g" \
    -e "s|{{AGENT_TYPE}}|${AGENT_TYPE}|g" \
    -e "s|{{INSTANCE_INDEX}}|${INSTANCE_INDEX}|g" \
    -e "s|{{AGENT_DIR}}|${AGENT_DIR}|g" \
    -e "s|{{ORCHESTRATOR_INSTANCE}}|${ORCHESTRATOR_INSTANCE}|g" \
    "$TEMPLATE" > "${AGENT_DIR}/CLAUDE.md.tmp"

  # Replace multi-line placeholders
  python3 -c "
import sys
content = open('${AGENT_DIR}/CLAUDE.md.tmp').read()
content = content.replace('{{TEAM_ROSTER}}', '''$(echo -e "$TEAM_ROSTER")''')
content = content.replace('{{COLLABORATION_SECTION}}', '''${COLLABORATION_SECTION}''')
open('${AGENT_DIR}/CLAUDE.md', 'w').write(content)
"
  rm -f "${AGENT_DIR}/CLAUDE.md.tmp"

  echo "  Created: ${AGENT_DIR}/CLAUDE.md (${DISPLAY_NAME})"
done

echo ""
echo "Agent setup complete. Run ./daemon/sync-crons.sh to update heartbeat schedule."
