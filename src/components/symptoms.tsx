"use client";

import Link from "next/link";
import { useState } from "react";
import { seasonOf } from "@/content/pictures";
import { PHONE } from "@/content/site";
import { symptoms } from "@/content/symptoms";
import { Picture } from "./picture";

/** What Sam would ask on the phone, before the call. */
export function Symptoms({ base = "" }: { base?: string }) {
  const [id, setId] = useState(symptoms[0].id), now = symptoms.find((s) => s.id === id)!;
  return (
    <section className="symptoms" aria-labelledby="symptoms-title">
      <h2 id="symptoms-title">What is the house doing?</h2>
      <fieldset>
        <legend className="hidden">Choose what you notice</legend>
        {symptoms.map((s) => <label key={s.id}><input type="radio" name="symptom" value={s.id} checked={s.id === id} onChange={() => setId(s.id)} /><span>{s.says}</span></label>)}
      </fieldset>
      <div className="answer" aria-live="polite">
        <div key={id} className="answer-in">
          <h3>What it often is</h3><p>{now.likely}</p>
          <h3>Try this first</h3><p>{now.check}</p>
          <h3>If that doesn’t help</h3><p>{now.cost}. <Link className="go" href={`${base}/services/${now.service}`}>What happens at the visit</Link></p>
          <p className="acts">{now.urgent ? <><a className="button" href={PHONE.href}>Call {PHONE.text}</a> <span>We answer at night, too.</span></> : <><Link className="button" href={`${base}/book?about=${now.id}`}>Book this visit</Link> <a className="plain" href={PHONE.href}>or call</a></>}</p>
        </div>
      </div>
      <div className="symptoms-picture" data-ground={seasonOf(now.image)}><Picture key={now.image} name={now.image} sizes="50vw" plain /></div>
    </section>
  );
}
