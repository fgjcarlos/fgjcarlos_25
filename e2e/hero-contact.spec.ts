import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";

const HOME = "/";

/** El rol y el email se leen de la configuración real, no se escriben aquí. */
const config = (name: string) =>
  JSON.parse(
    readFileSync(
      new URL(`../src/config/${name}.json`, import.meta.url),
      "utf8",
    ),
  ) as Record<string, unknown>;

const ROLE = config("profile").role as string;
const NAME = config("profile").name as string;
const LINKS = config("links").links as { src: string; title: string }[];
const MAIL = LINKS.find((link) => link.src.startsWith("mailto:"))!;
const EMAIL = MAIL.src.replace("mailto:", "");
const OTHER_LINKS = LINKS.filter((link) => !link.src.startsWith("mailto:"));

async function openHome(page: Page): Promise<void> {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(HOME);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForLoadState("networkidle");
}

/**
 * Contraste WCAG entre dos colores CSS cualesquiera (oklch incluido): el
 * canvas los resuelve a sRGB, porque axe deja los oklch como "incomplete".
 */
async function contrast(page: Page, fg: string, bg: string): Promise<number> {
  return page.evaluate(
    ([a, b]) => {
      const ctx = document.createElement("canvas").getContext("2d")!;
      const luminance = (color: string) => {
        const probe = document.createElement("span");
        probe.style.color = color;
        document.body.append(probe);
        const resolved = getComputedStyle(probe).color;
        probe.remove();
        ctx.clearRect(0, 0, 1, 1);
        ctx.fillStyle = resolved;
        ctx.fillRect(0, 0, 1, 1);
        const [r, g, b] = Array.from(ctx.getImageData(0, 0, 1, 1).data)
          .slice(0, 3)
          .map((v) => {
            const c = v / 255;
            return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
          });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
      return (hi + 0.05) / (lo + 0.05);
    },
    [fg, bg],
  );
}

/** Color propio de un elemento (texto o fondo). */
async function paint(
  page: Page,
  selector: string,
  property: "color" | "background-color",
): Promise<string> {
  return page
    .locator(selector)
    .evaluate(
      (element, key) => getComputedStyle(element).getPropertyValue(key),
      property,
    );
}

test.describe("Hero: name, role and actions", () => {
  test("offers the capability map and the contact as the two hero actions", async ({
    page,
  }) => {
    await openHome(page);

    const hero = page.locator(".home-hero");
    await expect(hero.locator('a[href="#proyectos"]')).toHaveCount(1);
    await expect(hero.locator('a[href="#contacto"]')).toHaveCount(1);
    await expect(hero.locator('a[href="#proyectos"]')).toBeVisible();
  });

  test("keeps the role before the heading that carries the name", async ({
    page,
  }) => {
    await openHome(page);

    const hero = page.locator(".home-hero");
    await expect(hero.locator("h1")).toContainText(NAME);
    await expect(hero.getByText(ROLE, { exact: true })).toHaveCount(1);

    const roleBeforeName = await page.evaluate((role) => {
      const hero = document.querySelector(".home-hero")!;
      const name = hero.querySelector("h1")!;
      const label = Array.from(hero.querySelectorAll("p")).find(
        (p) => p.textContent?.trim() === role,
      )!;
      return Boolean(
        label.compareDocumentPosition(name) & Node.DOCUMENT_POSITION_FOLLOWING,
      );
    }, ROLE);

    expect(roleBeforeName).toBe(true);
  });

  test("never claims visión artificial on the home nor in the meta description", async ({
    page,
  }) => {
    await openHome(page);

    await expect(page.locator("main")).not.toContainText(/visión artificial/i);
    await expect(page.locator("main")).not.toContainText("OpenCV");

    const description = await page
      .locator('meta[name="description"]')
      .getAttribute("content");

    expect(description).not.toContain("visión artificial");
  });
});

test.describe("Hero and contact in both themes", () => {
  for (const theme of ["light", "dark"] as const) {
    test(`keeps the hero accents, actions and contact email readable in the ${theme} theme`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.addInitScript((t) => localStorage.setItem("theme", t), theme);
      await openHome(page);

      const paper = await paint(page, "body", "background-color");

      for (const selector of [
        ".home-hero h1 span",
        ".home-hero > div > p",
        ".home-hero .bio-texto p",
      ]) {
        const color = await page
          .locator(selector)
          .first()
          .evaluate((element) => getComputedStyle(element).color);
        expect(
          await contrast(page, color, paper),
          `contraste de ${selector}`,
        ).toBeGreaterThanOrEqual(4.5);
      }

      const primary = '.home-hero a[href="#proyectos"]';
      expect(
        await contrast(
          page,
          await paint(page, primary, "color"),
          await paint(page, primary, "background-color"),
        ),
        "contraste de la acción principal",
      ).toBeGreaterThanOrEqual(4.5);

      const mail = "#contacto .contact-mail";
      expect(
        await contrast(
          page,
          await paint(page, mail, "color"),
          await paint(page, mail, "background-color"),
        ),
        "contraste del email de contacto",
      ).toBeGreaterThanOrEqual(4.5);
    });
  }
});

test.describe("Contact band", () => {
  test("exposes a heading for the contact band", async ({ page }) => {
    await openHome(page);

    await expect(
      page.locator("#contacto").getByRole("heading", { level: 2 }),
    ).toBeVisible();
  });

  test("lands the nav Contacto on the band with the email below the nav", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await openHome(page);

    await page
      .getByRole("navigation")
      .getByRole("link", { name: "Contacto" })
      .click();

    const mail = page.locator(`#contacto a[href="mailto:${EMAIL}"]`);
    await expect(mail).toBeInViewport();

    const nav = await page.locator("nav").boundingBox();
    await expect
      .poll(async () => (await mail.boundingBox())?.y ?? -1)
      .toBeGreaterThan(nav!.y + nav!.height);
  });

  test("writes the email and repeats the other contact links", async ({
    page,
  }) => {
    await openHome(page);

    const mail = page.locator(`#contacto a[href="mailto:${EMAIL}"]`);
    await expect(mail).toContainText(EMAIL);

    const fontSize = await mail
      .getByText(EMAIL, { exact: false })
      .evaluate((element) => parseFloat(getComputedStyle(element).fontSize));
    expect(fontSize).toBeGreaterThanOrEqual(18);

    for (const link of OTHER_LINKS) {
      await expect(
        page.locator(`#contacto a[href="${link.src}"]`),
        `contact link ${link.title}`,
      ).toHaveCount(1);
    }
  });

  test("does not overflow horizontally on a phone", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await openHome(page);

    await page.locator("#contacto").scrollIntoViewIfNeeded();

    const measure = await page.evaluate((email) => {
      const panel = document.querySelector("#contacto")!;
      const mail = panel.querySelector<HTMLAnchorElement>(
        `a[href="mailto:${email}"]`,
      )!;
      const box = mail.getBoundingClientRect();

      return {
        documentOverflow:
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
        panelOverflow: panel.scrollWidth - panel.clientWidth,
        left: box.left,
        right: box.right,
        viewport: window.innerWidth,
      };
    }, EMAIL);

    expect(measure.documentOverflow).toBeLessThanOrEqual(0);
    expect(measure.panelOverflow).toBeLessThanOrEqual(0);
    expect(measure.left).toBeGreaterThanOrEqual(0);
    expect(measure.right).toBeLessThanOrEqual(measure.viewport);
  });
});
