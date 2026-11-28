"use client";

import { useEffect, useState } from "react";
import { ApiError } from "@/lib/api";
import { readStaffPin } from "@/lib/staffPin";
import { EncounterCard, fetchEncounterCard } from "@/lib/staffApi";

const PIN_ERROR = "Staff PIN required. Unlock from the Nurse Queue first.";
const LOAD_ERROR = "Could not load encounter card.";

export interface EncounterCardState {
  card: EncounterCard | null;
  pin: string;
  error: string | null;
}

/** Loads one doctor card with the PIN the nurse queue saved for this tab. */
export function useEncounterCard(id: string): EncounterCardState {
  const [card, setCard] = useState<EncounterCard | null>(null);
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const saved = readStaffPin();
    setPin(saved);
    if (!id) return;
    let active = true;
    fetchEncounterCard(id, saved)
      .then((data) => {
        if (active) setCard(data);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(err instanceof ApiError && err.status === 401 ? PIN_ERROR : LOAD_ERROR);
      });
    return () => {
      active = false;
    };
  }, [id]);

  return { card, pin, error };
}
