import type { MetadataRoute } from "next";
import { content } from "@/content";
import { PAGES, SITE_URL } from "@/content/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = ["", ...PAGES.map(([href]) => href), "/book", "/privacy", ...content.services.map((s) => `/services/${s.slug}`), ...content.places.map((p) => `/areas/${p.slug}`)];
  return [...pages.map((path) => ({ url: `${SITE_URL}${path}` })), ...content.articles.map((a) => ({ url: `${SITE_URL}/advice/${a.slug}`, lastModified: a.date }))];
}
