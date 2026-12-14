#!/usr/bin/env bash
set -euo pipefail

# Runs only the browser inside the pinned Playwright Docker image (so screenshots are identical
# everywhere) while the test runner itself runs on the host and reaches the app on localhost.

ROOT_DIR="$(cd "$(dirname "$0")/../.." && pwd)"
PLAYWRIGHT_VERSION="$(node -p "require('$ROOT_DIR/node_modules/@playwright/test/package.json').version")"
IMAGE="mcr.microsoft.com/playwright:v${PLAYWRIGHT_VERSION}-noble"
CONFIG="e2e/playwright/visual-regression/playwright.config.ts"
PORT="${VR_SERVER_PORT:-3000}"
CONTAINER_NAME="aca-vr-browser-${PORT}"

cleanup() {
  docker rm -f "$CONTAINER_NAME" >/dev/null 2>&1 || true
}
trap cleanup EXIT
cleanup

docker run -d --rm --init --ipc=host \
  --name "$CONTAINER_NAME" \
  -p "127.0.0.1:${PORT}:${PORT}" \
  "$IMAGE" \
  npx -y "playwright@${PLAYWRIGHT_VERSION}" run-server --port "$PORT" --host 0.0.0.0 >/dev/null

printf "Waiting for the Playwright browser server on port %s..." "$PORT"
for _ in $(seq 1 60); do
  if curl -s -o /dev/null "http://127.0.0.1:${PORT}/"; then
    printf "\nBrowser server is ready.\n"
    break
  fi
  if ! docker ps -q -f "name=^${CONTAINER_NAME}$" | grep -q .; then
    printf "\nBrowser server container exited unexpectedly.\n" >&2
    exit 1
  fi
  printf "."
  sleep 1
done

cd "$ROOT_DIR"
test_status=0
VR_WS_ENDPOINT="ws://127.0.0.1:${PORT}/" PLAYWRIGHT_HEADLESS=true \
  npx playwright test --config="$CONFIG" "$@" || test_status=$?

exit $test_status
