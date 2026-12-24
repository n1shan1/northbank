"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";

const BASE = "/edit/preview", SIZES = { desktop: 1280, phone: 390 };

/** The real templates in a frame of a real width. The frame reads the same draft, so it changes while you type. */
export function Preview({ path, setPath, drafts, setDrafts, waiting }: { path: string; setPath: (path: string) => void; drafts: boolean; setDrafts: (on: boolean) => void; waiting: number }) {
  const [size, setSize] = useState<keyof typeof SIZES>("desktop"), [room, setRoom] = useState({ w: 0, h: 0 });
  const [first] = useState(BASE + (path === "/" ? "" : path)); // The frame loads once. After that it moves without loading again.
  const box = useRef<HTMLDivElement>(null), frame = useRef<HTMLIFrameElement>(null), at = useRef(path), wanted = useRef("");
  useLayoutEffect(() => {
    const el = box.current!, look = () => setRoom({ w: el.clientWidth, h: el.clientHeight });
    look();
    const watch = new ResizeObserver(look);
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  useEffect(() => {
    wanted.current = at.current === path ? "" : path;
    if (!wanted.current) return;
    // Waits for a pause, because an address changes with every letter of a new name.
    const later = setTimeout(() => frame.current?.contentWindow?.postMessage({ go: path }, location.origin), 350);
    return () => clearTimeout(later);
  }, [path]);
  useEffect(() => {
    const heard = (e: MessageEvent) => {
      if (e.origin !== location.origin || e.source !== frame.current?.contentWindow || typeof e.data?.at !== "string") return;
      at.current = e.data.at;
      // Someone chose a page while the frame was still loading, and it missed the message. Ask again instead of going back.
      if (wanted.current && wanted.current !== e.data.at) return frame.current?.contentWindow?.postMessage({ go: wanted.current }, location.origin);
      wanted.current = "";
      setPath(e.data.at);
    };
    addEventListener("message", heard);
    return () => removeEventListener("message", heard);
  }, [setPath]);

  const width = SIZES[size], scale = room.w ? Math.min(1, room.w / width) : 1;
  return (
    <section className="ed-look" aria-label="Preview">
      <div className="ed-bar">
        <p>northbank.example.com<strong>{path === "/" ? "" : path}</strong></p>
        <div role="group" aria-label="Screen size">{(["desktop", "phone"] as const).map((s) => <button key={s} type="button" aria-pressed={s === size} onClick={() => setSize(s)}>{s === "desktop" ? "Desktop" : "Phone"}</button>)}</div>
        <label><input type="checkbox" checked={drafts} onChange={(e) => setDrafts(e.target.checked)} />Show unpublished changes{waiting ? ` (${waiting})` : ""}</label>
      </div>
      <div className="ed-room" ref={box}>
        <iframe ref={frame} src={first} title="Preview of the page" style={{ width, height: room.h ? room.h / scale : "100%", transform: `scale(${scale})`, left: size === "phone" ? Math.max(0, (room.w - width * scale) / 2) : 0 }} />
      </div>
    </section>
  );
}
