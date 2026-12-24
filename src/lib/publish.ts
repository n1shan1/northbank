import type { Content, Entry, Kind } from "@/content/types";

export type Open = { [K in Kind]: Record<string, Content[K][number]> };
const swap = (list: string[], from: string, to: string) => list.map((slug) => (slug === from ? to : slug));
const link = (list: string[], slug: string, on: boolean) => (on ? (list.includes(slug) ? list : [...list, slug]) : list.filter((s) => s !== slug));

/**
 * Puts an entry on the site: over the old one, or at the end when it is new.
 * Links stay true in both directions. A service that ticks a town appears on the town's page, and a new address is followed everywhere.
 */
export function publish(site: Content, kind: Kind, entry: Entry, was = entry.slug): Content {
  const list = site[kind] as Entry[], i = list.findIndex((e) => e.slug === was), slug = entry.slug;
  let { services, places, articles } = site;
  if (was !== slug) {
    if (kind === "services") { places = places.map((p) => ({ ...p, services: swap(p.services, was, slug) })); articles = articles.map((a) => (a.service === was ? { ...a, service: slug } : a)); }
    if (kind === "places") services = services.map((s) => ({ ...s, locations: swap(s.locations, was, slug) }));
    if (kind === "team") articles = articles.map((a) => (a.author === was ? { ...a, author: slug } : a));
  }
  if (kind === "services") places = places.map((p) => ({ ...p, services: link(p.services, slug, (entry as Content["services"][number]).locations.includes(p.slug)) }));
  if (kind === "places") services = services.map((s) => ({ ...s, locations: link(s.locations, slug, (entry as Content["places"][number]).services.includes(s.slug)) }));
  return { ...site, services, places, articles, [kind]: i < 0 ? [...list, entry] : list.map((e, k) => (k === i ? entry : e)) };
}

/** Takes an entry off the site, and with it every link that pointed to it. */
export function takeDown(site: Content, kind: Kind, slug: string): Content {
  const next = { ...site, [kind]: (site[kind] as Entry[]).filter((e) => e.slug !== slug) } as Content;
  if (kind === "services") return { ...next, places: next.places.map((p) => ({ ...p, services: link(p.services, slug, false) })), articles: next.articles.map((a) => (a.service === slug ? { ...a, service: "" } : a)) };
  if (kind === "places") return { ...next, services: next.services.map((s) => ({ ...s, locations: link(s.locations, slug, false) })) };
  return next;
}

/** The site as it would be if every open entry were published now. An entry without an address can't be shown yet. */
export function withDrafts(site: Content, open: Open): Content {
  let next = site;
  for (const kind of Object.keys(open) as Kind[]) for (const [key, entry] of Object.entries(open[kind])) if (entry.slug) next = publish(next, kind, entry, key);
  return next;
}
