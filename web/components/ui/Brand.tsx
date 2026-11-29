import Link from "next/link";
import { FOCUS_RING, FOCUS_RING_STAGE } from "@/components/ui/focus";

export type Surface = "stage" | "paper";

interface BrandProps {
  surface: Surface;
  /** Where the mark links to; patients go home, staff go back to the queue. */
  href?: string;
  /** Optional second part of the lockup, for example "Care desk". */
  section?: string;
}

const TONES: Record<Surface, { mark: string; text: string; focus: string; divider: string }> = {
  stage: { mark: "bg-cream text-forest", text: "text-cream", focus: FOCUS_RING_STAGE, divider: "text-haze" },
  paper: { mark: "bg-pine text-cream", text: "text-pine", focus: FOCUS_RING, divider: "text-moss" },
};

/** The Kural lockup used across the app: the Tamil "கு" mark and the serif wordmark. */
export function Brand({ surface, href = "/", section }: BrandProps) {
  const tone = TONES[surface];
  return (
    <Link
      href={href}
      prefetch={false}
      aria-label={section ? `Kural OPD, ${section}` : "Kural OPD home"}
      className={`inline-flex shrink-0 items-center gap-2.5 rounded-full ${tone.text} ${tone.focus}`}
    >
      <span
        aria-hidden="true"
        lang="ta"
        className={`grid h-9 w-9 place-items-center rounded-full font-tamil text-[15px] font-bold ${tone.mark}`}
      >
        கு
      </span>
      <span className="font-serif text-[26px] font-bold leading-none tracking-[-0.04em]">Kural</span>
      {section ? (
        <>
          <span aria-hidden="true" className={`text-xl ${tone.divider}`}>
            /
          </span>
          <span className="text-base font-bold">{section}</span>
        </>
      ) : null}
    </Link>
  );
}
