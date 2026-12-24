import air from "@/content/air.json";
import { lerp, mix, smooth, type RGB } from "./mix";

/** Where the picture lies on the canvas: its corner, its width and how much it is enlarged. */
export type Lens = { x: number; y: number; width: number; scale: number };
type Point = [number, number, number];
type Lane = { enter: number; leave: number; long: number; at: Point[] };

const RATIO = 1.4, TAIL = 58, STEPS = 12;
const HOT: RGB = [232, 58, 18], AMBER: RGB = [244, 140, 48], COLD: RGB = [28, 92, 206], PALE: RGB = [86, 150, 220], CALM: RGB = [112, 124, 128];
const lanes = air.rooms as unknown as Lane[], fan = air.fan as unknown as { long: number; at: Point[] }[], line = air.line as unknown as Point[];

/** The place on a lane at a share of its length, on a smooth curve through its points. */
function along(points: Point[], share: number, lens: Lens): Point {
  const x = Math.max(0, Math.min(points.length - 1.0001, share * (points.length - 1))), i = Math.floor(x), t = x - i;
  const [a, b, c, d] = [points[Math.max(0, i - 1)], points[i], points[i + 1], points[Math.min(points.length - 1, i + 2)]];
  const curve = (k: 0 | 1) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t);
  const wide = lens.width * lens.scale;
  return [lens.x + curve(0) * wide, lens.y + (curve(1) * wide) / RATIO, lerp(b[2], c[2], t)];
}

/** Air leaves the furnace with its heat, gives it to the room, and goes back without it. In summer it is the other way round. */
function colour(share: number, lane: Lane, heat: number): RGB {
  const room = smooth(lane.enter + 0.04, lane.enter + 0.2, share), home = smooth(lane.leave - 0.04, lane.leave + 0.04, share);
  const [out, tired, back] = heat > 0 ? [HOT, AMBER, COLD] : [COLD, PALE, HOT];
  return mix(CALM, mix(mix(out, tired, room), back, home), Math.min(1, Math.abs(heat) * 1.4));
}

function streak(g: CanvasRenderingContext2D, points: Point[], head: number, tail: number, rgb: RGB, width: number, alpha: number, lens: Lens) {
  if (alpha < 0.02) return;
  let from = along(points, head, lens);
  for (let i = 1; i <= STEPS; i++) {
    const to = along(points, Math.max(0, head - (tail * i) / STEPS), lens), left = 1 - (i - 1) / STEPS;
    // Air behind a floor or a wall stays visible, only fainter, as on an X-ray.
    g.strokeStyle = `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${(alpha * left * lerp(1, 0.2, from[2])).toFixed(3)})`;
    g.lineWidth = width * lerp(0.35, 1, left);
    g.beginPath(); g.moveTo(from[0], from[1]); g.lineTo(to[0], to[1]); g.stroke();
    from = to;
  }
}

/** Draws one moment. `heat` runs from 1 (heating) over 0 (nothing runs) to -1 (cooling). `seconds` counts from the first frame. */
export function drawAir(g: CanvasRenderingContext2D, seconds: number, heat: number, lens: Lens) {
  const power = Math.min(1, Math.abs(heat) * 1.2), width = Math.min(6, 1.2 + (lens.width * lens.scale) / 620), front = seconds / 3.2;
  g.lineCap = "round";
  if (power > 0.02) {
    for (const lane of lanes) {
      const count = Math.round(lane.long / 105), pace = 64 / lane.long;
      for (let j = 0; j < count; j++) {
        // On the first breath the air sets out from the furnace and fills the house.
        const share = (seconds * pace + j / count + lane.long * 0.37) % 1, ends = smooth(0, 0.03, share) * (1 - smooth(0.95, 1, share)), begun = smooth(share, share + 0.12, front * 1.12);
        streak(g, lane.at, share, TAIL / lane.long, colour(share, lane, heat), width, 0.92 * power * ends * begun, lens);
      }
    }
    // The heat pump's own circle: the thin pipes carry heat in, or out, and the fan blows what is left into the garden.
    for (let j = 0; j < 7; j++) { const share = (seconds * 0.22 + j / 7) % 1; streak(g, line, heat > 0 ? share : 1 - share, heat > 0 ? 0.05 : -0.05, AMBER, width * 0.8, power, lens); }
    fan.forEach((lane, j) => { for (let k = 0; k < 2; k++) { const share = (seconds * 0.7 + j * 0.37 + k / 2) % 1; streak(g, lane.at, share, 0.35, heat > 0 ? PALE : AMBER, width * 0.8, 0.8 * power * (1 - share), lens); } });
  }
}
