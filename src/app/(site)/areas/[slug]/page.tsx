import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PlaceView } from "@/components/views";
import { content } from "@/content";

export const dynamicParams = false;
export const generateStaticParams = () => content.places.map(({ slug }) => ({ slug }));
type Props = { params: Promise<{ slug: string }> };
const find = async ({ params }: Props) => { const { slug } = await params; return content.places.find((p) => p.slug === slug) ?? notFound(); };

export async function generateMetadata(props: Props): Promise<Metadata> {
  const p = await find(props);
  return { title: `Heating and cooling in ${p.name}`, description: p.summary, alternates: { canonical: `/areas/${p.slug}` } };
}
export default async function Area(props: Props) {
  return <PlaceView place={await find(props)} content={content} />;
}
