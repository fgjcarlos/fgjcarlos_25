import { expect, test, type Page } from "@playwright/test";

/**
 * Activates the first project link from the keyboard. The home stacks sticky
 * panels and its links follow the pointer, so a keyboard activation is the
 * stable user path to the detail page.
 */
async function openFirstProject(page: Page): Promise<void> {
  const link = page.locator('#proyectos a[href^="/projects/"]').first();
  await link.focus();
  await page.keyboard.press("Enter");
}

test.describe("Page transitions", () => {
  test("keeps the shared shell stable when navigating between home and project detail", async ({
    page,
  }) => {
    await page.goto("/");

    const shell = page.locator("main");
    const nav = page.locator("nav");
    const beforeShellBox = await shell.boundingBox();
    const beforeNavBox = await nav.boundingBox();

    expect(beforeShellBox).not.toBeNull();
    expect(beforeNavBox).not.toBeNull();

    await openFirstProject(page);
    await page.waitForURL(/\/projects\//);

    const afterShellBox = await shell.boundingBox();
    const afterNavBox = await nav.boundingBox();

    expect(afterShellBox).not.toBeNull();
    expect(afterNavBox).not.toBeNull();
    expect(afterShellBox?.x).toBeCloseTo(beforeShellBox!.x, 0);
    expect(afterShellBox?.width).toBeCloseTo(beforeShellBox!.width, 0);
    expect(afterNavBox?.y).toBeCloseTo(beforeNavBox!.y, 0);
  });

  test("lands the project detail at the top when navigating with the keyboard", async ({
    page,
  }) => {
    await page.goto("/");

    const link = page.locator('#proyectos a[href^="/projects/"]').first();
    await link.focus();

    // Se navega con un scroll suave en vuelo, que es lo que arrastraba el
    // scroll de la página siguiente; se lanza aquí para no depender de cómo
    // scrollea el foco. Todo ocurre dentro de la página: desde Playwright 1.65
    // el scroll suave ya ha terminado cuando vuelve la siguiente llamada
    // `evaluate`, así que no se puede observar en vuelo desde fuera.
    const inFlight = await page.evaluate(async () => {
      const focused = document.activeElement;
      if (!(focused instanceof HTMLAnchorElement)) return false;

      const start = window.scrollY;
      window.scrollTo({ top: start + 2000, behavior: "smooth" });
      for (let frame = 0; frame < 60 && window.scrollY === start; frame++) {
        await new Promise(requestAnimationFrame);
      }
      const moving = window.scrollY > start;

      // Enter sobre un enlace enfocado dispara su click.
      focused.click();
      return moving;
    });
    expect(inFlight).toBe(true);

    await page.waitForURL(/\/projects\//);

    // El scroll residual aparece tras el swap: se asienta y se mide.
    await page.waitForTimeout(600);
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
  });

  test("does not replay transform-based entrance animations during client navigation", async ({
    page,
  }) => {
    await page.goto("/");
    await openFirstProject(page);
    await page.waitForURL(/\/projects\//);

    const detailContent = page.locator("article").first();
    await expect(detailContent).toBeVisible();
    await expect(detailContent).toHaveCSS("animation-name", "none");
    await expect(detailContent).toHaveCSS("transform", "none");
  });

  test("reserves a stable aspect ratio for project cover images", async ({
    page,
  }) => {
    await page.goto("/");
    await openFirstProject(page);
    await page.waitForURL(/\/projects\//);

    const cover = page.locator("article > div.rounded-box").first();
    await expect(cover).toBeVisible();
    await expect(cover).not.toHaveCSS("aspect-ratio", "auto");
  });
});
