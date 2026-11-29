"use client";

import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";
import { staffButton } from "@/components/ui/buttons";
import type { AdviceSendResult } from "@/lib/staffApi";

interface AdviceSentBoxProps {
  sent: AdviceSendResult;
}

export function AdviceSentBox({ sent }: AdviceSentBoxProps) {
  return (
    <div data-testid="advice-sent-box" className="flex flex-wrap items-center gap-6 rounded-3xl bg-cream p-5 text-pine sm:p-6">
      <div className="rounded-2xl bg-white p-3">
        <QRCodeSVG value={sent.url} size={128} />
      </div>
      <div className="min-w-0 space-y-2">
        <p className="font-serif text-2xl font-semibold">Voice note ready</p>
        <p className="text-base text-moss">The patient scans this code to hear the advice at home.</p>
        <p className="break-words text-lg font-bold">Code: {sent.advice_code}</p>
        <Link href={`/a/${sent.advice_code}`} className={`${staffButton("primary")} break-all`}>
          Open patient page (/a/{sent.advice_code})
        </Link>
      </div>
    </div>
  );
}
