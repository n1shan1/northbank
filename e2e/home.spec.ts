import { expect, test, type Page } from "@playwright/test";

const ground = (page: Page) => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
const toStep = (page: Page, n: number) => page.evaluate((k) => {
  const steps = [...document.querySelectorAll<HTMLElement>("[data-step]")];
  scrollTo({ top: steps[k].offsetTop - steps[0].offsetTop, behavior: "instant" });
}, n);
/** The share of the canvas that has air on it. */
const inked = (page: Page) => page.evaluate(() => { const c = document.querySelector("canvas")!, d = c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 40) n++; return n / (d.length / 4); });

test("the weather changes the headline, the page, the season and the air", async ({ page }) => {
  await page.goto("/");
  const weather = page.getByRole("slider", { name: "Drag the weather" }), headline = page.getByRole("heading", { level: 1 });
  await expect(headline).toHaveText("It’s −11° outside. In here, 70°.");
  expect(await ground(page)).toBe("rgb(207, 221, 232)");
  await expect.poll(() => inked(page)).toBeGreaterThan(0.004);

  await weather.fill("94");
  await expect(headline).toHaveText("It’s 94° outside. In here, 70°.");
  await expect(page.getByText("Cooling. The same ducts")).toBeVisible();
  expect(await ground(page)).toBe("rgb(240, 217, 160)");
  await expect(page.locator('[data-season="summer"]')).toHaveCSS("opacity", "1");
  await expect(page.locator('[data-season="winter"]')).toHaveCSS("opacity", "0");

  await weather.fill("68");
  await expect(page.getByText("Nothing runs today. Open a window.")).toBeVisible();
  await expect.poll(() => inked(page)).toBe(0);
  await weather.press("Home");
  await expect(headline).toHaveText("It’s −20° outside. In here, 70°.");
  await expect(weather).toHaveAttribute("aria-valuetext", "−20° outside");
});

test("scrolling takes the house through the year and back to winter", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator('[data-season="autumn"]')).toBeAttached();
  const colours = ["rgb(207, 221, 232)", "rgb(207, 221, 232)", "rgb(223, 230, 207)", "rgb(240, 217, 160)", "rgb(238, 212, 176)", "rgb(207, 221, 232)"];
  for (const [n, colour] of colours.entries()) {
    await toStep(page, n);
    await expect.poll(() => ground(page)).toBe(colour);
    if (n > 0 && n < 5) {
      const part = page.locator(`[data-detail="${n - 1}"]`);
      await expect(part).toHaveCSS("opacity", "1");
      expect(await part.evaluate((i: HTMLImageElement) => i.decode().then(() => i.naturalWidth))).toBeGreaterThan(600);
    }
  }
  await expect(page.getByRole("heading", { name: "This time nothing happens." })).toBeInViewport();
});

test("people who prefer less motion never see a half-way picture", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.locator('[data-season="spring"]')).toBeAttached();
  for (let y = 0; y < 3000; y += 170) {
    await page.evaluate((to) => scrollTo({ top: to, behavior: "instant" }), y);
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    const seen = await page.locator("[data-season]").evaluateAll((all) => all.map((i) => (i as HTMLElement).style.opacity));
    expect(seen.every((o) => o === "0" || o === "1")).toBe(true);
  }
});

test("a symptom leads to advice, a price and a form that already knows it", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("radio", { name: "One room is always cold" }).check();
  await expect(page.getByText("$180 for a leak test.")).toBeVisible();
  await page.getByRole("link", { name: "Book this visit" }).click();
  await expect(page).toHaveURL("/book?about=cold-room");
  await expect(page.getByLabel("What is the house doing?")).toHaveValue("cold-room");
});

test("no heat leads to the phone, not to a form", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".answer").getByRole("link", { name: "Call (651) 555-0118" })).toHaveAttribute("href", "tel:+16515550118");
});

test("the van drives to the town you point at", async ({ page }) => {
  await page.goto("/areas");
  const van = page.locator(".van"), start = await van.getAttribute("transform");
  await page.getByRole("link", { name: /^North Shore Road/ }).hover();
  await expect(page.getByText("40 minutes from the shop to North Shore Road")).toBeVisible();
  await expect(van).toHaveAttribute("transform", /translate\(740/);
  expect(start).not.toBe(await van.getAttribute("transform"));
  await page.getByRole("link", { name: /^Weir Hill/ }).focus();
  await expect(van).toHaveAttribute("transform", /translate\(400/);
});

test.describe("booking", () => {
  test("says what is missing, keeps the answers, and says that nothing was saved", async ({ page }) => {
    await page.goto("/book");
    await page.getByRole("button", { name: "Book a visit" }).click();
    await expect(page.getByLabel("What is the house doing?")).toBeFocused();
    await expect(page.getByText("4 answers need another look.")).toBeVisible();
    await page.getByLabel("What is the house doing?").selectOption("no-heat");
    await expect(page.getByText("It’s quicker to call")).toBeVisible();
    await page.getByLabel("Your name").fill("Ada");
    await page.getByLabel("Phone").fill("555 0118");
    await page.getByLabel("Town").selectOption("weir-hill");
    await page.getByRole("button", { name: "Book a visit" }).click();
    await expect(page.getByLabel("Phone")).toBeFocused();
    await expect(page.getByLabel("Your name")).toHaveValue("Ada");
    await page.getByLabel("Phone").fill("651 555 0118");
    await expect(page.locator(".wrong")).toHaveCount(0);
    await page.getByRole("button", { name: "Book a visit" }).click();
    await expect(page.getByRole("heading", { name: "Thank you, Ada." })).toBeFocused();
    await expect(page.getByText("Nothing was sent or saved.")).toBeVisible();
    await page.getByRole("button", { name: "Fill it in again" }).click();
    await expect(page.getByLabel("Your name")).toHaveValue("");
  });

  test("works without JavaScript", async ({ browser, baseURL }) => {
    const page = await (await browser.newContext({ javaScriptEnabled: false, baseURL })).newPage();
    await page.goto("/book?about=bills");
    await page.getByLabel("Your name").fill("Ada");
    await page.getByRole("button", { name: "Book a visit" }).click();
    await expect(page.getByText("Write a phone number.")).toBeVisible();
    await expect(page.getByLabel("Your name")).toHaveValue("Ada");
    await expect(page.getByLabel("What is the house doing?")).toHaveValue("bills");
    await page.getByLabel("Phone").fill("651 555 0118");
    await page.getByLabel("Town").selectOption("elsewhere");
    await page.getByRole("button", { name: "Book a visit" }).click();
    await expect(page.getByText("Nothing was sent or saved.")).toBeVisible();
  });
});
