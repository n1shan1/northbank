import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArticleView } from "@/components/views";
import { content } from "@/content";

export const dynamicParams = false;
export const generateStaticParams = () => content.articles.map(({ slug }) => ({ slug }));
type Props = { params: Promise<{ slug: string }> };
const find = async ({ params }: Props) => { const { slug } = await params; return content.articles.find((a) => a.slug === slug) ?? notFound(); };

export async function generateMetadata(props: Props): Promise<Metadata> {
  const a = await find(props);
  return { title: a.title, description: a.summary, alternates: { canonical: `/advice/${a.slug}` }, openGraph: { type: "article", publishedTime: a.date } };
}
export default async function ArticlePage(props: Props) {
  return <ArticleView article={await find(props)} content={content} />;
}
