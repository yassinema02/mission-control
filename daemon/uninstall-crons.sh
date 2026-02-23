#!/bin/bash
# Removes all Mission Control heartbeat cron jobs.

MARKER="# MISSION-CONTROL-HEARTBEAT"
(crontab -l 2>/dev/null | grep -v "$MARKER" || true) | crontab -
echo "Heartbeat crons removed."
