"use client";

import { useEffect, useRef } from "react";
import styles from "./AsciiScene.module.css";

const GLYPHS = ["·", ":", "+", "*", "o", "#", "%"];
const WIDTH = 800;
const HEIGHT = 620;
type Point = { x: number; y: number };
type Scene = { pointer: Point | null; scroll: number; time: number; cols: number; rows: number };

function temple(x: number, y: number): number {
  const dx = Math.abs(x - 0.51);
  if (y < 0.13 || y > 0.75) return 0;
  if (y < 0.17) {
    const finial = Math.abs(Math.sin((x - 0.51) * 120)) > 0.75;
    return dx < 0.042 && finial ? 0.85 : 0;
  }
  const tiers = Math.floor((y - 0.16) / 0.085);
  const half = 0.035 + Math.max(0, tiers) * 0.018;
  if (dx > Math.min(0.17, half)) return 0;
  const band = ((y - 0.16) % 0.085 + 0.085) % 0.085;
  if (band < 0.012 || dx > half - 0.012) return 0.9;
  if (band > 0.066 && band < 0.08) return 0.65;
  if (y > 0.61 && dx < 0.023) return 0.14;
  const window = Math.abs(Math.sin((x - 0.51) * 95)) > 0.73;
  return window && band > 0.025 && band < 0.07 ? 0.78 : 0.35;
}

function landscape(x: number, y: number): number {
  const ridge = 0.75 + Math.sin(x * 12) * 0.035 + Math.sin(x * 23 + 1) * 0.014;
  if (y < ridge) return 0;
  const depth = Math.min(1, (y - ridge) / 0.24);
  return 0.16 + depth * 0.22 + Math.sin(x * 43 + y * 70) * 0.08;
}

function wave(x: number, y: number, time: number, scroll: number): number {
  const envelope = Math.exp(-Math.pow((x - 0.54) / 0.27, 2));
  const center = 0.48 + Math.sin(x * 24 - time * 0.7 + scroll * 2) * envelope * 0.075;
  const d = Math.abs(y - center);
  return d < 0.012 ? 1 : d < 0.03 ? 0.34 : 0;
}

function shrine(x: number, y: number, center: number): number {
  const dx = Math.abs(x - center);
  if (y < 0.52 || y > 0.78) return 0;
  const half = 0.02 + Math.floor((y - 0.52) / 0.055) * 0.012;
  if (dx > half) return 0;
  if (y > 0.70 && dx < 0.008) return 0.1;
  return (y * 100 % 5 < 1.3 || dx > half - 0.01) ? 0.78 : 0.32;
}

function palm(x: number, y: number): number {
  const dx = x - 0.19;
  const trunk = Math.abs(dx + (y - 0.45) * 0.055) < 0.008 && y > 0.43 && y < 0.78;
  const leaves = y > 0.30 && y < 0.48 && Math.abs(dx) < 0.14 && Math.abs(y - (0.39 + Math.abs(dx) * 0.35 + Math.sin(dx * 65) * 0.012)) < 0.012;
  return trunk || leaves ? 0.75 : 0;
}

function inkAt(x: number, y: number, scene: Scene): [number, string] {
  const building = temple(x, y);
  const ground = landscape(x, y);
  const tree = palm(x, y);
  const smallShrine = Math.max(shrine(x, y, 0.77), shrine(x, y, 0.32));
  const signal = wave(x, y, scene.time, scene.scroll);
  if (signal > 0.5) return [signal, "#f4a27e"];
  if (building > 0) return [building, "#f6e6c8"];
  if (tree > 0) return [tree, "#c5dfbb"];
  if (smallShrine > 0) return [smallShrine, "#d9dfbd"];
  if (ground > 0) return [ground, "#a1c9ae"];
  if (signal > 0) return [signal, "#91c6ab"];
  const sky = Math.sin(x * 32 + y * 50) * Math.cos(x * 18 - y * 31);
  return sky > 0.87 && y < 0.72 ? [0.14, "#8eb9a2"] : [0, ""];
}

function drawCharacter(ctx: CanvasRenderingContext2D, x: number, y: number, scene: Scene): void {
  const nx = x / (scene.cols - 1);
  const ny = y / (scene.rows - 1);
  const [density, color] = inkAt(nx, ny, scene);
  if (!density) return;
  const px = nx * WIDTH;
  const py = ny * HEIGHT;
  const dist = scene.pointer ? Math.hypot(px - scene.pointer.x, py - scene.pointer.y) : 999;
  const ripple = dist < 105 ? (1 - dist / 105) * 13 : 0;
  const angle = scene.pointer ? Math.atan2(py - scene.pointer.y, px - scene.pointer.x) : 0;
  const variation = (Math.sin(x * 24.7 + y * 12.3) + 1) * 0.8;
  const index = Math.min(GLYPHS.length - 1, Math.max(0, Math.floor(density * 6 + variation - 0.5)));
  ctx.globalAlpha = Math.min(0.94, 0.32 + density * 0.72);
  ctx.fillStyle = color;
  ctx.fillText(GLYPHS[index], px + Math.cos(angle) * ripple, py + Math.sin(angle) * ripple);
}

function render(ctx: CanvasRenderingContext2D, scene: Scene): void {
  ctx.clearRect(0, 0, WIDTH, HEIGHT);
  const fontSize = scene.cols < 60 ? 20 : 12;
  ctx.font = `${fontSize}px ui-monospace, SFMono-Regular, Menlo, monospace`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (let row = 0; row < scene.rows; row += 1) {
    for (let col = 0; col < scene.cols; col += 1) drawCharacter(ctx, col, row, scene);
  }
  ctx.globalAlpha = 1;
}

function createScrollHandler(canvas: HTMLCanvasElement, scene: Scene, paint: () => void, shouldPaint: () => boolean) {
  let scheduled = 0;
  const handle = () => {
    scene.scroll = Math.min(1, window.scrollY / Math.max(1, window.innerHeight));
    canvas.dataset.scroll = String(Math.round(scene.scroll * 100));
    if (!shouldPaint() || scheduled) return;
    scheduled = requestAnimationFrame(() => {
      scheduled = 0;
      if (shouldPaint()) paint();
    });
  };
  return { handle, cancel: () => cancelAnimationFrame(scheduled) };
}

function setupScene(canvas: HTMLCanvasElement): () => void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return () => undefined;
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const scene: Scene = { pointer: null, scroll: 0, time: 0, cols: 97, rows: 50 };
  let frame = 0;
  let previous = 0;
  let visible = true;
  const paint = () => render(ctx, scene);
  const tick = (now: number) => {
    if (now - previous > 48) { scene.time = now / 1000; paint(); previous = now; }
    frame = requestAnimationFrame(tick);
  };
  const start = () => { cancelAnimationFrame(frame); paint(); if (!motion.matches && visible && !document.hidden) frame = requestAnimationFrame(tick); };
  const resize = () => {
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
    const small = canvas.getBoundingClientRect().width < 500;
    scene.cols = small ? 51 : 97; scene.rows = small ? 29 : 50;
    canvas.width = WIDTH * ratio; canvas.height = HEIGHT * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0); paint();
  };
  const pointer = (event: PointerEvent) => {
    const rect = canvas.getBoundingClientRect();
    scene.pointer = { x: (event.clientX - rect.left) * WIDTH / rect.width, y: (event.clientY - rect.top) * HEIGHT / rect.height };
    canvas.dataset.interaction = "active"; if (motion.matches) paint();
  };
  const leave = () => { scene.pointer = null; canvas.dataset.interaction = "idle"; if (motion.matches) paint(); };
  const scroll = createScrollHandler(canvas, scene, paint, () => motion.matches && visible && !document.hidden);
  const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; start(); });
  observer.observe(canvas);
  resize(); scroll.handle(); start();
  canvas.addEventListener("pointermove", pointer); canvas.addEventListener("pointerleave", leave);
  window.addEventListener("resize", resize); window.addEventListener("scroll", scroll.handle, { passive: true });
  document.addEventListener("visibilitychange", start); motion.addEventListener("change", start);
  return () => { cancelAnimationFrame(frame); scroll.cancel(); observer.disconnect(); canvas.removeEventListener("pointermove", pointer); canvas.removeEventListener("pointerleave", leave); window.removeEventListener("resize", resize); window.removeEventListener("scroll", scroll.handle); document.removeEventListener("visibilitychange", start); motion.removeEventListener("change", start); };
}

export function AsciiScene() {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => canvas.current ? setupScene(canvas.current) : undefined, []);
  return <div className={styles.scene} aria-hidden="true"><div className={styles.upper}><span>ஒரு குரல் · ONE VOICE</span><span>TAMIL NADU / OPD</span></div><canvas ref={canvas} data-testid="ascii-scene" data-interaction="idle" data-scroll="0" /><noscript><pre className={styles.fallback}>{`        +
       /+\\
      /++\\
     /++++\\
    |: : :|
    |: : :|
  ~~~~~~~~~~~`}</pre></noscript><div className={styles.lower}><span>WORDS BECOME UNDERSTANDING</span><span>MOVE OR TOUCH TO EXPLORE</span></div></div>;
}
