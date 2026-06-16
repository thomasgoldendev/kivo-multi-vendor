#!/bin/sh
set -e

# Replace build-time placeholders with runtime VITE_* env vars. VITE vars are
# baked into the JS bundle at build time, so we bake placeholders and swap them
# for the real values here, before nginx starts.
replace() {
  find /usr/share/nginx/html -name "*.js" -exec sed -i "s|$1|$2|g" {} +
}

replace "__VITE_API_URL_PLACEHOLDER__" "${VITE_API_URL:-http://localhost:3000}"
replace "__VITE_STRIPE_PUBLISHABLE_KEY_PLACEHOLDER__" "${VITE_STRIPE_PUBLISHABLE_KEY:-}"

exec "$@"
