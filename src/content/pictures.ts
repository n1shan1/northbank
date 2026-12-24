import type { Season } from "./year";

/** Every picture an editor can choose. The season sets the colour of the page behind it, so the picture has no edge. */
export type Picture = { alt: string; season: Season; width: number; height: number };

const wide = { width: 1500, height: 1072 }, tall = { width: 960, height: 1200 };

export const PICTURES: Record<string, Picture> = {
  furnace: { ...wide, season: "winter", alt: "The basement of the model house: a white furnace under a red duct, with a technician and a red tool box beside it" },
  "heat-pump": { ...wide, season: "summer", alt: "The outdoor unit of a heat pump on a green lawn beside the model house" },
  "snowed-in": { ...wide, season: "winter", alt: "The outdoor unit of the heat pump under a cap of snow, beside a bare tree" },
  attic: { ...wide, season: "autumn", alt: "The attic of the model house, with pink insulation between the beams on one side and bare beams on the other" },
  bedroom: { ...wide, season: "summer", alt: "An upstairs bedroom in the model house, with a child, building blocks and a red duct in the corner" },
  thermostat: { ...wide, season: "winter", alt: "The hall of the model house, with a round red thermostat above a blue air grille" },
  kitchen: { ...wide, season: "winter", alt: "The kitchen of the model house on a winter evening, with a lit lamp above the table" },
  "other-side": { ...wide, season: "spring", alt: "The whole model house from its left side, cut open at the front" },
  "person-ines": { ...tall, season: "winter", alt: "A scale figure in a blue shirt beside a drawing of a house" },
  "person-marcus": { ...tall, season: "autumn", alt: "A scale figure in a red shirt and cap beside a red tool box" },
  "person-dot": { ...tall, season: "summer", alt: "A scale figure in a yellow shirt with a ladder and a roll of pink insulation" },
  "person-sam": { ...tall, season: "spring", alt: "A scale figure in a green shirt behind a desk with a red telephone" },
};

/** The colour of the page in each season. globals.css has the same four. */
export const GROUNDS: Record<Season, [number, number, number]> = { winter: [207, 221, 232], spring: [223, 230, 207], summer: [240, 217, 160], autumn: [238, 212, 176] };
export const seasonOf = (picture: string): Season => PICTURES[picture]?.season ?? "winter";
