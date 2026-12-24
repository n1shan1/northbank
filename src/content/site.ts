export const NAME = "Northbank Heating & Air";
export const TITLE = "Northbank Heating & Air | Heating, cooling and fresh air in Orrin Landing";
export const DESCRIPTION = "Furnace repair, heat pumps, cooling and duct work for the old houses along the Tamarack River. Prices on the page, and a person on the phone day and night.";
export const SITE_URL = process.env.SITE_URL ?? "http://localhost:3008";
export const PHONE = { text: "(651) 555-0118", href: "tel:+16515550118" };
export const EMAIL = "office@northbank.example.com";
export const MAKER = { name: "Nishant Dev", href: "https://www.nishantdev.online" };
/** The temperature inside never changes. That is the whole job. */
export const INSIDE = 70;

export const PAGES = [["/services", "Services"], ["/areas", "Areas"], ["/advice", "Advice"], ["/about", "About"]] as const;
