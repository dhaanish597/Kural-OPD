import { coverPanorama, type Frame, type Lens } from "./paint";

const TWO_PI = Math.PI * 2;
const BUFFER = 512;

function liquidPath(ctx: CanvasRenderingContext2D, lens: Lens, radius: number, time: number) {
  ctx.beginPath();
  for (let i = 0; i <= 80; i += 1) {
    const a = i * TWO_PI / 80;
    const wobble = 1 + .115 * Math.sin(a * 3 + time * 1.7) + .065 * Math.cos(a * 5 - time * 1.03);
    const along = Math.cos(a) * radius * wobble * (1 + lens.speed * .38);
    const across = Math.sin(a) * radius * wobble * (.78 - lens.speed * .11);
    const x = BUFFER / 2 + along * Math.cos(lens.rotation) - across * Math.sin(lens.rotation);
    const y = BUFFER / 2 + along * Math.sin(lens.rotation) + across * Math.cos(lens.rotation);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

export function createRevealPainter() {
  const layer = document.createElement("canvas");
  layer.width = layer.height = BUFFER;
  const brush = layer.getContext("2d");
  return (ctx: CanvasRenderingContext2D, image: HTMLImageElement, frame: Frame, lens: Lens, time: number) => {
    if (!brush || lens.amount < .018 || !image.naturalWidth) return false;
    const art = coverPanorama(frame);
    const left = lens.x - BUFFER / 2;
    const top = lens.y - BUFFER / 2;
    const radius = Math.min(149, frame.width * .28) * lens.amount;
    brush.clearRect(0, 0, BUFFER, BUFFER);
    brush.save();
    brush.filter = `blur(${4 + 5 * lens.speed}px)`;
    brush.fillStyle = "#fff";
    liquidPath(brush, lens, radius, time);
    brush.fill();
    brush.restore();
    brush.save();
    brush.globalCompositeOperation = "source-in";
    brush.drawImage(image, art.x - left + lens.speed * 4, art.y - top, art.width, art.height);
    brush.restore();
    ctx.drawImage(layer, left, top);
    return true;
  };
}
