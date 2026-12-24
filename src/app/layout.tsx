import type { Metadata, Viewport } from "next";
import { Mona_Sans } from "next/font/google";
import { DESCRIPTION, NAME, SITE_URL, TITLE } from "@/content/site";
import "./globals.css";

// The width axis is part of the design: the outside temperature gets narrower in the cold.
const mona = Mona_Sans({ variable: "--font-mona", subsets: ["latin"], axes: ["wdth"] });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: TITLE, template: `%s | ${NAME}` },
  description: DESCRIPTION,
  openGraph: { siteName: NAME, type: "website", locale: "en_US" },
  twitter: { card: "summary_large_image" },
};
export const viewport: Viewport = { themeColor: "#cfdde8" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en-US" className={mona.variable}><body>{children}</body></html>;
}
