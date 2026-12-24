import type { Metadata } from "next";
import { AdviceView } from "@/components/views";
import { content } from "@/content";

export const metadata: Metadata = { title: "Advice", description: "What to check when the heat is off, when to change a filter, and why the upstairs is always hotter.", alternates: { canonical: "/advice" } };

export default function Advice() {
  return <AdviceView content={content} />;
}
