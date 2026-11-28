"""Check that each key in .env works. Prints status and model names, never secrets."""

import json
import os
import subprocess
import urllib.error
import urllib.request
from pathlib import Path
from urllib.parse import unquote, urlsplit

ENV_FILE = Path(__file__).resolve().parent.parent / ".env"
TIMEOUT_S = 20
USER_AGENT = "key-check/1.0"


def load_env(path: Path) -> dict[str, str]:
    if not path.exists():
        return {}
    lines = path.read_text(encoding="utf-8").splitlines()
    pairs = (line.split("=", 1) for line in lines if "=" in line and not line.startswith("#"))
    return {name.strip(): value.strip() for name, value in pairs}


def call(url: str, headers: dict[str, str], body: dict | None = None) -> tuple[int, dict]:
    data = None if body is None else json.dumps(body).encode()
    all_headers = {"User-Agent": USER_AGENT, "Content-Type": "application/json", **headers}
    request = urllib.request.Request(url, data=data, headers=all_headers)
    try:
        with urllib.request.urlopen(request, timeout=TIMEOUT_S) as response:
            return response.status, json.load(response)
    except urllib.error.HTTPError as error:
        return error.code, {"error": error.read().decode(errors="replace")[:600]}
    except (urllib.error.URLError, TimeoutError) as error:
        return 0, {"error": str(error)}


def check_sarvam(key: str) -> str:
    body = {"text": "வணக்கம்", "language_code": "ta-IN", "model": "bulbul:v3"}
    status, data = call(
        "https://api.sarvam.ai/text-to-speech", {"api-subscription-key": key}, body
    )
    if status == 200 and data.get("audios"):
        return "OK, bulbul:v3 Tamil TTS returned audio"
    return f"FAIL, HTTP {status}: {data.get('error', '')}"


def check_gemini(key: str) -> str:
    url = "https://generativelanguage.googleapis.com/v1beta/models?pageSize=200"
    status, data = call(url, {"x-goog-api-key": key})
    if status != 200:
        return f"FAIL, HTTP {status}: {data.get('error', '')}"
    names = [m["name"].removeprefix("models/") for m in data.get("models", [])]
    flash = sorted(n for n in names if "flash" in n)
    return f"OK, flash models available: {', '.join(flash)}"


def check_groq(key: str) -> str:
    status, data = call(
        "https://api.groq.com/openai/v1/models", {"Authorization": f"Bearer {key}"}
    )
    if status != 200:
        return f"FAIL, HTTP {status}: {data.get('error', '')}"
    names = sorted(m["id"] for m in data.get("data", []))
    return f"OK, models available: {', '.join(names)}"


def check_neon(url: str) -> str:
    parts = urlsplit(url)
    pg_env = {
        **os.environ,
        "PGHOST": parts.hostname or "",
        "PGPORT": str(parts.port or 5432),
        "PGUSER": unquote(parts.username or ""),
        "PGPASSWORD": unquote(parts.password or ""),
        "PGDATABASE": parts.path.lstrip("/"),
        "PGSSLMODE": "require",
        "PGCONNECT_TIMEOUT": str(TIMEOUT_S),
    }
    result = subprocess.run(
        ["psql", "-Atc", "select 1"], env=pg_env, capture_output=True, text=True, check=False
    )
    if result.returncode == 0 and result.stdout.strip() == "1":
        return "OK, connected and ran select 1"
    return f"FAIL: {result.stderr.strip()[:300]}"


CHECKS = {
    "SARVAM_API_KEY": check_sarvam,
    "GEMINI_API_KEY": check_gemini,
    "GROQ_API_KEY": check_groq,
    "NEON_DATABASE_URL": check_neon,
}


def main() -> int:
    env = load_env(ENV_FILE)
    failures = 0
    for name, check in CHECKS.items():
        value = env.get(name, "")
        report = check(value) if value else "MISSING from .env"
        failures += not report.startswith("OK")
        print(f"{name}: {report.replace(value, '[hidden]') if value else report}")
    return 1 if failures else 0


if __name__ == "__main__":
    raise SystemExit(main())
