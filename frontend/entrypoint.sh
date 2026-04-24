#!/bin/sh
set -e

# Replace the build-time placeholder with the runtime VITE_API_URL env var
PLACEHOLDER="__VITE_API_URL_PLACEHOLDER__"
TARGET="${VITE_API_URL:-http://localhost:3000}"

find /usr/share/nginx/html -name "*.js" -exec sed -i "s|${PLACEHOLDER}|${TARGET}|g" {} +

exec "$@"
