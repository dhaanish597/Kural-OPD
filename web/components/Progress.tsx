"use client";

interface ProgressProps {
  current: number;
  total: number;
}

function dotClass(index: number, current: number): string {
  if (index < current) return "h-3 w-3 bg-cream";
  if (index === current) return "h-3.5 w-3.5 border-2 border-coral bg-transparent";
  return "h-2.5 w-2.5 bg-cream/25";
}

/** Question count for the intake, shown in the kiosk header. */
export function Progress({ current, total }: ProgressProps) {
  const safeTotal = Math.max(1, total);
  const clamped = Math.min(Math.max(0, current), safeTotal);

  return (
    <div
      className="flex items-center gap-3"
      role="progressbar"
      aria-label={`Question ${clamped} of ${safeTotal}`}
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={safeTotal}
    >
      <div className="flex items-center gap-2">
        {Array.from({ length: safeTotal }, (_, idx) => (
          <span key={idx} className={`rounded-full ${dotClass(idx, clamped)}`} />
        ))}
      </div>
      <p lang="ta" className="font-tamil text-lg font-semibold text-haze">
        கேள்வி {clamped} / {safeTotal}
      </p>
    </div>
  );
}
