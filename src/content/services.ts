import type { Service } from "./types";

const EVERYWHERE = ["orrin-landing", "weir-hill", "tamarack-flats", "north-shore-road"];

export const services: Service[] = [
  {
    slug: "heating-repair",
    name: "Heating repair",
    summary: "The furnace or boiler has quit, or it runs and the house stays cold.",
    image: "furnace",
    price: "$129 to come out and find the fault, day or night in a freeze.",
    order: 1,
    locations: EVERYWHERE,
    body: `Call, and a person answers. Below 20°F we treat a house without heat as an emergency, and those houses go first.

## What happens at the visit

- We measure before we open anything: gas pressure, airflow, and the temperature of the air going in and coming out.
- We find the fault and tell you the price to fix it, before we fix it.
- If the part is on the van, we fit it then. If it isn’t, we leave you electric heaters until it arrives.

## Repair or replace

We’ll repair a furnace as long as it is safe and the parts exist. A cracked heat exchanger is the exception, because it can let exhaust into the air you breathe. Then we switch the furnace off, show you the crack, and give you a price in writing.`,
    questions: [
      { question: "Does the $129 come off the repair?", answer: "Yes. If you go ahead with the repair, you pay for the repair only." },
      { question: "Do you charge more at night?", answer: "Not when it is below 20°F outside. On milder nights the visit costs $189." },
      { question: "Which makes do you repair?", answer: "All common furnaces and boilers, gas or electric. For oil burners we’ll give you the number of a company that does them well." },
    ],
  },
  {
    slug: "heat-pumps",
    name: "Heat pumps",
    summary: "One machine that heats in winter and cools in summer, sized for your house.",
    image: "heat-pump",
    price: "Free home survey, then a fixed price in writing within three working days.",
    order: 2,
    locations: EVERYWHERE,
    body: `A heat pump doesn’t make heat. It moves it. In winter it gathers heat from the outdoor air and carries it in, and in summer it does the same job backwards.

## We measure the house first

We measure every room, window and outside wall, and work out how much heat the house loses on the coldest night. The size of the machine follows from that number. We don’t copy the size of your old furnace, because old furnaces are often far too big.

## With ducts or without

- Your ducts are sound: the new unit connects to them, and you see no change upstairs.
- You have radiators: we hang small indoor units in the rooms you use most, and the boiler can stay as a backup.
- You heat with baseboards: a heat pump usually takes over the main rooms, and the baseboards stay for the coldest nights.`,
    questions: [
      { question: "Does it work at −11°F?", answer: "Cold-climate models keep heating below zero, but they give less heat the colder it gets. We show you the maker’s table for your model, and plan the backup from it." },
      { question: "How long does it take to fit?", answer: "One day for a house without ducts and one outdoor unit. Two to three days when we also replace the furnace." },
      { question: "Is the outdoor unit loud?", answer: "You’ll hear a fan. We place it away from bedroom windows, yours and your neighbour’s." },
    ],
  },
  {
    slug: "cooling",
    name: "Cooling",
    summary: "Air conditioning that has stopped cooling, or a house that was never cooled.",
    image: "bedroom",
    price: "$129 to come out and find the fault.",
    order: 4,
    locations: ["orrin-landing", "weir-hill", "tamarack-flats"],
    body: `Most cooling faults start with air that can’t move. So we check the filter, the coil and the ducts before we touch the refrigerant.

## If it runs but doesn’t cool

- Switch it off at the thermostat and leave the fan on. Ice on the coil melts, and the machine is safe until we come.
- Look at the filter. If you can’t see light through it, change it.
- Clear leaves and grass from around the outdoor unit.

## If the refrigerant is low

It doesn’t get used up. Low means there is a leak, so we find the leak first. Topping it up without a repair would cost you the same money again next summer.`,
    questions: [
      { question: "Why is upstairs so much hotter?", answer: "Warm air rises, the attic heats the ceiling, and most houses send too little cool air up. Often it takes duct work and insulation, not a bigger machine." },
      { question: "Can you add cooling to a house with radiators?", answer: "Yes, with a heat pump and small indoor units. The radiators can stay." },
    ],
  },
  {
    slug: "ducts-and-attics",
    name: "Ducts and attics",
    summary: "One room is always cold, and the bills climb. The air you paid for is leaking out.",
    image: "attic",
    price: "$180 for a leak test of the whole house, with the numbers on paper.",
    order: 3,
    locations: ["weir-hill", "tamarack-flats"],
    body: `Before you buy a bigger furnace, find out where the heat goes. We put a fan in the front door, lower the pressure in the house, and follow the draughts to where they come from.

## What we usually find

- Joints in the ducts that have come apart, blowing warm air into the basement or the attic.
- Gaps around pipes, chimneys and the attic hatch.
- Insulation that is thin, wet or missing in places.

## The order matters

We seal first and insulate second. Insulation slows heat, but it doesn’t stop moving air. After the work we run the same test again, so you can compare the two numbers.`,
    questions: [
      { question: "How long does the test take?", answer: "About two hours. You can stay at home, and nothing is damaged." },
      { question: "Do you clean ducts?", answer: "Only when there is a reason, such as mould, mice or building dust. Sealing them helps most houses more." },
    ],
  },
  {
    slug: "care-plan",
    name: "The care plan",
    summary: "Two visits a year, before the cold and before the heat, and first place in the line.",
    image: "thermostat",
    price: "$19 a month. You can stop any month.",
    order: 5,
    locations: EVERYWHERE,
    body: `Machines tend to fail on the first hard night, when everyone else’s fail too. We look at yours in October and again in April, while there is time to order a part.

## What the $19 pays for

- A heating check in October and a cooling check in April.
- Filters, delivered to your door when they are due.
- No charge for coming out when something breaks.
- First place in the line on the coldest and the hottest days.

## What it doesn’t pay for

Parts and repair work. You get the price first, as every customer does.`,
    questions: [
      { question: "Is there a contract?", answer: "No. You pay by the month. If you stop, you keep what you have had." },
      { question: "Do you try to sell me things at the visits?", answer: "No. Technicians don’t earn a commission here. If something is worn, they’ll tell you and show you." },
    ],
  },
];
