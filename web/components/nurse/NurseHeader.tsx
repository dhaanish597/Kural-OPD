"use client";

import { staffButton } from "@/components/ui/buttons";
import { statusTone, type StatusTone } from "@/lib/labels";
import type { QueueItem } from "@/lib/staffApi";

interface SoundToggleProps {
  soundOn: boolean;
  onToggleSound: () => void;
}

function BellIcon({ on }: { on: boolean }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5 fill-none stroke-current" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15L6 16Z" fill={on ? "currentColor" : "none"} />
      <path d="M10 20.5a2 2 0 0 0 4 0" />
    </svg>
  );
}

/** Browsers block sound until a click, so the nurse turns the red-flag beep on once per shift. */
export function SoundToggle({ soundOn, onToggleSound }: SoundToggleProps) {
  return (
    <button
      type="button"
      data-testid="sound-toggle"
      onClick={onToggleSound}
      aria-pressed={soundOn}
      className={staffButton(soundOn ? "primary" : "secondary")}
    >
      <BellIcon on={soundOn} />
      {soundOn ? "Red flag sound is on" : "Turn on red flag sound"}
    </button>
  );
}

/** Everyone who has finished at the kiosk and still needs the care team, red flags included. */
const NEEDS_DOCTOR: ReadonlySet<StatusTone> = new Set(["urgent", "waiting", "attention"]);

function countLine(items: QueueItem[]): string {
  const waiting = items.filter((item) => NEEDS_DOCTOR.has(statusTone(item.status))).length;
  const speaking = items.filter((item) => item.status === "IN_PROGRESS").length;
  const parts = [`${waiting} waiting for a doctor`];
  if (speaking > 0) parts.push(`${speaking} still speaking at the kiosk`);
  return parts.join(", ");
}

/** Page title for the nurse queue with a live count of who is where. */
export function NurseHeader({ items }: { items: QueueItem[] }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-serif text-[40px] font-semibold leading-none tracking-[-0.03em] sm:text-5xl">Nurse queue</h1>
        <p className="mt-3 text-lg text-moss">{countLine(items)}</p>
      </div>
      <p className="max-w-xs text-sm text-moss">Red flags stay pinned at the top until you dismiss them.</p>
    </div>
  );
}
