"use client";

interface CaptionsProps {
  text: string;
  heardText: string | null;
  lang: "ta" | "en";
}

export function Captions({ text, heardText, lang }: CaptionsProps) {
  return (
    <section
      aria-live="polite"
      aria-atomic="true"
      className="mx-auto flex w-full max-w-2xl flex-col items-center gap-4 text-center"
    >
      <p
        lang={lang}
        className="text-[30px] font-bold leading-[1.35] tracking-tight text-ink sm:text-[36px]"
      >
        {text}
      </p>
      {heardText ? (
        <p className="max-w-xl border-l-2 border-amberpulse bg-white/60 px-5 py-3 text-[28px] leading-normal font-medium text-ink/75">
          {lang === "en" ? `Heard: ${heardText}` : `நான் கேட்டது: ${heardText}`}
        </p>
      ) : null}
    </section>
  );
}
