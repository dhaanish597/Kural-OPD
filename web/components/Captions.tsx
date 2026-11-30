"use client";

interface CaptionsProps {
  text: string;
  heardText: string | null;
  lang: "ta" | "en";
  /** Render Kural's words as the page heading on screens that have no other h1. */
  asHeading?: boolean;
}

/**
 * What Kural just said, set large in Tamil serif so it reads like print, and underneath it what Kural
 * heard, so the patient can catch a mishearing before it goes to the doctor.
 */
export function Captions({ text, heardText, lang, asHeading = false }: CaptionsProps) {
  const Spoken = asHeading ? "h1" : "p";
  const heardLabel = lang === "en" ? `Heard: ${heardText}` : `நான் கேட்டது: ${heardText}`;
  return (
    <section aria-live="polite" aria-atomic="true" className="flex w-full max-w-3xl flex-col items-center gap-6">
      <Spoken
        lang={lang}
        className={`text-balance text-[28px] font-semibold leading-[1.35] text-cream sm:text-[44px] sm:leading-[1.45] ${
          lang === "ta" ? "font-tamil-serif" : "font-serif tracking-[-0.02em]"
        }`}
      >
        {text}
      </Spoken>
      {heardText ? (
        <p className="flex max-w-2xl items-start gap-3 text-left text-xl font-medium text-haze">
          <span aria-hidden="true" className="mt-[0.7em] h-0.5 w-8 shrink-0 bg-coral" />
          <span>{heardLabel}</span>
        </p>
      ) : null}
    </section>
  );
}
