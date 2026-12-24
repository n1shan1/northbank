import type { Metadata } from "next";
import { PreviewPage } from "@/components/editor/preview-page";

export const metadata: Metadata = { title: "Preview", robots: { index: false } };

export default async function Preview({ params }: { params: Promise<{ path?: string[] }> }) {
  return <PreviewPage path={(await params).path ?? []} />;
}
