import { expect, test, type Page } from "@playwright/test";

const HOME = "/";
const DESKTOP = { width: 1440, height: 900 };
const MOBILE = { width: 390, height: 844 };

/** Proyectos en el mapa: primero los que cubren más capas, luego los más recientes. */
const MAP_ROWS = ["LGB", "NRCC", "MCM", "Tessera"];

/** Los tres bloques del panel «Sobre mí». */
const ABOUT_BLOCKS = ["De dónde vengo", "Cómo trabajo", "Con quién encajo"];

/**
 * Opens the home page in a deterministic state: reduced motion settles the
 * entry animations and the web font is ready before any text is measured.
 */
async function openHome(page: Page): Promise<void> {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(HOME);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForLoadState("networkidle");
}

/** El borde superior de un elemento queda bajo la barra flotante. */
async function clearsNav(page: Page, selector: string): Promise<boolean> {
  return page.evaluate((target) => {
    const element = document.querySelector(target);
    const nav = document.querySelector("nav");
    if (!element || !nav) return false;
    const top = element.getBoundingClientRect().top;
    return (
      top >= nav.getBoundingClientRect().bottom - 1 && top < innerHeight / 2
    );
  }, selector);
}

test.describe("Home: panel Sobre mí", () => {
  test("lands the nav Sobre mí on the about panel, with its three blocks", async ({
    page,
  }) => {
    await page.setViewportSize(DESKTOP);
    await openHome(page);

    await page
      .getByRole("navigation")
      .getByRole("link", { name: "Sobre mí" })
      .click();

    const panel = page.locator("#sobre-mi");
    const heading = panel.getByRole("heading", { level: 2 });

    // Un encabezado visible: el panel se nombra, no se adivina.
    await expect(heading).toBeVisible();
    await expect(panel).toContainText("Sobre mí");

    for (const block of ABOUT_BLOCKS) {
      await expect(
        panel.getByRole("heading", { level: 3, name: block }),
        `bloque «${block}»`,
      ).toBeVisible();
    }

    // El encabezado no puede quedar tapado por la barra flotante.
    const nav = await page.locator("nav").boundingBox();
    await expect
      .poll(async () => (await heading.boundingBox())?.y ?? -1)
      .toBeGreaterThan(nav!.y + nav!.height);
  });

  test("keeps the home free of the featured label and orders the map rows", async ({
    page,
  }) => {
    await openHome(page);

    await expect(page.locator("body")).not.toContainText("destacado");

    const rows = page.locator("#proyectos .map-lane");
    await expect(rows).toHaveCount(MAP_ROWS.length);

    const names = await rows.evaluateAll((lanes) =>
      lanes.map(
        (lane) =>
          lane.querySelector("span")?.firstChild?.textContent?.trim() ?? "",
      ),
    );
    expect(names).toEqual(MAP_ROWS);
  });

  test("names every map row and gives every project panel its own heading", async ({
    page,
  }) => {
    await openHome(page);

    for (const short of MAP_ROWS) {
      const lane = page.locator("#proyectos .map-lane", { hasText: short });
      await expect(lane, `fila de ${short}`).toHaveCount(1);
      await expect(lane).toHaveAccessibleName(new RegExp(`^${short}: capas L`));

      await lane.click();
      const panel = page.locator("#map-detail [data-panel]:visible");
      await expect(panel).toHaveCount(1);
      await expect(panel.getByRole("heading", { level: 3 })).toContainText(
        short,
      );
    }
  });
});

test.describe("Project detail: back to the project panel", () => {
  test("lands the ← Proyectos link on the map row of the case you came from", async ({
    page,
  }) => {
    await page.setViewportSize(DESKTOP);
    await page.goto("/projects/mcm");

    await page
      .locator("article")
      .getByRole("link", { name: /Proyectos/ })
      .click();

    await page.waitForURL(/#proyecto-mcm$/);

    await expect.poll(() => clearsNav(page, "#proyecto-mcm")).toBe(true);
    await expect(page.locator("#proyecto-mcm")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(
      page.locator("#map-detail").getByRole("heading", { level: 3 }).filter({
        visible: true,
      }),
    ).toHaveText("MCM — Mosquitto Control Manager");
  });
});

test.describe("Theme toggle state", () => {
  test("exposes the theme with aria-pressed before and after a click and across navigations", async ({
    page,
  }) => {
    await page.setViewportSize(DESKTOP);
    await openHome(page);

    const toggle = page.locator("[data-theme-toggle]");

    await expect(toggle).toHaveAttribute("aria-pressed", "true");
    await expect(toggle).toHaveAccessibleName(/modo oscuro/i);

    await toggle.click();

    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    await expect(toggle).toHaveAttribute("aria-pressed", "false");

    // Navegación con el router: a un proyecto y de vuelta.
    const link = page.locator('#proyectos a[href^="/projects/"]').first();
    await link.focus();
    await page.keyboard.press("Enter");
    await page.waitForURL(/\/projects\//);

    await expect(page.locator("[data-theme-toggle]")).toHaveAttribute(
      "aria-pressed",
      "false",
    );

    await page
      .getByRole("navigation")
      .getByRole("link", { name: "FGJCARLOS" })
      .click();
    await page.waitForURL(/\/$/);

    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    await expect(page.locator("[data-theme-toggle]")).toHaveAttribute(
      "aria-pressed",
      "false",
    );
  });
});

test.describe("Mobile menu", () => {
  test.use({ viewport: MOBILE, isMobile: true });

  test("closes on Escape and returns the focus to the summary", async ({
    page,
  }) => {
    await page.goto(HOME);

    const summary = page.getByRole("button", {
      name: "Abrir menú de navegación",
    });
    const menu = page.locator("nav .dropdown-content");

    await summary.click();
    await expect(menu).toBeVisible();

    await page.keyboard.press("Escape");

    await expect(menu).toBeHidden();
    await expect(summary).toBeFocused();
  });

  test("closes when clicking outside", async ({ page }) => {
    await page.goto(HOME);

    const menu = page.locator("nav .dropdown-content");

    await page
      .getByRole("button", { name: "Abrir menú de navegación" })
      .click();
    await expect(menu).toBeVisible();

    await page.mouse.click(8, 500);

    await expect(menu).toBeHidden();
    await expect(page.locator("nav details")).not.toHaveAttribute("open", "");
  });

  test("keeps closing after a client-side navigation", async ({ page }) => {
    await page.goto(HOME);

    const summary = page.getByRole("button", {
      name: "Abrir menú de navegación",
    });
    const menu = page.locator("nav .dropdown-content");

    await summary.click();
    await menu.getByRole("link", { name: "Proyectos" }).click();
    await page.waitForURL(/.*#proyectos$/);

    await page
      .getByRole("navigation")
      .getByRole("link", { name: "FGJCARLOS" })
      .click();
    await page.waitForURL(/\/$/);

    await summary.click();
    await expect(menu).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(menu).toBeHidden();
  });
});
