"use client";

import { Captions } from "@/components/Captions";
import { SessionReply } from "@/lib/api";

interface TerminalProps {
  reply: SessionReply;
  onReset: () => void;
}

export function RedFlagScreen({ reply, onReset }: TerminalProps) {
  return (
    <main
      data-testid="red-flag-screen"
      className="flex min-h-screen flex-col items-center justify-center gap-8 bg-[#B91C1C] px-6 py-12 text-center text-white"
    >
      <span className="rounded-full border-2 border-white/80 bg-white/15 px-5 py-2 text-lg font-extrabold uppercase tracking-wider">
        அவசரம் · URGENT
      </span>
      <h1 className="max-w-2xl text-[32px] font-extrabold leading-snug sm:text-[42px]">
        {reply.reply.text}
      </h1>
      <p className="max-w-xl text-xl font-semibold text-white/95">
        This may be urgent. Please go to the emergency desk now. I have told the nurse.
      </p>
      <button
        type="button"
        onClick={onReset}
        className="mt-4 rounded-full border-4 border-white bg-white px-8 py-4 text-xl font-extrabold text-[#B91C1C] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amberpulse"
      >
        புதிய நோயாளி · New patient
      </button>
    </main>
  );
}

export function DoneScreen({ reply, onReset }: TerminalProps) {
  return (
    <main
      data-testid="done-screen"
      className="mx-auto flex min-h-screen max-w-2xl flex-col items-center justify-center gap-8 px-6 py-12 text-center"
    >
      <p className="text-xl font-bold uppercase tracking-wider text-cobalt">
        டோக்கன் எண் · Token Number
      </p>
      <div className="flex h-44 w-44 items-center justify-center rounded-full border-4 border-ink bg-lavender text-[76px] font-black text-ink shadow-[0_10px_0_#1A1A1A]">
        {reply.state.token_no ?? 1}
      </div>
      <Captions text={reply.reply.text} heardText={reply.heard_text} lang={reply.reply.lang} />
      <button
        type="button"
        onClick={onReset}
        className="mt-4 rounded-full border-4 border-ink bg-cobalt px-8 py-4 text-xl font-bold text-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amberpulse"
      >
        புதிய நோயாளி · New patient
      </button>
    </main>
  );
}

export function HandoffScreen({ reply, onReset }: TerminalProps) {
  return (
    <main
      data-testid="handoff-screen"
      className="mx-auto flex min-h-screen max-w-2xl flex-col items-center justify-center gap-8 px-6 py-12 text-center"
    >
      <div className="w-full rounded-3xl border-4 border-ink bg-lavender/60 p-8 shadow-[0_8px_0_#1A1A1A]">
        <Captions text={reply.reply.text} heardText={reply.heard_text} lang={reply.reply.lang} />
      </div>
      <button
        type="button"
        onClick={onReset}
        className="rounded-full border-4 border-ink bg-cobalt px-8 py-4 text-xl font-bold text-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amberpulse"
      >
        புதிய நோயாளி · New patient
      </button>
    </main>
  );
}
