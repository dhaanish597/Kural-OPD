"use client";

import { useEffect, useRef, useState } from "react";
import type { CSSProperties, KeyboardEvent, PointerEvent, RefObject } from "react";

type RevealPoint = { x: number; y: number };
type RevealController = {
  isRevealing: boolean;
  panelRef: RefObject<HTMLDivElement | null>;
  onPointerMove: (event: PointerEvent<HTMLDivElement>) => void;
  onPointerDown: (event: PointerEvent<HTMLDivElement>) => void;
  onKeyDown: (event: KeyboardEvent<HTMLDivElement>) => void;
};

function animateReveal(
  panelRef: RefObject<HTMLDivElement | null>, frameRef: RefObject<number | null>,
  current: RefObject<RevealPoint>, target: RefObject<RevealPoint>,
) {
  const panel = panelRef.current;
  if (!panel) return;
  current.current.x += (target.current.x - current.current.x) * 0.18;
  current.current.y += (target.current.y - current.current.y) * 0.18;
  panel.style.setProperty("--reveal-x", `${current.current.x}%`);
  panel.style.setProperty("--reveal-y", `${current.current.y}%`);
  const distance = Math.abs(target.current.x - current.current.x) + Math.abs(target.current.y - current.current.y);
  frameRef.current = distance > 0.08
    ? requestAnimationFrame(() => animateReveal(panelRef, frameRef, current, target))
    : null;
}

function scheduleReveal(
  panelRef: RefObject<HTMLDivElement | null>, frameRef: RefObject<number | null>,
  current: RefObject<RevealPoint>, target: RefObject<RevealPoint>,
) {
  if (frameRef.current === null) {
    frameRef.current = requestAnimationFrame(() => animateReveal(panelRef, frameRef, current, target));
  }
}

function moveReveal(
  panelRef: RefObject<HTMLDivElement | null>, frameRef: RefObject<number | null>,
  current: RefObject<RevealPoint>, target: RefObject<RevealPoint>, event: PointerEvent<HTMLDivElement>,
) {
  const panel = panelRef.current;
  if (!panel) return;
  const bounds = panel.getBoundingClientRect();
  if (!bounds.width || !bounds.height) return;
  target.current = {
    x: Math.max(0, Math.min(100, ((event.clientX - bounds.left) / bounds.width) * 100)),
    y: Math.max(0, Math.min(100, ((event.clientY - bounds.top) / bounds.height) * 100)),
  };
  scheduleReveal(panelRef, frameRef, current, target);
}

function moveRevealByKey(
  frameRef: RefObject<number | null>, current: RefObject<RevealPoint>, target: RefObject<RevealPoint>,
  event: KeyboardEvent<HTMLDivElement>, schedule: () => void,
): boolean {
  const offsets: Record<string, RevealPoint> = {
    ArrowUp: { x: 0, y: -8 }, ArrowDown: { x: 0, y: 8 },
    ArrowLeft: { x: -8, y: 0 }, ArrowRight: { x: 8, y: 0 },
  };
  const offset = offsets[event.key];
  if (!offset) return false;
  event.preventDefault();
  target.current = {
    x: Math.max(8, Math.min(92, target.current.x + offset.x)),
    y: Math.max(12, Math.min(88, target.current.y + offset.y)),
  };
  if (frameRef.current === null) schedule();
  return true;
}

function useRevealController(): RevealController {
  const [isRevealing, setIsRevealing] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<number | null>(null);
  const current = useRef<RevealPoint>({ x: 50, y: 50 });
  const target = useRef<RevealPoint>({ x: 50, y: 50 });
  const schedule = () => scheduleReveal(panelRef, frameRef, current, target);

  useEffect(() => () => {
    if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
  }, []);

  function handlePointer(event: PointerEvent<HTMLDivElement>) {
    setIsRevealing(true);
    moveReveal(panelRef, frameRef, current, target, event);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (moveRevealByKey(frameRef, current, target, event, schedule)) setIsRevealing(true);
  }

  return { isRevealing, panelRef, onPointerMove: handlePointer, onPointerDown: handlePointer, onKeyDown: handleKeyDown };
}

function Waveform({ bars, small = false }: { bars: number; small?: boolean }) {
  return (
    <div className={`reveal-wave${small ? " reveal-wave-small" : ""}`} aria-hidden="true">
      {Array.from({ length: bars }, (_, index) => {
        const height = small ? 8 + ((index * 23 + 5) % 22) : 10 + ((index * 31 + 13) % 31);
        return <i key={index} style={{ "--wave-height": `${height}px` } as CSSProperties} />;
      })}
    </div>
  );
}

function RevealBase() {
  return (
    <div className="reveal-base">
      <div className="reveal-kicker"><span className="voice-live-dot" /> ILLUSTRATIVE VOICE INTAKE</div>
      <div className="reveal-main-copy">
        <span className="reveal-label">PATIENT&apos;S WORDS · TAMIL</span>
        <p lang="ta">மூணு நாளா தலைவலி மற்றும் காய்ச்சல் இருக்கு.</p>
        <Waveform bars={46} />
      </div>
    </div>
  );
}

function RevealTranscript() {
  return (
    <div className="insight-transcript">
      <span className="reveal-label">VOICE TRANSCRIPT</span>
      <p lang="ta">மூணு நாளா <mark>தலைவலி</mark> மற்றும் <mark>காய்ச்சல்</mark> இருக்கு.</p>
      <Waveform bars={25} small />
    </div>
  );
}

function InsightDetails() {
  return (
    <div className="insight-details">
      <span className="reveal-label">DETAILS TO CONFIRM</span>
      <div><b>Symptoms</b><span>Headache · Fever</span></div>
      <div><b>Duration</b><span>3 days</span></div>
      <div><b>Next</b><span>Patient read-back</span></div>
    </div>
  );
}

function RevealUnderlay() {
  return (
    <div className="reveal-underlay" aria-hidden="true">
      <div className="reveal-kicker"><span className="reveal-check">✓</span> HEARD · CHECKED · CONFIRMED</div>
      <div className="reveal-insights"><RevealTranscript /><InsightDetails /></div>
      <div className="reveal-confirmed">
        <span className="confirm-mark">✓</span>
        <span><b>Patient confirms before handoff</b><small>Original voice stays with the clinician&apos;s view.</small></span>
        <span className="handoff-arrow">↗</span>
      </div>
    </div>
  );
}

function RevealInstructions() {
  return (
    <div className="reveal-caption">
      <span>01</span>
      <span className="reveal-interaction-hint">Move the pointer or use arrow keys to reveal the handoff.</span>
      <span className="reveal-static-hint">Patient words, context and confirmation, at a glance.</span>
    </div>
  );
}

function LiquidPanel({ controller }: { controller: RevealController }) {
  return (
    <div ref={controller.panelRef} className={`liquid-panel${controller.isRevealing ? " has-reveal" : ""}`} role="group" tabIndex={0}
      aria-label="Illustration of Tamil patient speech becoming details for confirmation before clinician handoff."
      onPointerMove={controller.onPointerMove} onPointerDown={controller.onPointerDown}
      onKeyDown={controller.onKeyDown} style={{ "--reveal-x": "50%", "--reveal-y": "50%" } as CSSProperties}>
      <div className="liquid-grid" aria-hidden="true" />
      <RevealBase />
      <RevealUnderlay />
      <p className="sr-only">The example voice says, “மூணு நாளா தலைவலி மற்றும் காய்ச்சல் இருக்கு.” Kural organizes headache, fever, and a three-day duration for patient confirmation before a clinician handoff. Kural does not diagnose.</p>
    </div>
  );
}

export function LiquidVoiceReveal() {
  const controller = useRevealController();
  return (
    <section className="story-beat reveal-beat" aria-labelledby="reveal-title">
      <div className="story-beat-heading">
        <span className="story-index">01 / A STORY, HEARD</span>
        <div><h3 id="reveal-title">Listen for what matters.</h3><p>A patient&apos;s own words stay close as Kural brings the details into view.</p></div>
      </div>
      <LiquidPanel controller={controller} />
      <RevealInstructions />
    </section>
  );
}
