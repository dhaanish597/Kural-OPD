"use client";

import { FormEvent, useState } from "react";
import { staffButton } from "@/components/ui/buttons";
import { FOCUS_RING } from "@/components/ui/focus";

interface PinFormProps {
  onSubmit: (pin: string) => void;
}

export function PinForm({ onSubmit }: PinFormProps) {
  const [pinInput, setPinInput] = useState("");

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    onSubmit(pinInput);
  };

  return (
    <form
      onSubmit={handleSubmit}
      data-testid="staff-pin-form"
      className="flex flex-col gap-4 rounded-2xl border border-rule bg-paper p-6 sm:flex-row sm:items-end"
    >
      <div className="flex-1 space-y-2">
        <label htmlFor="staff-pin" className="block text-lg font-bold">
          Staff PIN
        </label>
        <p className="text-base text-moss">The queue shows patient details, so it needs the clinic&apos;s staff PIN.</p>
        <input
          id="staff-pin"
          type="password"
          autoComplete="off"
          value={pinInput}
          onChange={(e) => setPinInput(e.target.value)}
          className={`w-full max-w-xs rounded-xl border-2 border-moss bg-white px-4 py-2.5 text-lg ${FOCUS_RING}`}
          placeholder="Enter PIN"
        />
      </div>
      <button type="submit" className={staffButton("primary")}>
        Unlock queue
      </button>
    </form>
  );
}
