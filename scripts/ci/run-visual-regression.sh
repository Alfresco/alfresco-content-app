#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/../.." && pwd)"
PLAYWRIGHT_VERSION="$(node -p "require('$ROOT_DIR/node_modules/@playwright/test/package.json').version")"
IMAGE="mcr.microsoft.com/playwright:v${PLAYWRIGHT_VERSION}-noble"
PNPM_VERSION="$(node -p "require('$ROOT_DIR/package.json').packageManager.split('@')[1].split('+')[0]")"
CONFIG="e2e/playwright/visual-regression/playwright.config.ts"
DOCKER_ENV_FILE="$(mktemp)"
trap 'rm -f "$DOCKER_ENV_FILE"' EXIT
PASSTHROUGH_VARS=(BASE_URL PLAYWRIGHT_E2E_HOST ADMIN_EMAIL ADMIN_PASSWORD HR_USER HR_USER_PASSWORD GH_BUILD_NUMBER
  REPORT_PORTAL_URL REPORT_PORTAL_TOKEN GITHUB_JOB GITHUB_EVENT_NAME GITHUB_REPOSITORY GITHUB_WORKFLOW
  GITHUB_RUN_ID GITHUB_SERVER_URL NODE_OPTIONS)

if [[ -f "$ROOT_DIR/.env" ]]; then
  sed -E -e '/^[[:space:]]*(#|$)/d' -e "s/^([A-Z0-9_]+)=\"(.*)\"[[:space:]]*$/\1=\2/" -e "s/^([A-Z0-9_]+)='(.*)'[[:space:]]*$/\1=\2/" "$ROOT_DIR/.env" > "$DOCKER_ENV_FILE"
fi
for name in "${PASSTHROUGH_VARS[@]}"; do
  if [[ -n "${!name:-}" ]]; then
    echo "${name}=${!name}" >> "$DOCKER_ENV_FILE"
  fi
done

if [[ -z "${CI:-}" ]]; then
  sed -i.bak -E 's#(https?://)(localhost|127\.0\.0\.1)#\1host.docker.internal#g' "$DOCKER_ENV_FILE" && rm -f "$DOCKER_ENV_FILE.bak"
  NETWORK_ARGS=(--add-host=host.docker.internal:host-gateway)
else
  NETWORK_ARGS=(--network=host)
fi

docker_status=0
docker run --rm --ipc=host \
  "${NETWORK_ARGS[@]}" \
  -v "$ROOT_DIR":/work \
  -v aca-vr-node-modules:/work/node_modules \
  -v aca-vr-pnpm-store:/pnpm-store \
  -w /work \
  --env-file "$DOCKER_ENV_FILE" \
  -e CI="${CI:-}" \
  -e PLAYWRIGHT_HEADLESS=true \
  -e PLAYWRIGHT_HTML_OPEN=never \
  -e HOST_UID="$(id -u)" \
  -e HOST_GID="$(id -g)" \
  "$IMAGE" \
  bash -c 'status=0
npm i -g "pnpm@$0" >/dev/null 2>&1 &&
  pnpm install --frozen-lockfile --ignore-scripts --store-dir /pnpm-store >/dev/null &&
  pnpm ci:build aca-playwright-shared >/dev/null &&
  npx playwright test --config="$1" "${@:2}" || status=$?
chown -R "$HOST_UID:$HOST_GID" test-results playwright-report dist 2>/dev/null || true
exit $status' "$PNPM_VERSION" "$CONFIG" "$@" || docker_status=$?

if [[ -z "${CI:-}" && $docker_status -ne 0 && -d "$ROOT_DIR/playwright-report" ]]; then
  npx playwright show-report "$ROOT_DIR/playwright-report"
fi

exit $docker_status
