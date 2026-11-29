"use client";

import { useRef } from "react";
import { useAsciiScene, type SceneKind } from "./landing-scene/useAsciiScene";
import styles from "./AsciiScene.module.css";

export function AsciiScene({ kind = "hero" }: { kind?: SceneKind }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useAsciiScene(canvas, kind);

  return <div className={styles.panorama} data-scene={kind} aria-hidden="true">
    <div className={styles.art} />
    {kind === "hero" && <>
      <div className={styles.hills} />
      <div className={styles.clouds} data-testid="ascii-clouds" />
      <div className={styles.palms} />
    </>}
    <canvas ref={canvas} data-testid={kind === "hero" ? "ascii-scene" : "care-art-reveal"} data-reveal="idle" />
    <div className={styles.shade} />
  </div>;
}
