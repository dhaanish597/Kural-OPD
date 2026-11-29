"use client";

import { useState } from "react";

export function MotionToggle({ className }: { className: string }) {
  const [paused, setPaused] = useState(false);
  function toggle() {
    const landing = document.getElementById("top");
    if (!landing) return;
    const next = !paused;
    landing.dataset.landingMotion = next ? "paused" : "running";
    setPaused(next);
    window.dispatchEvent(new Event("kural-motion"));
  }
  return <button className={className} type="button" aria-label="Pause decorative motion" aria-pressed={paused}
    title={paused ? "Resume motion" : "Pause motion"} onClick={toggle}>
    <span aria-hidden="true">{paused ? "▷" : "Ⅱ"}</span>
  </button>;
}
