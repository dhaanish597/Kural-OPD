"use client";

import { useRef, useState } from "react";
import { useAsciiScene } from "./landing-scene/useAsciiScene";
import styles from "./AsciiScene.module.css";

export function AsciiScene() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const labels = useRef<HTMLDivElement>(null);
  const manual = useRef(false);
  const [opened, setOpened] = useState(false);
  useAsciiScene(canvas, labels, manual);

  function toggle() {
    manual.current = !manual.current;
    setOpened(manual.current);
    canvas.current?.dispatchEvent(new Event("kural-reveal"));
  }

  return <>
    <div className={styles.panorama} aria-hidden="true">
      <div className={styles.art} />
      <div className={styles.hills} />
      <div className={styles.clouds} data-testid="ascii-clouds" />
      <div className={styles.palms} />
      <canvas ref={canvas} data-testid="ascii-scene" data-interaction="idle" data-reveal="idle" />
      <div ref={labels} className={styles.trace}>
        <span>EXAMPLE TRANSCRIPT</span>
        <b lang="ta">மூணு நாளா இருமல்.</b>
        <span>COUGH / 3 DAYS REPORTED</span>
      </div>
      <div className={styles.shade} />
    </div>
    <div className={styles.explore}>
      <div id="voice-layer-example" className={styles.example} hidden={!opened}>
        <span>Illustrative transcript</span>
        <b lang="ta">மூணு நாளா இருமல் இருக்கு.</b>
        <small>Cough · 3 days reported · awaiting confirmation</small>
      </div>
      <button type="button" aria-pressed={opened} aria-controls="voice-layer-example" onClick={toggle}>
        <span aria-hidden="true">◎</span> Reveal the voice layer
      </button>
    </div>
  </>;
}
