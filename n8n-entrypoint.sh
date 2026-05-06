#!/bin/sh
set -e

# Start n8n in the background
n8n start &
N8N_PID=$!

# Wait for n8n to be ready (poll the health endpoint)
echo "[n8n-entrypoint] Waiting for n8n to start..."
until wget -qO /dev/null http://localhost:5678/healthz 2>/dev/null; do
  sleep 3
done
echo "[n8n-entrypoint] n8n is ready."

# Import workflows if the /workflows directory exists with JSON files
if [ -d "/workflows" ] && ls /workflows/*.json > /dev/null 2>&1; then
  echo "[n8n-entrypoint] Importing workflows from /workflows..."
  n8n import:workflow --separate --input=/workflows \
    && echo "[n8n-entrypoint] Workflows imported successfully." \
    || echo "[n8n-entrypoint] Warning: workflow import failed (non-fatal)."
else
  echo "[n8n-entrypoint] No workflows found at /workflows, skipping import."
fi

# Hand off to n8n process — keeps container running
wait $N8N_PID
