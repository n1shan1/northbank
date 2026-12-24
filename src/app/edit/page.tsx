import type { Metadata } from "next";
import { Editor } from "@/components/editor/editor";
import "./editor.css";

export const metadata: Metadata = { title: "The editor", description: "Try the editor behind the Northbank website. What you write stays in your browser.", alternates: { canonical: "/edit" } };

export default function EditPage() {
  return <main id="content"><Editor /><noscript><p className="ed-wait">The editor needs JavaScript. The public site works without it.</p></noscript></main>;
}
