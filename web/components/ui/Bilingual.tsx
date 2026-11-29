interface BilingualProps {
  ta: string;
  en: string;
  /** Classes for the English line; defaults to a smaller, quieter line under the Tamil. */
  enClassName?: string;
}

/**
 * Tamil first, English second. Patients read the Tamil; staff and visitors can follow the English.
 * Both lines are part of the accessible name, so "Try again" still finds a "மீண்டும் முயற்சி" button.
 */
export function Bilingual({ ta, en, enClassName = "text-[0.62em] font-semibold opacity-85" }: BilingualProps) {
  return (
    <span className="flex flex-col items-center leading-tight">
      <span lang="ta" className="font-tamil">
        {ta}
      </span>{" "}
      <span className={enClassName}>{en}</span>
    </span>
  );
}
