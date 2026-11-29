export const chapters = [
  {
    label: "Speak",
    title: "It starts with a voice.",
    detail: "After giving consent, she describes her concern in her own words.",
  },
  {
    label: "Transcribe",
    title: "Her words take shape.",
    detail: "Kural transcribes her words and keeps the original recording with the intake.",
  },
  {
    label: "Understand",
    title: "The details come through.",
    detail: "Fixed rules check the Tamil transcript. Kural extracts the details, then checks the English gloss.",
  },
  {
    label: "Confirm",
    title: "She can set it right.",
    detail: "Kural reads back what it heard. She corrects the duration and confirms the update.",
  },
  {
    label: "Hand off",
    title: "The doctor has a clearer start.",
    detail: "The doctor gets an English summary with her original words, audio and any unclear details.",
  },
  {
    label: "Return advice",
    title: "Care speaks her language.",
    detail: "The doctor checks the Tamil draft and its English back-translation before sharing the text and voice note.",
  },
] as const;

export const tamilFragments = ["மூணு நாளா", "இருமல் இருக்கு.", "நேத்து மாத்திரை எடுக்கல."] as const;
export const sentenceEn = "I’ve had a cough for three days. I missed my tablet yesterday.";
export const correctionTa = "இல்ல, ரெண்டு நாள்தான்.";
export const adviceTa = "அடுத்த முறை வரும்போது உங்கள் மருந்துச் சீட்டைக் கொண்டு வாருங்கள்.";
export const adviceEn = "Bring your prescription when you return.";

export const cursorNames = {
  speech: "Transcribing",
  safety: "Safety",
  extract: "Extracting",
  confirm: "Patient",
  summary: "Summarizing",
  advice: "Reviewing",
} as const;

export type CursorId = keyof typeof cursorNames;
export type CursorTarget = { cursor: CursorId; node: string };

const choreography: readonly (readonly (readonly CursorTarget[])[])[] = [
  [
    [{ cursor: "speech", node: "wave" }],
    [{ cursor: "speech", node: "wave-end" }],
    [{ cursor: "speech", node: "wave-end" }],
  ],
  [
    [{ cursor: "speech", node: "fragment-0" }],
    [{ cursor: "speech", node: "fragment-1" }],
    [{ cursor: "speech", node: "fragment-2" }, { cursor: "safety", node: "transcript" }],
  ],
  [
    [{ cursor: "safety", node: "safety" }, { cursor: "speech", node: "transcript" }],
    [{ cursor: "safety", node: "safety" }, { cursor: "extract", node: "fragment-1" }],
    [{ cursor: "safety", node: "gloss" }, { cursor: "extract", node: "medication" }],
  ],
  [
    [{ cursor: "confirm", node: "readback" }, { cursor: "extract", node: "duration" }],
    [{ cursor: "confirm", node: "correction" }, { cursor: "extract", node: "duration" }],
    [{ cursor: "confirm", node: "corrected" }, { cursor: "summary", node: "receipt" }],
  ],
  [
    [{ cursor: "summary", node: "quote" }, { cursor: "confirm", node: "receipt" }],
    [{ cursor: "summary", node: "summary-grid" }, { cursor: "confirm", node: "quote" }],
    [{ cursor: "summary", node: "unclear" }, { cursor: "confirm", node: "receipt" }],
  ],
  [
    [{ cursor: "advice", node: "draft" }, { cursor: "summary", node: "quote" }],
    [{ cursor: "advice", node: "translation" }, { cursor: "summary", node: "source-audio" }],
    [{ cursor: "advice", node: "share" }, { cursor: "summary", node: "receipt" }],
  ],
];

export function targetsFor(stage: number, beat: number) {
  return choreography[stage][beat];
}
