import type { ReactNode } from "react";
import { Brand } from "@/components/ui/Brand";

type StageTone = "forest" | "alarm";

interface StageShellProps {
  children: ReactNode;
  /** Right side of the header, for example the question progress. */
  aside?: ReactNode;
  tone?: StageTone;
  testId?: string;
  /** Vertical layout of the content column. */
  align?: "center" | "spread";
}

const TONE_CLASS: Record<StageTone, string> = {
  forest: "bg-forest",
  alarm: "bg-alarm",
};

/**
 * The patient's side of Kural: the same dark green stage as the landing hero, with a faint glyph
 * landscape along the bottom edge so the kiosk and the landing read as one product.
 */
export function StageShell({ children, aside, tone = "forest", testId, align = "center" }: StageShellProps) {
  const layout = align === "spread" ? "justify-between" : "justify-center";
  return (
    <main
      data-testid={testId}
      className={`relative isolate flex min-h-[100svh] flex-col overflow-hidden text-cream ${TONE_CLASS[tone]}`}
    >
      {tone === "forest" ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-[34vh] bg-[url('/images/landing/hills-glyph.webp')] bg-[length:auto_100%] bg-bottom bg-repeat-x opacity-[0.16]"
        />
      ) : null}
      <header className="flex flex-wrap items-center justify-between gap-4 px-5 pt-5 sm:px-10 sm:pt-7">
        <Brand surface="stage" href={null} />
        {aside}
      </header>
      <div className={`mx-auto flex w-full max-w-4xl flex-1 flex-col items-center gap-8 px-5 py-8 text-center sm:px-10 ${layout}`}>
        {children}
      </div>
    </main>
  );
}
