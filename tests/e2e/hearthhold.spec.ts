import { expect, test, type Page } from "@playwright/test";

async function create(page: Page, name: string) {
  await page.locator("#create [name=name]").fill(name);
  await page.locator("#create [name=hair]").selectOption("2");
  await page.getByRole("button", { name: "Create and enter" }).click();
  await expect(page.locator("#game canvas")).toBeVisible();
  await expect(page.locator("#game")).toHaveAttribute("aria-label", /online/);
}

test("register, create, move, see another player and chat in Hearthhold", async ({
  page,
  browser,
  request,
}) => {
  const stamp = Date.now().toString(36);
  await page.goto("/play.html");
  await page.locator("#auth [name=email]").fill(`lantern-${stamp}@example.com`);
  await page.locator("#auth [name=password]").fill("test-passphrase");
  const account = page.waitForResponse((response) =>
    response.url().endsWith("/auth/register"),
  );
  await page.getByRole("button", { name: "Create account" }).click();
  const { accessToken } = await (await account).json();
  await page.locator("#create [name=race]").selectOption("Human");
  await page.locator("#create [name=job]").selectOption("Emberweaver");
  await page.locator("#create [name=body]").selectOption("B");
  const preview = page.locator("#preview");
  await expect
    .poll(() =>
      preview.evaluate((canvas) =>
        (canvas as HTMLCanvasElement)
          .getContext("2d")!
          .getImageData(0, 0, 256, 256)
          .data.some((value) => value > 0),
      ),
    )
    .toBe(true);
  for (const material of ["hair", "skin", "eyes", "outfit"]) {
    const before = await preview.evaluate((canvas) =>
      (canvas as HTMLCanvasElement).toDataURL(),
    );
    await page.locator(`#create [name=${material}]`).selectOption("1");
    await expect
      .poll(() =>
        preview.evaluate((canvas) => (canvas as HTMLCanvasElement).toDataURL()),
      )
      .not.toBe(before);
  }
  await page.locator("#create [name=hairstyle]").selectOption("3");
  await create(page, `Wick ${stamp}`);
  await page.getByRole("button", { name: "Talk", exact: true }).click();
  await expect(page.locator("#npc-name")).toHaveText("Elder Solenne");
  await expect(page.locator("#npc-portrait")).toHaveAttribute(
    "src",
    /solenne-portrait/,
  );
  await page.getByRole("button", { name: "Continue", exact: true }).click();

  const context = await browser.newContext();
  try {
    const other = await context.newPage();
    await other.goto("/play.html");
    await other.getByRole("button", { name: "Continue as guest" }).click();
    await create(other, `Guest ${stamp}`);
    await expect(page.locator("#game")).toHaveAttribute(
      "aria-label",
      "Hearthhold · 2 online",
    );
    await expect(other.locator("#game")).toHaveAttribute(
      "aria-label",
      "Hearthhold · 2 online",
    );

    await page.keyboard.down("ArrowRight");
    await page.waitForTimeout(500);
    await page.keyboard.up("ArrowRight");
    await page
      .getByRole("textbox", { name: "Message" })
      .fill("The lantern is lit.");
    await page.getByRole("button", { name: "Send" }).click();
    await expect(other.locator("#messages")).toContainText(
      "The lantern is lit.",
    );
    await page.getByRole("button", { name: "Leave Hearthhold" }).click();
    await expect(other.locator("#game")).toHaveAttribute(
      "aria-label",
      "Hearthhold · 1 online",
    );
    await expect
      .poll(async () => {
        const response = await request.get(
          "http://localhost:27568/api/characters",
          {
            headers: { Authorization: `Bearer ${accessToken}` },
          },
        );
        const { characters } = await response.json();
        expect(characters[0].appearance).toMatchObject({
          body: "B",
          hairstyle: 3,
          hair: 2,
          skin: 1,
          eyes: 1,
          outfit: 1,
        });
        return characters[0].x;
      })
      .toBeGreaterThan(832);
  } finally {
    await context.close();
  }
});
