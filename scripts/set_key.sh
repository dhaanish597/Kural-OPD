#!/usr/bin/env bash
# Save one secret from the clipboard (or stdin) into .env without printing it.
# Usage: scripts/set_key.sh SARVAM_API_KEY
set -euo pipefail

name="${1:-}"
env_file="${ENV_FILE:-$(cd "$(dirname "$0")/.." && pwd)/.env}"

case "$name" in
  SARVAM_API_KEY | GEMINI_API_KEY) prefix="" ;;
  GROQ_API_KEY) prefix="gsk_" ;;
  NEON_DATABASE_URL) prefix="postgres" ;;
  *)
    echo "Usage: $0 SARVAM_API_KEY|GEMINI_API_KEY|GROQ_API_KEY|NEON_DATABASE_URL" >&2
    exit 2
    ;;
esac

from_clipboard=0
if [ -t 0 ]; then
  value="$(pbpaste)"
  from_clipboard=1
else
  value="$(cat)"
fi
value="$(printf '%s' "$value" | tr -d '\r' | sed -e 's/^[[:space:]]*//' -e 's/[[:space:]]*$//')"

if [ "${#value}" -lt 16 ] || [[ "$value" =~ [[:space:]] ]]; then
  echo "Not saved: that does not look like a single secret (copy it again)." >&2
  exit 1
fi
if [ -n "$prefix" ] && [[ "$value" != "$prefix"* ]]; then
  echo "Not saved: $name should start with '$prefix'." >&2
  exit 1
fi

umask 077
tmp="$(mktemp "${env_file}.XXXXXX")"
trap 'rm -f "$tmp"' EXIT
if [ -f "$env_file" ]; then
  grep -v "^${name}=" "$env_file" >"$tmp" || true
fi
printf '%s=%s\n' "$name" "$value" >>"$tmp"
mv "$tmp" "$env_file"

if [ "$from_clipboard" -eq 1 ]; then
  printf '' | pbcopy
fi
echo "$name saved to .env (${#value} characters). Value not shown."
