"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useDraft } from "@/lib/draft";
import { withDrafts } from "@/lib/publish";
import { Shell } from "../shell";
import { AboutView, AdviceView, AreasView, ArticleView, BookView, HomeView, PlaceView, ServicesView, ServiceView } from "../views";

const BASE = "/edit/preview";

/** Shows a page of the draft with the same templates as the public site. */
export function PreviewPage({ path }: { path: string[] }) {
  const draft = useDraft(), router = useRouter(), here = `/${path.join("/")}`;
  useEffect(() => {
    const heard = (e: MessageEvent) => { if (e.origin === location.origin && e.source === parent && typeof e.data?.go === "string" && /^\/[a-z0-9/-]*$/.test(e.data.go)) router.replace(BASE + (e.data.go === "/" ? "" : e.data.go)); };
    addEventListener("message", heard);
    return () => removeEventListener("message", heard);
  }, [router]);
  useEffect(() => { if (parent !== window) parent.postMessage({ at: here }, location.origin); }, [here]);

  if (!draft) return null;
  const content = draft.drafts ? withDrafts(draft.site, draft.open) : draft.site, props = { content, base: BASE }, [folder, slug] = path;
  const page = () => {
    if (!folder) return <HomeView {...props} />;
    if (folder === "book") return <BookView {...props} />;
    if (folder === "about") return <AboutView {...props} />;
    if (folder === "services") { const service = content.services.find((s) => s.slug === slug); return service ? <ServiceView {...props} service={service} /> : slug ? <Missing /> : <ServicesView {...props} />; }
    if (folder === "areas") { const place = content.places.find((p) => p.slug === slug); return place ? <PlaceView {...props} place={place} /> : slug ? <Missing /> : <AreasView {...props} />; }
    if (folder === "advice") { const article = content.articles.find((a) => a.slug === slug); return article ? <ArticleView {...props} article={article} /> : slug ? <Missing /> : <AdviceView {...props} />; }
    return <Missing />;
  };
  return <Shell base={BASE}>{page()}</Shell>;
}
const Missing = () => <div className="page" data-page-ground="autumn"><div className="top"><h1>Visitors can’t see this page yet</h1><p className="lead">Publish it, or turn on “Show unpublished changes”.</p></div></div>;
