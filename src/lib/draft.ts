"use client";

import { useSyncExternalStore } from "react";
import { content } from "@/content";
import type { Content, Kind } from "@/content/types";
import type { Open } from "./publish";

/**
 * The editor's copy of the site. It lives in this browser only: nothing is sent, and the public pages never read it.
 * `site` is what the preview shows as published. `open` holds the entries that someone is still working on.
 */
export type Draft = { site: Content; open: Open; /** Does the preview show unfinished entries, too? */ drafts: boolean };
const KEY = "northbank-editor-1", NEWS = "northbank-draft";
const START: Draft = { site: content, open: { services: {}, places: {}, articles: {}, team: {} }, drafts: true };

let raw: string | null | undefined, current: Draft = START;

const okay = (d: unknown): d is Draft => {
  const it = d as Draft;
  return !!it?.site && !!it.open && (Object.keys(START.site) as Kind[]).every((k) => Array.isArray(it.site[k]) && it.site[k].every((e) => typeof e?.slug === "string") && typeof it.open[k] === "object" && it.open[k] !== null);
};
function read(): Draft {
  let now: string | null = null;
  try { now = localStorage.getItem(KEY); } catch {}
  if (now === raw) return current;
  raw = now;
  current = START;
  try { const kept: unknown = now && JSON.parse(now); if (okay(kept)) current = kept; } catch {}
  return current;
}
/** Says whether the browser kept it. A full or blocked store must not lose the words on the screen. */
export function save(next: Draft): boolean {
  current = next;
  try { raw = JSON.stringify(next); localStorage.setItem(KEY, raw); return true; } catch { try { raw = localStorage.getItem(KEY); } catch { raw = null; } return false; } finally { window.dispatchEvent(new Event(NEWS)); }
}
export function reset() {
  try { localStorage.removeItem(KEY); } catch {}
  raw = undefined;
  current = START;
  window.dispatchEvent(new Event(NEWS));
}
const subscribe = (heard: () => void) => {
  // "storage" reaches the preview in its frame. NEWS reaches the editor itself.
  window.addEventListener("storage", heard);
  window.addEventListener(NEWS, heard);
  return () => { window.removeEventListener("storage", heard); window.removeEventListener(NEWS, heard); };
};
/** `undefined` until the browser has been asked, because the server can't know the draft. */
export const useDraft = (): Draft | undefined => useSyncExternalStore(subscribe, read, () => undefined);

