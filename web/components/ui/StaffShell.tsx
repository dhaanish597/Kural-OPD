import type { ReactNode } from "react";
import { Brand } from "@/components/ui/Brand";

interface StaffShellProps {
  children: ReactNode;
  /** Controls on the right of the top bar, for example the alert sound toggle. */
  actions?: ReactNode;
  /** Narrower column for single-record pages such as the doctor card. */
  width?: "wide" | "record";
}

const WIDTH: Record<NonNullable<StaffShellProps["width"]>, string> = {
  wide: "max-w-6xl",
  record: "max-w-5xl",
};

/** The clinic's side of Kural: cream paper, pine ink, a quiet top bar and one content column. */
export function StaffShell({ children, actions, width = "wide" }: StaffShellProps) {
  const column = `mx-auto w-full px-4 sm:px-8 ${WIDTH[width]}`;
  return (
    <div className="min-h-screen bg-cream text-pine">
      <header className="border-b border-rule bg-paper">
        <div className={`${column} flex min-h-16 flex-wrap items-center justify-between gap-3 py-3`}>
          <Brand surface="paper" href="/nurse" section="Care desk" />
          {actions}
        </div>
      </header>
      <main className={`${column} space-y-8 pb-16 pt-8`}>{children}</main>
    </div>
  );
}
