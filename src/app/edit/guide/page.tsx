import type { Metadata } from "next";
import Link from "next/link";
import { Shell } from "@/components/shell";

export const metadata: Metadata = { title: "Editor guide", description: "How to add a service or an article to the Northbank website, on two pages.", alternates: { canonical: "/edit/guide" } };

const Steps = ({ children }: { children: React.ReactNode }) => <ol className="steps-list">{children}</ol>;

/** Two printed pages. Someone who has never seen the editor should get an article online with it. */
export default function Guide() {
  return (
    <Shell>
      <div className="page guide" data-page-ground="summer">
        <div className="top"><h1>Editor guide</h1><p className="lead">How to change the website without asking anyone. It takes about five minutes to read and prints on two pages.</p><p className="acts"><Link className="button" href="/edit">Open the editor</Link></p></div>
        <div className="sheet"><div className="read body">
          <h2>Publish an article</h2>
          <Steps>
            <li>Open the editor and choose <strong>Articles</strong>. Then choose <strong>Add an article</strong>.</li>
            <li>Write the title. The address below it fills in by itself, so leave it alone.</li>
            <li>Write the summary. Lists and search results show it, so say what the reader learns.</li>
            <li>Choose a picture. It also sets the colour of the page.</li>
            <li>Write the text. An empty line starts a new paragraph. The buttons <strong>Heading</strong> and <strong>List</strong> do the rest.</li>
            <li>Choose who wrote it, and which service it belongs to.</li>
            <li>Look at the preview on the right, in both sizes. Then choose <strong>Publish</strong>.</li>
          </Steps>
          <p>The article is now on the advice page and on the page of its service. If it’s one of the three newest, it is on the first page, too. The buttons under its title take you to each place.</p>
          <h2>Add a service</h2>
          <p>It works the same way, with three more fields: the <strong>price to get started</strong>, <strong>common questions</strong> and <strong>where we do this</strong>. Tick a town, and the service appears on that town’s page as well. <strong>Place in the list</strong> decides how high it stands on the first page.</p>
          <h2>Add an area</h2>
          <p>Write about the houses, not about the town’s name. The editor compares the text with your other areas and stops you when it is too similar. Search engines ignore copies, and so do people.</p>
          <p>A new area has no pin on the map. Send us its name, and we’ll add one.</p>
          <h2>What the notes mean</h2>
          <ul>
            <li><strong>Needed:</strong> visitors would run into this, such as a page without a price. You can’t publish until it’s fixed.</li>
            <li><strong>Look:</strong> the page works, but it could be better, such as a title that search results would cut off.</li>
          </ul>
          <h2>If something goes wrong</h2>
          <ul>
            <li>You published a mistake: correct it and publish again.</li>
            <li>You want the old text back: choose <strong>Discard changes</strong> before you publish.</li>
            <li>You took something down by accident: choose <strong>Undo</strong> at the top, before you do anything else.</li>
          </ul>
          <h2>What you can’t change here</h2>
          <p>Fonts, colours, sizes and the order of the parts on a page. That is on purpose. Whatever you write, the page still fits together, on a phone as well.</p>
          <h2>In this demonstration</h2>
          <p>Northbank is a concept project. The editor saves only in your own browser, and the public pages stay as they are. For a real client, the same screens would save to a database behind a login.</p>
        </div></div>
      </div>
    </Shell>
  );
}
