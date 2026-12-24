"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

/** On a phone the pages fold behind one button. Without JavaScript they simply stay open below the header. */
export function Menu({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false), path = usePathname(), box = useRef<HTMLDivElement>(null), [on, setOn] = useState(path);
  if (on !== path) { setOn(path); setOpen(false); }
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); box.current?.querySelector("button")?.focus(); } };
    const away = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    addEventListener("keydown", key); addEventListener("pointerdown", away);
    return () => { removeEventListener("keydown", key); removeEventListener("pointerdown", away); };
  }, [open]);
  return (
    <div ref={box} className="menu" data-open={open || undefined}>
      <button type="button" aria-expanded={open} aria-controls="menu-pages" onClick={() => setOpen(!open)}>{open ? "Close" : "Menu"}</button>
      <div id="menu-pages" className="menu-pages">{children}</div>
    </div>
  );
}
