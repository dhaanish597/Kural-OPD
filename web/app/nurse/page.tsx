"use client";

import { NurseHeader, SoundToggle } from "@/components/nurse/NurseHeader";
import { PinForm } from "@/components/nurse/PinForm";
import { QueueList } from "@/components/nurse/QueueList";
import { RedFlagAlerts } from "@/components/nurse/RedFlagAlerts";
import { StaffShell } from "@/components/ui/StaffShell";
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
    <StaffShell actions={<SoundToggle soundOn={soundOn} onToggleSound={() => void toggleSound()} />}>
      <NurseHeader items={items} />

      {needsPin ? <PinForm onSubmit={savePin} /> : null}

      {error ? (
        <p role="alert" className="rounded-2xl border-l-[6px] border-alarm bg-paper px-5 py-4 text-lg font-bold">
          {error}
        </p>
      ) : null}

      <RedFlagAlerts alerts={pinnedAlerts} onDismiss={(id) => void dismiss(id)} />
      <QueueList rows={regularRows} isEmpty={items.length === 0 && !error} />
    </StaffShell>
  );
}
