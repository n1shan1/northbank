"use server";

import { symptoms } from "@/content/symptoms";
import { checkRequest, EMPTY, FIELDS, type Errors, type Values } from "./request";

export type Result = { state: "open" } | { state: "wrong"; errors: Errors; values: Values } | { state: "done"; name: string; urgent: boolean };

/** Checks the form again on the server. Northbank is an invented company, so the answers are thrown away, and the page says so. */
export async function sendRequest(_: Result, form: FormData): Promise<Result> {
  const values = { ...EMPTY };
  for (const field of FIELDS) values[field] = String(form.get(field) ?? "").slice(0, 1000);
  const errors = checkRequest(values);
  if (Object.keys(errors).length) return { state: "wrong", errors, values };
  return { state: "done", name: values.name.trim().slice(0, 80), urgent: symptoms.some((s) => s.id === values.about && s.urgent) };
}
