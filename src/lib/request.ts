import { symptoms } from "@/content/symptoms";

export const TIMES = [["soon", "As soon as you can"], ["morning", "A morning"], ["afternoon", "An afternoon"], ["evening", "After 5 pm"]] as const;
export const FIELDS = ["about", "name", "phone", "town", "time", "note"] as const;
export type Field = (typeof FIELDS)[number];
export type Values = Record<Field, string>;
export type Errors = Partial<Record<Field, string>>;
export const EMPTY: Values = { about: "", name: "", phone: "", town: "", time: "soon", note: "" };

export function checkRequest(v: Values): Errors {
  const errors: Errors = {}, digits = v.phone.replace(/\D/g, "").replace(/^1(?=\d{10}$)/, "");
  if (!symptoms.some((s) => s.id === v.about) && v.about !== "other") errors.about = "Choose what the house is doing.";
  if (!v.name.trim()) errors.name = "Write your name, so we know who to ask for.";
  if (!digits) errors.phone = "Write a phone number. Sam calls you back on it.";
  else if (digits.length !== 10) errors.phone = "A phone number here has 10 digits, such as 651 555 0118.";
  if (!v.town) errors.town = "Choose your town. If it isn’t listed, choose “Somewhere else”.";
  if (!TIMES.some(([id]) => id === v.time)) errors.time = "Choose when we may come.";
  if (v.note.length > 600) errors.note = `Keep it under 600 characters. There are ${v.note.length} now.`;
  return errors;
}
