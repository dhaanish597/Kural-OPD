"use client";

import { useEffect, type RefObject } from "react";
import { drawParticles, drawRibbon, drawVoicePulse, type Frame, type Lens, type Point } from "./paint";
import { createRevealPainter } from "./softLens";

export type SceneKind = "hero" | "bridge";

const ILLUSTRATIONS: Record<SceneKind, string> = {
  hero: "/images/landing/landscape-reveal.webp",
  bridge: "/images/landing/care-bridge-reveal.webp",
};
const sceneMotionAllowed = (preference: MediaQueryList) =>
  !preference.matches && document.getElementById("top")?.dataset.landingMotion !== "paused";

type Scene = { kind: SceneKind; size: Frame; pointer: Point | null; visible: boolean; image: HTMLImageElement };

function follow(lens: Lens, target: Point | null, size: Frame) {
  const aim = target ?? { x: size.width * .52, y: size.height * .61 };
  const dx = aim.x - lens.x;
  const dy = aim.y - lens.y;
  const length = Math.hypot(dx, dy);
  lens.amount += ((target ? 1 : 0) - lens.amount) * .17;
  lens.speed += (Math.min(1, length / 96) - lens.speed) * .22;
  if (length > 2) lens.rotation = Math.atan2(dy, dx);
  lens.x += dx * .22;
  lens.y += dy * .22;
}

function setDepth(art: HTMLElement, size: Frame, lens: Lens, motion: boolean) {
  if (!motion) {
    art.style.removeProperty("--scene-x");
    art.style.removeProperty("--scene-y");
    return;
  }
  const x = Math.round((lens.x - size.width * .5) * lens.amount * .022);
  const y = Math.round((lens.y - size.height * .5) * lens.amount * .02 + Math.min(260, window.scrollY) * .025);
  const depth = [["--scene-x", `${x}px`], ["--scene-y", `${y}px`]];
  for (const [name, value] of depth) {
    if (art.style.getPropertyValue(name) !== value) art.style.setProperty(name, value);
  }
}

function createPainter(ctx: CanvasRenderingContext2D, scene: Scene) {
  const canvas = ctx.canvas;
  const art = scene.kind === "hero" ? canvas.parentElement : null;
  const lens = { x: 0, y: 0, amount: 0, speed: 0, rotation: 0 };
  const showReveal = createRevealPainter();
  return (now: number, motion: boolean) => {
    const { size, image, pointer } = scene;
    if (!size.width || !size.height) return false;
    ctx.clearRect(0, 0, size.width, size.height);
    if (!motion) {
      canvas.dataset.reveal = "idle";
      lens.amount = 0;
      if (art) setDepth(art, size, lens, false);
      return false;
    }
    const time = now / 1000;
    follow(lens, pointer, size);
    if (art) {
      setDepth(art, size, lens, true);
      drawRibbon(ctx, size, time, lens);
      drawVoicePulse(ctx, size, time);
    }
    const revealed = showReveal(ctx, image, size, lens, time);
    ctx.font = "11px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    drawParticles(ctx, lens, time);
    const status = revealed && lens.amount > .65 ? "ready" : "idle";
    if (canvas.dataset.reveal !== status) canvas.dataset.reveal = status;
    return scene.kind === "hero" || pointer !== null || lens.amount >= .018;
  };
}

function createLoop(scene: Scene, paint: (now: number, motion: boolean) => boolean, motion: () => boolean) {
  let handle = 0;
  let last = 0;
  const tick = (now: number) => {
    handle = 0;
    if (!scene.visible || document.hidden || !motion()) return;
    if (now - last >= 1000 / 34) {
      last = now;
      if (!paint(now, true)) return;
    }
    handle = requestAnimationFrame(tick);
  };
  const stop = () => { cancelAnimationFrame(handle); handle = 0; };
  const wake = () => {
    if (!handle && scene.visible && !document.hidden && motion()) handle = requestAnimationFrame(tick);
  };
  const sync = () => {
    if (!motion()) {
      stop();
      paint(0, false);
    } else if (scene.kind === "hero" || scene.pointer) wake();
  };
  return { stop, wake, sync };
}

function watchSize(ctx: CanvasRenderingContext2D, scene: Scene, paint: () => void) {
  const resize = new ResizeObserver(([entry]) => {
    const ratio = Math.min(devicePixelRatio || 1, 1.5);
    scene.size = { width: entry.contentRect.width, height: entry.contentRect.height };
    ctx.canvas.width = Math.round(scene.size.width * ratio);
    ctx.canvas.height = Math.round(scene.size.height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    if (scene.visible) paint();
  });
  resize.observe(ctx.canvas);
  return resize;
}

function listen(canvas: HTMLCanvasElement, scene: Scene, motion: () => boolean, wake: () => void) {
  let touchEnd = 0;
  const point = (event: PointerEvent) => {
    if (!motion()) return;
    const bounds = canvas.getBoundingClientRect();
    scene.pointer = { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
    if (!scene.image.src) scene.image.src = ILLUSTRATIONS[scene.kind];
    wake();
  };
  const move = (event: PointerEvent) => { if (event.pointerType !== "touch") point(event); };
  const leave = (event: PointerEvent) => { if (event.pointerType !== "touch") scene.pointer = null; };
  const tap = (event: PointerEvent) => {
    if (event.pointerType !== "touch") return;
    point(event);
    clearTimeout(touchEnd);
    touchEnd = window.setTimeout(() => { scene.pointer = null; }, 1500);
  };
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerleave", leave);
  canvas.addEventListener("pointerup", tap);
  return () => {
    clearTimeout(touchEnd);
    canvas.removeEventListener("pointermove", move);
    canvas.removeEventListener("pointerleave", leave);
    canvas.removeEventListener("pointerup", tap);
  };
}

function setup(canvas: HTMLCanvasElement, kind: SceneKind) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const preference = matchMedia("(prefers-reduced-motion: reduce)");
  const motion = () => sceneMotionAllowed(preference);
  const scene: Scene = { kind, size: { width: 0, height: 0 }, pointer: null, visible: false, image: new Image() };
  const paint = createPainter(ctx, scene);
  const { stop, sync, wake } = createLoop(scene, paint, motion);
  const resize = watchSize(ctx, scene, () => paint(performance.now(), motion()));
  const cleanup = listen(canvas, scene, motion, wake);
  const update = () => {
    if (!motion() || !scene.visible || document.hidden) {
      scene.pointer = null;
      paint(0, false);
      stop();
    } else sync();
  };
  const intersection = new IntersectionObserver(([entry]) => { scene.visible = entry.isIntersecting; update(); });
  intersection.observe(canvas);
  document.addEventListener("visibilitychange", update);
  preference.addEventListener("change", update);
  window.addEventListener("kural-motion", update);
  return () => {
    stop();
    cleanup();
    resize.disconnect();
    intersection.disconnect();
    document.removeEventListener("visibilitychange", update);
    preference.removeEventListener("change", update);
    window.removeEventListener("kural-motion", update);
  };
}

export function useAsciiScene(canvas: RefObject<HTMLCanvasElement | null>, kind: SceneKind) {
  useEffect(() => canvas.current ? setup(canvas.current, kind) : undefined, [canvas, kind]);
}
