"use client";

import Link from "next/link";
import { staffButton } from "@/components/ui/buttons";
import { FOCUS_RING_ALARM } from "@/components/ui/focus";
import { formatTime, patientLabel } from "@/lib/format";
import type { QueueItem } from "@/lib/staffApi";

interface RedFlagAlertsProps {
  alerts: QueueItem[];
  onDismiss: (id: string) => void;
}

interface AlertRowProps {
  item: QueueItem;
  onDismiss: (id: string) => void;
}

function AlertRow({ item, onDismiss }: AlertRowProps) {
  const href = `/doctor/${item.id}`;
  return (
    <div
      data-testid={`red-flag-row-${item.id}`}
      className="flex flex-wrap items-center justify-between gap-5 rounded-2xl bg-alarm px-5 py-5 text-cream sm:px-7"
    >
      <Link href={href} className={`min-w-0 flex-1 basis-72 rounded-lg ${FOCUS_RING_ALARM}`}>
        <span className="flex items-center gap-2 text-base font-bold">
          <span aria-hidden="true" className="grid h-6 w-6 place-items-center rounded-full bg-cream text-sm font-black text-alarm">
            !
          </span>
          Red flag at {formatTime(item.created_at)}
        </span>
        <span className="mt-1 block break-words font-serif text-[28px] font-semibold leading-tight sm:text-[32px]">
          {patientLabel(item.name, item.age, "Unnamed patient")}
        </span>
        <span className="mt-1 block break-words text-xl">
          {item.chief_complaint_en || "Emergency symptom reported"}
        </span>
      </Link>
      <div className="flex flex-wrap items-center gap-3">
        <Link href={href} className={staffButton("onAlarm")}>
          Open card
        </Link>
        <button type="button" onClick={() => onDismiss(item.id)} className={staffButton("onAlarmQuiet")}>
          Dismiss
        </button>
      </div>
    </div>
  );
}

/** Urgent intakes, pinned above the queue so new arrivals never push them out of view. */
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
