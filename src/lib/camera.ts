import { GROUNDS } from "@/content/pictures";
import { COOL_ABOVE, HEAT_BELOW, seasonAt, YEAR, type Season, type Stop } from "@/content/year";
import type { Lens } from "./air";
import { lerp, mix, smooth, type RGB } from "./mix";

export const RATIO = 1.4;
type Crop = Stop["crop"];
export type Frame = { width: number; height: number; foot: number };
export type Shot = { lens: Lens; outside: number; heat: number; ground: RGB; /** How visible each season is. */ seasons: Partial<Record<Season, number>>; /** How visible each enlargement is, by stop. */ details: number[] };

/** The first screen, the four stops of the year, and the whole house in the snow again. */
export const STOPS = YEAR.length + 2;

/** Winter turns to spring around 34°, and spring to summer around 76°. In between, both pictures show. */
export function seasonsAt(outside: number): Partial<Record<Season, number>> {
  if (outside < 55) { const t = smooth(29, 39, outside); return { winter: 1 - smooth(0.4, 1, t), spring: smooth(0, 0.6, t) }; }
  const t = smooth(71, 81, outside);
  return { spring: 1 - smooth(0.4, 1, t), summer: smooth(0, 0.6, t) };
}
export const groundAt = (outside: number): RGB => mix(mix(GROUNDS.winter, GROUNDS.spring, smooth(18, 52, outside)), GROUNDS.summer, smooth(64, 92, outside));
/** 1 is full heating, -1 full cooling, and 0 means that nothing runs. */
export const heatAt = (outside: number) => (outside < HEAT_BELOW ? Math.min(1, (HEAT_BELOW - outside) / 6) : outside > COOL_ABOVE ? -Math.min(1, (outside - COOL_ABOVE) / 6) : 0);

/** The whole house, or an enlargement that covers the window. */
function view(crop: Crop | undefined, f: Frame) {
  const whole = Math.min(f.width * 1.06, (f.height - f.foot) * 1.04 * RATIO);
  if (!crop) return { x: 0.5, y: 0.5, size: whole, middle: (f.height - f.foot) / 2 };
  return { x: crop[0] + crop[2] / 2, y: crop[1] + crop[3] / 2, size: Math.max(f.width, f.height * RATIO) / crop[2], middle: f.height / 2 };
}

/** `at` runs from 0 to STOPS - 1. `picked` is the weather that the visitor chose on the first screen. */
export function shoot(at: number, picked: number, f: Frame): Shot {
  const i = Math.min(STOPS - 2, Math.max(0, Math.floor(at))), t = smooth(0.1, 0.9, at - i);
  const stop = (n: number) => YEAR[n - 1] as Stop | undefined;
  const [a, b] = [stop(i), stop(i + 1)], [u, v] = [view(a?.crop, f), view(b?.crop, f)];
  const end = YEAR[0].outside, from = a?.outside ?? picked, to = b?.outside ?? end, outside = lerp(from, to, t);

  // Between two enlargements the camera steps back first, so the visitor sees where it goes.
  const back = a && b ? 1 - 0.45 * Math.sin(Math.PI * t) : 1, size = Math.exp(lerp(Math.log(u.size), Math.log(v.size), t)) * back;
  const width = view(undefined, f).size, lens: Lens = { width, scale: size / width, x: f.width / 2 - lerp(u.x, v.x, t) * size, y: lerp(u.middle, v.middle, t) - (lerp(u.y, v.y, t) * size) / RATIO };

  const before = a?.season ?? seasonAt(picked), after = b?.season ?? "winter";
  const seasons = t === 0 && !a ? seasonsAt(picked) : before === after ? { [before]: 1 } : { [before]: 1 - smooth(0.5, 0.95, t), [after]: smooth(0.05, 0.6, t) };
  const ground = mix(a ? GROUNDS[a.season] : groundAt(picked), GROUNDS[after], t);
  const details = YEAR.map((_, n) => (n + 1 === i ? 1 - smooth(0.01, 0.14, t) : n === i ? smooth(0.86, 0.99, t) : 0));
  return { lens, outside, heat: heatAt(outside), ground, seasons, details };
}
