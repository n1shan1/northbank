"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import type { Place } from "@/content/types";
import { PHONE } from "@/content/site";
import { symptoms } from "@/content/symptoms";
import { checkRequest, EMPTY, FIELDS, TIMES, type Errors, type Field, type Values } from "@/lib/request";
import { sendRequest, type Result } from "@/lib/send-request";

type Props = { places: Pick<Place, "slug" | "name">[]; about?: string };

/** Five questions on one page. It works without JavaScript, because the server checks the same rules. */
export function Booking(props: Props) {
  const [round, setRound] = useState(0); // A new round starts with an empty form.
  return <Questions key={round} {...props} again={() => setRound(round + 1)} />;
}

function Questions({ places, about = "", again }: Props & { again: () => void }) {
  const [result, send, sending] = useActionState<Result, FormData>(sendRequest, { state: "open" });
  const [values, setValues] = useState<Values>("values" in result ? result.values : { ...EMPTY, about: symptoms.some((s) => s.id === about) ? about : "" });
  const [errors, setErrors] = useState<Errors>("errors" in result ? result.errors : {});
  const [seen, setSeen] = useState(result), box = useRef<HTMLDivElement>(null);
  if (seen !== result) { setSeen(result); if (result.state === "wrong") setErrors(result.errors); }
  useEffect(() => { if (result.state !== "open") box.current?.querySelector<HTMLElement>(result.state === "done" ? "[data-news]" : "[aria-invalid=true]")?.focus(); }, [result]);

  if (result.state === "done") return (
    <div ref={box} className="booked">
      <h2 tabIndex={-1} data-news>Thank you, {result.name}. Your answers are complete.</h2>
      <p>{result.urgent ? "At a real company, Sam would call you back within ten minutes, day or night." : "At a real company, Sam would call you back the same day to agree on a time."}</p>
      <p><strong>Nothing was sent or saved.</strong> Northbank is a concept project, so nobody will come. If your heating really is off, call a company near you.</p>
      <p><button type="button" className="button" onClick={again}>Fill it in again</button></p>
    </div>
  );

  const set = (field: Field, value: string) => {
    const next = { ...values, [field]: value };
    setValues(next);
    if (errors[field]) setErrors({ ...errors, [field]: checkRequest(next)[field] }); // A mistake goes away as soon as it is fixed.
  };
  const props = (field: Field) => ({ id: field, name: field, value: values[field], "aria-invalid": errors[field] ? true : undefined, "aria-describedby": errors[field] ? `${field}-wrong` : undefined, onChange: (e: { target: { value: string } }) => set(field, e.target.value) });
  const wrong = (field: Field) => errors[field] && <p className="wrong" id={`${field}-wrong`}>{errors[field]}</p>;
  const count = Object.values(errors).filter(Boolean).length;

  return (
    <div ref={box}>
      <form className="form" action={send} noValidate onSubmit={(e) => {
        const found = checkRequest(values);
        setErrors(found);
        const first = FIELDS.find((f) => found[f]);
        if (first) { e.preventDefault(); box.current?.querySelector<HTMLElement>(`#${first}`)?.focus(); }
      }}>
        <div className="field wide"><label htmlFor="about">What is the house doing?</label>
          <select {...props("about")}><option value="">Choose one</option>{symptoms.map((s) => <option key={s.id} value={s.id}>{s.says}</option>)}<option value="other">Something else</option></select>{wrong("about")}
          {symptoms.find((s) => s.id === values.about)?.urgent && <p className="hint">No heat? It’s quicker to call: <a href={PHONE.href}>{PHONE.text}</a>.</p>}</div>
        <div className="field"><label htmlFor="name">Your name</label><input {...props("name")} autoComplete="name" maxLength={80} />{wrong("name")}</div>
        <div className="field"><label htmlFor="phone">Phone</label><input {...props("phone")} type="tel" autoComplete="tel" maxLength={30} />{wrong("phone")}</div>
        <div className="field"><label htmlFor="town">Town</label><select {...props("town")}><option value="">Choose one</option>{places.map((p) => <option key={p.slug} value={p.slug}>{p.name}</option>)}<option value="elsewhere">Somewhere else</option></select>{wrong("town")}</div>
        <div className="field"><label htmlFor="time">When may we come?</label><select {...props("time")}>{TIMES.map(([id, text]) => <option key={id} value={id}>{text}</option>)}</select>{wrong("time")}</div>
        <div className="field wide"><label htmlFor="note">Anything we should know? <span>You can leave this empty</span></label><textarea {...props("note")} rows={3} placeholder="A dog, a gate code, the noise it makes" />{wrong("note")}</div>
        <p className="wide send"><button className="button" disabled={sending}>{sending ? "Checking your answers" : "Book a visit"}</button> <span role="status">{count ? `${count === 1 ? "One answer needs" : `${count} answers need`} another look.` : "Concept project: nothing is sent or saved."}</span></p>
      </form>
    </div>
  );
}
