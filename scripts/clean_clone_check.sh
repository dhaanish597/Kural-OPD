#!/usr/bin/env bash
# Reproduce what the organisers do: fresh clone, no .env, docker compose up, check it works.
# Usage: scripts/clean_clone_check.sh [repo-url-or-path]   (default: the public GitHub repo)
set -euo pipefail

REPO="${1:-https://github.com/dhaanish597/Kural-OPD}"
HEALTH_TIMEOUT_S=180
PROJECT="kural-clean-check"
WORKDIR="$(mktemp -d -t kural-clean-clone)"
BANNER_TA="குரல் சாவிகள் அமைக்கப்படவில்லை"
BANNER_EN="Voice keys not set"

fail() { echo "FAIL: $*" >&2; exit 1; }

cleanup() {
  if [ -f "$WORKDIR/repo/docker-compose.yml" ]; then
    (cd "$WORKDIR/repo" && docker compose -p "$PROJECT" down -v --remove-orphans >/dev/null 2>&1) || true
  fi
  rm -rf "$WORKDIR"
}
trap cleanup EXIT

echo "1/6 cloning $REPO"
git clone --quiet --depth 1 "$REPO" "$WORKDIR/repo"
cd "$WORKDIR/repo"

echo "2/6 checking there is no .env"
[ ! -e .env ] || fail ".env exists in a fresh clone"
[ -f .env.example ] || fail ".env.example is missing"

echo "3/6 secret scan of tracked files"
if git grep -nE "(AIza[0-9A-Za-z_-]{20}|gsk_[0-9A-Za-z]{20}|sk-[A-Za-z0-9]{20}|api-subscription-key: [A-Za-z0-9])" -- . ':!scripts/clean_clone_check.sh'; then
  fail "possible secret in tracked files"
fi

echo "4/6 docker compose up --build (no .env)"
docker compose -p "$PROJECT" --env-file /dev/null up -d --build --quiet-pull

echo "5/6 waiting for /api/health (max ${HEALTH_TIMEOUT_S}s)"
deadline=$((SECONDS + HEALTH_TIMEOUT_S))
health=""
until health="$(curl -fsS localhost:8000/api/health 2>/dev/null)"; do
  [ "$SECONDS" -lt "$deadline" ] || { docker compose -p "$PROJECT" logs --tail 40 api >&2; fail "api not healthy in ${HEALTH_TIMEOUT_S}s"; }
  sleep 3
done
echo "   health: $health"
echo "$health" | grep -q '"status":"ok"' || fail "health status is not ok"
echo "$health" | grep -q '"db":true' || fail "api cannot reach the database"

echo "6/6 kiosk renders with the missing-key banner"
deadline=$((SECONDS + 60))
until kiosk="$(curl -fsS localhost:3000/kiosk 2>/dev/null)"; do
  [ "$SECONDS" -lt "$deadline" ] || fail "web did not serve /kiosk"
  sleep 2
done
echo "$kiosk" | grep -q "குரல்" || fail "/kiosk does not contain குரல்"
echo "$kiosk" | grep -q "$BANNER_TA" || echo "$kiosk" | grep -q "$BANNER_EN" || fail "/kiosk does not show the KeyBanner text"

echo "PASS: clean clone boots with no .env and renders the kiosk"
