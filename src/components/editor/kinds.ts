import type { Article, Content, Entry, Kind, Person, Place, Service } from "@/content/types";

type Words = { many: string; one: string; add: string; folder: string };
export const KINDS: Record<Kind, Words> = {
  services: { many: "Services", one: "service", add: "Add a service", folder: "/services" },
  articles: { many: "Articles", one: "article", add: "Add an article", folder: "/advice" },
  places: { many: "Areas", one: "area", add: "Add an area", folder: "/areas" },
  team: { many: "Team", one: "person", add: "Add a person", folder: "/about" },
};

export const pathOf = (kind: Kind, slug: string) => (kind === "team" ? "/about" : slug ? `${KINDS[kind].folder}/${slug}` : KINDS[kind].folder);

/** Other pages that show the entry, so the editor can check all of them. */
export function appearsOn(kind: Kind, entry: Entry, content: Content): { path: string; text: string }[] {
  if (kind === "services") return [{ path: "/", text: "First page" }, { path: "/services", text: "All services" }, ...content.places.filter((p) => (entry as Service).locations.includes(p.slug)).map((p) => ({ path: `/areas/${p.slug}`, text: p.name }))];
  if (kind === "articles") { const it = entry as Article, newest = [...content.articles].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3).some((a) => a.slug === it.slug), service = content.services.find((s) => s.slug === it.service); return [...(newest ? [{ path: "/", text: "First page" }] : []), { path: "/advice", text: "All advice" }, ...(service ? [{ path: `/services/${service.slug}`, text: service.name }] : [])]; }
  if (kind === "places") return [{ path: "/", text: "First page" }, { path: "/areas", text: "All areas" }, ...content.services.filter((s) => (entry as Place).services.includes(s.slug)).map((s) => ({ path: `/services/${s.slug}`, text: s.name }))];
  return [];
}

export function blank(kind: Kind, content: Content, today: string): Entry {
  const order = 1 + Math.max(0, ...(kind === "team" ? content.team : content.services).map((e) => e.order));
  if (kind === "services") return { slug: "", name: "", summary: "", image: "", price: "", body: "", questions: [], locations: [], order } satisfies Service;
  if (kind === "places") return { slug: "", name: "", summary: "", introduction: "", houses: [], services: [], minutes: 0 } satisfies Place;
  if (kind === "articles") return { slug: "", title: "", summary: "", cover: "", body: "", author: "", service: "", date: today } satisfies Article;
  return { slug: "", name: "", role: "", photo: "", bio: "", order } satisfies Person;
}
