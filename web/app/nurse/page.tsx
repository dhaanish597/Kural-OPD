"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError } from "@/lib/api";
import {
  disableAlertSound,
  enableAlertSound,
  isAlertSoundEnabled,
  playAlertBeep,
} from "@/lib/beep";
import { dismissRedFlagAlert, fetchQueue, QueueItem } from "@/lib/staffApi";

const POLL_MS = 3000;

function formatTime(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  } catch {
    return "";
  }
}

export default function NurseQueuePage() {
  const [items, setItems] = useState<QueueItem[]>([]);
  const [soundOn, setSoundOn] = useState(false);
  const [pin, setPin] = useState("");
  const [pinInput, setPinInput] = useState("");
  const [needsPin, setNeedsPin] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const seenAlertsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    const saved = typeof window !== "undefined" ? sessionStorage.getItem("kural_staff_pin") || "" : "";
    if (saved) setPin(saved);
    setSoundOn(isAlertSoundEnabled());
  }, []);

  const loadQueue = useCallback(async () => {
    try {
      const data = await fetchQueue(pin);
      setItems(data);
      setNeedsPin(false);
      setError(null);

      let newAlert = false;
      for (const item of data) {
        if (item.red_flag && !item.alert_dismissed && !seenAlertsRef.current.has(item.id)) {
          seenAlertsRef.current.add(item.id);
          newAlert = true;
        }
      }
      if (newAlert) {
        playAlertBeep();
      }
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setNeedsPin(true);
      } else {
        setError("Could not load queue. Retrying automatically.");
      }
    }
  }, [pin]);

  useEffect(() => {
    void loadQueue();
    const timer = setInterval(() => void loadQueue(), POLL_MS);
    return () => clearInterval(timer);
  }, [loadQueue]);

  const handleToggleSound = async () => {
    if (soundOn) {
      disableAlertSound();
      setSoundOn(false);
    } else {
      await enableAlertSound();
      setSoundOn(true);
      playAlertBeep();
    }
  };

  const handleDismiss = async (id: string) => {
    await dismissRedFlagAlert(id, pin);
    void loadQueue();
  };

  const handlePinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (typeof window !== "undefined") {
      sessionStorage.setItem("kural_staff_pin", pinInput);
    }
    setPin(pinInput);
  };

  const pinnedAlerts = items.filter((i) => i.red_flag && !i.alert_dismissed);
  const regularRows = items.filter((i) => !(i.red_flag && !i.alert_dismissed));

  return (
    <main className="mx-auto min-h-screen max-w-6xl space-y-6 px-6 py-8">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-ink pb-5">
        <div>
          <Link href="/" className="text-sm font-bold uppercase tracking-wider text-cobalt">
            Kural OPD
          </Link>
          <h1 className="text-3xl font-extrabold text-ink sm:text-4xl">Nurse Queue</h1>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            data-testid="sound-toggle"
            onClick={() => void handleToggleSound()}
            className={`rounded-full border-2 border-ink px-5 py-2.5 text-lg font-extrabold focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amberpulse ${
              soundOn ? "bg-cobalt text-white" : "bg-amberpulse text-ink"
            }`}
          >
            {soundOn ? "Sound ON (Beep Ready)" : "Enable Sound"}
          </button>
        </div>
      </header>

      {needsPin ? (
        <form
          onSubmit={handlePinSubmit}
          data-testid="staff-pin-form"
          className="flex flex-wrap items-center gap-3 rounded-2xl border-2 border-ink bg-white p-5"
        >
          <label htmlFor="staff-pin" className="text-lg font-bold text-ink">
            Staff PIN required:
          </label>
          <input
            id="staff-pin"
            type="password"
            value={pinInput}
            onChange={(e) => setPinInput(e.target.value)}
            className="rounded-xl border-2 border-ink px-4 py-2 text-lg"
            placeholder="Enter PIN"
          />
          <button
            type="submit"
            className="rounded-full border-2 border-ink bg-cobalt px-6 py-2 text-lg font-bold text-white"
          >
            Unlock
          </button>
        </form>
      ) : null}

      {error ? (
        <p role="alert" className="rounded-xl border-2 border-ink bg-amberpulse/40 px-4 py-3 text-lg font-bold">
          {error}
        </p>
      ) : null}

      {pinnedAlerts.length > 0 ? (
        <section aria-label="Urgent red flag alerts" className="space-y-3">
          {pinnedAlerts.map((item) => (
            <div
              key={item.id}
              data-testid={`red-flag-row-${item.id}`}
              className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border-4 border-ink bg-[#B91C1C] p-6 text-white shadow-[0_6px_0_#1A1A1A]"
            >
              <Link href={`/doctor/${item.id}`} className="flex-1 space-y-1">
                <p className="text-sm font-extrabold uppercase tracking-wider text-amberpulse">
                  URGENT RED FLAG · {formatTime(item.created_at)}
                </p>
                <p className="text-2xl font-extrabold sm:text-3xl">
                  {item.name || "Unnamed patient"} {item.age ? `(${item.age}y)` : ""} ·{" "}
                  {item.chief_complaint_en || "Emergency symptom reported"}
                </p>
              </Link>
              <div className="flex items-center gap-3">
                <Link
                  href={`/doctor/${item.id}`}
                  className="rounded-full border-2 border-white px-5 py-2.5 text-lg font-bold text-white"
                >
                  Open Card
                </Link>
                <button
                  type="button"
                  onClick={() => void handleDismiss(item.id)}
                  className="rounded-full border-2 border-white bg-white px-5 py-2.5 text-lg font-extrabold text-[#B91C1C]"
                >
                  Dismiss
                </button>
              </div>
            </div>
          ))}
        </section>
      ) : null}

      <section aria-label="Today queue" className="overflow-x-auto rounded-2xl border-2 border-ink bg-white">
        {regularRows.length === 0 && pinnedAlerts.length === 0 ? (
          <p className="p-8 text-center text-xl font-semibold text-ink/70">
            No patients in today&apos;s queue yet.
          </p>
        ) : (
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b-2 border-ink bg-paper text-base font-extrabold uppercase tracking-wide text-ink">
                <th className="px-5 py-4">Token</th>
                <th className="px-5 py-4">Patient</th>
                <th className="px-5 py-4">Chief Complaint</th>
                <th className="px-5 py-4">Status</th>
                <th className="px-5 py-4">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/20 text-xl">
              {regularRows.map((item) => (
                <tr key={item.id} className="hover:bg-lavender/35">
                  <td className="px-5 py-4 font-black text-cobalt">
                    {item.token_no ? `#${item.token_no}` : "Pending"}
                  </td>
                  <td className="px-5 py-4 font-bold">
                    <Link href={`/doctor/${item.id}`} className="underline decoration-cobalt/40 underline-offset-4">
                      {item.name || "Patient"} {item.age ? `(${item.age}y)` : ""}
                    </Link>
                  </td>
                  <td className="px-5 py-4">{item.chief_complaint_en || "In progress"}</td>
                  <td className="px-5 py-4">
                    <span className="rounded-full border border-ink bg-paper px-3 py-1 text-sm font-bold">
                      {item.status}
                    </span>
                  </td>
                  <td className="px-5 py-4 text-base font-semibold text-ink/75">
                    {formatTime(item.created_at)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </main>
  );
}
