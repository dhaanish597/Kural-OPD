import type { FieldDisplay } from "@/lib/cardFields";

export const UNCLEAR_TEXT = "unclear, ask patient";

interface FieldValueProps {
  display: FieldDisplay;
  slot: string;
  /** Classes for a real value, for example red text for allergies. */
  valueClassName?: string;
}

export function UnclearChip({ slot }: { slot: string }) {
  return (
    <span
      data-testid={`unclear-${slot}`}
      className="inline-block rounded-lg border-2 border-ink bg-amberpulse px-3 py-1 text-base font-extrabold text-ink"
    >
      {UNCLEAR_TEXT}
    </span>
  );
}

/** One intake field: amber chip when unclear, neutral text when absent or none. */
export function FieldValue({ display, slot, valueClassName = "text-ink" }: FieldValueProps) {
  if (display.kind === "unclear") return <UnclearChip slot={slot} />;
  if (display.kind === "missing") {
    return <span className="font-semibold text-ink/75">Not recorded</span>;
  }
  if (display.kind === "none") {
    return <span className="font-semibold text-ink">None reported</span>;
  }
  return <span className={valueClassName}>{display.text}</span>;
}

interface FactChipProps {
  label: string;
  display: FieldDisplay;
  slot: string;
}

/** A small "Duration: 2 days" chip that turns amber when the slot is unclear. */
export function FactChip({ label, display, slot }: FactChipProps) {
  const isUnclear = display.kind === "unclear";
  const tone = isUnclear ? "border-2 bg-amberpulse" : "border bg-paper";
  return (
    <span className={`rounded-lg border-ink px-3 py-1 ${tone}`}>
      {label}:{" "}
      {isUnclear ? (
        <span data-testid={`unclear-${slot}`}>{UNCLEAR_TEXT}</span>
      ) : (
        <FieldValue display={display} slot={slot} />
      )}
    </span>
  );
}
