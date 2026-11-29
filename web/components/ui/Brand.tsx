import Link from "next/link";
import { FOCUS_RING, FOCUS_RING_STAGE } from "@/components/ui/focus";

export type Surface = "stage" | "paper";

interface BrandProps {
  surface: Surface;
  /** Where the mark links to; `null` renders a plain, non-interactive mark. */
  href?: string | null;
  /** Optional second part of the lockup, for example "Care desk". */
  section?: string;
}

const TONES: Record<Surface, { mark: string; text: string; focus: string; divider: string }> = {
  stage: { mark: "bg-cream text-forest", text: "text-cream", focus: FOCUS_RING_STAGE, divider: "text-haze" },
  paper: { mark: "bg-pine text-cream", text: "text-pine", focus: FOCUS_RING, divider: "text-moss" },
};

function Lockup({ surface, section }: Pick<BrandProps, "surface" | "section">) {
  const tone = TONES[surface];
  return (
    <>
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
    </>
  );
}

/**
 * The Kural lockup used across the app: the Tamil "கு" mark and the serif wordmark. Pass
 * `href={null}` on patient screens so a stray tap cannot leave an intake in progress.
 */
export function Brand({ surface, href = "/", section }: BrandProps) {
  const tone = TONES[surface];
  const layout = `inline-flex shrink-0 items-center gap-2.5 rounded-full ${tone.text}`;
  if (href === null) {
    return (
      <span className={layout}>
        <Lockup surface={surface} section={section} />
      </span>
    );
  }
  return (
    <Link
      href={href}
      prefetch={false}
      aria-label={section ? `Kural OPD, ${section}` : "Kural OPD home"}
      className={`${layout} ${tone.focus}`}
    >
      <Lockup surface={surface} section={section} />
    </Link>
  );
}
