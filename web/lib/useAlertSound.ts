"use client";

import { useCallback, useEffect, useState } from "react";
import {
  disableAlertSound,
  enableAlertSound,
  isAlertSoundEnabled,
  playAlertBeep,
} from "@/lib/beep";

export interface AlertSound {
  soundOn: boolean;
  toggleSound: () => Promise<void>;
}

/** The nurse's red-flag beep switch. Browsers need one tap before audio may play. */
export function useAlertSound(): AlertSound {
  const [soundOn, setSoundOn] = useState(false);

  useEffect(() => {
    setSoundOn(isAlertSoundEnabled());
  }, []);

  const toggleSound = useCallback(async () => {
    if (soundOn) {
      disableAlertSound();
      setSoundOn(false);
      return;
    }
    await enableAlertSound();
    setSoundOn(true);
    playAlertBeep();
  }, [soundOn]);

  return { soundOn, toggleSound };
}
