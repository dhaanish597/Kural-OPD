"use client";

import { Captions } from "@/components/Captions";
import { Bilingual } from "@/components/ui/Bilingual";
import { stageButton } from "@/components/ui/buttons";
import { StageShell } from "@/components/ui/StageShell";
import type { SessionReply } from "@/lib/api";

interface TerminalProps {
  reply: SessionReply;
  onReset: () => void;
}

function NewPatientButton({ onReset, variant }: { onReset: () => void; variant: "quiet" | "onAlarm" }) {
  return (
    <button type="button" onClick={onReset} className={stageButton(variant)}>
      <Bilingual ta="புதிய நோயாளி" en="New patient" />
    </button>
  );
}

function AlertGlyph() {
  return (
    <svg aria-hidden="true" viewBox="0 0 48 48" className="h-20 w-20 fill-none stroke-cream" strokeWidth="3" strokeLinejoin="round">
      <path d="M24 5 45 42H3L24 5Z" />
      <path d="M24 19v11" strokeLinecap="round" />
      <circle cx="24" cy="35.5" r="1.8" className="fill-cream" />
    </svg>
  );
}

export function RedFlagScreen({ reply, onReset }: TerminalProps) {
  return (
    <StageShell tone="alarm" testId="red-flag-screen">
      <AlertGlyph />
      <p className="text-[44px] font-bold leading-none">
        <Bilingual ta="அவசரம்" en="Urgent" enClassName="mt-2 text-2xl font-bold" />
      </p>
      <h1 lang={reply.reply.lang} className="max-w-3xl text-balance font-tamil-serif text-[32px] font-semibold leading-[1.45] sm:text-[42px]">
        {reply.reply.text}
      </h1>
      <p className="max-w-xl text-xl font-semibold">
        This may be urgent. Please go to the emergency desk now. I have told the nurse.
      </p>
      <NewPatientButton onReset={onReset} variant="onAlarm" />
    </StageShell>
  );
}

export function DoneScreen({ reply, onReset }: TerminalProps) {
  const token = reply.state.token_no ?? 1;
  return (
    <StageShell testId="done-screen">
      <div className="flex flex-col items-center">
        <p className="text-2xl font-bold text-haze">
          <Bilingual ta="டோக்கன் எண்" en="Token number" />
        </p>
        <p className="font-serif text-[clamp(150px,30vw,260px)] font-semibold leading-[0.9] tracking-[-0.05em] text-coral">
          {token}
        </p>
      </div>
      <Captions text={reply.reply.text} heardText={reply.heard_text} lang={reply.reply.lang} asHeading />
      <NewPatientButton onReset={onReset} variant="quiet" />
    </StageShell>
  );
}

export function HandoffScreen({ reply, onReset }: TerminalProps) {
  return (
    <StageShell testId="handoff-screen">
      <Captions text={reply.reply.text} heardText={reply.heard_text} lang={reply.reply.lang} asHeading />
      <NewPatientButton onReset={onReset} variant="quiet" />
    </StageShell>
  );
}
