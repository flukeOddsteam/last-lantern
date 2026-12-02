import type { Page } from "@playwright/test";

export async function openLogin(page: Page, language = "en") {
  await page.goto(`/play.html?lang=${language}`);
  await page.locator("#title-start").click();
}

export async function openCreator(page: Page, job = "Lanternguard") {
  const server = page.locator("#server-hearthhold");
  if (await server.isVisible()) await server.click();
  else if (
    !(await page
      .locator("#characters, #creation")
      .filter({ visible: true })
      .count())
  ) {
    await server.click();
  }
  if (await page.locator("#creation").isVisible()) return;
  await page.locator("#new-character").click();
  await page
    .locator("#class-options button")
    .nth(job === "Emberweaver" ? 1 : 0)
    .click();
  await page.locator("#customize-class").click();
}

export async function wardrobeOption(page: Page, key: string, index: number) {
  const tab = { face: 1, eyes: 2, hairstyle: 3, hair: 4, skin: 5, outfit: 6 }[
    key
  ];
  if (tab === undefined) throw new Error(`Unknown appearance panel: ${key}`);
  await page.locator("#appearance-tabs button").nth(tab).click();
  const panel = page.locator("#create .swatch-grid").filter({ visible: true });
  await panel.locator("button").nth(index).click();
}

export async function enterCharacter(page: Page, name: string, job: string) {
  const server = page.locator("#server-hearthhold");
  await page
    .locator("#servers, #characters")
    .filter({ visible: true })
    .waitFor();
  if (await server.isVisible()) await server.click();
  await page
    .getByRole("button", { name: `${name} · ${job}`, exact: true })
    .click();
  await page.locator("#enter-character").click();
}
