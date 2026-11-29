import type { FieldDisplay } from "@/lib/cardFields";

export const UNCLEAR_TEXT = "unclear, ask patient";

interface FieldValueProps {
  display: FieldDisplay;
  slot: string;
  /** Classes for a real value, for example red text for allergies. */
  valueClassName?: string;
}

/** Butter marker for a slot Kural could not confirm. Distinct from "None reported" on purpose. */
export function UnclearChip({ slot }: { slot: string }) {
  return (
    <span
      data-testid={`unclear-${slot}`}
      className="inline-block rounded-full border border-moss bg-butter px-3 py-0.5 text-base font-bold text-pine"
    >
      {UNCLEAR_TEXT}
    </span>
  );
}

/** One intake field: butter chip when unclear, quiet text when absent, plain "None reported" for a real no. */
export function FieldValue({ display, slot, valueClassName = "text-pine" }: FieldValueProps) {
  if (display.kind === "unclear") return <UnclearChip slot={slot} />;
  if (display.kind === "missing") return <span className="font-semibold text-moss">Not recorded</span>;
  if (display.kind === "none") return <span className="font-semibold text-pine">None reported</span>;
  return <span className={valueClassName}>{display.text}</span>;
}

interface FactChipProps {
  label: string;
  display: FieldDisplay;
  slot: string;
}

/** A compact "Duration: 2 days" fact that turns butter when the slot is unclear. */
export function FactChip({ label, display, slot }: FactChipProps) {
  const isUnclear = display.kind === "unclear";
  const tone = isUnclear ? "border-moss bg-butter" : "border-rule bg-cream";
  return (
    <span className={`rounded-full border px-4 py-1.5 text-base font-semibold text-moss ${tone}`}>
      {label}:{" "}
      {isUnclear ? (
        <span data-testid={`unclear-${slot}`} className="font-bold text-pine">
          {UNCLEAR_TEXT}
        </span>
      ) : (
        <span className="font-bold text-pine">
          <FieldValue display={display} slot={slot} />
        </span>
      )}
    </span>
  );
}
