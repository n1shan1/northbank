import Link from "next/link";
import { MAKER, NAME, PAGES, PHONE } from "@/content/site";
import { Menu } from "./menu";

export const Mark = () => (
  // A house with air going round in it.
  <svg className="mark" viewBox="0 0 32 32" aria-hidden="true"><path d="M3 15 16 4l13 11v13H3z" /><path d="M10 22.500c0-4 3-6 6-6s6 2 6 0" /></svg>
);

/** The frame around every page. The editor's preview uses the same one, with its own `base`. */
export function Shell({ base = "", children }: { base?: string; children: React.ReactNode }) {
  return (
    <>
      <a href="#content" className="skip">Skip to the content</a>
      <header className="head">
        <Link href={base || "/"} className="name" aria-label={`${NAME}, home`}><Mark />Northbank</Link>
        <Menu>
          <nav aria-label="Main"><ul>{PAGES.map(([href, text]) => <li key={href}><Link href={base + href}>{text}</Link></li>)}</ul></nav>
        </Menu>
        <a className="call" href={PHONE.href}><span>Call </span>{PHONE.text}</a>
      </header>
      <main id="content" tabIndex={-1}>{children}</main>
      <footer className="foot">
        <div className="foot-in">
          <p className="foot-name">{NAME}</p>
          <p>12 Front Street, Orrin Landing<br />A person answers day and night: <a href={PHONE.href}>{PHONE.text}</a></p>
          <nav aria-label="Footer"><ul>{[...PAGES, ["/book", "Book a visit"], ["/privacy", "Privacy"]].map(([href, text]) => <li key={href}><Link href={base + href}>{text}</Link></li>)}</ul></nav>
          <p className="concept"><strong>Concept project.</strong> Northbank, its people, its towns and its prices are invented, and the phone number isn’t real. The house was modelled and rendered for this site. Try <a href="/edit" target="_top">the editor behind these pages</a>. Website by <a href={MAKER.href}>{MAKER.name}</a>.</p>
        </div>
      </footer>
    </>
  );
}
