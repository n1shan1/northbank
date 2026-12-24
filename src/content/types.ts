/**
 * The four collections. The public pages, the editor and its checks all read these types,
 * so a field that is added here has to be shown, edited and checked before the site builds.
 */
export type Service = {
  slug: string;
  name: string;
  summary: string;
  /** The name of a picture in src/content/pictures.ts, or an empty string. */
  image: string;
  /** What the customer pays to get started, in one short sentence. */
  price: string;
  body: string;
  questions: { question: string; answer: string }[];
  locations: string[];
  order: number;
};

export type Place = {
  slug: string;
  name: string;
  summary: string;
  introduction: string;
  /** What we find in the houses here. Every town needs its own list. */
  houses: { title: string; text: string }[];
  services: string[];
  /** Minutes by van from the shop. */
  minutes: number;
};

export type Article = {
  slug: string;
  title: string;
  summary: string;
  cover: string;
  body: string;
  author: string;
  service: string;
  date: string;
};

export type Person = { slug: string; name: string; role: string; photo: string; bio: string; order: number };

export type Content = { services: Service[]; places: Place[]; articles: Article[]; team: Person[] };
export type Kind = keyof Content;
export type Entry<K extends Kind = Kind> = Content[K][number];
