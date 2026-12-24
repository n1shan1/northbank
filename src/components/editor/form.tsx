"use client";

import type { Article, Content, Entry, Kind, Person, Place, Service } from "@/content/types";
import type { Finding } from "@/lib/checks";
import { Choice, Line, Pairs, PictureChoice, Text, Ticks } from "./fields";

type Props<T> = { entry: T; content: Content; findings: Finding[]; set: (change: Partial<T>) => void };
const towns = (c: Content): [string, string][] => c.places.map((p) => [p.slug, p.name]);
const works = (c: Content): [string, string][] => c.services.map((s) => [s.slug, s.name]);
const places = (n: number): [string, string][] => Array.from({ length: n }, (_, i) => [String(i + 1), String(i + 1)]);

function ServiceForm({ entry: it, content, findings, set }: Props<Service>) {
  const f = { findings };
  return <>
    <Text {...f} field="summary" label="Summary" hint="One or two sentences, from the customer’s side" rows={2} limit={155} value={it.summary} onChange={(summary) => set({ summary })} />
    <Line {...f} field="price" label="Price to get started" hint="Such as “$129 to come out and find the fault.”" value={it.price} onChange={(price) => set({ price })} />
    <PictureChoice {...f} field="image" label="Picture" hint="It also sets the colour of the page" value={it.image} onChange={(image) => set({ image })} />
    <Text {...f} field="body" label="Text" rows={12} tools value={it.body} onChange={(body) => set({ body })} />
    <Pairs {...f} field="questions" label="Common questions" keys={["question", "answer"]} names={["Question", "Answer"]} add="Add a question" value={it.questions} onChange={(questions) => set({ questions })} />
    <Ticks {...f} field="locations" label="Where we do this" hint="The service also appears on these area pages" options={towns(content)} empty="There are no areas yet." value={it.locations} onChange={(locations) => set({ locations })} />
    <Choice {...f} field="order" label="Place in the list" none="Last" options={places(content.services.length + 1)} value={String(it.order)} onChange={(order) => set({ order: Number(order) || content.services.length + 1 })} />
  </>;
}
function PlaceForm({ entry: it, content, findings, set }: Props<Place>) {
  const f = { findings };
  return <>
    <Text {...f} field="summary" label="Summary" hint="What is special about the houses, in one line" rows={2} limit={155} value={it.summary} onChange={(summary) => set({ summary })} />
    <Text {...f} field="introduction" label="Introduction" hint="Only things that are true for this town" rows={6} value={it.introduction} onChange={(introduction) => set({ introduction })} />
    <Pairs {...f} field="houses" label="What we find in the houses" keys={["title", "text"]} names={["Title", "Text"]} add="Add a point" value={it.houses} onChange={(houses) => set({ houses })} />
    <Ticks {...f} field="services" label="What we do here" hint="The area also appears on these service pages" options={works(content)} empty="There are no services yet." value={it.services} onChange={(services) => set({ services })} />
    <Line {...f} field="minutes" type="number" label="Minutes from the shop" value={it.minutes ? String(it.minutes) : ""} onChange={(minutes) => set({ minutes: Math.max(0, Math.round(Number(minutes) || 0)) })} />
  </>;
}
function ArticleForm({ entry: it, content, findings, set }: Props<Article>) {
  const f = { findings };
  return <>
    <Text {...f} field="summary" label="Summary" hint="What the reader learns" rows={2} limit={155} value={it.summary} onChange={(summary) => set({ summary })} />
    <PictureChoice {...f} field="cover" label="Picture" hint="It also sets the colour of the page" value={it.cover} onChange={(cover) => set({ cover })} />
    <Text {...f} field="body" label="Text" rows={14} tools value={it.body} onChange={(body) => set({ body })} />
    <Choice {...f} field="author" label="Written by" none="Choose a person" options={content.team.map((p) => [p.slug, p.name])} value={it.author} onChange={(author) => set({ author })} />
    <Choice {...f} field="service" label="Service at the end" hint="The article also appears on that page" none="None" options={works(content)} value={it.service} onChange={(service) => set({ service })} />
    <Line {...f} field="date" type="date" label="Date" value={it.date} onChange={(date) => set({ date })} />
  </>;
}
function PersonForm({ entry: it, content, findings, set }: Props<Person>) {
  const f = { findings };
  return <>
    <Line {...f} field="role" label="Work" hint="Such as “Heating technician”" value={it.role} onChange={(role) => set({ role })} />
    <PictureChoice {...f} field="photo" label="Picture" people value={it.photo} onChange={(photo) => set({ photo })} />
    <Text {...f} field="bio" label="Two sentences" rows={4} limit={260} value={it.bio} onChange={(bio) => set({ bio })} />
    <Choice {...f} field="order" label="Place in the list" none="Last" options={places(content.team.length + 1)} value={String(it.order)} onChange={(order) => set({ order: Number(order) || content.team.length + 1 })} />
  </>;
}

export function EntryForm({ kind, entry, set, ...rest }: { kind: Kind; entry: Entry; content: Content; findings: Finding[]; set: (change: Partial<Entry>) => void }) {
  if (kind === "services") return <ServiceForm entry={entry as Service} set={set} {...rest} />;
  if (kind === "places") return <PlaceForm entry={entry as Place} set={set} {...rest} />;
  if (kind === "articles") return <ArticleForm entry={entry as Article} set={set} {...rest} />;
  return <PersonForm entry={entry as Person} set={set} {...rest} />;
}
