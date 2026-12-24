import { PICTURES } from "@/content/pictures";
import type { Article, Content, Entry, Kind, Person, Place, Service } from "@/content/types";
import { parseBody } from "./body";

/** "stop" keeps an entry off the site. "look" is worth a second look, but the page works. */
export type Finding = { field: string; level: "stop" | "look"; text: string };

export const toSlug = (name: string) => name.normalize("NFKD").replace(/[\u0300-\u036f’']/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60).replace(/-$/, "");
export const titleOf = (entry: Entry) => ("title" in entry ? entry.title : entry.name);

const groups = (text: string) => {
  const words = text.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, "").split(/\s+/).filter(Boolean);
  return new Set(words.slice(2).map((_, i) => words.slice(i, i + 3).join(" ")));
};
/** The share of three-word groups that two texts have in common, from 0 to 1. Changing only the town's name leaves it high. */
export function alike(a: string, b: string) {
  const [x, y] = [groups(a), groups(b)];
  if (!x.size || !y.size) return 0;
  let same = 0;
  for (const group of x) if (y.has(group)) same++;
  return same / Math.min(x.size, y.size);
}
const placeText = (place: Place) => [place.introduction, ...place.houses.map((h) => h.text)].join(" ");

export function check(kind: Kind, entry: Entry, content: Content): Finding[] {
  const found: Finding[] = [];
  const stop = (field: string, text: string) => found.push({ field, level: "stop", text });
  const look = (field: string, text: string) => found.push({ field, level: "look", text });
  const nameField = kind === "articles" ? "title" : "name", name = titleOf(entry);

  if (!name.trim()) stop(nameField, kind === "articles" ? "Give the article a title." : "Give it a name.");
  else if (name.length > 70) look(nameField, `${name.length} characters. Search results cut titles after about 60.`);
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(entry.slug)) stop("slug", "Use small letters, numbers and single hyphens, such as boiler-repair.");
  else if (content[kind].some((other) => other !== entry && other.slug === entry.slug)) stop("slug", "Another page already has this address.");

  const summary = (text: string) => {
    if (!text.trim()) stop("summary", "Write one sentence. Lists and search results show it.");
    else if (text.length > 155) look("summary", `${text.length} characters. Search results cut it after about 155.`);
  };
  const picture = (field: string, value: string) => {
    if (!value) look(field, "Without a picture the page shows a plain panel. It works, but a picture is better.");
    else if (!PICTURES[value]) stop(field, "This picture doesn’t exist. Choose one from the list.");
  };
  const body = (text: string) => {
    const blocks = parseBody(text);
    if (!blocks.length) stop("body", "Write at least one paragraph.");
    else if (text.length > 900 && !blocks.some((b) => b.kind === "heading")) look("body", "A long text without headings is hard to scan. Start a line with ## to add one.");
    if (/<[a-z/][^>]*>/i.test(text)) look("body", "HTML shows up as plain text here. Use ## for a heading and - for a list.");
  };

  if (kind === "services") {
    const it = entry as Service;
    summary(it.summary); picture("image", it.image); body(it.body);
    if (!it.price.trim()) stop("price", "Say what it costs to get started. Every service page has a price.");
    if (!it.locations.length) look("locations", "No town is ticked, so no area page links here.");
    if (it.locations.some((slug) => !content.places.some((p) => p.slug === slug))) stop("locations", "One of the towns no longer exists.");
    it.questions.forEach((q, i) => { if (!q.question.trim() || !q.answer.trim()) stop("questions", `Question ${i + 1} needs both a question and an answer.`); });
  }
  if (kind === "places") {
    const it = entry as Place;
    summary(it.summary);
    if (it.introduction.trim().length < 160) stop("introduction", `Write at least 160 characters about this town. So far there are ${it.introduction.trim().length}.`);
    if (!it.houses.length) look("houses", "Add what you find in the houses here. It’s the reason to have this page.");
    it.houses.forEach((h, i) => { if (!h.title.trim() || !h.text.trim()) stop("houses", `Point ${i + 1} needs both a title and a text.`); });
    const twin = content.places.filter((p) => p !== entry && p.slug !== it.slug).map((p) => ({ p, share: alike(placeText(it), placeText(p)) })).sort((a, b) => b.share - a.share)[0];
    if (twin && twin.share > 0.35) stop("introduction", `${Math.round(twin.share * 100)}% of this reads like the page for ${twin.p.name}. Write about the houses in this town, not only its name.`);
    if (!(it.minutes > 0)) stop("minutes", "How many minutes does the van need from the shop?");
  }
  if (kind === "articles") {
    const it = entry as Article;
    summary(it.summary); picture("cover", it.cover); body(it.body);
    if (!content.team.some((p) => p.slug === it.author)) stop("author", "Choose who wrote it.");
    if (it.service && !content.services.some((s) => s.slug === it.service)) stop("service", "This service no longer exists.");
    if (!it.service) look("service", "Without a service, the article ends with the phone number only.");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(it.date) || Number.isNaN(Date.parse(it.date))) stop("date", "Choose a date.");
  }
  if (kind === "team") {
    const it = entry as Person;
    if (!it.role.trim()) stop("role", "What does this person do?");
    picture("photo", it.photo);
    if (!it.bio.trim()) look("bio", "Add a sentence or two, so people know who is coming to the door.");
    else if (it.bio.length > 260) look("bio", `${it.bio.length} characters. The others have fewer than 260.`);
  }
  return found;
}

export const mayPublish = (findings: Finding[]) => !findings.some((f) => f.level === "stop");
