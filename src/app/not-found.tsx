import Link from "next/link";
import { Shell } from "@/components/shell";

export default function NotFound() {
  return <Shell><div className="page" data-page-ground="autumn"><div className="top"><h1>This page has moved out</h1><p className="lead">The address may have a typing mistake, or the page was taken down.</p><p className="acts"><Link className="button" href="/">Go to the first page</Link> <Link className="go" href="/services">See what we do</Link></p></div></div></Shell>;
}
