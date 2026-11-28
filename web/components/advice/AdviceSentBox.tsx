"use client";

import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";
import { FOCUS_RING } from "@/components/ui/focus";
import type { AdviceSendResult } from "@/lib/staffApi";

interface AdviceSentBoxProps {
  sent: AdviceSendResult;
}

export function AdviceSentBox({ sent }: AdviceSentBoxProps) {
  return (
    <div
      data-testid="advice-sent-box"
      className="flex flex-wrap items-center gap-6 rounded-2xl border-2 border-cobalt bg-paper p-5"
    >
      <div className="rounded-xl bg-white p-3">
        <QRCodeSVG value={sent.url} size={128} />
      </div>
      <div className="min-w-0 space-y-2">
        <p className="text-sm font-extrabold uppercase text-cobalt">Advice Voice Note Ready</p>
        <p className="break-words text-lg font-bold text-ink">Code: {sent.advice_code}</p>
        <Link
          href={`/a/${sent.advice_code}`}
          className={`inline-block break-all rounded-full border-2 border-ink bg-cobalt px-5 py-2 text-base font-bold text-white ${FOCUS_RING}`}
        >
          Open Patient Page (/a/{sent.advice_code})
        </Link>
      </div>
    </div>
  );
}
