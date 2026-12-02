import { mkdirSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import {
  expect,
  test,
  type APIRequestContext,
  type Page,
} from "@playwright/test";

const capture = process.env.V2_CAPTURE === "1";
const directory = "docs/screenshots/vertical-slice-v2";
const api = "http://localhost:27568/api";

async function phase(request: APIRequestContext, time: "day" | "night") {
  const data = {
    email: "whisperwood-review@example.com",
    password: "whisperwood-browser-fixture",
  };
  let auth = await request.post(`${api}/auth/login`, { data });
  if (auth.status() === 401)
    auth = await request.post(`${api}/auth/register`, { data });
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
    data: { command: `/time ${time}` },
  });
  expect(result.ok()).toBe(true);
}

async function walk(page: Page, key: string, axis: number, tile: number) {
  const decreasing = key === "ArrowLeft" || key === "ArrowUp";
  try {
    await page.keyboard.down(key);
    await expect
      .poll(
        async () => {
          const value = (
            await page.locator("#map-coordinates").textContent()
          )?.split(" · ")[axis];
          return (
            !!value &&
            (decreasing ? Number(value) <= tile : Number(value) >= tile)
          );
        },
        {
          timeout: 14_000,
          intervals: [70],
          message: `Walk ${key} to tile ${tile}`,
        },
      )
      .toBe(true);
  } finally {
    await page.keyboard.up(key);
  }
}

for (const phone of [false, true]) {
  const display = phone ? "phone" : "desktop";
  test(`painted ${display} front-end to a server-authoritative Gloam Wolf fight`, async ({
    browser,
    request,
  }) => {
    test.setTimeout(100_000);
    await phase(request, "day");
    const context = await browser.newContext({
      viewport: phone
        ? { width: 844, height: 390 }
        : { width: 1920, height: 1080 },
      hasTouch: phone,
      isMobile: phone,
      deviceScaleFactor: 1,
    });
    try {
      const page = await context.newPage();
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      const shot = async (name: string) => {
        if (!capture) return;
        mkdirSync(directory, { recursive: true });
        await page.screenshot({
          path: `${directory}/${display}-${name}.png`,
          animations: "disabled",
        });
      };
      if (capture) {
        await page.route(
          "**/v2/meadow.webp",
          async (route) => {
            await new Promise((resolve) => setTimeout(resolve, 700));
            await route.continue();
          },
          { times: 1 },
        );
      }
      await page.goto("/play.html", { waitUntil: "domcontentloaded" });
      if (capture && (await page.locator("#loading").isVisible()))
        await shot("01-boot");
      await expect(page.locator("#title-screen")).toBeVisible();
      await shot("02-title");
      await page.locator("#title-start").click();
      await shot("03-login");
      await page.locator("#guest").click();
      await expect(page.locator("#servers")).toBeVisible();
      await shot("04-server");
      await page.locator("#server-hearthhold").click();
      await expect(page.locator("#characters")).toBeVisible();
      await shot("05-empty-roster");
      await page.locator("#new-character").click();
      await expect(page.locator("#class-options button")).toHaveCount(6);
      await shot("06-classes");
      await page.locator("#customize-class").click();
      const name = `ประกายอรุณ${Date.now().toString().slice(-6)}`;
      const nameField = page.locator("#create [name=name]");
      await nameField.fill("?");
      await expect(page.locator("#character-name-status")).toHaveAttribute(
        "data-invalid",
        "",
      );
      await nameField.fill(name);
      await page.locator("#appearance-tabs button").nth(1).click();
      await page.locator("#appearance-face .swatch").nth(1).click();
      await page.locator("#appearance-tabs button").nth(3).click();
      await expect
        .poll(() =>
          page.locator("#preview").evaluate((canvas: HTMLCanvasElement) =>
            canvas
              .getContext("2d")!
              .getImageData(220, 180, 72, 140)
              .data.some((pixel) => pixel > 100),
          ),
        )
        .toBe(true);
      await shot("07-create");
      await page
        .locator("#create button[type=submit], #create button:not([type])")
        .last()
        .click();
      const opening = page.locator("#opening-dialog");
      await expect(opening).toBeVisible();
      await expect(page.locator("#opening-caption")).toContainText("ดวงอาทิตย์");
      await shot("08-opening");
      await page.locator("#opening-skip").click();
      await expect(page.locator("#hero-name")).toHaveText(name);
      await expect(page.locator("#world-time")).toHaveText("กลางวัน");
      await shot("09-hearthhold-day");
      if (capture) {
        await phase(request, "night");
        await expect(page.locator("#world-time")).toHaveText("กลางคืน");
        await shot("10-hearthhold-night");
        await phase(request, "day");
      }

      await page.locator("#leave").click();
      await expect(page.locator("#roster-preview")).toBeVisible();
      await expect
        .poll(() =>
          page.locator("#roster-actor").evaluate((canvas: HTMLCanvasElement) =>
            canvas
              .getContext("2d")!
              .getImageData(220, 180, 72, 140)
              .data.some((pixel) => pixel > 100),
          ),
        )
        .toBe(true);
      await shot("05-select");
      await page.locator("#enter-character").click();
      await expect(page.locator("#hero-name")).toHaveText(name);
      await expect(page.locator("#loading")).toBeHidden();
      await expect(opening).toBeHidden();
      await walk(page, "ArrowDown", 1, 15);
      await walk(page, "ArrowRight", 0, 18);
      await walk(page, "ArrowDown", 1, 29);
      await page.keyboard.press("KeyE");
      await expect(page.locator("#map-name")).toHaveText("1-1 · ทางประตูโคม");
      await walk(page, "ArrowRight", 0, 17);
      const target = page.locator("#training-health");
      if (!(await target.textContent())?.includes("หมาป่าสนธยา")) {
        for (let i = 0; i < 5; i++) {
          await page.locator("#target-lock").click();
          if ((await target.textContent())?.includes("หมาป่าสนธยา")) break;
        }
      }
      await expect(target).toContainText("หมาป่าสนธยา");
      await expect
        .poll(
          async () => {
            await page.locator("#attack").click();
            const label = await target.textContent();
            const health = label?.match(/หมาป่าสนธยา · (\d+)\/(\d+)/);
            return health ? Number(health[1]) < Number(health[2]) : false;
          },
          { timeout: 8000, intervals: [340] },
        )
        .toBe(true);
      await shot("11-whisperwood-combat");
      if (capture) {
        await phase(request, "night");
        await expect(page.locator("#world-time")).toHaveText("กลางคืน");
        await shot("12-whisperwood-night");
        await phase(request, "day");
      }
      await page.locator("#leave").click();
      await page.locator("#delete-character").click();
      const confirmation = page.locator("#front-modal [name=confirmation]");
      await confirmation.fill("ผิด");
      await page.locator("#front-modal-confirm").click();
      await expect(page.locator("#front-modal")).toBeVisible();
      await confirmation.fill(name);
      await page.locator("#front-modal-confirm").click();
      await expect(page.locator("#roster li")).toHaveCount(0);
      expect(errors).toEqual([]);
    } finally {
      await context.close();
    }
  });
}
