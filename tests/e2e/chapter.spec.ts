import { openLogin, openCreator } from "./front-steps";
import { mkdirSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { CHAPTER } from "@last-lantern/shared";
import {
  expect,
  test,
  type APIRequestContext,
  type Page,
} from "@playwright/test";

const capture = process.env.CHAPTER_CAPTURE === "1";
const api = "http://localhost:27568/api";

async function setPhase(request: APIRequestContext, phase: "day" | "night") {
  const data = {
    email: "whisperwood-review@example.com",
    password: "whisperwood-browser-fixture",
  };
  let auth = await request.post(`${api}/auth/login`, { data });
  if (auth.status() === 401)
    auth = await request.post(`${api}/auth/register`, { data });
  expect(auth.ok()).toBe(true);
  const { accessToken, account } = await auth.json();
  const db = new DatabaseSync("server/prisma/playwright.db");
  try {
    db.prepare('UPDATE "Account" SET "verifiedAt" = ? WHERE id = ?').run(
      new Date().toISOString(),
      account.id,
    );
  } finally {
    db.close();
  }
  const result = await request.post(`${api}/admin/commands`, {
    headers: { Authorization: `Bearer ${accessToken}` },
    data: { command: `/time ${phase}` },
  });
  expect(result.ok()).toBe(true);
}

async function start(page: Page, locale: "en" | "th") {
  await openLogin(page, "th");
  await expect(page.locator("html")).toHaveAttribute("lang", "th");
  if (locale === "en") await page.locator("#entry-language").selectOption("en");
  await page.locator("#guest").click();
  await openCreator(page, locale === "th" ? "Emberweaver" : "Lanternguard");
  await page
    .locator("#create [name=name]")
    .fill(`Wick ${Date.now().toString(36)}`);
  await page
    .locator("#create")
    .getByRole("button", { name: /Create and enter|สร้างและเข้าเกม/ })
    .click();
  const opening = page.locator("#opening-dialog");
  await expect(opening).toBeVisible();
  return opening;
}

test("Chapter One guides a new Wick from the campfire to level five", async ({
  page,
  request,
}) => {
  test.setTimeout(145_000);
  if (capture) {
    await page.setViewportSize({ width: 1920, height: 1080 });
    await setPhase(request, "day");
    mkdirSync("/tmp/last-lantern-chapter-gif", { recursive: true });
  }
  const shot = async (file: string) => {
    if (capture)
      await page.screenshot({
        path: `docs/screenshots/chapter-${file}.png`,
        animations: "disabled",
      });
  };
  const opening = await start(page, "en");
  await expect(opening.locator("#opening-caption")).toContainText(
    "The sun died",
  );
  if (capture) {
    await shot("opening-1920");
    for (let index = 0; index < 4; index++) {
      await expect(opening).toHaveAttribute("data-frame", String(index), {
        timeout: 8500,
      });
      await page.screenshot({
        path: `/tmp/last-lantern-chapter-gif/${index}.png`,
        animations: "disabled",
      });
    }
  }
  await opening
    .getByRole("button", { name: "Skip opening", exact: true })
    .click();
  await expect(page.locator("#ember-bubble")).toContainText("I’m Ember!");
  await expect(page.locator("#quest-arrow")).toBeVisible();
  if (capture)
    await page.screenshot({
      path: "/tmp/last-lantern-chapter-gif/4.png",
      animations: "disabled",
    });

  const guide = page.getByRole("button", { name: "Guide to objective" });
  const objective = page.locator("#quest-objective");
  const travel = page.getByRole("button", { name: "Travel", exact: true });
  async function follow() {
    await guide.click();
    await expect(guide).toHaveAttribute("aria-pressed", "false", {
      timeout: 35_000,
    });
  }
  async function talk(name: string) {
    await page.getByRole("button", { name: "Talk", exact: true }).click();
    await expect(page.locator("#npc-name")).toHaveText(name);
    await page.getByRole("button", { name: "Continue", exact: true }).click();
  }

  await follow();
  await talk("Captain Garrick");
  await expect(objective).toContainText("first two skills");
  await follow();
  const drills = page.locator("#quest-drills > li[data-done=true]");
  const attack = page.getByRole("button", { name: "Attack", exact: true });
  await attack.click();
  await expect(drills).toHaveCount(1);
  await page.getByRole("button", { name: "Dodge", exact: true }).click();
  await expect(drills).toHaveCount(2);
  const bash = page.getByRole("button", { name: "Shield Bash" });
  await expect(async () => {
    await bash.click();
    await expect(drills).toHaveCount(3, { timeout: 550 });
  }).toPass({ timeout: 4000 });
  await shot("drills-1920-day");
  if (capture)
    await page.screenshot({ path: "/tmp/last-lantern-chapter-gif/5.png" });
  const taunt = page.getByRole("button", { name: "Lantern Taunt" });
  await expect(async () => {
    await taunt.click();
    await expect(objective).toContainText("Report back", { timeout: 550 });
  }).toPass({ timeout: 4000 });

  await follow();
  await talk("Captain Garrick");
  await expect(page.locator("#hero-level")).toHaveText("2");
  await expect(objective).toContainText("Elder Solenne");
  await follow();
  await talk("Elder Solenne");
  await expect(objective).toContainText("Collect 5 Lantern Oil");
  await follow();
  await travel.click();
  await expect(page.locator("#map-name")).toContainText("1-1");
  await follow();
  await page.getByRole("button", { name: "Interact", exact: true }).click();
  await expect(objective).toContainText("Light the lantern post");
  await expect(page.locator("#hero-level")).toHaveText("3");
  await follow();
  await page
    .getByRole("button", { name: "Light lantern", exact: true })
    .click();
  const post = page.getByRole("dialog", { name: "Lantern Post" });
  const light = post.getByRole("button", { name: /Light post/ });
  await expect(async () => {
    await light.click();
    await expect(objective).toContainText("donate 5 oil", { timeout: 600 });
  }).toPass({ timeout: 4000 });
  await post.getByRole("button", { name: "Close" }).click();
  await expect(page.locator("#hero-level")).toHaveText("4");

  if (capture) {
    await setPhase(request, "night");
    await expect(page.locator("#world-time")).toHaveText("Night");
    await shot("field-1920-night");
  }
  await follow();
  await travel.click();
  await expect(page.locator("#map-name")).toHaveText("Hearthhold");
  await follow();
  await page.getByRole("button", { name: "Last Lantern", exact: true }).click();
  const lantern = page.getByRole("dialog", { name: "The Last Lantern" });
  await lantern.getByRole("button", { name: "Donate 5 oil" }).click();
  await expect(page.locator("#hero-level")).toHaveText("5");
  await expect(
    lantern.getByRole("button", { name: "Donate 5 oil" }),
  ).toBeDisabled();
  await expect(objective).toContainText("Whisperwood 1-2");
  await shot("donation-1920-night");
  await lantern.getByRole("button", { name: "Close" }).click();

  const name = await page.locator("#hero-name").textContent();
  await page
    .getByRole("button", { name: "Leave Hearthhold", exact: true })
    .click();
  const resume = page.getByRole("button", {
    name: `${name} · Lanternguard`,
    exact: true,
  });
  await expect(resume).toBeVisible();
  const db = new DatabaseSync("server/prisma/playwright.db");
  try {
    db.prepare('UPDATE "Character" SET x = ?, y = ? WHERE name = ?').run(
      CHAPTER.board.x,
      CHAPTER.board.y + 22,
      name,
    );
  } finally {
    db.close();
  }
  await resume.click();
  await page.locator("#enter-character").click();
  await expect(page.locator("#hero-level")).toHaveText("5");
  await expect(objective).toContainText("Whisperwood 1-2");
  await page.getByRole("button", { name: "Daily quests", exact: true }).click();
  const board = page.getByRole("dialog", { name: "Daily Quest Board" });
  await board.getByRole("button", { name: "Accept daily quest" }).click();
  await expect(
    board.getByRole("button", { name: "Claim reward" }),
  ).toBeDisabled();
  await shot("board-1920-night");
});

test("phone starts in Thai with readable opening and Ember prompts", async ({
  browser,
  request,
}) => {
  test.setTimeout(45_000);
  const phone = await browser.newContext({
    viewport: { width: 854, height: 480 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 1,
  });
  try {
    if (capture) await setPhase(request, "night");
    const page = await phone.newPage();
    const opening = await start(page, "th");
    await expect(opening.locator("#opening-caption")).toContainText(
      "ดวงอาทิตย์ดับลง",
    );
    if (capture)
      await page.screenshot({
        path: "docs/screenshots/chapter-opening-phone.png",
        animations: "disabled",
      });
    await opening.getByRole("button", { name: "แตะเพื่อข้าม" }).tap();
    await expect(page.locator("#ember-bubble")).toContainText("ข้าคือเอมเบอร์");
    await expect(page.locator("#quest-arrow")).toBeVisible();
    await expect(
      page.getByRole("group", { name: "Movement joystick" }),
    ).toBeVisible();
    if (capture) {
      const bolt = page.getByRole("button", { name: "กระสุนถ่าน", exact: true });
      await bolt.tap({ timeout: 5000 });
      await expect(bolt).toBeDisabled();
      await page.screenshot({
        path: "docs/screenshots/chapter-wake-phone-night.png",
        animations: "disabled",
      });
      await setPhase(request, "day");
      await expect(page.locator("#world-time")).toHaveText("กลางวัน");
      await bolt.tap({ timeout: 5000 });
      await expect(bolt).toBeDisabled();
      await page.screenshot({
        path: "docs/screenshots/chapter-wake-phone-day.png",
        animations: "disabled",
      });
    }
  } finally {
    await phone.close();
  }
});
