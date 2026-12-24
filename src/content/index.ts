import { articles } from "./articles";
import { places } from "./places";
import { services } from "./services";
import { team } from "./team";
import type { Content } from "./types";

/** What the public site shows. The editor starts from this and never changes it. */
export const content: Content = { services, places, articles, team };
