import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ServiceView } from "@/components/views";
import { content } from "@/content";

export const dynamicParams = false;
export const generateStaticParams = () => content.services.map(({ slug }) => ({ slug }));
type Props = { params: Promise<{ slug: string }> };
const find = async ({ params }: Props) => { const { slug } = await params; return content.services.find((s) => s.slug === slug) ?? notFound(); };

export async function generateMetadata(props: Props): Promise<Metadata> {
  const s = await find(props);
  return { title: s.name, description: `${s.summary} ${s.price}`, alternates: { canonical: `/services/${s.slug}` } };
}
export default async function Service(props: Props) {
  return <ServiceView service={await find(props)} content={content} />;
}
