import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const PAGES = ["/", "/services", "/services/heating-repair", "/services/heat-pumps", "/areas", "/areas/weir-hill", "/advice", "/advice/first-hour-without-heat", "/about", "/book", "/privacy", "/edit", "/edit/guide", "/missing"];

const watch = (page: Page) => {
  const wrong: string[] = [];
  page.on("pageerror", (e) => wrong.push(e.message));
  page.on("console", (m) => { if (m.type() === "error" && !/404/.test(m.text())) wrong.push(m.text()); });
  page.on("response", (r) => { if (r.status() >= 400 && !r.url().endsWith("/missing")) wrong.push(`${r.status()} ${r.url()}`); });
  return wrong;
};

for (const width of [360, 768, 1440]) for (const path of PAGES) test(`${path} at ${width} px fits, loads its pictures and has no accessibility problems`, async ({ page }) => {
  await page.setViewportSize({ width, height: width < 600 ? 740 : 900 });
  const wrong = watch(page), answer = await page.goto(path);
  expect(answer!.status()).toBe(path === "/missing" ? 404 : 200);
  await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += innerHeight * 0.8) { scrollTo({ top: y, behavior: "instant" }); await new Promise((r) => setTimeout(r, 40)); } scrollTo({ top: 0, behavior: "instant" }); });
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  await expect.poll(() => page.locator("img").evaluateAll((all) => all.filter((i) => i.getClientRects().length && !((i as HTMLImageElement).complete && (i as HTMLImageElement).naturalWidth)).map((i) => (i as HTMLImageElement).src))).toEqual([]);
  // The frame on the editor's page shows the first page, which has its own test here.
  const { violations } = await new AxeBuilder({ page }).exclude("iframe").analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(" | ")}`)).toEqual([]);
  expect(wrong).toEqual([]);
});

test("every link on the site leads somewhere", async ({ page, request }) => {
  test.setTimeout(60_000);
  const seen = new Set<string>(), next = ["/"];
  while (next.length) {
    const path = next.pop()!;
    if (seen.has(path)) continue;
    seen.add(path);
    const answer = await request.get(path);
    expect([path, answer.status()]).toEqual([path, 200]);
    for (const [, href] of (await answer.text()).matchAll(/<a [^>]*href="(\/[^"#?]*)/g)) next.push(href);
  }
  expect(seen.size).toBeGreaterThanOrEqual(21);
  const map = await (await request.get("/sitemap.xml")).text();
  for (const path of seen) if (!path.startsWith("/edit") && path !== "/") expect(map).toContain(path);
  await page.goto("/");
});

test("the phone menu opens, closes with Escape and closes after a tap", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const button = page.getByRole("button", { name: "Menu" }), link = page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Advice" });
  await expect(link).toBeHidden();
  await button.click();
  await expect(link).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(link).toBeHidden();
  await expect(button).toBeFocused();
  await button.click();
  await link.click();
  await expect(page).toHaveURL("/advice");
  await expect(link).toBeHidden();
});

test("other sites can't put the pages in a frame, and the editor can", async ({ request }) => {
  const head = (await request.get("/")).headers();
  expect(head["content-security-policy"]).toContain("frame-ancestors 'self'");
  expect(head["x-content-type-options"]).toBe("nosniff");
});

test("the headline and the way to book are on the first screen of a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 740 });
  await page.goto("/");
  for (const part of [page.getByRole("heading", { level: 1 }), page.locator(".first").getByRole("link", { name: "Book a visit" })]) expect((await part.boundingBox())!.y + (await part.boundingBox())!.height).toBeLessThan(740);
});
