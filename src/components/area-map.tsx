"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { PINS } from "@/content/map";
import type { Place } from "@/content/types";

/** The valley, with a van. Point at a town, and the van shows how far it is. */
export function AreaMap({ places, base = "", now }: { places: Place[]; base?: string; now?: string }) {
  const [to, setTo] = useState(now ?? ""), van = useRef<SVGGElement>(null), at = useRef({ slug: "", share: 0 });
  const pinned = places.filter((p) => PINS[p.slug]), target = places.find((p) => p.slug === to);

  useEffect(() => {
    const el = van.current, roads = el?.ownerSVGElement;
    if (!el || !roads) return;
    const road = (slug: string) => roads.querySelector<SVGPathElement>(`[data-road="${slug}"]`);
    const put = (slug: string, share: number) => {
      const path = road(slug);
      at.current = { slug, share };
      if (!path) return el.setAttribute("transform", "translate(200 432)");
      const long = path.getTotalLength(), p = path.getPointAtLength(long * share), q = path.getPointAtLength(Math.min(long, long * share + 4));
      el.setAttribute("transform", `translate(${p.x} ${p.y}) scale(${q.x < p.x ? -1 : 1} 1)`);
    };
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return put(to, 1);
    let frame = 0, last = 0;
    // The van first drives home when it is on another road. A longer road takes a little longer.
    const drive = (time: number) => {
      const step = Math.min(50, time - (last || time)); last = time;
      const { slug, share } = at.current, home = slug !== to, long = road(slug)?.getTotalLength() ?? 1, move = (step * (home ? 1.9 : 1.05)) / Math.max(200, long);
      if (home && share > 0 && road(slug)) put(slug, Math.max(0, share - move));
      else if (home) put(to, 0);
      else if (share < 1) put(slug, Math.min(1, share + move));
      else return;
      frame = requestAnimationFrame(drive);
    };
    frame = requestAnimationFrame(drive);
    return () => cancelAnimationFrame(frame);
  }, [to]);

  if (!places.length) return <p className="empty">No towns yet. Add the first one in the editor.</p>;
  return (
    <div className="area">
      <ul className="towns">
        {places.map((p) => (
          <li key={p.slug} data-on={p.slug === to || undefined}>
            <Link href={`${base}/areas/${p.slug}`} aria-current={p.slug === now ? "page" : undefined} onPointerEnter={() => setTo(p.slug)} onFocus={() => setTo(p.slug)}><strong>{p.name}</strong> <span>{p.summary}</span></Link>
          </li>
        ))}
      </ul>
      <div className="map">
        <svg viewBox="0 0 1000 720" aria-hidden="true">
          <path className="water" d="M-40 610C80 560 130 520 230 510S400 610 520 620S760 560 800 480S780 380 850 340" />
          <path className="lake" d="M790 330C750 220 810 90 910 60s180 60 160 200-90 200-170 200-90-60-110-130Z" />
          <path className="hill" d="M250 210c50-110 100-160 150-160s110 60 160 170M500 130c30-40 55-50 80-50s60 40 90 100" />
          {pinned.map((p) => <path key={p.slug} className="road" d={PINS[p.slug].road} data-road={p.slug} />)}
          <text x="560" y="668" className="river-name">Tamarack River</text>
          {pinned.map((p) => <path key={p.slug} className="pin" data-on={p.slug === to || undefined} transform={`translate(${PINS[p.slug].x * 1000} ${PINS[p.slug].y * 720})`} d="M-15 0-0-14 15 0V17H-15Z" />)}
          <g ref={van} className="van" transform="translate(200 432)"><path d="M-26-26H12l14 13V4H-26Z" /><path className="van-glass" d="M8-21 17-12H8Z" /><circle cx="-14" cy="5" r="6" /><circle cx="14" cy="5" r="6" /></g>
        </svg>
        {pinned.map((p) => <span key={p.slug} className="town-name" data-side={PINS[p.slug].side} aria-hidden="true" style={{ left: `${PINS[p.slug].x * 100}%`, top: `${PINS[p.slug].y * 100}%` }}>{p.name}</span>)}
        <p className="drive" role="status">{target ? `${target.minutes} minutes from the shop to ${target.name}` : "The van starts at the shop in Orrin Landing."}</p>
      </div>
    </div>
  );
}
