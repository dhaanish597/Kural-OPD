export type Point = { x: number; y: number };
export type Frame = { width: number; height: number };
export type Lens = Point & { amount: number; speed: number; rotation: number };

export function coverPanorama({ width, height }: Frame) {
  const artWidth = Math.max(width, height * 2);
  return { x: (width - artWidth) / 2, y: (height - artWidth / 2) / 2, width: artWidth, height: artWidth / 2 };
}

export function drawRibbon(ctx: CanvasRenderingContext2D, size: Frame, time: number, lens: Lens) {
  const art = coverPanorama(size);
  const reach = size.width < 620 ? 15 : 33;
  ctx.font = `${size.width < 620 ? 8 : 11}px monospace`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (let strand = 0; strand < 7; strand += 1) {
    ctx.fillStyle = strand % 3 === 0 ? "#ffe8af" : "#e5a38a";
    for (let step = 0; step <= reach * 3; step += 1) {
      const progress = step / (reach * 3);
      const swell = Math.sin(progress * Math.PI * 0.82) * 0.1;
      const x = art.x + art.width * (0.334 + progress * 0.666);
      const y = art.y + art.height * (0.53 - progress * 0.27
        + (Math.sin(progress * 14 - time * 1.2) * .68 + (strand - 3) * .13) * swell);
      const ripple = Math.max(0, 1 - Math.hypot(x - lens.x, y - lens.y) / 116) * lens.amount;
      ctx.globalAlpha = (0.42 + 0.56 * Math.pow((Math.sin(progress * 28 - time * 2.1 + strand) + 1) / 2, 2)) * (1 - ripple * 0.4);
      ctx.fillText(step % 13 === 0 ? "+" : strand === 3 && step % 3 === 0 ? ":" : "·", x, y - ripple * (strand - 3) * 5);
    }
  }
  ctx.globalAlpha = 1;
}

export function drawParticles(ctx: CanvasRenderingContext2D, lens: Lens, time: number) {
  if (lens.amount < .05) return;
  for (let i = 0; i < 24; i += 1) {
    const angle = i * 2.399 + time * (i % 2 ? .23 : -.15);
    const radius = (28 + (i * 43) % 158) * lens.amount;
    const x = lens.x + Math.cos(angle) * radius;
    const y = lens.y + Math.sin(angle) * radius * .70;
    ctx.globalAlpha = (.24 + .56 * Math.abs(Math.sin(i + time))) * lens.amount;
    ctx.fillStyle = i % 3 ? "#fff0c9" : "#f2a68a";
    ctx.fillText(i % 5 === 0 ? "+" : "·", x, y);
  }
  ctx.globalAlpha = 1;
}

export function drawVoicePulse(ctx: CanvasRenderingContext2D, size: Frame, time: number) {
  const { x, y, width, height } = coverPanorama(size);
  const scale = Math.max(.54, Math.min(1.18, width / 1130));
  ctx.fillStyle = "#ffe2a7";
  for (let i = 0; i < 7; i += 1) {
    const center = x + width * .346 + i * (7.2 * scale);
    const baseline = y + height * .526;
    const span = (2.2 + Math.sin(i / 6 * Math.PI) * 13 * (.64 + .36 * Math.sin(time * 4.4 + i * .69))) * scale;
    ctx.globalAlpha = .55 + .27 * Math.sin(i * .65 + time * 2);
    for (let offset = -span; offset <= span; offset += 3.2 * scale) {
      ctx.fillText(i % 3 === 1 && Math.abs(offset) < 3 ? "+" : "·", center, baseline + offset);
    }
  }
  ctx.globalAlpha = 1;
}
