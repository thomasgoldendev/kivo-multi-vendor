#!/bin/sh
# Replace the build-time placeholder with the runtime VITE_API_URL value
find /usr/share/nginx/html/assets -name '*.js' -exec \
  sed -i "s|__VITE_API_URL_PLACEHOLDER__|${VITE_API_URL}|g" {} +

exec "$@"
