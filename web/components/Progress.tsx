"use client";

interface ProgressProps {
  current: number;
  total: number;
}

export function Progress({ current, total }: ProgressProps) {
  const safeTotal = Math.max(1, total);
  const clamped = Math.min(Math.max(0, current), safeTotal);

  return (
    <div
      className="flex flex-col items-center gap-2"
      role="progressbar"
      aria-label={`Question ${clamped} of ${safeTotal}`}
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={safeTotal}
    >
      <div className="flex items-center gap-2.5">
        {Array.from({ length: safeTotal }).map((_, idx) => {
          const filled = idx < clamped;
          const active = idx === clamped;
          return (
            <span
              key={idx}
              className={
                filled
                  ? "h-3.5 w-3.5 rounded-full bg-cobalt"
                  : active
                    ? "h-4 w-4 rounded-full border-2 border-cobalt bg-lavender"
                    : "h-3 w-3 rounded-full border-2 border-ink/30 bg-transparent"
              }
            />
          );
        })}
      </div>
      <p className="text-sm font-semibold text-ink/75">
        கேள்வி {clamped} / {safeTotal}
      </p>
    </div>
  );
}
