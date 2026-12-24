"use client";

import Image from "next/image";
import { useId, useRef } from "react";
import { PICTURES } from "@/content/pictures";
import type { Finding } from "@/lib/checks";

type Common = { label: string; hint?: string; field: string; findings: Finding[] };

/** What the checks say about one field. A stop comes with a word, not only a colour. */
export function Notes({ id, field, findings }: { id?: string; field: string; findings: Finding[] }) {
  const mine = findings.filter((f) => f.field === field);
  return <div id={id} className="notes">{mine.map((f) => <p key={f.text} data-level={f.level}><strong>{f.level === "stop" ? "Needed:" : "Look:"}</strong> {f.text}</p>)}</div>;
}
const stopped = (field: string, findings: Finding[]) => findings.some((f) => f.field === field && f.level === "stop") || undefined;

export function Line({ label, hint, field, findings, value, onChange, type = "text", limit, prefix }: Common & { value: string; onChange: (value: string) => void; type?: string; limit?: number; prefix?: string }) {
  const id = useId();
  return (
    <div className="ed-field">
      <label htmlFor={id}>{label}{hint && <span>{hint}</span>}</label>
      <div className="ed-line">{prefix && <span aria-hidden="true">{prefix}</span>}<input id={id} data-field={field} type={type} value={value} min={type === "number" ? 0 : undefined} onChange={(e) => onChange(e.target.value)} aria-invalid={stopped(field, findings)} aria-describedby={`${id}-n`} /></div>
      {limit && <Meter length={value.length} limit={limit} />}
      <Notes id={`${id}-n`} field={field} findings={findings} />
    </div>
  );
}

const Meter = ({ length, limit }: { length: number; limit: number }) => <p className="meter" data-over={length > limit || undefined} style={{ "--full": Math.min(1, length / limit) } as React.CSSProperties}><span>{length} of about {limit} characters</span></p>;

export function Text({ label, hint, field, findings, value, onChange, rows = 3, limit, tools }: Common & { value: string; onChange: (value: string) => void; rows?: number; limit?: number; tools?: boolean }) {
  const id = useId(), box = useRef<HTMLTextAreaElement>(null);
  const start = (mark: string) => { // Puts the mark at the start of the line with the cursor.
    const el = box.current!, from = value.lastIndexOf("\n", el.selectionStart - 1) + 1, line = value.slice(from).replace(/^(#+|[-*•])\s+/, ""), had = value.slice(from).startsWith(mark), end = value.slice(0, from) + (had ? "" : mark) + line, at = Math.max(from, el.selectionStart + end.length - value.length);
    onChange(end);
    requestAnimationFrame(() => { el.focus(); el.setSelectionRange(at, at); });
  };
  return (
    <div className="ed-field">
      <label htmlFor={id}>{label}{hint && <span>{hint}</span>}</label>
      {tools && <p className="ed-tools"><button type="button" onClick={() => start("## ")}>Heading</button><button type="button" onClick={() => start("- ")}>List</button><span>An empty line starts a new paragraph.</span></p>}
      <textarea ref={box} id={id} data-field={field} rows={rows} value={value} onChange={(e) => onChange(e.target.value)} aria-invalid={stopped(field, findings)} aria-describedby={`${id}-n`} />
      {limit && <Meter length={value.length} limit={limit} />}
      <Notes id={`${id}-n`} field={field} findings={findings} />
    </div>
  );
}

export function Choice({ label, hint, field, findings, value, onChange, options, none }: Common & { value: string; onChange: (value: string) => void; options: [string, string][]; none: string }) {
  const id = useId();
  return <div className="ed-field"><label htmlFor={id}>{label}{hint && <span>{hint}</span>}</label><select id={id} data-field={field} value={value} onChange={(e) => onChange(e.target.value)} aria-invalid={stopped(field, findings)} aria-describedby={`${id}-n`}><option value="">{none}</option>{options.map(([v, text]) => <option key={v} value={v}>{text}</option>)}</select><Notes id={`${id}-n`} field={field} findings={findings} /></div>;
}

export function Ticks({ label, hint, field, findings, value, onChange, options, empty }: Common & { value: string[]; onChange: (value: string[]) => void; options: [string, string][]; empty: string }) {
  return (
    <fieldset className="ed-field ed-ticks"><legend>{label}{hint && <span>{hint}</span>}</legend>
      {options.length ? options.map(([v, text], i) => <label key={v}><input type="checkbox" data-field={i ? undefined : field} checked={value.includes(v)} onChange={(e) => onChange(e.target.checked ? [...value, v] : value.filter((x) => x !== v))} />{text}</label>) : <p>{empty}</p>}
      <Notes field={field} findings={findings} />
    </fieldset>
  );
}

/** Pictures come from one set, so every page keeps the same look. */
export function PictureChoice({ label, hint, field, findings, value, onChange, people }: Common & { value: string; onChange: (value: string) => void; people?: boolean }) {
  const id = useId(), names = Object.keys(PICTURES).filter((n) => n.startsWith("person-") === !!people);
  return (
    <fieldset className="ed-field ed-pictures"><legend>{label}{hint && <span>{hint}</span>}</legend>
      <div>
        <label title="No picture"><input type="radio" name={id} data-field={field} checked={!value} onChange={() => onChange("")} /><span className="ed-none">None</span></label>
        {names.map((n) => <label key={n} title={PICTURES[n].alt} data-ground={PICTURES[n].season}><input type="radio" name={id} checked={value === n} onChange={() => onChange(n)} /><Image src={`/images/${n}.webp`} alt={PICTURES[n].alt} width={PICTURES[n].width} height={PICTURES[n].height} sizes="140px" /></label>)}
      </div>
      <Notes field={field} findings={findings} />
    </fieldset>
  );
}

type Pair<A extends string, B extends string> = Record<A | B, string>;
/** A list of short texts with two parts: a question and its answer, or a title and its text. */
export function Pairs<A extends string, B extends string>({ label, hint, field, findings, value, onChange, keys, names, add }: Common & { value: Pair<A, B>[]; onChange: (value: Pair<A, B>[]) => void; keys: [A, B]; names: [string, string]; add: string }) {
  const id = useId(), [a, b] = keys, set = (i: number, k: A | B, text: string) => onChange(value.map((p, n) => (n === i ? { ...p, [k]: text } : p)));
  const move = (i: number, by: number) => { const next = [...value]; [next[i], next[i + by]] = [next[i + by], next[i]]; onChange(next); };
  return (
    <fieldset className="ed-field ed-pairs"><legend>{label}{hint && <span>{hint}</span>}</legend>
      {value.map((p, i) => (
        <div key={i}>
          <label htmlFor={`${id}-${i}a`}>{names[0]} {i + 1}</label><input id={`${id}-${i}a`} data-field={i ? undefined : field} value={p[a]} onChange={(e) => set(i, a, e.target.value)} />
          <label htmlFor={`${id}-${i}b`}>{names[1]} {i + 1}</label><textarea id={`${id}-${i}b`} rows={3} value={p[b]} onChange={(e) => set(i, b, e.target.value)} />
          <p className="ed-tools">{i > 0 && <button type="button" onClick={() => move(i, -1)}>Move up<span className="hidden"> {names[0].toLowerCase()} {i + 1}</span></button>}{i < value.length - 1 && <button type="button" onClick={() => move(i, 1)}>Move down<span className="hidden"> {names[0].toLowerCase()} {i + 1}</span></button>}<button type="button" onClick={() => onChange(value.filter((_, n) => n !== i))}>Remove<span className="hidden"> {names[0].toLowerCase()} {i + 1}</span></button></p>
        </div>
      ))}
      <button type="button" className="ed-add" data-field={value.length ? undefined : field} onClick={() => onChange([...value, { [a]: "", [b]: "" } as Pair<A, B>])}>{add}</button>
      <Notes field={field} findings={findings} />
    </fieldset>
  );
}
