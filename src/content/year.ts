/**
 * One year in the house. Each stop has its own weather and its own part of the picture.
 * The `crop` numbers are shares of the full picture, and match render/all.sh.
 */
export type Season = "winter" | "spring" | "summer" | "autumn";
export type Stop = { id: string; season: Season; outside: number; crop: [number, number, number, number]; detail: string; month: string; title: string; text: string; link: { href: string; text: string } };

export const COLDEST = -20, HOTTEST = 100;

export const YEAR: Stop[] = [
  { id: "january", season: "winter", outside: -11, crop: [0.2, 0.62, 0.34, 0.34], detail: "winter-basement", month: "January", title: "The furnace quits at 2 am.", text: "You call, and a person answers. Below 20°F a house without heat goes first, and the visit costs the same at night: $129, taken off the repair.", link: { href: "/services/heating-repair", text: "How a repair visit works" } },
  { id: "april", season: "spring", outside: 54, crop: [0.64, 0.5, 0.34, 0.34], detail: "spring-outdoor", month: "April", title: "Nothing is wrong. Good time to look.", text: "We clean the coil, check the refrigerant and change the filter while there is still time to order a part. It’s one of the two visits in the care plan.", link: { href: "/services/care-plan", text: "What $19 a month pays for" } },
  { id: "july", season: "summer", outside: 94, crop: [0.215, 0.27, 0.46, 0.46], detail: "summer-bedrooms", month: "July", title: "Downstairs is fine. Nobody can sleep upstairs.", text: "A bigger air conditioner rarely helps. We measure the air that reaches each bedroom, and fix the ducts that lose it on the way.", link: { href: "/services/cooling", text: "What we check first" } },
  { id: "october", season: "autumn", outside: 41, crop: [0.2, 0.03, 0.48, 0.48], detail: "autumn-attic", month: "October", title: "Close the attic before the heat goes out.", text: "We test the house for leaks, seal them, and only then add insulation. You get the numbers from before and after.", link: { href: "/services/ducts-and-attics", text: "How the leak test works" } },
];

/** Which picture fits a temperature that the visitor picked. */
export const seasonAt = (outside: number): Season => (outside < 34 ? "winter" : outside < 76 ? "spring" : "summer");
export type Mode = "heating" | "resting" | "cooling";
/** Between these two the house needs no machine. */
export const HEAT_BELOW = 60, COOL_ABOVE = 74;
export const modeAt = (outside: number): Mode => (outside < HEAT_BELOW ? "heating" : outside <= COOL_ABOVE ? "resting" : "cooling");
