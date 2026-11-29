import type { BannerState } from "@/lib/serverHealth";

interface KeyBannerProps {
  state: BannerState;
}

/**
 * Server-rendered setup banner. The state comes from fetchBannerState on the server. It is a cream
 * card with a coral edge so it reads the same on the forest stage and on the landing's paper.
 */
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
      className="w-full max-w-2xl rounded-2xl border-l-[6px] border-coral bg-cream px-5 py-4 text-left text-pine"
    >
      <p className="text-lg font-bold">
        <span lang="ta" className="font-tamil">குரல் சாவிகள் அமைக்கப்படவில்லை</span> / Voice keys not set
      </p>
      <p className="mt-1 text-base text-moss">{detail}</p>
    </div>
  );
}
