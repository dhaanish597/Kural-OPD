import { HomeLanding } from "@/components/HomeLanding";
import { KeyBanner } from "@/components/KeyBanner";
import { fetchBannerState, internalApiUrl } from "@/lib/serverHealth";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const banner = await fetchBannerState(internalApiUrl());
  return <HomeLanding serviceStatus={banner.kind === "ok" ? undefined : <KeyBanner state={banner} />} />;
}
