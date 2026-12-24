"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Entry, Kind } from "@/content/types";
import { check, mayPublish, titleOf, toSlug } from "@/lib/checks";
import { reset, save, useDraft, type Draft } from "@/lib/draft";
import { publish, takeDown } from "@/lib/publish";
import { Mark } from "../shell";
import { Line } from "./fields";
import { EntryForm } from "./form";
import { appearsOn, blank, KINDS, pathOf } from "./kinds";
import { Preview } from "./preview";

type News = { text: string; undo?: Draft };
const without = <T,>(record: Record<string, T>, key: string) => Object.fromEntries(Object.entries(record).filter(([k]) => k !== key));
/** Shares places in the list again, so that two entries never claim the same one. */
const settle = (site: Draft["site"], kind: Kind, first: string): Draft["site"] => {
  if (kind !== "services" && kind !== "team") return site;
  const list = [...site[kind]].sort((a, b) => a.order - b.order || Number(b.slug === first) - Number(a.slug === first)).map((e, i) => ({ ...e, order: i + 1 }));
  return { ...site, [kind]: list };
};

export function Editor() {
  const draft = useDraft();
  const [kind, setKind] = useState<Kind>("services"), [key, setKey] = useState(""), [typed, setTyped] = useState(false); // `typed`: the address was written by hand.
  const [path, setPath] = useState("/"), [news, setNews] = useState<News>({ text: "" }), [kept, setKept] = useState(true), [tried, setTried] = useState(false), [side, setSide] = useState<"write" | "look">("write");
  const panel = useRef<HTMLDivElement>(null), title = useRef<HTMLHeadingElement>(null), moved = useRef(false);
  useEffect(() => { if (moved.current) { title.current?.focus(); panel.current?.scrollTo(0, 0); } moved.current = true; }, [key, kind]);

  if (!draft) return <p className="ed-wait" role="status">Opening the editor</p>;
  const write = (next: Draft) => setKept(save(next));
  const { site, open } = draft, words = KINDS[kind], published = (site[kind] as Entry[]).find((e) => e.slug === key);
  const entry = key ? (open[kind][key] as Entry | undefined) ?? published : undefined, dirty = !!open[kind][key];
  const around = { ...site, [kind]: (site[kind] as Entry[]).map((e) => (e === published ? entry! : e)) };
  const findings = entry ? check(kind, entry, around) : [], stops = findings.filter((f) => f.level === "stop"), shown = tried || published ? findings : findings.filter((f) => f.level === "look" && f.field !== "image" && f.field !== "cover" && f.field !== "photo" && f.field !== "locations" && f.field !== "houses" && f.field !== "service" && f.field !== "bio");

  const go = (next: string, at: string) => { setKey(next); setPath(at); setTried(false); setTyped(!!(site[kind] as Entry[]).some((e) => e.slug === next)); setNews({ text: "" }); };
  const change = (part: Partial<Entry>) => {
    const next = { ...entry, ...part } as Entry;
    write({ ...draft, open: { ...open, [kind]: { ...open[kind], [key]: next } } });
    if (kind !== "team" && next.slug !== entry!.slug) setPath(pathOf(kind, next.slug));
  };
  const name = (text: string) => change({ [kind === "articles" ? "title" : "name"]: text, ...(typed ? {} : { slug: toSlug(text) }) });
  const add = () => {
    const id = `new-${Date.now().toString(36)}`;
    write({ ...draft, open: { ...open, [kind]: { ...open[kind], [id]: blank(kind, site, new Date().toLocaleDateString("en-CA")) } } });
    go(id, KINDS[kind].folder);
    setTyped(false);
  };
  const send = () => {
    if (!entry) return;
    if (!mayPublish(findings)) {
      setTried(true);
      setNews({ text: `${stops.length === 1 ? "One field still needs" : `${stops.length} fields still need`} something before this can go on the site.` });
      return requestAnimationFrame(() => [...(panel.current?.querySelectorAll<HTMLElement>("[data-field]") ?? [])].find((el) => stops.some((f) => f.field === el.dataset.field))?.focus());
    }
    write({ ...draft, site: settle(publish(site, kind, entry, published ? key : entry.slug), kind, entry.slug), open: { ...open, [kind]: without(open[kind] as Record<string, Entry>, key) } });
    setKey(entry.slug); setTyped(true); setTried(false); setPath(pathOf(kind, entry.slug));
    setNews({ text: `${titleOf(entry)} is on the site.` });
  };
  const discard = () => { const before = draft; write({ ...draft, open: { ...open, [kind]: without(open[kind] as Record<string, Entry>, key) } }); if (!published) go("", KINDS[kind].folder); setNews({ text: "Your changes are gone.", undo: before }); };
  const remove = () => { const before = draft; write({ ...draft, site: takeDown(site, kind, key), open: { ...open, [kind]: without(open[kind] as Record<string, Entry>, key) } }); go("", KINDS[kind].folder); setNews({ text: `${titleOf(entry!)} is off the site.`, undo: before }); };
  const list = site[kind] as Entry[], fresh = Object.entries(open[kind]).filter(([k]) => !list.some((e) => e.slug === k)) as [string, Entry][];
  const other = entry && published && !dirty ? appearsOn(kind, entry, site) : [];

  return (
    <div className="ed" data-side={side}>
      <header className="ed-head">
        <Link href="/" className="name"><Mark />Northbank <span>editor</span></Link>
        <p role="status">{kept ? "Saved in this browser only" : "This browser doesn’t save. Your changes stay until you close the page."}</p>
        <nav aria-label="Editor"><Link href="/edit/guide">Guide</Link> <Link href="/">Public site</Link> <button type="button" onClick={() => { const before = draft; reset(); go("", "/"); setNews({ text: "The editor has the original site again.", undo: before }); }}>Start over</button></nav>
        <div className="ed-sides" role="group" aria-label="View"><button type="button" aria-pressed={side === "write"} onClick={() => setSide("write")}>Write</button><button type="button" aria-pressed={side === "look"} onClick={() => setSide("look")}>Preview</button></div>
      </header>
      <div className="ed-panel" ref={panel}>
        <div className="ed-news" role="status">{news.text && <p>{news.text} {news.undo && <button type="button" onClick={() => { write(news.undo!); setNews({ text: "It’s back." }); }}>Undo</button>}</p>}</div>
        {!entry ? (
          <>
            <nav className="ed-kinds" aria-label="Collections">{(Object.keys(KINDS) as Kind[]).map((k) => <button key={k} type="button" aria-pressed={k === kind} onClick={() => { setKind(k); setKey(""); setPath(KINDS[k].folder); setNews({ text: "" }); }}>{KINDS[k].many}</button>)}</nav>
            <h1 ref={title} tabIndex={-1}>{words.many}</h1>
            <ul className="ed-list">
              {fresh.map(([k, e]) => <li key={k}><button type="button" onClick={() => go(k, pathOf(kind, e.slug))}>{titleOf(e) || `New ${words.one}`} <span>Not on the site yet</span></button></li>)}
              {[...list].sort((a, b) => ("order" in a && "order" in b ? a.order - b.order : "date" in a && "date" in b ? b.date.localeCompare(a.date) : 0)).map((e) => <li key={e.slug}><button type="button" onClick={() => go(e.slug, pathOf(kind, e.slug))}>{titleOf(e)} {open[kind][e.slug] && <span>Changes not on the site yet</span>}</button></li>)}
            </ul>
            {!list.length && !fresh.length && <p className="empty">Nothing here. Visitors see a short note instead of an empty page.</p>}
            <p><button type="button" className="button" onClick={add}>{words.add}</button></p>
          </>
        ) : (
          <form onSubmit={(e) => { e.preventDefault(); send(); }}>
            <p><button type="button" className="ed-back" onClick={() => go("", KINDS[kind].folder)}>All {words.many.toLowerCase()}</button></p>
            <h1 ref={title} tabIndex={-1}>{titleOf(entry) || `New ${words.one}`}</h1>
            <p className="ed-state">{published ? (dirty ? "On the site, with changes that visitors don’t see yet." : "On the site.") : "Not on the site yet."}</p>
            {other.length > 0 && <div className="ed-other"><p>It also shows up here:</p><ul>{other.map((o) => <li key={o.path}><button type="button" aria-pressed={path === o.path} onClick={() => { setPath(o.path); setSide("look"); }}>{o.text}</button></li>)}<li><button type="button" aria-pressed={path === pathOf(kind, entry.slug)} onClick={() => { setPath(pathOf(kind, entry.slug)); setSide("look"); }}>Its own page</button></li></ul></div>}
            <Line field={kind === "articles" ? "title" : "name"} label={kind === "articles" ? "Title" : "Name"} findings={shown} limit={60} value={titleOf(entry)} onChange={name} />
            {kind !== "team" && <Line field="slug" label="Address" hint="Links and search engines use it. Change it only if you must." prefix={`${words.folder}/`} findings={shown} value={entry.slug} onChange={(slug) => { setTyped(true); change({ slug }); }} />}
            <EntryForm kind={kind} entry={entry} content={site} findings={shown} set={change} />
            <div className="ed-acts">
              <button className="button">{published ? "Publish changes" : "Publish"}</button>
              {dirty && <button type="button" className="ed-quiet" onClick={discard}>{published ? "Discard changes" : "Delete draft"}</button>}
              {published && <button type="button" className="ed-quiet" onClick={remove}>Take off the site</button>}
            </div>
          </form>
        )}
      </div>
      <Preview path={path} setPath={setPath} drafts={draft.drafts} setDrafts={(drafts) => write({ ...draft, drafts })} waiting={Object.values(open).reduce((n, o) => n + Object.keys(o).length, 0)} />
    </div>
  );
}
