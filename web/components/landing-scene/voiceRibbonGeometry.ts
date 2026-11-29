export type RibbonLayout = {
  width: number;
  height: number;
  careTop: number;
  safetyTop: number;
  closingTop: number;
  closingBottom: number;
};

type Point = [number, number];

const round = (value: number) => Math.round(value * 10) / 10;

export function voiceRibbonPath(layout: RibbonLayout): string {
  const { width, height, careTop, safetyTop, closingTop, closingBottom } = layout;
  const narrow = width < 680;
  const intro = Math.min(narrow ? 112 : 182, careTop * .18);
  const care = safetyTop - careTop;
  const safety = closingTop - safetyTop;
  const closing = closingBottom - closingTop;
  const endY = Math.max(closingBottom, height - 20);
  const point = ([x, y]: Point) => `${round(x * width)} ${round(y)}`;
  const curve = (...points: Point[]) => `C ${points.map(point).join(" ")}`;
  return [
    `M ${point([.038, Math.min(32, intro * .32)])}`,
    curve([.10, 24], [narrow ? .35 : .22, 28], [narrow ? .30 : .215, intro * .56]),
    curve([.26, intro * 1.13], [.055, intro * 1.19], [.078, intro * .65]),
    curve([.10, intro * .23], [.26, intro * .64], [.38, intro * 1.02]),
    curve([.60, intro * 1.73], [.91, intro * 1.55], [.87, careTop * .25]),
    curve([.83, careTop * .38], [.08, careTop * .40], [.13, careTop * .56]),
    curve([.17, careTop * .69], [.94, careTop * .72], [.86, careTop * .86]),
    curve([.82, careTop * .95], [.83, careTop + care * .10], [.86, careTop + care * .28]),
    curve([.90, careTop + care * .52], [.055, careTop + care * .62], [.19, careTop + care * .79]),
    curve([.30, careTop + care * .93], [.57, safetyTop - care * .04], [.71, safetyTop + safety * .10]),
    curve([.92, safetyTop + safety * .29], [.82, safetyTop + safety * .42], [.61, safetyTop + safety * .61]),
    curve([.42, safetyTop + safety * .78], [.20, closingTop + closing * .06], [.36, closingTop + closing * .24]),
    curve([.49, closingTop + closing * .40], [.84, closingTop + closing * .47], [.80, closingTop + closing * .63]),
    curve([.76, closingTop + closing * .73], [.73, closingTop + closing * .81], [.84, closingTop + closing * .92]),
    curve([.915, closingBottom - closing * .015], [.975, endY - 40], [.966, endY]),
  ].join(" ");
}

const PHRASES = [.112, .183, .252, .321, .401, .474, .556, .625, .707, .782, .866, .953];

function barAt(path: SVGPathElement, distance: number, amplitude: number): string {
  const center = path.getPointAtLength(distance);
  const before = path.getPointAtLength(distance - 2);
  const after = path.getPointAtLength(distance + 2);
  const tangentX = after.x - before.x;
  const tangentY = after.y - before.y;
  const magnitude = Math.hypot(tangentX, tangentY);
  if (!magnitude) return "";
  const x = -tangentY / magnitude * amplitude;
  const y = tangentX / magnitude * amplitude;
  return `M${round(center.x - x)} ${round(center.y - y)}l${round(x * 2)} ${round(y * 2)}`;
}

export function sampleVoiceWave(path: SVGPathElement): string {
  const length = path.getTotalLength();
  if (!Number.isFinite(length) || length <= 0) return "";
  const mobile = (path.ownerSVGElement?.viewBox.baseVal.width ?? 0) < 650;
  const bars: string[] = [];
  for (const [phrase, fraction] of PHRASES.entries()) {
    const count = 10 + phrase % 5;
    const spacing = (mobile ? 5 : 8) + (phrase % 3);
    for (let index = 0; index < count; index += 1) {
      const distance = length * fraction + (index - count / 2) * spacing;
      const envelope = Math.sin(index / (count - 1) * Math.PI) ** .7;
      const variation = .35 + .65 * Math.abs(Math.sin(index * 1.85 + phrase));
      const amplitude = 2 + (mobile ? 10 : 18) * envelope * variation;
      bars.push(barAt(path, distance, amplitude));
    }
  }
  return bars.join(" ");
}
