#!/bin/bash
# Installs heartbeat cron jobs. Preserves existing crontab entries.

DAEMON_DIR="$(cd "$(dirname "$0")" && pwd)"
MARKER="# MISSION-CONTROL-HEARTBEAT"

# Remove existing mission-control entries, then add new ones
(
  crontab -l 2>/dev/null | grep -v "$MARKER" || true
  echo "0,15,30,45 * * * * ${DAEMON_DIR}/wake-orchestrator.sh ${MARKER}"
  echo "5,20,35,50 * * * * ${DAEMON_DIR}/wake-researcher.sh ${MARKER}"
  echo "10,25,40,55 * * * * ${DAEMON_DIR}/wake-developer.sh ${MARKER}"
) | crontab -

echo "Heartbeat crons installed. Verify with: crontab -l"
echo ""
echo "Schedule:"
echo "  Orchestrator: :00, :15, :30, :45"
echo "  Researcher:   :05, :20, :35, :50"
echo "  Developer:    :10, :25, :40, :55"
