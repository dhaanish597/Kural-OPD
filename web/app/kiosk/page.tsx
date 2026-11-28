import { KioskClient } from "@/components/KioskClient";
import { fetchBannerState, internalApiUrl } from "@/lib/serverHealth";

export const dynamic = "force-dynamic";

export default async function KioskPage() {
  const banner = await fetchBannerState(internalApiUrl());
  return <KioskClient banner={banner} />;
}
