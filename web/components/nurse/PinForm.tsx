"use client";

import { FormEvent, useState } from "react";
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
      className="flex flex-wrap items-center gap-3 rounded-xl border border-[#c9c9c5] bg-white p-5"
    >
      <label htmlFor="staff-pin" className="text-lg font-bold text-ink">
        Staff PIN required:
      </label>
      <input
        id="staff-pin"
        type="password"
        value={pinInput}
        onChange={(e) => setPinInput(e.target.value)}
        className={`min-w-0 rounded-xl border-2 border-ink px-4 py-2 text-lg ${FOCUS_RING}`}
        placeholder="Enter PIN"
      />
      <button
        type="submit"
        className={`rounded-full bg-[#0041CA] px-6 py-3 text-lg font-bold text-white ${FOCUS_RING}`}
      >
        Unlock
      </button>
    </form>
  );
}
