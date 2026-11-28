"use client";

import { NurseHeader } from "@/components/nurse/NurseHeader";
import { PinForm } from "@/components/nurse/PinForm";
import { QueueList } from "@/components/nurse/QueueList";
import { RedFlagAlerts } from "@/components/nurse/RedFlagAlerts";
import { useStaffPin } from "@/lib/staffPin";
import { useAlertSound } from "@/lib/useAlertSound";
import { isActiveAlert, useNurseQueue } from "@/lib/useNurseQueue";

export default function NurseQueuePage() {
  const { pin, savePin } = useStaffPin();
  const { soundOn, toggleSound } = useAlertSound();
  const { items, needsPin, error, dismiss } = useNurseQueue(pin);

  const pinnedAlerts = items.filter(isActiveAlert);
  const regularRows = items.filter((item) => !isActiveAlert(item));

  return (
    <main className="mx-auto min-h-screen max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      <NurseHeader soundOn={soundOn} onToggleSound={() => void toggleSound()} />

      {needsPin ? <PinForm onSubmit={savePin} /> : null}

      {error ? (
        <p role="alert" className="rounded-xl border-2 border-ink bg-amberpulse/40 px-4 py-3 text-lg font-bold">
          {error}
        </p>
      ) : null}

      <RedFlagAlerts alerts={pinnedAlerts} onDismiss={(id) => void dismiss(id)} />
      <QueueList rows={regularRows} isEmpty={items.length === 0} />
    </main>
  );
}
