import { expect, test, type Page } from "@playwright/test";

const preview = (page: Page) => page.frameLocator('iframe[title="Preview of the page"]');
const publish = (page: Page) => page.getByRole("button", { name: "Publish", exact: true }).click();
const open = async (page: Page) => { await page.goto("/edit"); await expect(preview(page).getByRole("heading", { level: 1 })).toContainText("outside"); };

test("the demo story: a new service and a new article appear in all the right places", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Add a service" }).click();
  await page.getByLabel("Name").fill("Boiler flush");
  await expect(page.getByLabel("Address")).toHaveValue("boiler-flush");
  await page.getByLabel("Summary").fill("Radiators that are cold at the bottom are full of sludge. We wash it out.");
  await expect(preview(page).getByRole("heading", { level: 1, name: "Boiler flush" })).toBeVisible(); // While typing, before anything is published.

  await publish(page);
  await expect(page.getByLabel("Price to get started")).toBeFocused(); // The first field on the page that still needs something.
  await expect(page.getByText("2 fields still need something")).toBeVisible();
  await page.getByLabel("Price to get started").fill("$420 for up to ten radiators.");
  await page.getByRole("radio", { name: /^The basement/ }).check({ force: true });
  await page.getByRole("textbox", { name: "Text", exact: true }).fill("We flush one radiator at a time.\n\n## How to tell\n- The top is hot and the bottom is cold.");
  await page.getByRole("checkbox", { name: "Orrin Landing" }).check();
  await page.getByLabel("Place in the list").selectOption("2");
  await publish(page);
  await expect(page.getByText("Boiler flush is on the site.")).toBeVisible();
  await expect(preview(page).getByRole("heading", { level: 2, name: "How to tell" })).toBeVisible();

  await page.getByRole("button", { name: "First page" }).click();
  await expect(preview(page).locator(".bands li").nth(1)).toContainText("Boiler flush");
  await page.getByRole("button", { name: "Orrin Landing" }).click();
  await expect(preview(page).getByRole("complementary").getByRole("link", { name: "Boiler flush" })).toBeVisible();

  await page.getByRole("button", { name: "All services" }).last().click();
  await expect(preview(page).locator(".bands li")).toHaveCount(6);
  if (await page.getByRole("button", { name: "All services" }).first().isVisible()) await page.getByRole("button", { name: "All services" }).first().click();
  await page.getByRole("button", { name: "Articles" }).click();
  await page.getByRole("button", { name: "Add an article" }).click();
  await page.getByLabel("Title").fill("Why radiators go cold at the bottom");
  await page.getByLabel("Summary").fill("It’s rust, and it doesn’t belong there.");
  await page.getByRole("textbox", { name: "Text", exact: true }).fill("Water and iron make rust.");
  await page.getByLabel("Written by").selectOption("dot-okafor");
  await page.getByLabel("Service at the end").selectOption("boiler-flush"); // The service from a minute ago.
  await publish(page);
  await page.getByRole("button", { name: "First page" }).click();
  await expect(preview(page).locator(".articles h3").first()).toHaveText("Why radiators go cold at the bottom");
  await page.getByRole("button", { name: "Boiler flush" }).click();
  await expect(preview(page).getByRole("link", { name: /Why radiators go cold/ })).toBeVisible();

  // A reload keeps everything. The public site doesn't change for anyone.
  await page.reload();
  await expect(page.getByRole("button", { name: "Boiler flush" })).toBeVisible();
  await page.goto("/services");
  await expect(page.locator(".bands li")).toHaveCount(5);
});

test("changes stay out of the published site until someone publishes them", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Cooling" }).click();
  await page.getByLabel("Name").fill("Cooling and dry air");
  await expect(preview(page).getByRole("heading", { level: 1 })).toHaveText("Cooling and dry air");
  await page.getByRole("checkbox", { name: /Show unpublished changes \(1\)/ }).uncheck();
  await expect(preview(page).getByRole("heading", { level: 1 })).toHaveText("Cooling");
  await page.getByRole("button", { name: "Discard changes" }).click();
  await expect(page.getByLabel("Name")).toHaveValue("Cooling");
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByLabel("Name")).toHaveValue("Cooling and dry air");
});

test("taking a service off the site removes its links, and Undo brings them back", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "The care plan" }).click();
  await page.getByRole("button", { name: "Take off the site" }).click();
  await expect(preview(page).locator(".bands li")).toHaveCount(4);
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(preview(page).locator(".bands li")).toHaveCount(5);
  await page.getByRole("button", { name: "The care plan" }).click();
  await page.getByLabel("Name").fill("Changed");
  await page.getByRole("button", { name: "Start over" }).click();
  await expect(page.getByRole("button", { name: "The care plan" })).toBeVisible();
});

test("a copied area is stopped", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Areas" }).click();
  await page.getByRole("button", { name: "Weir Hill" }).click();
  const words = await page.getByLabel("Introduction").inputValue();
  await page.getByRole("button", { name: "All areas" }).first().click();
  await page.getByRole("button", { name: "Add an area" }).click();
  await page.getByLabel("Name").fill("Mill Bend");
  await page.getByLabel("Summary").fill("Wind on three sides.");
  await page.getByLabel("Minutes from the shop").fill("12");
  await page.getByLabel("Introduction").fill(words.replaceAll("Weir Hill", "Mill Bend"));
  await publish(page);
  await expect(page.getByText(/of this reads like the page for Weir Hill/)).toBeVisible();
  await expect(page.getByText("Not on the site yet.")).toBeVisible();
});

test("the longest title and no picture still fit, on every page that shows them", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Articles" }).click();
  await page.getByRole("button", { name: "Add an article" }).click();
  const title = "Thermostaticregulatingvalvereplacementandotherunbreakablylongwords and what they mean for the heating in your house";
  await page.getByLabel("Title").fill(title);
  await page.getByLabel("Summary").fill("Long words. ".repeat(20));
  await expect(page.getByText(/Search results cut it after about 155/)).toBeVisible();
  await page.getByRole("textbox", { name: "Text", exact: true }).fill("Short.");
  await page.getByLabel("Written by").selectOption("sam-ruiz");
  await publish(page);
  const address = await page.getByLabel("Address").inputValue();
  await page.setViewportSize({ width: 360, height: 740 });
  for (const path of ["", "/advice", `/advice/${address}`]) {
    await page.goto(`/edit/preview${path}`);
    await expect(page.getByRole("heading", { name: title })).toBeAttached();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  }
});

test("empty collections show a note, not a hole", async ({ page }) => {
  await page.goto("/edit");
  await page.evaluate(() => localStorage.setItem("northbank-editor-1", JSON.stringify({ site: { services: [], places: [], articles: [], team: [] }, open: { services: {}, places: {}, articles: {}, team: {} }, drafts: true })));
  for (const [path, note] of [["/services", "No services yet."], ["/areas", "No towns yet."], ["/advice", "Nothing here yet."], ["/about", "We’re taking new pictures."]]) {
    await page.goto(`/edit/preview${path}`);
    await expect(page.getByText(note)).toBeVisible();
  }
});

test("broken or missing storage never breaks the editor", async ({ page }) => {
  await page.goto("/edit");
  await page.evaluate(() => localStorage.setItem("northbank-editor-1", '{"site":'));
  await page.reload();
  await expect(page.getByRole("button", { name: "Heating repair" })).toBeVisible();
  await page.addInitScript(() => { Storage.prototype.setItem = () => { throw new DOMException("full", "QuotaExceededError"); }; });
  await page.reload();
  await page.getByRole("button", { name: "Heating repair" }).click();
  await page.getByLabel("Name").fill("Heating");
  await expect(page.getByText("This browser doesn’t save.")).toBeVisible();
  await expect(page.getByLabel("Name")).toHaveValue("Heating");
});

test("a page chosen before the preview has loaded is still shown", async ({ page }) => {
  let open = () => {};
  const held = new Promise<void>((done) => { open = done; });
  await page.route("**/edit/preview", async (route) => { await held; await route.continue(); });
  await page.goto("/edit", { waitUntil: "commit" });
  await page.getByRole("button", { name: "Heat pumps" }).click();
  await page.waitForTimeout(500); // Long enough for the editor to have asked the frame for the page.
  open();
  await expect(preview(page).getByRole("heading", { level: 1, name: "Heat pumps" })).toBeVisible();
  await expect(page.getByLabel("Name")).toHaveValue("Heat pumps");
});

test("the editor works on a phone, one side at a time", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/edit");
  await page.getByRole("button", { name: "Heat pumps" }).click();
  await expect(page.getByLabel("Name")).toBeVisible();
  await page.getByRole("button", { name: "Preview" }).click();
  await expect(preview(page).getByRole("heading", { level: 1, name: "Heat pumps" })).toBeVisible();
  await expect(page.getByLabel("Name")).toBeHidden();
});
