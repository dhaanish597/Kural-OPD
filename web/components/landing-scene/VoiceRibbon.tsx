"use client";

import { useEffect, useId, useRef, useState, type RefObject } from "react";
import { sampleVoiceWave, voiceRibbonPath, type RibbonLayout } from "./voiceRibbonGeometry";
import styles from "./VoiceRibbon.module.css";

function readLayout(surface: HTMLElement): RibbonLayout | null {
  const care = surface.querySelector("#care-team");
  const safety = surface.querySelector("#landing-safety");
  const closing = surface.querySelector("#landing-closing");
  if (!care || !safety || !closing) return null;
  const base = surface.getBoundingClientRect();
  const lower = closing.getBoundingClientRect();
  return {
    width: Math.round(base.width),
    height: Math.round(base.height),
    careTop: Math.round(care.getBoundingClientRect().top - base.top),
    safetyTop: Math.round(safety.getBoundingClientRect().top - base.top),
    closingTop: Math.round(lower.top - base.top),
    closingBottom: Math.round(lower.bottom - base.top),
  };
}

function useRibbonLayout(svg: RefObject<SVGSVGElement | null>) {
  const [layout, setLayout] = useState<RibbonLayout | null>(null);
  useEffect(() => {
    const surface = svg.current?.parentElement;
    if (!surface) return;
    let previous = "";
    const measure = () => {
      const next = readLayout(surface);
      if (!next?.width || !next.height) return;
      const key = Object.values(next).join(":");
      if (key !== previous) {
        previous = key;
        setLayout(next);
      }
    };
    const observer = new ResizeObserver(measure);
    observer.observe(surface);
    surface.querySelectorAll("#journey, #care-team, #landing-safety, #landing-closing").forEach((section) => observer.observe(section));
    measure();
    return () => observer.disconnect();
  }, [svg]);
  return layout;
}

export function VoiceRibbon() {
  const svg = useRef<SVGSVGElement>(null);
  const route = useRef<SVGPathElement>(null);
  const bars = useRef<SVGPathElement>(null);
  const name = useId();
  const layout = useRibbonLayout(svg);
  const d = layout ? voiceRibbonPath(layout) : "";
  const routeId = `${name}-route`;
  const inkId = `${name}-ink`;

  useEffect(() => {
    if (d && route.current && bars.current) bars.current.setAttribute("d", sampleVoiceWave(route.current));
  }, [d]);

  return <svg ref={svg} className={styles.ribbon} data-testid="voice-thread" data-ribbon-ready={Boolean(layout)}
    viewBox={layout ? `0 0 ${layout.width} ${layout.height}` : undefined} aria-hidden="true" focusable="false">
    {layout && <>
      <defs>
        <path ref={route} id={routeId} data-ribbon-route="" d={d} pathLength={1000} />
        <linearGradient id={inkId} x1="10%" y1="0%" x2="88%" y2="100%">
          <stop stopColor="#8d5541" />
          <stop offset=".26" stopColor="#b27e5e" />
          <stop offset=".55" stopColor="#547b63" />
          <stop offset=".8" stopColor="#a46b4a" />
          <stop offset="1" stopColor="#c3ae82" />
        </linearGradient>
      </defs>
      <rect className={styles.closingGround} width={layout.width} y={layout.closingTop} height={layout.closingBottom - layout.closingTop} />
      <g stroke={`url(#${inkId})`}>
        <use className={styles.glow} href={`#${routeId}`} />
        <use className={styles.halo} href={`#${routeId}`} />
        <use className={styles.edge} href={`#${routeId}`} />
        <path ref={bars} className={styles.bars} data-ribbon-bars="" />
      </g>
      <path className={styles.pulse} data-ribbon-pulse="" d={d} pathLength={1000} />
      <text className={styles.words} dy="-7"><textPath href={`#${routeId}`} startOffset="2">In my own words · <tspan lang="ta" className={styles.tamilWords}>என் வார்த்தைகளில்</tspan></textPath></text>
    </>}
  </svg>;
}
