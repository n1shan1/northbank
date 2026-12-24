import type { Metadata } from "next";
import { BookView } from "@/components/views";
import { content } from "@/content";

export const metadata: Metadata = { title: "Book a visit", description: "Five questions, and Sam calls you back to agree on a time.", alternates: { canonical: "/book" } };

export default async function Book({ searchParams }: { searchParams: Promise<{ about?: string | string[] }> }) {
  const { about } = await searchParams;
  return <BookView content={content} about={typeof about === "string" ? about : undefined} />;
}
