const STATUS_LABELS: Readonly<Record<string, string>> = {
  AWAITING_DOCTOR: "Awaiting doctor",
  RED_FLAG: "Red flag",
  IN_PROGRESS: "In progress",
  INCOMPLETE: "Incomplete",
  SEEN: "Seen",
  ADVICE_SENT: "Advice sent",
};

const CATEGORY_LABELS: Readonly<Record<string, string>> = {
  chest_pain: "Chest pain",
  breathlessness: "Breathlessness",
  stroke: "Stroke signs",
  severe_bleeding: "Severe bleeding",
  fainting: "Fainting",
  self_harm: "Self harm",
  pregnancy_bleeding: "Bleeding in pregnancy",
};

/** Turns a code such as "ADVICE_SENT" or "chest_pain" into sentence case words. */
export function humanizeCode(code: string): string {
  const words = code.split("_").filter((part) => part.length > 0).join(" ").toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** Human label for an encounter status code. */
export function statusLabel(status: string): string {
  return STATUS_LABELS[status] ?? humanizeCode(status);
}

/** Human label for a red-flag category code. */
export function categoryLabel(category: string): string {
  return CATEGORY_LABELS[category] ?? humanizeCode(category);
}

/** Visual weight of a queue status. Colour is never the only signal; the label always shows too. */
export type StatusTone = "urgent" | "waiting" | "active" | "attention" | "done";

const STATUS_TONES: Readonly<Record<string, StatusTone>> = {
  RED_FLAG: "urgent",
  AWAITING_DOCTOR: "waiting",
  IN_PROGRESS: "active",
  INCOMPLETE: "attention",
  SEEN: "done",
  ADVICE_SENT: "done",
};

/** Tone for an encounter status; unknown statuses stay visible as "active". */
export function statusTone(status: string): StatusTone {
  return STATUS_TONES[status] ?? "active";
}

const ROLE_LABELS: Readonly<Record<string, string>> = {
  patient: "Patient",
  kural: "Kural",
};

/** Speaker name for a transcript turn. */
export function roleLabel(role: string): string {
  return ROLE_LABELS[role] ?? humanizeCode(role);
}
