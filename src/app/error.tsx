"use client";

import { PHONE } from "@/content/site";

export default function Failed({ reset }: { error: Error; reset: () => void }) {
  return <main className="page" data-page-ground="autumn"><div className="top"><h1>This page didn’t load</h1><p className="lead">Try once more. If it fails again, the phone still works: <a href={PHONE.href}>{PHONE.text}</a>.</p><p><button type="button" className="button" onClick={reset}>Try again</button></p></div></main>;
}
