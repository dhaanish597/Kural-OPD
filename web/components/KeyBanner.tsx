import type { BannerState } from "@/lib/serverHealth";

interface KeyBannerProps {
  state: BannerState;
}

/** Server-rendered missing-key banner. The state comes from fetchBannerState on the server. */
export function KeyBanner({ state }: KeyBannerProps) {
  if (state.kind === "ok") return null;
  const detail =
    state.kind === "down"
      ? "Backend health check is not reachable yet. Start the API service or check API_INTERNAL_URL."
      : `Missing provider keys (${state.missing.join(", ")}). Add keys to .env to enable live Tamil speech and extraction.`;
  return (
    <div
      role="status"
      data-testid="key-banner"
      className="w-full rounded-xl border-2 border-ink bg-amberpulse/40 px-5 py-4 text-ink"
    >
      <p className="text-lg font-bold">குரல் சாவிகள் அமைக்கப்படவில்லை · Voice keys not set</p>
      <p className="mt-1 text-sm text-ink/90">{detail}</p>
    </div>
  );
}
