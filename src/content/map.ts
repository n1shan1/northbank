/** Where the towns lie on the drawn map, in shares of its width and height. A new town needs a line here to get a pin. */
export const PINS: Record<string, { x: number; y: number; road: string; side?: "right" | "above" }> = {
  "orrin-landing": { x: 0.2, y: 0.6, road: "M200 432" },
  "weir-hill": { side: "right", x: 0.4, y: 0.2, road: "M200 432C240 400 270 380 290 330S300 190 400 144" },
  "tamarack-flats": { side: "right", x: 0.52, y: 0.74, road: "M200 432C270 400 330 420 390 470S480 530 520 533" },
  "north-shore-road": { side: "above", x: 0.74, y: 0.36, road: "M200 432C270 400 340 410 420 430S540 440 590 390S660 280 740 259" },
};
