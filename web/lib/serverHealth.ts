export type BannerState =
  | { kind: "ok" }
  | { kind: "missing"; missing: string[] }
  | { kind: "down" };

type FetchFn = (input: string, init?: RequestInit) => Promise<Response>;

const HEALTH_TIMEOUT_MS = 2000;

interface ProvidersPayload {
  stt: boolean;
  tts: boolean;
  llm: string | null;
}

function readProviders(payload: unknown): ProvidersPayload | null {
  if (typeof payload !== "object" || payload === null) return null;
  const providers = (payload as { providers?: unknown }).providers;
  if (typeof providers !== "object" || providers === null) return null;
  const { stt, tts, llm } = providers as Record<string, unknown>;
  if (typeof stt !== "boolean" || typeof tts !== "boolean") return null;
  return { stt, tts, llm: typeof llm === "string" ? llm : null };
}

/** Map a /api/health payload to what the missing-key banner should show. */
export function bannerFromHealth(payload: unknown): BannerState {
  const providers = readProviders(payload);
  if (!providers) return { kind: "down" };
  const missing = [
    ...(providers.stt ? [] : ["STT"]),
    ...(providers.tts ? [] : ["TTS"]),
    ...(providers.llm ? [] : ["LLM"]),
  ];
  return missing.length === 0 ? { kind: "ok" } : { kind: "missing", missing };
}

/** Server-side health check so the banner is in the first HTML, not only after hydration. */
export async function fetchBannerState(baseUrl: string, fetchFn: FetchFn = fetch): Promise<BannerState> {
  const url = `${baseUrl.replace(/\/+$/, "")}/api/health`;
  try {
    const res = await fetchFn(url, { cache: "no-store", signal: AbortSignal.timeout(HEALTH_TIMEOUT_MS) });
    if (!res.ok) return { kind: "down" };
    return bannerFromHealth(await res.json());
  } catch {
    return { kind: "down" };
  }
}

export function internalApiUrl(): string {
  return process.env.API_INTERNAL_URL || "http://api:8000";
}
