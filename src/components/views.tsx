import Link from "next/link";
import { seasonOf } from "@/content/pictures";
import { PHONE } from "@/content/site";
import type { Article, Content, Place, Service } from "@/content/types";
import { byDate, byOrder, formatDate, minutesToRead } from "@/lib/body";
import { AreaMap } from "./area-map";
import { Body } from "./body";
import { Booking } from "./booking";
import { House } from "./house";
import { Picture } from "./picture";
import { Symptoms } from "./symptoms";

/** Every template takes the whole content, so the public site and the editor's preview can't drift apart. */
type View = { content: Content; base?: string };

/** One coloured row for each service. The colour is the season of its picture. */
function Bands({ content, base = "", level: Name = "h3" }: View & { level?: "h2" | "h3" }) {
  if (!content.services.length) return <p className="empty">No services yet. Call us, and we’ll tell you what we can do.</p>;
  return (
    <ul className="bands">
      {byOrder(content.services).map((s) => (
        <li key={s.slug} data-ground={seasonOf(s.image)}>
          <Link href={`${base}/services/${s.slug}`}>
            <Name>{s.name}</Name><p>{s.summary}</p><p className="price">{s.price}</p>
            <span className="band-picture"><Picture name={s.image} sizes="(max-width: 860px) 90vw, 34vw" plain /></span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function Articles({ list, content, base = "", level: Name = "h3" }: View & { list: Article[]; level?: "h2" | "h3" }) {
  if (!list.length) return <p className="empty">Nothing here yet. The next article comes when the season changes.</p>;
  return (
    <ul className="articles">
      {list.map((a) => (
        <li key={a.slug}>
          <Link href={`${base}/advice/${a.slug}`}>
            <span className="cover" data-ground={seasonOf(a.cover)}><Picture name={a.cover} sizes="(max-width: 860px) 92vw, 46vw" plain /></span>
            <Name>{a.title}</Name><p>{a.summary}</p>
            <p className="by">{content.team.find((p) => p.slug === a.author)?.name ?? "Northbank"}, {minutesToRead(a.body)} min read</p>
          </Link>
        </li>
      ))}
    </ul>
  );
}

const BookBlock = ({ content }: { content: Content }) => (
  <section className="book-block" aria-labelledby="book-title">
    <div><h2 id="book-title">Tell us what’s wrong. Sam calls you back.</h2><p>Five questions. You agree on a time and a price before anyone gets in the van.</p><p>Is the heat off now? Don’t fill in a form.</p><p><a className="big-call" href={PHONE.href}>{PHONE.text}</a></p></div>
    <Booking places={content.places.map(({ slug, name }) => ({ slug, name }))} />
  </section>
);

export function HomeView({ content, base }: View) {
  return (
    <>
      <House base={base} />
      <Symptoms base={base} />
      <section aria-labelledby="services-title"><h2 id="services-title" className="pad">What we do, and what it costs to start</h2><Bands content={content} base={base} /></section>
      <section className="pad where" data-ground="spring" aria-labelledby="areas-title"><h2 id="areas-title">Four places, four kinds of house</h2><AreaMap places={content.places} base={base} /></section>
      <section className="pad" aria-labelledby="advice-title"><h2 id="advice-title">Things you can do yourself</h2><Articles list={byDate(content.articles).slice(0, 3)} content={content} base={base} /><p><Link className="go" href={`${base ?? ""}/advice`}>All advice</Link></p></section>
      <BookBlock content={content} />
    </>
  );
}

export function ServicesView({ content, base }: View) {
  return <div className="page" data-page-ground="winter"><div className="top"><h1>What we do</h1><p className="lead">Every job starts with a price you can read here. The next price comes in writing, before we start.</p></div><Bands content={content} base={base} level="h2" /><BookBlock content={content} /></div>;
}

export function ServiceView({ service: s, content, base = "" }: View & { service: Service }) {
  const towns = content.places.filter((p) => s.locations.includes(p.slug)), reading = byDate(content.articles.filter((a) => a.service === s.slug));
  return (
    <div className="page" data-page-ground={seasonOf(s.image)}>
      <div className="split">
        <div className="split-text"><h1>{s.name}</h1><p className="lead">{s.summary}</p><p className="acts"><Link className="button" href={`${base}/book`}>Book a visit</Link> <a className="plain" href={PHONE.href}>or call {PHONE.text}</a></p></div>
        <div className="window"><Picture name={s.image} sizes="(max-width: 860px) 130vw, 75vw" first /></div>
      </div>
      <div className="sheet">
        <div className="read"><Body text={s.body} />
          {s.questions.length > 0 && <section className="questions" aria-label="Common questions"><h2>People also ask</h2>{s.questions.map((q) => <details key={q.question}><summary>{q.question}</summary><p>{q.answer}</p></details>)}</section>}
        </div>
        <aside className="ticket" aria-label="Price and areas">
          <h2>To get started</h2><p className="ticket-price">{s.price}</p><p><Link className="button" href={`${base}/book`}>Book a visit</Link></p>
          {towns.length > 0 && <><h2>We do this in</h2><ul>{towns.map((p) => <li key={p.slug}><Link href={`${base}/areas/${p.slug}`}>{p.name}</Link></li>)}</ul></>}
        </aside>
      </div>
      {reading.length > 0 && <section className="pad more" aria-labelledby="reading-title"><h2 id="reading-title">Before you call</h2><Articles list={reading} content={content} base={base} /></section>}
    </div>
  );
}

export function AreasView({ content, base }: View) {
  return <div className="page" data-page-ground="spring"><div className="top"><h1>Where we work</h1><p className="lead">One valley, and four kinds of house. Each needs something different, so each has its own page.</p></div><div className="pad"><AreaMap places={content.places} base={base} /></div></div>;
}

export function PlaceView({ place: p, content, base = "" }: View & { place: Place }) {
  const services = byOrder(content.services).filter((s) => p.services.includes(s.slug));
  return (
    <div className="page" data-page-ground="spring">
      <div className="top"><h1>{p.name}</h1><p className="lead">{p.summary}</p></div>
      <div className="sheet">
        <div className="read"><div className="body"><p>{p.introduction}</p></div>
          {p.houses.length > 0 && <section className="houses" aria-labelledby="houses-title"><h2 id="houses-title">What we find in the houses here</h2>{p.houses.map((h) => <div key={h.title}><h3>{h.title}</h3><p>{h.text}</p></div>)}</section>}
        </div>
        <aside className="ticket" aria-label="Drive and services"><h2>From our shop</h2><p className="ticket-price">{p.minutes} minutes by van</p><p><Link className="button" href={`${base}/book`}>Book a visit</Link></p>
          {services.length > 0 && <><h2>What we do here</h2><ul>{services.map((s) => <li key={s.slug}><Link href={`${base}/services/${s.slug}`}>{s.name}</Link></li>)}</ul></>}
        </aside>
      </div>
      <section className="pad more" aria-label="The other towns"><AreaMap places={content.places} base={base} now={p.slug} /></section>
    </div>
  );
}

export function AdviceView({ content, base }: View) {
  return <div className="page" data-page-ground="winter"><div className="top"><h1>Advice</h1><p className="lead">What we’d tell you on the phone, for free.</p></div><div className="pad"><Articles list={byDate(content.articles)} content={content} base={base} level="h2" /></div></div>;
}

export function ArticleView({ article: a, content, base = "" }: View & { article: Article }) {
  const author = content.team.find((p) => p.slug === a.author), service = content.services.find((s) => s.slug === a.service);
  return (
    <article className="page" data-page-ground={seasonOf(a.cover)}>
      <div className="split">
        <div className="split-text"><h1>{a.title}</h1><p className="lead">{a.summary}</p><p>{author ? `${author.name}, ${author.role.toLowerCase()}` : "Northbank"}<br /><time dateTime={a.date}>{formatDate(a.date)}</time>, {minutesToRead(a.body)} min read</p></div>
        <div className="window"><Picture name={a.cover} sizes="(max-width: 860px) 130vw, 75vw" first /></div>
      </div>
      <div className="sheet">
        <div className="read"><Body text={a.body} /></div>
        <aside className="ticket" aria-label="Get help">{service ? <><h2>{service.name}</h2><p className="ticket-price">{service.price}</p><p><Link className="button" href={`${base}/services/${service.slug}`}>How it works</Link></p></> : <h2>Still stuck?</h2>}<p>Or call <a href={PHONE.href}>{PHONE.text}</a>. Advice on the phone is free.</p></aside>
      </div>
    </article>
  );
}

export function AboutView({ content, base = "" }: View) {
  return (
    <div className="page" data-page-ground="spring">
      <div className="split">
        <div className="split-text"><h1>Four people and two vans</h1><p className="lead">Small enough that you’ll know who is coming, and that we’ll remember your basement.</p></div>
        <div className="window"><Picture name="other-side" sizes="(max-width: 860px) 130vw, 75vw" first /></div>
      </div>
      <div className="sheet"><div className="read body">
        <p>Old houses don’t behave like the ones in the manuals. Ducts were made for coal, walls have no insulation, and somebody has always changed something in 1974 without writing it down.</p>
        <p>So we measure first. We put the price on the page and the next one in writing, and nobody here earns a commission. If the cheapest fix is a new filter, we’ll tell you which one to buy.</p>
      </div></div>
      <section className="pad more" aria-labelledby="team-title"><h2 id="team-title">Who comes to the door</h2>
        {content.team.length ? <ul className="team">{byOrder(content.team).map((p) => <li key={p.slug} data-ground={seasonOf(p.photo)}><Picture name={p.photo} sizes="(max-width: 860px) 46vw, 24vw" /><h3>{p.name}</h3><p className="role">{p.role}</p><p>{p.bio}</p></li>)}</ul> : <p className="empty">We’re taking new pictures. Until then, call and ask for Sam.</p>}
        <p><Link className="button" href={`${base}/book`}>Book a visit</Link></p>
      </section>
    </div>
  );
}

export function BookView({ content, about }: View & { about?: string }) {
  return <div className="page" data-page-ground="winter"><div className="top"><h1>Book a visit</h1><p className="lead">Five questions. Sam calls you back to agree on a time, and you know the price before anyone gets in the van.</p></div><div className="pad narrow"><Booking places={content.places.map(({ slug, name }) => ({ slug, name }))} about={about} /></div></div>;
}
