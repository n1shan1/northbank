import type { Metadata } from "next";
import { ServicesView } from "@/components/views";
import { content } from "@/content";

export const metadata: Metadata = { title: "Services and prices", description: "Heating repair, heat pumps, cooling, duct work and a care plan. Each one with the price to get started.", alternates: { canonical: "/services" } };

export default function Services() {
  return <ServicesView content={content} />;
}
