import { expect, test, type Page } from "@playwright/test";

const HOME = "/";

const PROFILE_NAME = "Carlos Fontán";
const PHOTO_ALT = "Foto de Carlos Fontán";

const BIO_PARAGRAPHS = [
  "Vengo de la automatización industrial y la robótica. Hoy escribo el software que conecta esas máquinas con las personas que las operan.",
  "Entiendo la máquina, el proceso y los sensores, y también la arquitectura que los conecta: gateways, mensajería, APIs y pantallas de operación, desplegado con Docker en entornos de campo.",
];

const LAYERS = ["Campo", "Edge", "Mensajería", "Servicios y APIs", "Interfaz"];

/** Published projects and the layers (L1..L5) each one covers. */
const PROJECTS = [
  {
    slug: "lgb",
    short: "LGB",
    status: "alpha",
    cover: [true, true, true, true, true],
  },
  {
    slug: "mcm",
    short: "MCM",
    status: "alpha",
    cover: [false, false, true, true, true],
  },
  {
    slug: "nrcc",
    short: "NRCC",
    status: "beta",
    cover: [false, true, false, true, true],
  },
  {
    slug: "tessera",
    short: "Tessera",
    status: "alpha",
    cover: [false, true, false, false, true],
  },
];

async function openHome(page: Page): Promise<void> {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(HOME);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForLoadState("networkidle");
}

function normalize(value: string | null): string {
  return (value ?? "").replace(/\s+/g, " ").trim();
}

test.describe("Home: introduction", () => {
  test("greets with the profile name, the photo and a two paragraph biography", async ({
    page,
  }) => {
    await openHome(page);

    await expect(page.locator("h1")).toContainText(PROFILE_NAME);
    await expect(page.locator(`img[alt="${PHOTO_ALT}"]`)).toHaveCount(1);

    const paragraphs = page.locator(".bio-texto > p");
    await expect(paragraphs).toHaveCount(BIO_PARAGRAPHS.length);

    for (const [index, expected] of BIO_PARAGRAPHS.entries()) {
      expect(normalize(await paragraphs.nth(index).textContent())).toBe(
        expected,
      );
    }
  });
});

test.describe("Home: capability map", () => {
  test("lists the five layers and every published project", async ({
    page,
  }) => {
    await openHome(page);

    const map = page.locator("#proyectos");
    const columns = map.locator(".map-col");
    await expect(columns).toHaveCount(LAYERS.length);

    for (const [index, name] of LAYERS.entries()) {
      await expect(columns.nth(index)).toContainText(name);
    }

    await expect(map.locator(".map-lane")).toHaveCount(PROJECTS.length);
  });

  test("draws each project bar over the layers it covers", async ({ page }) => {
    await openHome(page);

    for (const project of PROJECTS) {
      const lane = page.locator(
        `.map-lane[data-target="project-${project.slug}"]`,
      );
      await expect(lane).toContainText(project.short);
      await expect(lane).toContainText(project.status);

      const filled = await lane
        .locator(".map-cell i")
        .evaluateAll((bars) =>
          bars.map(
            (bar) =>
              getComputedStyle(bar).backgroundColor !== "rgba(0, 0, 0, 0)",
          ),
        );

      expect(filled, `coverage of ${project.short}`).toEqual(project.cover);
    }
  });

  test("shows the first layer by default and swaps the detail on click", async ({
    page,
  }) => {
    await openHome(page);

    const detail = page.locator("#map-detail");
    await expect(detail.getByRole("heading", { name: "Campo" })).toBeVisible();

    await page.locator(".map-col", { hasText: "Mensajería" }).click();
    await expect(
      detail.getByRole("heading", { name: "Mensajería" }),
    ).toBeVisible();
    await expect(detail.getByRole("heading", { name: "Campo" })).toBeHidden();

    const tessera = page.locator('.map-lane[data-target="project-tessera"]');
    await tessera.click();
    await expect(tessera).toHaveAttribute("aria-pressed", "true");
    await expect(
      detail.getByRole("link", { name: "Ver proyecto →" }),
    ).toHaveAttribute("href", "/projects/tessera");
  });
});
