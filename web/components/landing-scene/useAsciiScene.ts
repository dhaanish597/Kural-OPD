"use client";

import { useEffect, type RefObject } from "react";
import { drawParticles, drawRibbon, drawVoicePulse, type Frame, type Lens, type Point } from "./paint";
import { createRevealPainter } from "./softLens";

const ILLUSTRATION = "/images/landing/landscape-reveal.webp";
const sceneMotionAllowed = (preference: MediaQueryList) =>
  !preference.matches && document.getElementById("top")?.dataset.landingMotion !== "paused";

type Scene = { size: Frame; pointer: Point | null; visible: boolean; image: HTMLImageElement };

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

function positionLabels(labels: HTMLElement, size: Frame, lens: Lens) {
  const x = Math.min(size.width - 220, Math.max(10, lens.x + 34));
  const y = Math.min(size.height - 92, Math.max(10, lens.y - 44));
  labels.style.transform = `translate(${x}px, ${y}px)`;
  labels.style.opacity = `${Math.max(0, (lens.amount - .24) / .76)}`;
}

function setDepth(art: HTMLElement, size: Frame, lens: Lens, motion: boolean) {
  if (!motion) {
    art.style.removeProperty("--scene-x");
    art.style.removeProperty("--scene-y");
    return;
  }
  const x = Math.round((lens.x - size.width * .5) * lens.amount * .022);
  const y = Math.round((lens.y - size.height * .5) * lens.amount * .02 + Math.min(260, window.scrollY) * .025);
  const depth = [ ["--scene-x", `${x}px`], ["--scene-y", `${y}px`] ];
  for (const [name, value] of depth) {
    if (art.style.getPropertyValue(name) !== value) art.style.setProperty(name, value);
  }
}

function createPainter(ctx: CanvasRenderingContext2D, labels: HTMLElement, manual: RefObject<boolean>, scene: Scene) {
  const canvas = ctx.canvas;
  const art = canvas.parentElement;
  const lens = { x: 0, y: 0, amount: 0, speed: 0, rotation: 0 };
  const showReveal = createRevealPainter();
  return (now: number, motion: boolean) => {
    const { size, image, pointer } = scene;
    if (!size.width || !size.height) return;
    const target = manual.current ? { x: size.width * .54, y: size.height * .62 } : pointer;
    const interaction = motion && target ? "active" : "idle";
    if (canvas.dataset.interaction !== interaction) canvas.dataset.interaction = interaction;
    ctx.clearRect(0, 0, size.width, size.height);
    if (!motion) {
      labels.style.opacity = "0";
      canvas.dataset.reveal = "idle";
      lens.amount = 0;
      if (art) setDepth(art, size, lens, false);
      return;
    }
    const time = now / 1000;
    follow(lens, target, size);
    if (art) setDepth(art, size, lens, true);
    drawRibbon(ctx, size, time, lens);
    drawVoicePulse(ctx, size, time);
    const revealed = showReveal(ctx, image, size, lens, time);
    drawParticles(ctx, lens, time);
    positionLabels(labels, size, lens);
    const status = revealed && lens.amount > .65 ? "ready" : "idle";
    if (canvas.dataset.reveal !== status) canvas.dataset.reveal = status;
  };
}

function createLoop(scene: Scene, paint: (now: number, motion: boolean) => void, motion: () => boolean) {
  let handle = 0;
  let last = 0;
  const tick = (now: number) => {
    handle = 0;
    if (!scene.visible || document.hidden) return;
    if (now - last >= 1000 / 34) { paint(now, true); last = now; }
    handle = requestAnimationFrame(tick);
  };
  const stop = () => cancelAnimationFrame(handle);
  const restart = () => {
    stop();
    if (!scene.visible || document.hidden) return;
    if (motion()) handle = requestAnimationFrame(tick);
    else paint(0, false);
  };
  return { stop, restart };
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

function listen(ctx: CanvasRenderingContext2D, scene: Scene, motion: () => boolean, manual: RefObject<boolean>, restart: () => void) {
  const canvas = ctx.canvas;
  const fine = matchMedia("(hover: hover) and (pointer: fine)");
  const load = () => { if (!scene.image.src) scene.image.src = ILLUSTRATION; };
  const point = (event: PointerEvent) => {
    if (!fine.matches || event.pointerType === "touch" || !motion()) return;
    const bounds = canvas.getBoundingClientRect();
    scene.pointer = { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
    load();
  };
  const leave = () => { scene.pointer = null; };
  const sync = () => {
    if (!motion()) leave();
    if (manual.current && motion()) load();
    restart();
  };
  canvas.addEventListener("pointermove", point);
  canvas.addEventListener("pointerleave", leave);
  canvas.addEventListener("kural-reveal", sync);
  window.addEventListener("kural-motion", sync);
  return () => {
    canvas.removeEventListener("pointermove", point);
    canvas.removeEventListener("pointerleave", leave);
    canvas.removeEventListener("kural-reveal", sync);
    window.removeEventListener("kural-motion", sync);
  };
}

function setup(canvas: HTMLCanvasElement, labels: HTMLElement, manual: RefObject<boolean>) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const preference = matchMedia("(prefers-reduced-motion: reduce)");
  const motion = () => sceneMotionAllowed(preference);
  const scene: Scene = { size: { width: 0, height: 0 }, pointer: null, visible: false, image: new Image() };
  const paint = createPainter(ctx, labels, manual, scene);
  const { stop, restart } = createLoop(scene, paint, motion);
  const resize = watchSize(ctx, scene, () => paint(performance.now(), motion()));
  const cleanup = listen(ctx, scene, motion, manual, restart);
  const intersection = new IntersectionObserver(([entry]) => { scene.visible = entry.isIntersecting; restart(); });
  intersection.observe(canvas);
  document.addEventListener("visibilitychange", restart);
  preference.addEventListener("change", restart);
  return () => {
    stop();
    cleanup();
    resize.disconnect();
    intersection.disconnect();
    document.removeEventListener("visibilitychange", restart);
    preference.removeEventListener("change", restart);
  };
}

export function useAsciiScene(canvas: RefObject<HTMLCanvasElement | null>, labels: RefObject<HTMLDivElement | null>, manual: RefObject<boolean>) {
  useEffect(() => canvas.current && labels.current ? setup(canvas.current, labels.current, manual) : undefined, [canvas, labels, manual]);
}
