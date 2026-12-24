/**
 * The only formatting an editor has: a blank line starts a paragraph, "## " a heading, "- " a list.
 * There is nothing else to choose, so a page can’t end up with its own fonts and colours.
 */
export type Block = { kind: "heading" | "text"; text: string } | { kind: "list"; items: string[] };

export function parseBody(body: string): Block[] {
  const blocks: Block[] = [];
  let text: string[] = [];
  const close = () => {
    if (text.length) blocks.push({ kind: "text", text: text.join(" ") });
    text = [];
  };
  for (const raw of body.replaceAll("\r", "").split("\n")) {
    const line = raw.trim();
    const heading = /^#+\s+(.+)$/.exec(line), item = /^[-*•]\s+(.+)$/.exec(line);
    if (heading) {
      close();
      blocks.push({ kind: "heading", text: heading[1] });
    } else if (item) {
      close();
      const last = blocks.at(-1);
      if (last?.kind === "list") last.items.push(item[1]);
      else blocks.push({ kind: "list", items: [item[1]] });
    } else if (line) text.push(line);
    else close();
  }
  close();
  return blocks;
}

const words = (body: string) => body.split(/\s+/).filter(Boolean).length;
/** Reading time at 220 words a minute, and never less than one. */
export const minutesToRead = (body: string) => Math.max(1, Math.round(words(body) / 220));

export const formatDate = (date: string) => {
  const day = new Date(`${date}T12:00:00Z`);
  return Number.isNaN(day.getTime()) ? "" : day.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });
};

export const byDate = <T extends { date: string }>(list: T[]) => [...list].sort((a, b) => b.date.localeCompare(a.date));
export const byOrder = <T extends { order: number }>(list: T[]) => [...list].sort((a, b) => a.order - b.order);
