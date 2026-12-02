import { enterCharacter } from "./front-steps";
import { DatabaseSync } from "node:sqlite";
import { expect, test, type Page } from "@playwright/test";
import { TOWNSFOLK, WHISPERWOOD } from "@last-lantern/shared";

test("shop, equip, defeat a monster, loot, and spend level-up points", async ({
  page,
  request,
  browser,
}) => {
  test.setTimeout(60_000);
  page.setDefaultTimeout(8000);
  const capture = process.env.PROGRESSION_CAPTURE === "1";
  const api = "http://localhost:27568/api";
  const credentials = {
    email: "whisperwood-review@example.com",
    password: "whisperwood-browser-fixture",
  };
  let auth = await request.post(`${api}/auth/register`, { data: credentials });
  if (auth.status() !== 201)
    auth = await request.post(`${api}/auth/login`, { data: credentials });
  expect(auth.ok(), `Fixture auth HTTP ${auth.status()}`).toBe(true);
  const { accessToken, refreshToken, account } = await auth.json();
  const headers = { Authorization: `Bearer ${accessToken}` };
  const name = `Aster ${Date.now().toString(36)}`;
  const creation = await request.post(`${api}/characters`, {
    headers,
    data: {
      name,
      job: "Emberweaver",
      race: "Dracari",
      appearance: {
        body: "A",
        hairstyle: 0,
        hair: 0,
        skin: 0,
        eyes: 0,
        outfit: 0,
      },
    },
  });
  expect(creation.status()).toBe(201);
  const { character } = await creation.json();

  const db = new DatabaseSync("server/prisma/playwright.db");
  try {
    db.prepare('UPDATE "Account" SET "verifiedAt" = ? WHERE id = ?').run(
      new Date().toISOString(),
      account.id,
    );
    db.prepare(
      'UPDATE "Character" SET gold = 90, experience = 149 WHERE id = ?',
    ).run(character.id);
  } finally {
    db.close();
  }
  function position(map: string, x: number, y: number) {
    const db = new DatabaseSync("server/prisma/playwright.db");
    try {
      db.prepare(
        'UPDATE "Character" SET map = ?, x = ?, y = ? WHERE id = ?',
      ).run(map, x, y, character.id);
    } finally {
      db.close();
    }
  }
  const town = (id: string) => {
    const npc = TOWNSFOLK.find(([name]) => name === id)!;
    position("hearthhold", npc[2], npc[3] + 87);
  };
  const joinButton = (screen: Page) =>
    screen.getByRole("button", { name: `${name} · Emberweaver`, exact: true });
  const attach = async (screen: Page, token: string) => {
    await screen.addInitScript(
      (refresh) => sessionStorage.setItem("last-lantern.refresh", refresh),
      token,
    );
    await screen.goto("/play.html?lang=en");
  };
  let firstJoin = true;
  const join = async (screen: Page) => {
    await enterCharacter(screen, name, "Emberweaver");
    if (firstJoin) {
      await screen
        .getByRole("button", { name: "Skip opening", exact: true })
        .click();
      firstJoin = false;
    }
    await expect(screen.locator("#loading")).toBeHidden();
    await expect(screen.locator("#hero-name")).toHaveText(name);
  };
  const leave = async (screen: Page) => {
    await screen
      .getByRole("button", { name: /Leave (Hearthhold|world)/ })
      .click();
    await expect(joinButton(screen)).toBeVisible();
  };
  const phase = async (screen: Page, value: "day" | "night") => {
    const result = await request.post(`${api}/admin/commands`, {
      headers,
      data: { command: `/time ${value}` },
    });
    expect(result.status()).toBe(200);
    await expect(screen.locator("#world-time")).toHaveText(
      new RegExp(value, "i"),
    );
  };
  const shot = async (screen: Page, file: string) => {
    if (capture)
      await screen.screenshot({
        path: `docs/screenshots/progression-${file}.png`,
        animations: "disabled",
      });
  };
  const bag = async (screen: Page) => {
    if (await screen.locator("#minimap-panel").isHidden())
      await screen.getByRole("button", { name: "Toggle minimap" }).click();
    await screen.getByRole("button", { name: "Bag", exact: true }).click();
    return screen.locator("#journal-dialog");
  };

  if (capture) await page.setViewportSize({ width: 1920, height: 1080 });
  town("ivo");
  await attach(page, refreshToken);
  await join(page);
  await phase(page, "day");
  await page.getByRole("button", { name: "Talk", exact: true }).click();
  const forge = page.getByRole("dialog", { name: "Ivo’s Forge" });
  await forge.getByRole("button", { name: /Hearthwood Staff/ }).click();
  await shot(page, "shop-1920-day");
  await forge.getByRole("button", { name: "Buy one" }).click();
  await expect(forge.locator(".item-toolbar")).toContainText("67");
  await forge.getByRole("button", { name: "Close" }).click();

  const inventory = await bag(page);
  await inventory.getByRole("button", { name: "Gear", exact: true }).click();
  await expect(
    inventory.getByRole("button", { name: /Healing potion/ }),
  ).toHaveCount(0);
  await inventory.getByRole("button", { name: "Sort · Slot" }).click();
  await expect(
    inventory.getByRole("button", { name: "Sort · Name" }),
  ).toBeVisible();
  await inventory.getByRole("button", { name: "Hearthwood Staff ×1" }).click();
  await expect(inventory.getByText("+18 MATK")).toBeVisible();
  await inventory.getByRole("button", { name: "Equip", exact: true }).click();
  await expect(
    inventory.getByRole("button", { name: "Hearthwood Staff ×1" }),
  ).toHaveCount(0);
  await inventory
    .getByRole("button", { name: "Equipment", exact: true })
    .click();
  await inventory
    .getByRole("button", { name: "Weapon · Hearthwood Staff" })
    .click();
  await expect(inventory.getByText("+18 MATK")).toBeVisible();
  await shot(page, "equipment-1920-day");
  await inventory.getByRole("button", { name: "Close" }).click();

  await leave(page);
  town("maren");
  await join(page);
  await page.getByRole("button", { name: "Talk", exact: true }).click();
  const outfit = page.getByRole("dialog", { name: "Maren’s Outfitter" });
  await outfit.getByRole("button", { name: /Trailkeeper Coat/ }).click();
  await outfit.getByRole("button", { name: "Buy one" }).click();
  await expect(outfit.locator(".item-toolbar")).toContainText("48");
  await outfit.getByRole("button", { name: "Close" }).click();

  await leave(page);
  const first = WHISPERWOOD[0];
  const slime = first.spawns[0];
  position(first.id, slime.x - 105, slime.y);
  await join(page);
  await expect(page.locator("#training-health")).toContainText("Moss Slime");
  const bolt = page.getByRole("button", { name: /Ember Bolt/ });
  const health = page.locator("#training-health");
  const full = await health.textContent();
  await bolt.click();
  await expect(bolt).toBeDisabled();
  await expect(health).not.toHaveText(full ?? "");
  if ((await page.locator("#hero-level").textContent()) === "1") {
    const attack = page.getByRole("button", { name: "Attack", exact: true });
    await expect(async () => {
      await attack.click();
      await expect(page.locator("#hero-level")).toHaveText("2", {
        timeout: 750,
      });
    }).toPass({ timeout: 5000 });
  }
  await expect(page.locator("#hero-level")).toHaveText("2", { timeout: 8000 });
  await expect(page.locator("#combat-feed")).toContainText("Level 2 reached");
  await shot(page, "combat-1920-day");

  await bag(page);
  await inventory.getByRole("button", { name: "All", exact: true }).click();
  await expect(
    inventory.getByRole("button", { name: "Woodland Moss ×1" }),
  ).toBeVisible();
  if (capture) {
    await inventory
      .getByRole("button", { name: "Trailkeeper Coat ×1" })
      .click();
    await shot(page, "bag-1920-day");
    await inventory.getByRole("button", { name: "Close" }).click();
    await phase(page, "night");
    await bag(page);
  }
  await inventory.getByRole("button", { name: "Stats", exact: true }).click();
  await expect(inventory.getByText("5 points available")).toBeVisible();
  await inventory.getByRole("button", { name: "Add Intellect" }).click();
  await expect(inventory.getByText("4 points available")).toBeVisible();
  const auto = inventory.getByRole("button", { name: "Auto-assign" });
  await auto.click();
  await expect(auto).toHaveAttribute("aria-pressed", "true");
  await expect(inventory.getByText("0 points available")).toBeVisible();
  await expect(
    inventory.getByRole("button", { name: "Add Intellect" }),
  ).toBeDisabled();
  await shot(page, "stats-1920-night");
  await inventory.getByRole("button", { name: "Close" }).click();
  await leave(page);
  if (capture) {
    position(first.id, 700, 1430);
    await join(page);
    await page.getByRole("button", { name: /Meteor Seed/ }).click();
    await expect(page.locator("#combat-resources")).toContainText("Heat 18");
    await shot(page, "combat-1920-night");
    await leave(page);
  }

  const secondAuth = await request.post(`${api}/auth/login`, {
    data: credentials,
  });
  expect(secondAuth.ok()).toBe(true);
  const phoneContext = await browser.newContext({
    viewport: { width: 430, height: 932 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 1,
  });
  try {
    const phone = await phoneContext.newPage();
    phone.setDefaultTimeout(8000);
    town("pip");
    await attach(phone, (await secondAuth.json()).refreshToken);
    await join(phone);
    await phase(phone, "night");
    await phone.getByRole("button", { name: "Talk", exact: true }).tap();
    const provisions = phone.getByRole("dialog", { name: "Pip’s Provisions" });
    await provisions.getByRole("button", { name: /Lantern Oil/ }).tap();
    await shot(phone, "shop-phone-night");
    await provisions.getByRole("button", { name: "Buy one" }).tap();
    await expect(provisions.locator(".item-toolbar")).toContainText("46");
    await provisions.getByRole("button", { name: "Close" }).tap();
    const phoneBag = await bag(phone);
    await phoneBag.getByRole("button", { name: "Trailkeeper Coat ×1" }).tap();
    await shot(phone, "bag-phone-night");
    await phoneBag
      .getByRole("button", { name: "Equipment", exact: true })
      .tap();
    await phoneBag
      .getByRole("button", { name: "Weapon · Hearthwood Staff" })
      .tap();
    await expect(phoneBag.getByText("+18 MATK")).toBeVisible();
    await shot(phone, "equipment-phone-night");
    await phoneBag.getByRole("button", { name: "Close" }).tap();
    if (capture) {
      if (await phone.locator("#minimap-panel").isVisible())
        await phone.getByRole("button", { name: "Toggle minimap" }).tap();
      await leave(phone);
      await phone.setViewportSize({ width: 844, height: 390 });
      position(first.id, 1350, 1440);
      await join(phone);
      await phone.getByRole("button", { name: /Ember Bolt/ }).tap();
      await expect(phone.locator("#combat-resources")).toContainText("Heat 10");
      await shot(phone, "combat-phone-night");
      await phase(phone, "day");
      await phone.getByRole("button", { name: /Ember Bolt/ }).tap();
      await expect(phone.locator("#combat-resources")).toContainText("Heat 20");
      await shot(phone, "combat-phone-day");
    }
  } finally {
    await phoneContext.close();
  }
});
