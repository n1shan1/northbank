import { describe, expect, test } from "vitest";
import { GROUNDS } from "@/content/pictures";
import { modeAt, YEAR } from "@/content/year";
import { heatAt, RATIO, seasonsAt, shoot, STOPS } from "@/lib/camera";

const FRAMES = [{ width: 864, height: 742, foot: 104 }, { width: 390, height: 338, foot: 0 }, { width: 1536, height: 900, foot: 104 }];

describe("the camera", () => {
  test.each(FRAMES)("each enlargement covers the window of $width by $height", (f) => {
    YEAR.forEach((stop, n) => {
      const { lens, details, seasons, outside } = shoot(n + 1, -11, f), full = lens.width * lens.scale, [x, y, w, h] = stop.crop;
      expect(details.map((d) => Math.round(d))).toEqual(YEAR.map((_, k) => Number(k === n)));
      expect([lens.x + x * full, lens.y + (y * full) / RATIO].every((edge) => edge <= 0.5)).toBe(true);
      expect(lens.x + (x + w) * full).toBeGreaterThanOrEqual(f.width - 0.5);
      expect(lens.y + ((y + h) * full) / RATIO).toBeGreaterThanOrEqual(f.height - 0.5);
      expect(Object.entries(seasons).filter(([, v]) => v)).toEqual([[stop.season, 1]]);
      expect(outside).toBe(stop.outside);
    });
  });
  test("the first and the last screen show the whole house", () => {
    const f = FRAMES[0];
    for (const at of [0, STOPS - 1]) {
      const { lens } = shoot(at, -11, f), width = lens.width * lens.scale;
      expect(width / RATIO).toBeLessThanOrEqual((f.height - f.foot) * 1.05);
      expect(lens.scale).toBeCloseTo(1);
    }
    expect(shoot(STOPS - 1, 94, f).seasons.winter).toBe(1);
  });
  test("nothing jumps on the way, whatever weather the visitor picked", () => {
    for (const picked of [-20, 20, 54, 94]) {
      let last = shoot(0, picked, FRAMES[0]);
      for (let at = 0.005; at <= STOPS - 1; at += 0.005) {
        const now = shoot(at, picked, FRAMES[0]);
        expect(Math.abs(now.lens.x - last.lens.x)).toBeLessThan(60);
        expect(Math.abs(now.outside - last.outside)).toBeLessThan(3);
        for (const k of [0, 1, 2]) expect(Math.abs(now.ground[k] - last.ground[k])).toBeLessThan(6);
        expect(Object.values(now.seasons).some((v) => v > 0.9)).toBe(true); // One picture is always solid, so the house never turns to glass.
        last = now;
      }
    }
  });
});

describe("the weather", () => {
  test("heats in the cold, rests in between and cools in the heat", () => {
    expect([heatAt(-11), heatAt(50), heatAt(68), heatAt(94)]).toEqual([1, 1, 0, -1]);
    for (let t = -20; t <= 100; t++) expect(["cooling", "resting", "heating"][Math.sign(heatAt(t)) + 1]).toBe(modeAt(t));
  });
  test("one season is always solid", () => { for (let t = -20; t <= 100; t++) expect(Math.max(...Object.values(seasonsAt(t)))).toBeGreaterThan(0.85); });
  test("the page has the colour of the season", () => {
    expect(shoot(0, -11, FRAMES[0]).ground).toEqual(GROUNDS.winter);
    expect(shoot(0, 54, FRAMES[0]).ground).toEqual(GROUNDS.spring);
    expect(shoot(0, 94, FRAMES[0]).ground).toEqual(GROUNDS.summer);
  });
});
