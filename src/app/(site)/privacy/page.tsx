import type { Metadata } from "next";

export const metadata: Metadata = { title: "Privacy", description: "What this website keeps about you: nothing.", alternates: { canonical: "/privacy" } };

export default function Privacy() {
  return (
    <div className="page" data-page-ground="spring">
      <div className="top"><h1>Privacy</h1><p className="lead">This website keeps nothing about you.</p></div>
      <div className="sheet"><div className="read body">
        <h2>The booking form</h2><p>Your answers go to the server once, to be checked. Then they are thrown away. They aren’t saved, logged or passed on, because Northbank is an invented company.</p>
        <h2>The editor</h2><p>What you write in the editor stays in this browser, on this device. The button “Start over” deletes it.</p>
        <h2>Cookies and visitor numbers</h2><p>There are none. The company that hosts the site sees your IP address, as every web server does.</p>
      </div></div>
    </div>
  );
}
