import type { Metadata } from "next";
import { AboutView } from "@/components/views";
import { content } from "@/content";

export const metadata: Metadata = { title: "About", description: "Four people and two vans. Who comes to the door, and how we work.", alternates: { canonical: "/about" } };

export default function About() {
  return <AboutView content={content} />;
}
