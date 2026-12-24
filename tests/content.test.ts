import { existsSync, readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { content } from "@/content";
import air from "@/content/air.json";
import { PINS } from "@/content/map";
import { PICTURES } from "@/content/pictures";
import { symptoms } from "@/content/symptoms";
import type { Kind, Place, Service } from "@/content/types";
import { seasonAt, YEAR } from "@/content/year";
import { byDate, formatDate, minutesToRead, parseBody } from "@/lib/body";
import { alike, check, toSlug } from "@/lib/checks";
import { publish, takeDown, withDrafts } from "@/lib/publish";
import { checkRequest, EMPTY } from "@/lib/request";

const kinds = Object.keys(content) as Kind[];

describe("the content of the site", () => {
  test("passes its own editor's checks, without a single note", () => {
    const notes = kinds.flatMap((kind) => content[kind].flatMap((entry) => check(kind, entry, content).map((f) => `${kind}/${entry.slug} ${f.field}: ${f.text}`)));
    expect(notes).toEqual([]);
  });
  test("links services and towns in both directions", () => {
    for (const s of content.services) for (const p of content.places) expect([s.slug, p.slug, s.locations.includes(p.slug)]).toEqual([s.slug, p.slug, p.services.includes(s.slug)]);
  });
  test("has a picture file for every name", () => {
    const names = [...Object.keys(PICTURES), "winter", "spring", "summer", "autumn", ...YEAR.map((s) => s.detail), ...symptoms.map((s) => s.image)];
    expect(names.filter((n) => !existsSync(`public/images/${n}.webp`))).toEqual([]);
  });
  test("points every symptom and every stop at a service that exists", () => {
    const slugs = content.services.map((s) => s.slug);
    for (const s of symptoms) expect(slugs).toContain(s.service);
    for (const stop of YEAR) expect(slugs).toContain(stop.link.href.replace("/services/", ""));
  });
  test("names the same price everywhere", () => {
    const price = (slug: string) => /\$\d+/.exec(content.services.find((s) => s.slug === slug)!.price)?.[0];
    for (const s of symptoms) if (price(s.service)) expect([s.id, s.cost]).toEqual([s.id, expect.stringContaining(price(s.service)!)]);
  });
  test("has a pin for every town", () => { for (const p of content.places) expect(PINS).toHaveProperty(p.slug); });
  test("uses the same enlargements as the renderer", () => {
    const script = readFileSync("render/all.sh", "utf8");
    for (const stop of YEAR) expect(script.split("\n").find((l) => l.startsWith(`P ${stop.detail} `))).toContain(`\\"crop\\":[${stop.crop.join(",")}]`);
    for (const stop of YEAR) if (stop.season !== "autumn") expect(seasonAt(stop.outside)).toBe(stop.season);
  });
  test("keeps the moving air inside the picture", () => {
    for (const lane of air.rooms) for (const [x, y] of lane.at) expect(x > 0 && x < 1 && y > 0 && y < 1).toBe(true);
    for (const lane of air.rooms) expect(lane.enter).toBeLessThan(lane.leave);
  });
});

describe("the text format", () => {
  test("knows paragraphs, headings and lists, and nothing else", () => {
    expect(parseBody("One\nline.\n\n## Head\n- a\n- b\n\n<b>c</b>")).toEqual([{ kind: "text", text: "One line." }, { kind: "heading", text: "Head" }, { kind: "list", items: ["a", "b"] }, { kind: "text", text: "<b>c</b>" }]);
    expect(parseBody("  \n\n")).toEqual([]);
    expect(parseBody("text\n- item\r\n* item two\nmore")).toEqual([{ kind: "text", text: "text" }, { kind: "list", items: ["item", "item two"] }, { kind: "text", text: "more" }]);
  });
  test("a dash inside a sentence stays a sentence", () => expect(parseBody("-11 degrees")).toEqual([{ kind: "text", text: "-11 degrees" }]));
  test("dates and reading times", () => {
    expect(formatDate("2026-12-02")).toBe("December 2, 2026");
    expect(formatDate("soon")).toBe("");
    expect(minutesToRead("word ".repeat(660))).toBe(3);
    expect(byDate(content.articles)[0].slug).toBe("first-hour-without-heat");
  });
});

describe("the editor's checks", () => {
  const service = content.services[0], place = content.places[1];
  const stops = (kind: Kind, entry: Service | Place) => check(kind, entry, content).filter((f) => f.level === "stop").map((f) => f.field);

  test("an address from a name", () => {
    expect(toSlug("  Señor O’Neill’s Boiler & Flush! ")).toBe("senor-oneills-boiler-flush");
    expect(toSlug("—")).toBe("");
    expect(toSlug("a".repeat(59) + " b")).toBe("a".repeat(59));
  });
  test("empty fields stop, a missing picture doesn't", () => {
    expect(stops("services", { ...service, slug: "new", name: "", price: " ", body: "" })).toEqual(["name", "body", "price"]);
    expect(check("services", { ...service, slug: "new", image: "" }, content)).toEqual([expect.objectContaining({ field: "image", level: "look" })]);
  });
  test("two pages can't share an address", () => expect(stops("services", { ...service, slug: "cooling" })).toEqual(["slug"]));
  test("half a question stops", () => expect(stops("services", { ...service, slug: "new", questions: [{ question: "How long?", answer: "" }] })).toEqual(["questions"]));
  test("a copy with another town's name is caught", () => {
    const copy = JSON.parse(JSON.stringify(place).replaceAll("Weir Hill", "Mill Bend")) as Place;
    const found = check("places", { ...copy, slug: "mill-bend" }, content);
    expect(found).toEqual([expect.objectContaining({ field: "introduction", level: "stop", text: expect.stringMatching(/^(9\d|100)% of this reads like the page for Weir Hill/) })]);
  });
  test("the four real towns are nothing alike", () => {
    const text = (p: Place) => [p.introduction, ...p.houses.map((h) => h.text)].join(" ");
    for (const a of content.places) for (const b of content.places) if (a !== b) expect(alike(text(a), text(b))).toBeLessThan(0.05);
  });
});

describe("publishing", () => {
  const boiler: Service = { ...content.services[0], slug: "boiler-flush", name: "Boiler flush", locations: ["orrin-landing"], order: 6 };

  test("a new service appears on the pages of its towns only", () => {
    const site = publish(content, "services", boiler);
    expect(site.places.filter((p) => p.services.includes("boiler-flush")).map((p) => p.slug)).toEqual(["orrin-landing"]);
    expect(content.services).toHaveLength(5); // The original stays as it was.
  });
  test("a town that is unticked loses the service", () => {
    const site = publish(content, "services", { ...content.services[0], locations: ["weir-hill"] });
    expect(site.places.filter((p) => p.services.includes("heating-repair")).map((p) => p.slug)).toEqual(["weir-hill"]);
  });
  test("a new address is followed everywhere", () => {
    const site = publish(content, "services", { ...content.services[0], slug: "furnace-repair" }, "heating-repair");
    expect(JSON.stringify([site.places, site.articles])).not.toContain('"heating-repair"');
    expect(site.articles.find((a) => a.slug === "first-hour-without-heat")!.service).toBe("furnace-repair");
    expect(site.services).toHaveLength(5);
  });
  test("taking a service down leaves no link behind", () => expect(JSON.stringify(takeDown(content, "services", "care-plan"))).not.toContain('"care-plan"'));
  test("drafts without an address stay out of the preview", () => {
    const open = { services: { "new-1": { ...boiler, slug: "" } }, places: {}, articles: {}, team: {} };
    expect(withDrafts(content, open)).toEqual(content);
    expect(withDrafts(content, { ...open, services: { "new-1": boiler } }).services.at(-1)!.name).toBe("Boiler flush");
  });
});

describe("the booking form", () => {
  const good = { ...EMPTY, about: "no-heat", name: "Ada", phone: "(651) 555-0118", town: "weir-hill" };
  test("takes phone numbers as people write them", () => {
    for (const phone of ["651 555 0118", "+1 651-555-0118", "6515550118"]) expect(checkRequest({ ...good, phone })).toEqual({});
    expect(checkRequest({ ...good, phone: "555-0118" }).phone).toMatch(/10 digits/);
  });
  test("asks for what is missing", () => expect(Object.keys(checkRequest(EMPTY))).toEqual(["about", "name", "phone", "town"]));
  test("refuses values that aren't in the lists", () => expect(Object.keys(checkRequest({ ...good, about: "x", time: "x" }))).toEqual(["about", "time"]));
});
