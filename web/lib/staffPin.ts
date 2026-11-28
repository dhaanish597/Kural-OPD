"use client";

import { useCallback, useEffect, useState } from "react";

const PIN_KEY = "kural_staff_pin";

/** The staff PIN saved for this browser tab, or "" when none is saved. */
export function readStaffPin(): string {
  if (typeof window === "undefined") return "";
  return sessionStorage.getItem(PIN_KEY) || "";
}

export function saveStaffPin(pin: string): void {
  if (typeof window === "undefined") return;
  sessionStorage.setItem(PIN_KEY, pin);
}

export interface StaffPin {
  pin: string;
  savePin: (pin: string) => void;
}

/** Loads the saved PIN after mount and saves a newly entered one. */
export function useStaffPin(): StaffPin {
  const [pin, setPin] = useState("");

  useEffect(() => {
    const saved = readStaffPin();
    if (saved) setPin(saved);
  }, []);

  const savePin = useCallback((value: string) => {
    saveStaffPin(value);
    setPin(value);
  }, []);

  return { pin, savePin };
}
