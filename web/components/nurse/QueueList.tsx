"use client";

import Link from "next/link";
import { FOCUS_RING } from "@/components/ui/focus";
import { formatTime, patientLabel } from "@/lib/format";
import { statusLabel } from "@/lib/labels";
import type { QueueItem } from "@/lib/staffApi";

interface QueueListProps {
  rows: QueueItem[];
  isEmpty: boolean;
}

interface RowProps {
  item: QueueItem;
}

function tokenText(item: QueueItem): string {
  return item.token_no ? `#${item.token_no}` : "Pending";
}

function StatusChip({ status }: { status: string }) {
  return (
    <span className="inline-block whitespace-nowrap rounded-full border border-[#bdbdb9] bg-[#F1F0EC] px-3 py-1 text-sm font-bold text-[#0041CA]">
      {statusLabel(status)}
    </span>
  );
}

/** Below the sm breakpoint each patient is one stacked card that links to the doctor card. */
function QueueCard({ item }: RowProps) {
  return (
    <li>
      <Link
        href={`/doctor/${item.id}`}
        className={`block space-y-2 rounded-xl border border-[#c9c9c5] bg-white p-5 active:bg-[#F1F0EC] ${FOCUS_RING}`}
      >
        <div className="flex items-baseline justify-between gap-3">
          <span className="text-2xl font-black text-[#0041CA]">{tokenText(item)}</span>
          <span className="text-base font-semibold text-ink/75">{formatTime(item.created_at)}</span>
        </div>
        <p className="break-words text-xl font-bold text-ink">
          {patientLabel(item.name, item.age, "Patient")}
        </p>
        <p className="break-words text-lg text-ink">{item.chief_complaint_en || "In progress"}</p>
        <StatusChip status={item.status} />
      </Link>
    </li>
  );
}

function QueueRow({ item }: RowProps) {
  return (
    <tr className="hover:bg-[#F1F0EC]">
      <td className="px-5 py-4 font-black text-[#0041CA]">{tokenText(item)}</td>
      <td className="px-5 py-4 font-bold">
        <Link
          href={`/doctor/${item.id}`}
          className={`underline decoration-[#0041CA] underline-offset-4 ${FOCUS_RING}`}
        >
          {patientLabel(item.name, item.age, "Patient")}
        </Link>
      </td>
      <td className="px-5 py-4">{item.chief_complaint_en || "In progress"}</td>
      <td className="px-5 py-4">
        <StatusChip status={item.status} />
      </td>
      <td className="px-5 py-4 text-base font-semibold text-ink/75">{formatTime(item.created_at)}</td>
    </tr>
  );
}

function QueueTable({ rows }: { rows: QueueItem[] }) {
  return (
    <div className="hidden overflow-x-auto rounded-xl border border-[#c9c9c5] bg-white sm:block">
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
          {rows.map((item) => (
            <QueueRow key={item.id} item={item} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function QueueList({ rows, isEmpty }: QueueListProps) {
  if (isEmpty) {
    return (
      <section aria-label="Today queue" className="queue-empty">
        <div className="queue-empty-copy">
          <p className="queue-empty-eyebrow"><span aria-hidden="true" /> LIVE QUEUE · READY</p>
          <h2>No one is waiting right now.</h2>
          <p>New patient intakes will appear here. Start a check-in to see Kural&apos;s voice-first handoff in action.</p>
          <Link href="/kiosk" className="queue-empty-cta">Open patient kiosk <span aria-hidden="true">↗</span></Link>
        </div>
        <div className="queue-empty-visual" aria-hidden="true">
          <div className="queue-orbit queue-orbit-one" />
          <div className="queue-orbit queue-orbit-two" />
          <div className="queue-voice-core">
            <span /><span /><span /><span /><span /><span /><span />
          </div>
          <span className="queue-empty-caption">LISTENING STARTS HERE</span>
        </div>
      </section>
    );
  }
  if (rows.length === 0) return null;
  return (
    <section aria-label="Today queue">
      <div className="mb-4 flex items-end justify-between border-b border-[#c9c9c5] pb-3">
        <div><p className="text-xs font-bold uppercase tracking-[0.16em] text-[#704000]">Care desk / Today</p><h2 className="mt-1 font-serif text-2xl font-bold text-[#1A1A1A]">Patient queue</h2></div>
        <p className="text-sm font-bold text-[#4a4a4a]">{rows.length} {rows.length === 1 ? "patient" : "patients"}</p>
      </div>
      <QueueTable rows={rows} />
      <ul className="space-y-3 sm:hidden">
        {rows.map((item) => (
          <QueueCard key={item.id} item={item} />
        ))}
      </ul>
    </section>
  );
}
