import { FOCUS_RING, FOCUS_RING_ALARM, FOCUS_RING_STAGE } from "@/components/ui/focus";

const BASE =
  "inline-flex items-center justify-center gap-3 rounded-full font-bold transition-[transform,background-color,border-color] duration-150 active:scale-[0.98] motion-reduce:transition-none disabled:cursor-not-allowed disabled:active:scale-100";

/** Faded disabled look; the stage primary has its own muted state instead. */
const FADE_WHEN_DISABLED = "disabled:opacity-45";

export type StageVariant = "primary" | "quiet" | "onAlarm";

const STAGE: Record<StageVariant, string> = {
  primary: `bg-coral text-forest hover:bg-coral-light disabled:bg-cream/15 disabled:text-haze ${FOCUS_RING_STAGE}`,
  quiet: `border-2 border-cream/60 text-cream hover:border-cream hover:bg-cream/10 ${FADE_WHEN_DISABLED} ${FOCUS_RING_STAGE}`,
  onAlarm: `bg-cream text-alarm hover:bg-white ${FADE_WHEN_DISABLED} ${FOCUS_RING_ALARM}`,
};

const STAGE_SIZE = {
  /** Patient screens: at least 64 px tall so it is easy to hit on a kiosk. */
  lg: "min-h-16 px-8 py-3 text-xl",
  /** Staff controls placed on a stage panel, such as the doctor's advice composer. */
  md: "min-h-11 px-5 py-2 text-base",
} as const;

/** Pill for the forest stage. */
export function stageButton(variant: StageVariant = "primary", size: keyof typeof STAGE_SIZE = "lg"): string {
  return `${BASE} ${STAGE_SIZE[size]} ${STAGE[variant]}`;
}

export type StaffVariant = "primary" | "secondary" | "onAlarm" | "onAlarmQuiet";

const STAFF: Record<StaffVariant, string> = {
  primary: `bg-pine text-cream hover:bg-forest ${FOCUS_RING}`,
  secondary: `border border-moss bg-paper text-pine hover:border-pine hover:bg-white ${FOCUS_RING}`,
  onAlarm: `bg-cream text-alarm hover:bg-white ${FOCUS_RING_ALARM}`,
  onAlarmQuiet: `border-2 border-cream/70 text-cream hover:border-cream hover:bg-white/10 ${FOCUS_RING_ALARM}`,
};

/** Compact pill for staff screens; still at least 44 px tall for touch. */
export function staffButton(variant: StaffVariant = "primary"): string {
  return `${BASE} ${FADE_WHEN_DISABLED} min-h-11 px-5 py-2 text-base ${STAFF[variant]}`;
}
