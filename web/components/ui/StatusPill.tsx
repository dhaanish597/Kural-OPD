import { statusLabel, statusTone, type StatusTone } from "@/lib/labels";

const DOT: Record<StatusTone, string> = {
  urgent: "bg-alarm",
  waiting: "bg-clay",
  active: "border-2 border-moss bg-transparent",
  attention: "bg-butter ring-1 ring-moss",
  done: "bg-pine",
};

interface StatusPillProps {
  status: string;
  testId?: string;
}

/** Encounter status as a dot plus words, so the state never depends on colour alone. */
export function StatusPill({ status, testId }: StatusPillProps) {
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap rounded-full border border-rule bg-paper px-3 py-1 text-sm font-bold text-pine">
      <span aria-hidden="true" className={`h-2.5 w-2.5 rounded-full ${DOT[statusTone(status)]}`} />
      <span data-testid={testId}>{statusLabel(status)}</span>
    </span>
  );
}
