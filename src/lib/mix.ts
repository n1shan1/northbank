export type RGB = [number, number, number];
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (from: number, to: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - from) / (to - from)));
  return t * t * (3 - 2 * t);
};
export const mix = (a: RGB, b: RGB, t: number): RGB => [Math.round(lerp(a[0], b[0], t)), Math.round(lerp(a[1], b[1], t)), Math.round(lerp(a[2], b[2], t))];
/** A real minus sign, because a hyphen is too short beside big figures. */
export const degrees = (n: number) => `${n < 0 ? "−" : ""}${Math.abs(Math.round(n))}°`;
