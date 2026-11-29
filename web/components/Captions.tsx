"use client";

interface CaptionsProps {
  text: string;
  heardText: string | null;
  lang: "ta" | "en";
}

/**
 * What Kural just said, set large in Tamil serif so it reads like print, and underneath it what Kural
 * heard, so the patient can catch a mishearing before it goes to the doctor.
 */
export function Captions({ text, heardText, lang }: CaptionsProps) {
  const heardLabel = lang === "en" ? `Heard: ${heardText}` : `நான் கேட்டது: ${heardText}`;
  return (
    <section aria-live="polite" aria-atomic="true" className="flex w-full max-w-3xl flex-col items-center gap-6">
      <p
        lang={lang}
        className={`text-balance text-[32px] font-semibold leading-[1.45] text-cream sm:text-[44px] ${
          lang === "ta" ? "font-tamil-serif" : "font-serif tracking-[-0.02em]"
        }`}
      >
        {text}
      </p>
      {heardText ? (
        <p className="flex max-w-2xl items-start gap-3 text-left text-xl font-medium text-haze">
          <span aria-hidden="true" className="mt-[0.7em] h-0.5 w-8 shrink-0 bg-coral" />
          <span>{heardLabel}</span>
        </p>
      ) : null}
    </section>
  );
}
