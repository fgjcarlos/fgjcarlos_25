import { expect, test, type Page } from "@playwright/test";

const anchorTargets = ["sobre-mi", "proyectos", "contacto"];

/**
 * Una sección "aterriza" bien cuando su borde superior queda justo bajo la
 * barra flotante (`scroll-padding-top` más `scroll-margin-top`), o más abajo sólo
 * si la página ya no puede bajar más.
 */
async function landsBelowNav(page: Page, id: string): Promise<boolean> {
  return page.evaluate((target) => {
    const element = document.getElementById(target);
    const nav = document.querySelector("nav");
    if (!element || !nav) return false;

    const top = element.getBoundingClientRect().top;
    // Sitio que el navegador reserva arriba al saltar al ancla.
    const margin =
      parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) +
      parseFloat(getComputedStyle(element).scrollMarginTop);
    const navBottom = nav.getBoundingClientRect().bottom;
    const atEnd =
      Math.ceil(window.scrollY + window.innerHeight) >=
      document.documentElement.scrollHeight - 1;

    return (
      top >= navBottom - 1 &&
      (Math.abs(top - margin) <= 1 || (atEnd && top > margin))
    );
  }, id);
}

test.describe("Anchor section navigation", () => {
  test("uses smooth scrolling and exposes every section anchor", async ({
    page,
  }) => {
    await page.goto("/");

    await expect(page.locator("html")).toHaveCSS("scroll-behavior", "smooth");

    for (const id of anchorTargets) {
      await expect(page.locator(`#${id}`)).toHaveCount(1);
    }
  });

  test("lands each nav link exactly on its section", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");

    const nav = page.getByRole("navigation");
    const settle = () => page.waitForTimeout(300);

    await nav.getByRole("link", { name: "Proyectos" }).click();
    await settle();
    await expect.poll(() => landsBelowNav(page, "proyectos")).toBe(true);

    await page.evaluate(() => window.scrollTo(0, 0));
    await nav.getByRole("link", { name: "Sobre mí" }).click();
    await settle();
    await expect.poll(() => landsBelowNav(page, "sobre-mi")).toBe(true);

    await nav.getByRole("link", { name: "Contacto" }).click();
    await settle();
    const footerVisible = await page
      .locator("#contacto")
      .evaluate((element) => {
        const box = element.getBoundingClientRect();
        return box.top >= 0 && box.bottom <= window.innerHeight + 1;
      });
    expect(footerVisible).toBe(true);
  });

  test("keeps anchor links navigable by hash", async ({ page }) => {
    await page.goto("/");

    for (const [label, hash] of [
      ["Sobre mí", "#sobre-mi"],
      ["Proyectos", "#proyectos"],
      ["Contacto", "#contacto"],
    ] as const) {
      await page.getByRole("link", { name: label }).first().click();
      await expect(page).toHaveURL(new RegExp(`${hash}$`));
    }
  });

  test("disables smooth scrolling for reduced-motion users", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");

    await expect(page.locator("html")).toHaveCSS("scroll-behavior", "auto");
  });

  test("takes the nav links from a project page to the home sections", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.emulateMedia({ reducedMotion: "reduce" });

    await page.goto("/projects/mcm");
    await page
      .getByRole("navigation")
      .getByRole("link", { name: "Proyectos" })
      .click();
    await page.waitForURL(/\/#proyectos$/);
    await expect.poll(() => landsBelowNav(page, "proyectos")).toBe(true);

    await page.goto("/projects/mcm");
    await page
      .getByRole("navigation")
      .getByRole("link", { name: "Sobre mí" })
      .click();
    await page.waitForURL(/\/#sobre-mi$/);
    await expect.poll(() => landsBelowNav(page, "sobre-mi")).toBe(true);
  });
});
