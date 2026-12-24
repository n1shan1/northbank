# Northbank Heating & Air

A website for a heating and cooling company, and the editor its team uses to change it. **Concept project:** the company, its people, its towns and its prices are invented.

**The idea:** nobody can see what a heating company does, because it happens inside the walls. So the first page is a house cut open. You set the weather outside, and see the air move through the ducts. Scrolling takes the same house through a year, and each season zooms in on the thing that goes wrong then.

**The portfolio line:** a site the client's team can update without breaking the design.

## Run it

Node 24 or later. There is no database, no account and no key.

```bash
npm install
npm run dev
```

Open http://localhost:3008.

| Command | What it does |
| --- | --- |
| `npm run typecheck`, `npm run lint` | Types and lint |
| `npm test` | Unit tests: content, checks, publishing, camera, form |
| `npm run test:e2e` | Builds, then runs the browser tests on port 3128 |

`SITE_URL` is the only setting. It is the public address, used for the sitemap and link previews.

## Demo in three minutes

1. **The weather.** Drag the thermometer from −11° to 94°. The headline, the season, the colour of the page and the direction of the heat change.
2. **The year.** Scroll slowly. January, April, July, October, and January again.
3. **"What is the house doing?"** Choose *One room is always cold*, then *Book this visit*. The form already knows.
4. **The editor.** Open `/edit`, choose *Add a service*, and call it *Boiler flush*. The preview changes while you type. Choose *Publish* too early, and it takes you to the first field that is missing.
5. Fill it in, tick *Orrin Landing* and publish. The buttons under the title show it on the first page, in the list, and on the town's page.
6. Add an area and paste the text from Weir Hill with another name. The editor stops it: that page would be a copy.

## How it is built

- **Next.js 16, React 19, plain CSS.** No other runtime packages: animation, form and editor are written for this site. The form is checked with the same function in the browser and on the server.
- **One set of templates.** `src/components/views.tsx` draws every page from a `Content` object. The public site gives it the files in `src/content/`. The editor's preview gives it the draft. So the preview can't differ from the site.
- **The house** is one 3D model in `render/scenes.js`, path-traced in four seasons with transparent backgrounds. The page colour shows through, so the pictures have no edges. `render/all.sh` makes them all again in about 40 minutes, and `render/cut.sh` removes the grain and compresses them.
- **The zoom** uses exact enlargements of parts of the same pictures (`crop` in `src/content/year.ts`). They fade in at the end of the camera's move, in exactly the same place, so nothing jumps and nothing is blurred.
- **The air** runs along real paths through the model. `render/air.mjs` projects them onto the picture and notes where a floor hides them. There the streaks are fainter. The canvas stops when it is off the screen.
- **The font's width axis** follows the temperature: the figure in the headline is narrow in the cold and wide in the heat.

## Measured

On an Apple M2, with a production build, 24 December 2026:

| Check | Result |
| --- | --- |
| Unit tests | 33 pass |
| Browser tests | 63 pass: 14 pages at 360, 768 and 1440 px with an accessibility check each, every link, the house, the form and the editor |
| Lighthouse, simulated phone | 100 in all four categories, on the first page and on a service page |
| Largest paint, simulated phone | 1.5 s on the first page |
| Frames while scrolling through the year | 60 per second, also on a phone size with the processor slowed four times |

## Decisions

- **Code instead of Webflow.** The plan for this project said Webflow. That needs the owner's account and a paid plan, and nobody could try the editor without a login. Here anyone can. The collections and their fields are the ones from the plan.
- **The editor offers no fonts, colours or layouts.** It has a heading and a list. Pictures come from one set, and each picture brings its own page colour.
- **Two kinds of notes.** *Needed* keeps a page off the site. *Look* doesn't.
- **Links are kept true in both directions.** Tick a town in a service, and the town lists the service. Change an address, and every link follows.
- **"No heat" leads to the phone.** Nobody with a cold house should fill in a form.
- **Prices are on the first page.** It's the first thing people want to know, and the thing most companies hide.

## Limits

- **The editor saves in your browser only.** A real client would need a database, a login and roles. `src/lib/draft.ts` is the only file that knows where drafts live.
- **The booking form sends and saves nothing.** It says so before and after.
- **A new town has no pin on the map** until a developer adds one in `src/content/map.ts`.
- **Editors can't upload pictures.** They choose from the set.
- Undo covers the last step only.

## Files

| Path | What is in it |
| --- | --- |
| `src/content/` | The four collections, the year, the symptoms, the pictures and the air |
| `src/components/house.tsx`, `src/lib/camera.ts`, `src/lib/air.ts` | The first screen and the year |
| `src/components/views.tsx` | Every page template |
| `src/components/editor/`, `src/lib/checks.ts`, `src/lib/publish.ts` | The editor, its checks, and what publishing changes |
| `render/` | The 3D model and the scripts that draw it |
