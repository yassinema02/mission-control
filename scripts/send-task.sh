#!/bin/bash
# Quick way to send a task to the Orchestrator.
# Usage: ./scripts/send-task.sh "Research and implement a rate limiter"

if [ -z "$1" ]; then
  echo "Usage: $0 \"task description\""
  exit 1
fi

cd "$(dirname "$0")/../agents/orchestrator"
claude -p "New task from user: $1. Break this down and delegate to the appropriate agents (Researcher and/or Developer). Follow your Decision Protocol."
