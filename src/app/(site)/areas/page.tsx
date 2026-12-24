import type { Metadata } from "next";
import { AreasView } from "@/components/views";
import { content } from "@/content";

export const metadata: Metadata = { title: "Where we work", description: "Orrin Landing, Weir Hill, Tamarack Flats and North Shore Road, and what the houses in each of them need.", alternates: { canonical: "/areas" } };

export default function Areas() {
  return <AreasView content={content} />;
}
