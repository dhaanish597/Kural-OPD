/** How one intake field shows on the doctor card. */
export type FieldDisplay =
  | { kind: "unclear" }
  | { kind: "missing" }
  | { kind: "none" }
  | { kind: "value"; text: string };

/** Intake slots that have their own field on the doctor card. */
const CARD_SLOTS: readonly string[] = [
  "chief_complaint",
  "duration",
  "severity",
  "associated_symptoms",
  "medications",
  "allergies",
  "chronic_conditions",
];

/** A single value such as severity: unclear wins, then the value, else not recorded. */
export function scalarField(value: string | null, slot: string, unclear: readonly string[]): FieldDisplay {
  if (unclear.includes(slot)) return { kind: "unclear" };
  if (!value) return { kind: "missing" };
  return { kind: "value", text: value };
}

/** A list such as allergies: unclear wins, an empty answered list is "none reported". */
export function listField(values: readonly string[], slot: string, unclear: readonly string[]): FieldDisplay {
  if (unclear.includes(slot)) return { kind: "unclear" };
  if (values.length === 0) return { kind: "none" };
  return { kind: "value", text: values.join(", ") };
}

/** Unclear slots (for example sex or pregnancy) that the card has no field for. */
export function otherUnclearSlots(unclear: readonly string[]): string[] {
  return unclear.filter((slot) => !CARD_SLOTS.includes(slot));
}
