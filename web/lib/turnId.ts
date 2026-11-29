/** One recorded answer and the id the server uses to recognise a retry of it. */
export interface RecordedTurn {
  blob: Blob;
  id: string;
}

/** Works without a secure context (crypto.randomUUID needs HTTPS or localhost). */
export function newTurnId(): string {
  const rand = Math.random().toString(36).slice(2, 12);
  return `${Date.now().toString(36)}-${rand}`;
}

/** Re-sending the same recording keeps its id, so the server replays instead of re-processing it. */
export function turnFor(previous: RecordedTurn | null, blob: Blob, makeId: () => string = newTurnId): RecordedTurn {
  if (previous && previous.blob === blob) return previous;
  return { blob, id: makeId() };
}
