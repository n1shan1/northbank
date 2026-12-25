"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { GROUNDS } from "@/content/pictures";
import { INSIDE, PHONE } from "@/content/site";
import { COLDEST, HOTTEST, modeAt, YEAR, type Season } from "@/content/year";
import { drawAir } from "@/lib/air";
import { RATIO, shoot, STOPS, type Shot } from "@/lib/camera";
import { degrees, lerp, smooth } from "@/lib/mix";

const SEASONS = Object.keys(GROUNDS) as Season[];
const MODES = {
  heating: "Heating. Warm air goes up through the red ducts, and cooler air comes back through the blue.",
  resting: "Nothing runs today. Open a window.",
  cooling: "Cooling. The same ducts carry cool air now, and the heat goes out to the garden.",
};
const TICKS = [-20, 0, 20, 40, 60, 80, 100];
const useBefore = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** One house for the whole page: the visitor sets the weather, and scrolling takes it through a year. */
export function House({ base = "" }: { base?: string }) {
  const [picked, setPicked] = useState(YEAR[0].outside);
  const [rest, setRest] = useState(false); // The other seasons load once the first screen is done.
  const [near, setNear] = useState(0); // Enlargements load one stop ahead.
  const year = useRef<HTMLElement>(null), stage = useRef<HTMLDivElement>(null), cam = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null);
  const shot = useRef<Shot>(null), pickedNow = useRef(picked);

  const place = useCallback(() => {
    const [box, frame, moved] = [year.current, stage.current, cam.current];
    if (!box || !frame || !moved) return;
    const steps = [...box.querySelectorAll<HTMLElement>("[data-step]")], tops = steps.map((s) => s.offsetTop - steps[0].offsetTop), y = scrollY - box.offsetTop + (Number.parseFloat(getComputedStyle(frame).top) || 0);
    let i = tops.findLastIndex((top) => top <= y);
    i = Math.max(0, Math.min(STOPS - 2, i));
    let at = i + Math.max(0, Math.min(1, (y - tops[i]) / (tops[i + 1] - tops[i])));
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) at = Math.round(at);
    const width = frame.clientWidth, height = frame.clientHeight, foot = Number.parseFloat(getComputedStyle(frame).getPropertyValue("--foot")) || 0;
    const now = (shot.current = shoot(at, pickedNow.current, { width, height, foot })), { lens } = now;
    setNear((n) => Math.max(n, Math.ceil(at + 0.3)));

    moved.style.width = `${lens.width}px`;
    moved.style.transform = `translate(${lens.x}px, ${lens.y}px) scale(${lens.scale})`;
    // A season that is still loading must not leave a hole, so the one before it stays.
    const shown = SEASONS.map((season) => ({ season, img: moved.querySelector<HTMLImageElement>(`[data-season="${season}"]`), want: now.seasons[season] ?? 0 }));
    const missing = shown.some((s) => s.want > 0.02 && !(s.img?.complete && s.img.naturalWidth));
    const kept = shown.filter((s) => s.img?.complete && s.img.naturalWidth).find((s) => s.want > 0) ?? shown.find((s) => s.season === "winter");
    for (const s of shown) if (s.img) s.img.style.opacity = String(missing ? Number(s === kept) : s.want);
    frame.querySelectorAll<HTMLImageElement>("[data-detail]").forEach((img) => {
      const n = Number(img.dataset.detail), [cx, cy, cw] = YEAR[n].crop, full = lens.width * lens.scale;
      img.style.opacity = String(now.details[n]);
      if (now.details[n]) { img.style.width = `${cw * full}px`; img.style.transform = `translate(${lens.x + cx * full}px, ${lens.y + (cy * full) / RATIO}px)`; }
    });
    document.body.style.setProperty("--ground", `rgb(${now.ground.join(" ")})`);
    box.style.setProperty("--weather", String(1 - smooth(0.02, 0.16, at))); // It would slide over the rooms.
    box.dataset.at = String(Math.round(at));
  }, []);

  useBefore(() => {
    let asked = 0;
    const ask = () => { asked ||= requestAnimationFrame(() => { asked = 0; place(); }); };
    place();
    const sized = new ResizeObserver(ask);
    sized.observe(stage.current!);
    addEventListener("scroll", ask, { passive: true });
    return () => { cancelAnimationFrame(asked); sized.disconnect(); removeEventListener("scroll", ask); document.body.style.removeProperty("--ground"); };
  }, [place]);
  useBefore(() => { pickedNow.current = picked; place(); }, [picked, rest, near, place]);

  useEffect(() => {
    const go = () => setTimeout(() => setRest(true), 300);
    if (document.readyState === "complete") go(); else addEventListener("load", go, { once: true });
    return () => removeEventListener("load", go);
  }, []);

  useEffect(() => {
    const el = canvas.current!, g = el.getContext("2d"), still = matchMedia("(prefers-reduced-motion: reduce)");
    if (!g) return;
    let frame = 0, begun = 0, seen = true;
    const draw = (time: number) => {
      const density = Math.min(2, devicePixelRatio), [w, h] = [Math.round(el.clientWidth * density), Math.round(el.clientHeight * density)];
      if (el.width !== w || el.height !== h) { el.width = w; el.height = h; }
      begun ||= time;
      g.setTransform(density, 0, 0, density, 0, 0);
      g.clearRect(0, 0, el.clientWidth, el.clientHeight);
      if (shot.current) drawAir(g, still.matches ? 9 : (time - begun) / 1000, shot.current.heat, shot.current.lens);
      frame = seen ? (still.matches ? window.setTimeout(() => requestAnimationFrame(draw), 250) : requestAnimationFrame(draw)) : 0;
    };
    // A busy browser reports several changes at once, and only the last one is true now.
    const watch = new IntersectionObserver((changes) => { const was = seen; seen = changes.at(-1)!.isIntersecting; if (seen && !was && !frame) frame = requestAnimationFrame(draw); });
    watch.observe(el);
    frame = requestAnimationFrame(draw);
    return () => { seen = false; cancelAnimationFrame(frame); clearTimeout(frame); watch.disconnect(); };
  }, []);

  const mode = modeAt(picked), share = (picked - COLDEST) / (HOTTEST - COLDEST);
  return (
    <section ref={year} className="year" aria-label="One year in the house">
      <div ref={stage} className="stage" role="img" aria-label="A model of a two-story house, cut open at the front. Streaks of air move from the furnace in the basement, through red ducts into the rooms, and back through blue ducts.">
        <div ref={cam} className="cam">
          {SEASONS.filter((s) => s === "winter" || rest).map((season) => (
            <Image key={season} data-season={season} src={`/images/${season}.webp`} alt="" fill sizes="(max-width: 860px) 112vw, 64vw" preload={season === "winter"} fetchPriority={season === "winter" ? "high" : "low"} loading="eager" style={{ opacity: season === "winter" ? 1 : 0 }} onLoad={place} />
          ))}
        </div>
        {YEAR.map((stop, n) => near > n && <Image key={stop.id} data-detail={n} className="detail" src={`/images/${stop.detail}.webp`} alt="" width={1540} height={1100} sizes="(max-width: 860px) 160vw, 76vw" loading="eager" style={{ opacity: 0 }} onLoad={place} />)}
        <canvas ref={canvas} />
      </div>

      <div className="steps">
        <div data-step className="step first">
          <h1>
            <span>It’s <span className="temp" style={{ fontStretch: `${lerp(76, 125, share)}%` }}>{degrees(picked)}</span></span> <span>outside.</span> <span>In here, {degrees(INSIDE)}.</span>
          </h1>
          <p className="lead">Heating, cooling and fresh air for the old houses along the Tamarack River.</p>
          <p className="acts"><Link className="button" href={`${base}/book`}>Book a visit</Link> <a className="plain" href={PHONE.href}>or call {PHONE.text}</a></p>
          <div className="weather">
            <p><label htmlFor="weather">Drag the weather</label> <span role="status">{MODES[mode]}</span></p>
            <div className="glass" style={{ "--fill": share } as React.CSSProperties}>
              <input id="weather" type="range" min={COLDEST} max={HOTTEST} value={picked} onChange={(e) => setPicked(Number(e.target.value))} aria-valuetext={`${degrees(picked)} outside`} />
              <ul aria-hidden="true">{TICKS.map((t) => <li key={t} style={{ "--at": (t - COLDEST) / (HOTTEST - COLDEST) } as React.CSSProperties}>{degrees(t)}</li>)}</ul>
            </div>
          </div>
        </div>
        {YEAR.map((stop) => (
          <div data-step key={stop.id} className="step" id={stop.id}>
            <p className="when">{stop.month}, {degrees(stop.outside)}</p>
            <h2>{stop.title}</h2>
            <p>{stop.text}</p>
            <p><Link className="go" href={`${base}${stop.link.href}`}>{stop.link.text}</Link></p>
          </div>
        ))}
        <div data-step className="step">
          <p className="when">And it’s January again</p>
          <h2>This time nothing happens.</h2>
          <p>That’s what two visits a year are for. The care plan costs $19 a month, and you can stop any month.</p>
          <p className="acts"><Link className="button" href={`${base}/book`}>Book a visit</Link> <Link className="go" href={`${base}/services/care-plan`}>What the plan pays for</Link></p>
        </div>
      </div>
    </section>
  );
}
