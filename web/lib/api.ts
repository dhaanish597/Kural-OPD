export interface ReplyPayload {
  text: string;
  lang: "ta" | "en";
  audio_b64: string | null;
  audio_mime: string;
}

export interface SessionStateSummary {
  phase: string;
  current_slot: string | null;
  follow_ups_asked: number;
  max_follow_ups: number;
  token_no: number | null;
  red_flag: boolean;
  done: boolean;
}

export interface SessionReply {
  session_id: string;
  reply: ReplyPayload;
  heard_text: string | null;
  state: SessionStateSummary;
  providers_missing: string[];
}

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

function extensionForMime(mime: string): string {
  const base = mime.split(";")[0].trim().toLowerCase();
  if (base === "audio/mp4") return "mp4";
  if (base === "audio/ogg") return "ogg";
  if (base === "audio/wav" || base === "audio/x-wav" || base === "audio/wave") return "wav";
  if (base === "audio/mpeg" || base === "audio/mp3") return "mp3";
  return "webm";
}

async function parseJson<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const detail = await res.text().catch(() => res.statusText);
    throw new ApiError(res.status, detail || `HTTP ${res.status}`);
  }
  return (await res.json()) as T;
}

export async function startSession(channel: "web" | "phone" = "web"): Promise<SessionReply> {
  const res = await fetch("/api/sessions", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ channel }),
    cache: "no-store",
  });
  return parseJson<SessionReply>(res);
}

export async function sendTurn(
  sessionId: string,
  blob: Blob,
  signal?: AbortSignal,
  turnId?: string,
): Promise<SessionReply> {
  const mime = blob.type || "audio/webm";
  const ext = extensionForMime(mime);
  const file = new File([blob], `clip.${ext}`, { type: mime });
  const form = new FormData();
  form.append("audio", file);
  if (turnId) form.append("turn_id", turnId);

  const res = await fetch(`/api/sessions/${sessionId}/turns`, {
    method: "POST",
    body: form,
    signal,
    cache: "no-store",
  });
  return parseJson<SessionReply>(res);
}

export async function sendTimeout(
  sessionId: string,
  stage: "replay" | "final",
): Promise<SessionReply> {
  const res = await fetch(`/api/sessions/${sessionId}/timeout`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ stage }),
    cache: "no-store",
  });
  return parseJson<SessionReply>(res);
}
