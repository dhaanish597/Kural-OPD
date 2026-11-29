export const chapters = [
  {
    label: "Speak",
    title: "It starts with a voice.",
    detail: "After giving consent, a patient describes her concern in the words she uses at home.",
    signal: "A turn of speech",
  },
  {
    label: "Transcribe",
    title: "Her words take shape.",
    detail: "Speech recognition writes down what she said. The original recording stays with the intake.",
    signal: "Tamil transcript",
  },
  {
    label: "Understand",
    title: "The details come through.",
    detail: "Fixed rules scan the transcript first. Extraction structures the details, then the rules scan the English gloss, too.",
    signal: "Safety and extraction",
  },
  {
    label: "Confirm",
    title: "She can set it right.",
    detail: "Kural reads back what it heard. The patient corrects the duration and confirms the updated details.",
    signal: "Spoken read-back",
  },
  {
    label: "Hand off",
    title: "The doctor has a clearer start.",
    detail: "The care team gets a structured English summary with the original Tamil words and audio. Unclear details stay visible.",
    signal: "English doctor summary",
  },
  {
    label: "Return advice",
    title: "Care speaks her language.",
    detail: "The doctor writes advice, checks the Tamil draft and its English back-translation, then shares the Tamil text and voice note.",
    signal: "Reviewed Tamil advice",
  },
] as const;

export const tamilFragments = ["மூணு நாளா", "இருமல் இருக்கு.", "நேத்து மாத்திரை எடுக்கல."] as const;
export const sentenceEn = "I’ve had a cough for three days. I missed my tablet yesterday.";
export const correctionTa = "இல்ல, ரெண்டு நாள்தான்.";
export const adviceTa = "அடுத்த முறை வரும்போது உங்கள் மருந்துச் சீட்டைக் கொண்டு வாருங்கள்.";
export const adviceEn = "Bring your prescription when you return.";

export const cursorNames = {
  speech: "Speech recognition",
  safety: "Safety rules",
  extract: "Clinical extraction",
  confirm: "Patient",
  summary: "Summary assembly",
  advice: "Reviewed advice",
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
