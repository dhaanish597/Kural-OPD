import type { AdviceDraft } from "@/lib/staffApi";

export interface SendGate {
  canSend: boolean;
  reason: string | null;
  tamilEdited: boolean;
}

const blocked = (reason: string): SendGate => ({ canSend: false, reason, tamilEdited: false });

/**
 * The doctor may send only a checked draft whose back-translation they have seen.
 * Editing the Tamil is allowed (the server re-checks drugs, numbers, units and negation),
 * but editing the English after drafting needs a new draft, because the check compares
 * against the English that was drafted.
 */
export function sendGate(draft: AdviceDraft | null, adviceEn: string, editedTa: string): SendGate {
  if (!draft) return blocked("Draft the Tamil advice first.");
  if (adviceEn.trim() !== draft.advice_en.trim()) return blocked("English changed. Draft again before sending.");
  if (!draft.back_translation_en.trim()) return blocked("No back-translation to review. Draft again.");
  // A flagged draft can be fixed by hand (for example a drug name written in Tamil letters):
  // once the Tamil is edited, Send opens and the server checks the edited text again.
  if (!draft.can_send && editedTa === draft.advice_ta) {
    return blocked("Fix the issues in the Tamil draft above, or draft again.");
  }
  if (!editedTa.trim()) return blocked("Tamil advice is empty.");
  return { canSend: true, reason: null, tamilEdited: editedTa !== draft.advice_ta };
}
