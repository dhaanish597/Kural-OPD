"use client";

import { IntakeScreen } from "@/components/kiosk/IntakeScreen";
import { BootErrorScreen, StartingScreen } from "@/components/kiosk/KioskStatusScreens";
import { DoneScreen, HandoffScreen, RedFlagScreen } from "@/components/KioskTerminalScreens";
import type { BannerState } from "@/lib/serverHealth";
import { useKioskSession } from "@/lib/useKioskSession";

interface KioskClientProps {
  banner: BannerState;
}

export function KioskClient({ banner }: KioskClientProps) {
  const kiosk = useKioskSession();
  const { reply } = kiosk;

  if (kiosk.bootError) {
    return <BootErrorScreen message={kiosk.bootError} onRetry={kiosk.restart} />;
  }
  if (!reply) {
    return <StartingScreen banner={banner} />;
  }
  if (reply.state.red_flag || reply.state.phase === "ESCALATED") {
    return <RedFlagScreen reply={reply} onReset={kiosk.restart} />;
  }
  if (reply.state.phase === "DONE") {
    return <DoneScreen reply={reply} onReset={kiosk.restart} />;
  }
  if (reply.state.phase === "HANDOFF") {
    return <HandoffScreen reply={reply} onReset={kiosk.restart} />;
  }
  return <IntakeScreen reply={reply} kiosk={kiosk} />;
}
