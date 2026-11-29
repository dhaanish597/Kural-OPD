import { useEffect, useRef, useState } from "react";
import { cursorNames, targetsFor, type CursorId } from "./story";
import styles from "./WorkBench.module.css";

type Point = { x: number; y: number };
type CursorPoints = Partial<Record<CursorId, Point>>;

function measureTarget(target: Element, frame: DOMRect, index: number): Point {
  const rect = target.getBoundingClientRect();
  const left = rect.left - frame.left + rect.width * (index === 0 ? 0.54 : 0.37);
  const top = rect.bottom - frame.top - Math.min(12, rect.height * 0.36);
  const maxLeft = frame.width - Math.min(140, frame.width * 0.39);
  return {
    x: Math.min(maxLeft, Math.max(10, left)),
    y: Math.min(frame.height - 35, Math.max(12, top)),
  };
}

function joinPoints(points: CursorPoints): string | null {
  const [from, to] = Object.values(points);
  if (!from || !to) return null;
  const middle = (from.x + to.x) / 2;
  return `M ${from.x} ${from.y} C ${middle} ${from.y}, ${middle} ${to.y}, ${to.x} ${to.y}`;
}

function useCursorPoints(stage: number, beat: number) {
  const overlay = useRef<HTMLDivElement>(null);
  const [points, setPoints] = useState<CursorPoints>({});
  useEffect(() => {
    const layer = overlay.current;
    const bench = layer?.parentElement;
    if (!layer || !bench) return;
    const measure = () => {
      const frame = layer.getBoundingClientRect();
      const next: CursorPoints = {};
      targetsFor(stage, beat).forEach(({ cursor, node }, index) => {
        const target = bench.querySelector(`[data-node="${node}"]`);
        if (target) next[cursor] = measureTarget(target, frame, index);
      });
      setPoints(next);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(bench);
    return () => observer.disconnect();
  }, [stage, beat]);
  return { overlay, points };
}

export function CursorOverlay({ stage, beat }: { stage: number; beat: number }) {
  const { overlay, points } = useCursorPoints(stage, beat);
  const path = joinPoints(points);
  const cursors = Object.entries(cursorNames);
  return <div className={styles.overlay} ref={overlay} aria-hidden="true">
    {path && <svg className={styles.connector} key={`${stage}-${beat}`}><path d={path} pathLength={1} /></svg>}
    {cursors.map(([id, label]) => {
      const point = points[id as CursorId];
      return <div className={styles.cursor} data-cursor={id} data-testid={`journey-cursor-${id}`} key={id}
        data-active={Boolean(point)} style={point && { transform: `translate3d(${point.x}px, ${point.y}px, 0)` }}>
        <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M1 1l5 13 2.2-5.6L14 6 1 1Z" /></svg>
        <span>{label}</span>
      </div>;
    })}
    <div className={styles.mobileLegend}>
      {cursors.filter(([id]) => points[id as CursorId]).map(([id, label]) => <span key={id} data-cursor={id}>{label}</span>)}
    </div>
  </div>;
}
