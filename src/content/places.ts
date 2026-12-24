import type { Place } from "./types";

export const places: Place[] = [
  {
    slug: "orrin-landing",
    name: "Orrin Landing",
    summary: "Brick houses, hot radiators and no ducts.",
    minutes: 5,
    introduction: "Our shop is on Front Street, so most houses in town are a walk away. The old town was built between the sawmill and the river before anyone thought of ducts. Heat comes from a boiler in the cellar and cast-iron radiators under the windows, and most of them still work well.",
    houses: [
      { title: "Keep the radiators", text: "A sound boiler with clean water in it can last for decades. We flush the system, balance the radiators so the far bedroom warms up too, and leave the iron where it is." },
      { title: "Cool without ducts", text: "Small indoor units need one hole in the wall, the width of a fist. We run the pipes down the back of the house, out of sight from the street." },
      { title: "Side yards three feet wide", text: "An outdoor unit needs room to breathe. In the narrowest yards we hang it on a bracket above head height, on rubber feet, so the wall doesn’t hum." },
    ],
    services: ["heating-repair", "heat-pumps", "cooling", "care-plan"],
  },
  {
    slug: "weir-hill",
    name: "Weir Hill",
    summary: "Wind on three sides, and an upstairs that never matches the downstairs.",
    minutes: 15,
    introduction: "Weir Hill looks over the whole valley, and the whole valley’s wind finds it. The houses went up in the 1920s and 30s with one huge coal furnace in the basement, later changed to gas. The ducts from those days are wide, leaky and still in use.",
    houses: [
      { title: "Ducts made for coal", text: "The old furnaces had no fan. Warm air simply rose, through ducts as wide as a barrel. A modern fan loses its push in them, so the last rooms get almost nothing. We line or replace the worst runs and leave the rest." },
      { title: "The windward bedroom", text: "On most streets here it is the north-west one. We test it with a fan in the front door, seal around the window frames and the floor, and only then look at the heat." },
      { title: "Snow around the outdoor unit", text: "Drifts on the hill bury anything that stands on the ground. We put outdoor units on a stand 24 inches high, on the side away from the wind." },
    ],
    services: ["heating-repair", "heat-pumps", "cooling", "ducts-and-attics", "care-plan"],
  },
  {
    slug: "tamarack-flats",
    name: "Tamarack Flats",
    summary: "Single-storey houses on damp ground, with the ducts under the floor.",
    minutes: 20,
    introduction: "The Flats were hay meadows until the 1950s. The houses are long, low and quick to heat, and they stand on crawlspaces a couple of feet high. In spring the ground is wet, and so is the air under your floor.",
    houses: [
      { title: "Ducts in the crawlspace", text: "They lose heat all winter and sweat all summer. We seal the joints, wrap the ducts, and lay a sheet over the soil so that the damp stays in the ground." },
      { title: "Sticky in July", text: "An air conditioner that is too big cools the house in minutes and stops before it has dried the air. A smaller one that runs longer feels better at the same temperature." },
      { title: "High water", text: "On the streets by the river we set furnaces and outdoor units on raised bases, above the line of the last flood. Ask us to show you where that is on your street." },
    ],
    services: ["heating-repair", "heat-pumps", "cooling", "ducts-and-attics", "care-plan"],
  },
  {
    slug: "north-shore-road",
    name: "North Shore Road",
    summary: "Summer cabins that became homes, a long way from the next house.",
    minutes: 40,
    introduction: "The road follows the lake for eleven miles, and the gas main stops at mile two. Most places began as summer cabins. People now live in them all year, with baseboards, a stove and a stack of wood, and a power cut every winter.",
    houses: [
      { title: "Heating without a gas main", text: "Electric baseboards are simple and costly to run. A heat pump in the main room takes over most of the winter, and the baseboards stay for the coldest nights." },
      { title: "When you are away", text: "We fit a thermostat that sends you a message if the house drops below 50°F, and we can hold a key. That gives someone time to get there before a pipe freezes." },
      { title: "The drive", text: "It takes us 40 minutes on a clear road. So we carry more parts on that van, and we book all visits on the road for Tuesdays and Thursdays. Emergencies go any day." },
    ],
    services: ["heating-repair", "heat-pumps", "care-plan"],
  },
];
