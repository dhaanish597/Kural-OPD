import { ApiError } from "@/lib/api";

export interface QueueItem {
  id: string;
  token_no: number | null;
  name: string | null;
  age: number | null;
  status: string;
  red_flag: boolean;
  alert_dismissed: boolean;
  chief_complaint_en: string | null;
  created_at: string;
}

export interface TurnView {
  id: string;
  idx: number;
  role: string;
  text: string;
  lang: string | null;
  audio_id: string | null;
  created_at: string;
}

export interface EncounterCard {
  id: string;
  token_no: number | null;
  status: string;
  name: string | null;
  age: number | null;
  sex: string | null;
  pregnant: boolean | null;
  chief_complaint_ta: string | null;
  chief_complaint_en: string | null;
  duration_days: number | null;
  severity: string | null;
  associated_symptoms_en: string[];
  medications: Array<{ name: string; missed?: boolean | null }>;
  allergies_en: string[];
  chronic_conditions_en: string[];
  red_flags: Array<{ category: string; term: string; utterance: string; at: string }>;
  unclear: string[];
  quotes: Array<{ ta: string; en: string }>;
  summary_en: string | null;
  advice_en: string | null;
  advice_ta: string | null;
  advice_code: string | null;
  turns: TurnView[];
}

export interface AdviceDraft {
  advice_en: string;
  advice_ta: string;
  back_translation_en: string;
  safety_issues: string[];
  can_send: boolean;
}

export interface AdviceSendResult {
  advice_code: string;
  url: string;
}

export interface PublicAdvice {
  advice_ta: string;
  audio_id: string | null;
}

function pinHeaders(pin: string): HeadersInit {
  return pin ? { "X-Staff-Pin": pin } : {};
}

async function parseJson<T>(res: Response): Promise<T> {
  if (!res.ok) {
    let msg = res.statusText;
    try {
      const data = (await res.json()) as { detail?: string };
      if (data.detail) msg = data.detail;
    } catch {
      // keep statusText
    }
    throw new ApiError(res.status, msg || `HTTP ${res.status}`);
  }
  return (await res.json()) as T;
}

export async function fetchQueue(pin = ""): Promise<QueueItem[]> {
  const res = await fetch("/api/queue", {
    headers: pinHeaders(pin),
    cache: "no-store",
  });
  return parseJson<QueueItem[]>(res);
}

export async function dismissRedFlagAlert(id: string, pin = ""): Promise<{ ok: boolean }> {
  const res = await fetch(`/api/encounters/${id}/dismiss-alert`, {
    method: "POST",
    headers: pinHeaders(pin),
  });
  return parseJson<{ ok: boolean }>(res);
}

export async function fetchEncounterCard(id: string, pin = ""): Promise<EncounterCard> {
  const res = await fetch(`/api/encounters/${id}`, {
    headers: pinHeaders(pin),
    cache: "no-store",
  });
  return parseJson<EncounterCard>(res);
}

export async function draftAdviceText(
  id: string,
  adviceEn: string,
  pin = "",
): Promise<AdviceDraft> {
  const res = await fetch(`/api/encounters/${id}/advice/draft`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...pinHeaders(pin) },
    body: JSON.stringify({ advice_en: adviceEn }),
  });
  return parseJson<AdviceDraft>(res);
}

export async function draftAdviceAudio(
  id: string,
  blob: Blob,
  pin = "",
): Promise<AdviceDraft> {
  const form = new FormData();
  const mime = blob.type || "audio/webm";
  const ext = mime.includes("mp4") ? "mp4" : mime.includes("wav") ? "wav" : "webm";
  form.append("audio", new File([blob], `advice.${ext}`, { type: mime }));
  const res = await fetch(`/api/encounters/${id}/advice/draft`, {
    method: "POST",
    headers: pinHeaders(pin),
    body: form,
  });
  return parseJson<AdviceDraft>(res);
}

export async function sendAdvice(
  id: string,
  adviceTa: string,
  pin = "",
): Promise<AdviceSendResult> {
  const res = await fetch(`/api/encounters/${id}/advice/send`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...pinHeaders(pin) },
    body: JSON.stringify({ advice_ta: adviceTa }),
  });
  return parseJson<AdviceSendResult>(res);
}

export async function fetchPublicAdvice(code: string): Promise<PublicAdvice> {
  const res = await fetch(`/api/advice/${code}`, { cache: "no-store" });
  return parseJson<PublicAdvice>(res);
}
