"use client";

import Link from "next/link";
import { formatTime, patientLabel } from "@/lib/format";
import type { QueueItem } from "@/lib/staffApi";

const WHITE_FOCUS =
  "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amberpulse focus-visible:ring-offset-2 focus-visible:ring-offset-[#B91C1C]";

interface RedFlagAlertsProps {
  alerts: QueueItem[];
  onDismiss: (id: string) => void;
}

interface AlertRowProps {
  item: QueueItem;
  onDismiss: (id: string) => void;
}

function AlertRow({ item, onDismiss }: AlertRowProps) {
  return (
    <div
      data-testid={`red-flag-row-${item.id}`}
      className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border-4 border-ink bg-[#B91C1C] p-5 text-white shadow-[0_6px_0_#1A1A1A] sm:p-6"
    >
      <Link href={`/doctor/${item.id}`} className={`min-w-0 flex-1 basis-64 space-y-1 ${WHITE_FOCUS}`}>
        <p className="text-sm font-extrabold uppercase tracking-wider text-amberpulse">
          URGENT RED FLAG · {formatTime(item.created_at)}
        </p>
        <p className="break-words text-2xl font-extrabold sm:text-3xl">
          {patientLabel(item.name, item.age, "Unnamed patient")} ·{" "}
          {item.chief_complaint_en || "Emergency symptom reported"}
        </p>
      </Link>
      <div className="flex flex-wrap items-center gap-3">
        <Link
          href={`/doctor/${item.id}`}
          className={`rounded-full border-2 border-white px-5 py-2.5 text-lg font-bold text-white ${WHITE_FOCUS}`}
        >
          Open Card
        </Link>
        <button
          type="button"
          onClick={() => onDismiss(item.id)}
          className={`rounded-full border-2 border-white bg-white px-5 py-2.5 text-lg font-extrabold text-[#B91C1C] ${WHITE_FOCUS}`}
        >
          Dismiss
        </button>
      </div>
    </div>
  );
}

export function RedFlagAlerts({ alerts, onDismiss }: RedFlagAlertsProps) {
  if (alerts.length === 0) return null;
  return (
    <section aria-label="Urgent red flag alerts" className="space-y-3">
      {alerts.map((item) => (
        <AlertRow key={item.id} item={item} onDismiss={onDismiss} />
      ))}
    </section>
  );
}
