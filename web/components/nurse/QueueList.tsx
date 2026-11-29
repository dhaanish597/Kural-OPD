"use client";

import Link from "next/link";
import { staffButton } from "@/components/ui/buttons";
import { FOCUS_RING } from "@/components/ui/focus";
import { StatusPill } from "@/components/ui/StatusPill";
import { formatTime, patientLabel } from "@/lib/format";
import { groupQueue } from "@/lib/queueGroups";
import type { QueueItem } from "@/lib/staffApi";

interface QueueListProps {
  rows: QueueItem[];
  isEmpty: boolean;
}

interface RowProps {
  item: QueueItem;
}

function Token({ item }: RowProps) {
  if (!item.token_no) return <span className="text-base font-semibold text-moss">Pending</span>;
  return <span className="font-serif text-[30px] font-semibold leading-none tracking-[-0.03em]">{item.token_no}</span>;
}

function complaint(item: QueueItem): string {
  return item.chief_complaint_en || "Not recorded";
}

/** Below the sm breakpoint each patient is one stacked card that links to the doctor card. */
function QueueCard({ item }: RowProps) {
  return (
    <li>
      <Link
        href={`/doctor/${item.id}`}
        className={`grid grid-cols-[minmax(3.5rem,auto)_1fr] gap-x-4 gap-y-2 rounded-2xl border border-rule bg-paper p-4 active:bg-white ${FOCUS_RING}`}
      >
        <span className="row-span-3 pt-1">
          <Token item={item} />
        </span>
        <span className="flex items-baseline justify-between gap-3">
          <span className="break-words font-serif text-xl font-semibold">{patientLabel(item.name, item.age, "Patient")}</span>
          <span className="shrink-0 text-sm font-semibold text-moss">{formatTime(item.created_at)}</span>
        </span>
        <span className="break-words text-lg">{complaint(item)}</span>
        <span>
          <StatusPill status={item.status} />
        </span>
      </Link>
    </li>
  );
}

function QueueRow({ item }: RowProps) {
  return (
    <tr className="group border-b border-rule last:border-b-0 hover:bg-paper">
      <th scope="row" className="w-24 py-4 pl-2 pr-4 text-left align-middle font-normal">
        <Token item={item} />
      </th>
      <td className="py-4 pr-4">
        <Link
          href={`/doctor/${item.id}`}
          className={`rounded font-serif text-xl font-semibold decoration-clay decoration-2 underline-offset-4 group-hover:underline ${FOCUS_RING}`}
        >
          {patientLabel(item.name, item.age, "Patient")}
        </Link>
      </td>
      <td className="py-4 pr-4 text-lg">{complaint(item)}</td>
      <td className="py-4 pr-4">
        <StatusPill status={item.status} />
      </td>
      <td className="py-4 pr-2 text-right text-base font-semibold tabular-nums text-moss">{formatTime(item.created_at)}</td>
    </tr>
  );
}

function QueueTable({ rows }: { rows: QueueItem[] }) {
  return (
    <table className="hidden w-full border-collapse text-left sm:table">
      <thead>
        <tr className="border-b-2 border-pine text-sm font-bold text-moss">
          <th scope="col" className="pb-3 pl-2">Token</th>
          <th scope="col" className="pb-3">Patient</th>
          <th scope="col" className="pb-3">Chief complaint</th>
          <th scope="col" className="pb-3">Status</th>
          <th scope="col" className="pb-3 pr-2 text-right">Arrived</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((item) => (
          <QueueRow key={item.id} item={item} />
        ))}
      </tbody>
    </table>
  );
}

function EmptyQueue() {
  return (
    <section aria-label="Today queue" className="rounded-3xl border border-dashed border-moss/50 px-6 py-14 text-center">
      <h2 className="font-serif text-3xl font-semibold tracking-[-0.02em]">No one is waiting</h2>
      <p className="mx-auto mt-3 max-w-md text-lg text-moss">
        Patients appear here as soon as they finish speaking at the kiosk.
      </p>
      <Link href="/kiosk" prefetch={false} className={`${staffButton("secondary")} mt-6`}>
        Open the patient kiosk
      </Link>
    </section>
  );
}

/** Sessions still running at the kiosk: one quiet line each, below the patients who are ready. */
function AtKioskList({ rows }: { rows: QueueItem[] }) {
  return (
    <section aria-labelledby="at-kiosk-title" className="rounded-2xl bg-paper/70 px-5 py-4">
      <h2 id="at-kiosk-title" className="text-base font-bold">
        At the kiosk now <span className="font-semibold text-moss">({rows.length})</span>
      </h2>
      <ul className="mt-2 divide-y divide-rule">
        {rows.map((item) => (
          <li key={item.id}>
            <Link
              href={`/doctor/${item.id}`}
              className={`flex items-center justify-between gap-4 rounded py-2.5 text-base hover:text-clay ${FOCUS_RING}`}
            >
              <span className="font-semibold">{patientLabel(item.name, item.age, "Name not given yet")}</span>
              <span className="tabular-nums text-moss">Started {formatTime(item.created_at)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function QueueList({ rows, isEmpty }: QueueListProps) {
  if (isEmpty) return <EmptyQueue />;
  if (rows.length === 0) return null;
  const { ready, atKiosk } = groupQueue(rows);
  return (
    <div className="space-y-8">
      {ready.length > 0 ? (
        <section aria-label="Today queue">
          <QueueTable rows={ready} />
          <ul className="space-y-3 sm:hidden">
            {ready.map((item) => (
              <QueueCard key={item.id} item={item} />
            ))}
          </ul>
        </section>
      ) : null}
      {atKiosk.length > 0 ? <AtKioskList rows={atKiosk} /> : null}
    </div>
  );
}
