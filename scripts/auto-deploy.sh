#!/usr/bin/env bash
set -euo pipefail

REPO_DIR="/home/dong/coslounge"
BRANCH="main"
LOCK_FILE="/tmp/coslounge-deploy.lock"
FAILED_SHA_FILE="/tmp/coslounge-deploy-failed-sha"
LOG_FILE="/home/dong/coslounge-deploy.log"
HEALTH_URL="http://127.0.0.1:3001/api/health"

# Cron runs with a minimal PATH; ensure docker & standard tools are found.
export PATH="/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"

# Prevent overlapping deployments.
exec 9>"${LOCK_FILE}"
if ! flock -n 9; then
  exit 0
fi

cd "${REPO_DIR}"

LOCAL_SHA="$(git rev-parse HEAD)"
REMOTE_SHA="$(git ls-remote origin "refs/heads/${BRANCH}" 2>/dev/null | awk '{print $1}')"

if [ -z "${REMOTE_SHA}" ] || [ "${LOCAL_SHA}" = "${REMOTE_SHA}" ]; then
  exit 0
fi

# Skip retrying a commit whose build already failed until a newer commit arrives.
if [ -f "${FAILED_SHA_FILE}" ] && [ "$(cat "${FAILED_SHA_FILE}")" = "${REMOTE_SHA}" ]; then
  exit 0
fi

log() {
  printf '[%s] %s\n' "$(date '+%Y-%m-%d %H:%M:%S %Z')" "$*"
}

log "New commit detected on origin/${BRANCH}: ${LOCAL_SHA:0:7} -> ${REMOTE_SHA:0:7}"

if ! git fetch --quiet origin "${BRANCH}"; then
  log "ERROR: git fetch failed; will retry next tick."
  exit 1
fi

if ! git merge --ff-only "origin/${BRANCH}"; then
  log "ERROR: fast-forward merge failed; keeping current deployment."
  exit 1
fi

log "Building new Docker image for ${REMOTE_SHA:0:7}..."
if ! docker compose build; then
  log "ERROR: docker compose build failed for ${REMOTE_SHA:0:7}; rolling back git HEAD to ${LOCAL_SHA:0:7}."
  echo "${REMOTE_SHA}" > "${FAILED_SHA_FILE}"
  git reset --hard --quiet "${LOCAL_SHA}"
  exit 1
fi

rm -f "${FAILED_SHA_FILE}"

log "Swapping container via docker compose up -d..."
docker compose up -d --no-build

# Wait up to 45s for healthcheck.
HEALTHY=0
for _ in $(seq 1 15); do
  if curl -fsS --max-time 3 "${HEALTH_URL}" 2>/dev/null | grep -q '"status":"ok"'; then
    HEALTHY=1
    break
  fi
  sleep 3
done

if [ "${HEALTHY}" -eq 1 ]; then
  log "SUCCESS: Deployed ${REMOTE_SHA:0:7} and verified ${HEALTH_URL}."
else
  log "WARNING: Container started for ${REMOTE_SHA:0:7}, but ${HEALTH_URL} did not respond OK within 45s."
fi

# Reclaim old dangling build images so SSD usage stays low.
docker image prune -f >/dev/null 2>&1 || true

# Keep deploy.log bounded to the latest 500 lines.
if [ -f "${LOG_FILE}" ] && [ "$(wc -l < "${LOG_FILE}")" -gt 1000 ]; then
  tail -n 500 "${LOG_FILE}" > "${LOG_FILE}.tmp" && mv "${LOG_FILE}.tmp" "${LOG_FILE}"
fi
