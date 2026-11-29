import { useEffect, useRef, useState } from "react";
import { chapters } from "./story";

export function useScrollChapter() {
  const track = useRef<HTMLDivElement>(null);
  const pinned = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const container = track.current;
    const panel = pinned.current;
    if (!container || !panel) return;
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    const update = () => {
      frame = 0;
      if (preference.matches || document.getElementById("top")?.dataset.landingMotion === "paused") return;
      const distance = container.offsetHeight - panel.offsetHeight;
      if (distance <= 0) return;
      const offset = Number.parseFloat(getComputedStyle(panel).top) || 0;
      const fraction = Math.min(1, Math.max(0, (offset - container.getBoundingClientRect().top) / distance));
      panel.style.setProperty("--progress", String(fraction));
      setIndex(Math.min(chapters.length * 3 - 1, Math.floor(fraction * chapters.length * 3)));
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const watcher = new IntersectionObserver(([entry]) => { panel.dataset.playing = String(entry.isIntersecting); });
    watcher.observe(panel);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    window.addEventListener("kural-motion", schedule);
    preference.addEventListener("change", schedule);
    schedule();
    return () => {
      cancelAnimationFrame(frame);
      watcher.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("kural-motion", schedule);
      preference.removeEventListener("change", schedule);
    };
  }, []);

  return { track, pinned, stage: Math.floor(index / 3), beat: index % 3 };
}
