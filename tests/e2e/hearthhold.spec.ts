import { expect, test, type Page } from "@playwright/test";
import {
  openLogin,
  openCreator,
  wardrobeOption,
  enterCharacter,
} from "./front-steps";
import { DatabaseSync } from "node:sqlite";
import {
  BALANCE,
  HEARTHHOLD,
  WHISPERWOOD,
  WOOD_GATE,
} from "../../shared/index";

async function skipOpening(page: Page) {
  await page.getByRole("button", { name: "Skip opening", exact: true }).click();
}
async function approachSolenne(page: Page) {
  await page.keyboard.down("ArrowLeft");
  await expect(
    page.getByRole("button", { name: "Talk", exact: true }),
  ).toBeVisible();
  await page.keyboard.up("ArrowLeft");
}
async function create(page: Page, name: string) {
  await openCreator(page);
  await page.locator("#create [name=name]").fill(name);
  await wardrobeOption(page, "hair", 2);
  await page.getByRole("button", { name: "Create and enter" }).click();
  await skipOpening(page);
  await expect(
    page.locator("#game canvas:not(.light-layer, .combat-layer)"),
  ).toBeVisible();
  await expect(page.locator("#game")).toHaveAttribute("aria-label", /online/);
}

test("register, create, move, see another player and chat in Hearthhold", async ({
  page,
  browser,
  request,
}) => {
  const stamp = Date.now().toString(36);
  await openLogin(page);
  await page.locator("#auth [name=email]").fill(`lantern-${stamp}@example.com`);
  await page.locator("#auth [name=password]").fill("test-passphrase");
  const account = page.waitForResponse((response) =>
    response.url().endsWith("/auth/register"),
  );
  await page.getByRole("button", { name: "Create account" }).click();
  const { accessToken } = await (await account).json();
  await openCreator(page, "Emberweaver");
  await page.locator("#appearance-tabs button").nth(0).click();
  await page.locator("#create [name=race]").selectOption("Human");
  await page.locator("#create [name=body]").selectOption("B");
  await wardrobeOption(page, "hairstyle", 3);
  const preview = page.locator("#preview");
  const pixels = () =>
    preview.evaluate((canvas) => (canvas as HTMLCanvasElement).toDataURL());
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
    const before = await pixels();
    await wardrobeOption(page, material, 1);
    await expect.poll(pixels).not.toBe(before);
  }
  await page.route("**/v2/hearth-ground-0.webp", async (route) => {
    await expect(page.locator("#loading")).toBeVisible();
    await route.continue();
  });
  await create(page, `Wick ${stamp}`);
  await approachSolenne(page);
  await page.getByRole("button", { name: "Talk", exact: true }).click();
  await expect(page.locator("#npc-name")).toHaveText("Elder Solenne");
  await expect(page.locator("#npc-portrait")).toHaveAttribute(
    "src",
    /portrait-solenne/,
  );
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await expect(page.locator("#loading")).toBeHidden();
  const game = page.locator("#game");
  await expect(game).toHaveAttribute("data-zoom", "1.00");
  await page.mouse.move(540, 320);
  await page.mouse.wheel(0, -400);
  await expect(game).toHaveAttribute("data-zoom", "1.25");
  await page.getByRole("button", { name: "Reset camera" }).click();
  await expect(game).toHaveAttribute("data-zoom", "1.00");
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  await page.locator("#settings [name=movement]").selectOption("custom");
  await page.locator("#settings [name=keyRight]").selectOption("KeyL");
  await page.locator("#settings [name=volume]").fill("25");
  await page.locator("#settings [name=language]").selectOption("th");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "th");
  await page.getByRole("button", { name: "การตั้งค่า", exact: true }).click();
  await expect(page.locator("#settings [name=keyRight]")).toHaveValue("KeyL");
  await expect(page.locator("#settings [name=volume]")).toHaveValue("25");
  await page.locator("#settings [name=language]").selectOption("en");
  await page.getByRole("button", { name: "บันทึก", exact: true }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");

  const context = await browser.newContext();
  try {
    const other = await context.newPage();
    await openLogin(other);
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

    await page.bringToFront();
    const xTile = async () =>
      Number(
        (await page.locator("#map-coordinates").textContent())?.split(" · ")[0],
      );
    const beforeMovement = await xTile();
    await page.keyboard.down("l");
    try {
      await expect.poll(xTile).toBeGreaterThan(beforeMovement + 1);
    } finally {
      await page.keyboard.up("l");
    }
    await page
      .getByRole("textbox", { name: "Message" })
      .fill("The lantern is lit. SHIT! สัส");
    await page.getByRole("button", { name: "Send" }).click();
    await expect(other.locator("#messages")).toContainText(
      "The lantern is lit. ••••! •••",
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
      .toBeGreaterThan(beforeMovement * 64);
  } finally {
    await context.close();
  }
});

test("a dropped socket reconnects and a duplicate sign-in replaces the live player", async ({
  page,
  browser,
}) => {
  const stamp = Date.now().toString(36);
  const email = `reconnect-${stamp}@example.com`;
  const name = `Rewick ${stamp}`;
  await page.addInitScript(() => {
    const NativeSocket = window.WebSocket;
    const sockets: WebSocket[] = [];
    window.WebSocket = class extends NativeSocket {
      constructor(...args: ConstructorParameters<typeof WebSocket>) {
        super(...args);
        sockets.push(this);
      }
    };
    window.addEventListener("test-network-interrupt", () => {
      sockets
        .find(
          (socket) =>
            socket.readyState === NativeSocket.OPEN &&
            socket.url.includes(":27568/"),
        )
        ?.close(4010, "Restart during test");
    });
  });
  await openLogin(page);
  await page.locator("#auth [name=email]").fill(email);
  await page.locator("#auth [name=password]").fill("test-passphrase");
  await page.getByRole("button", { name: "Create account" }).click();
  await create(page, name);
  await page.evaluate(() =>
    window.dispatchEvent(new Event("test-network-interrupt")),
  );
  await expect(page.locator("#feedback")).toHaveText(
    "Reconnected to Hearthhold.",
    { timeout: 15_000 },
  );

  const replacement = await browser.newContext();
  try {
    const other = await replacement.newPage();
    await openLogin(other);
    await other.locator("#auth [name=email]").fill(email);
    await other.locator("#auth [name=password]").fill("test-passphrase");
    await other
      .getByRole("button", { name: "Sign in with email", exact: true })
      .click();
    await enterCharacter(other, name, "Lanternguard");
    await expect(other.locator("#game")).toHaveAttribute(
      "aria-label",
      "Hearthhold · 1 online",
    );
    await expect(page.locator("#characters")).toBeVisible();
  } finally {
    await replacement.close();
  }
});

test("landscape touch client enters the hub with a native-resolution canvas", async ({
  browser,
}) => {
  const context = await browser.newContext({
    viewport: { width: 854, height: 480 },
    isMobile: true,
    hasTouch: true,
  });
  try {
    const page = await context.newPage();
    await openLogin(page);
    await page.getByRole("button", { name: "Continue as guest" }).tap();
    await create(page, `Wick ${Date.now().toString(36)}`);
    await expect(
      page.getByRole("group", { name: "Movement joystick" }),
    ).toBeVisible();
    const viewport = await page
      .locator("#game canvas:not(.light-layer, .combat-layer)")
      .evaluate((node) => {
        const canvas = node as HTMLCanvasElement;
        return {
          width: canvas.width,
          layout: canvas.getBoundingClientRect().width,
          viewport: window.innerWidth,
          height: canvas.height,
          viewportHeight: window.innerHeight,
        };
      });
    expect(viewport.width).toBe(Math.round(viewport.layout));
    expect(viewport.width).toBe(viewport.viewport);
    expect(viewport.height).toBe(viewport.viewportHeight);
    const panels = [
      ["Toggle quest tracker", "#quest-panel"],
      ["Toggle minimap", "#minimap-panel"],
      ["Toggle chat", "#chat-body"],
    ];
    for (const [label, id] of panels) {
      await expect(page.locator(id)).toBeHidden();
      await expect(page.getByRole("button", { name: label })).toHaveAttribute(
        "aria-expanded",
        "false",
      );
    }
    for (const [label, id] of panels) {
      const toggle = page.getByRole("button", { name: label });
      await toggle.tap();
      await expect(page.locator(id)).toBeVisible();
      await expect(toggle).toHaveAttribute("aria-expanded", "true");
    }
    await expect(page.locator("#minimap-panel")).toBeHidden();
    await page.getByRole("button", { name: "Toggle chat" }).tap();
    const skill = await page
      .getByRole("button", { name: "Shield Bash" })
      .boundingBox();
    expect(skill?.width).toBeGreaterThanOrEqual(44);
    await expect(page.locator("#game")).toHaveAttribute("data-zoom", "0.75");
    await approachSolenne(page);
    await page.getByRole("button", { name: "Talk", exact: true }).tap();
    await expect(page.locator("#npc-name")).toHaveText("Elder Solenne");
    await page.getByRole("button", { name: "Continue", exact: true }).tap();
    await expect(page.getByRole("dialog")).toBeHidden();
    const touch = await context.newCDPSession(page);
    await touch.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [
        { x: 340, y: 190, id: 0 },
        { x: 500, y: 190, id: 1 },
      ],
    });
    await touch.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [
        { x: 281, y: 190, id: 0 },
        { x: 570, y: 190, id: 1 },
      ],
    });
    await touch.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
    await expect(page.locator("#game")).toHaveAttribute("data-zoom", "1.25");
  } finally {
    await context.close();
  }
});

test("both starter classes can use server-authoritative training combat", async ({
  page,
  browser,
}) => {
  const stamp = Date.now().toString(36);
  await openLogin(page);
  await page.getByRole("button", { name: "Continue as guest" }).click();
  await openCreator(page, "Emberweaver");
  await page.locator("#create [name=name]").fill(`Ember ${stamp}`);
  await page.getByRole("button", { name: "Create and enter" }).click();
  await skipOpening(page);
  const trainingTarget = page.locator("#training-health");
  await expect(trainingTarget).toContainText("Training dummy");
  const beforeBolt = await trainingTarget.textContent();
  await page.getByRole("button", { name: /Ember Bolt/ }).click();
  await expect(trainingTarget).not.toHaveText(beforeBolt ?? "");
  await expect(page.locator("#combat-resources")).toContainText("Heat 10");
  await page.getByRole("button", { name: "Dodge", exact: true }).click();
  await expect(page.locator("#hero-stamina")).toHaveJSProperty("value", 75);
  const potion = page.getByRole("button", { name: "Use healing potion" });
  await expect(potion).toBeDisabled();
  // The first dodge rolls south and briefly locks movement.
  await page.waitForTimeout(BALANCE.stamina.dodgeMs);
  await page.keyboard.down("ArrowUp");
  await page.waitForTimeout(285);
  await page.keyboard.up("ArrowUp");
  await page.keyboard.down("ArrowRight");
  await page.waitForTimeout(430);
  await page.keyboard.up("ArrowRight");
  await expect(potion).toBeEnabled();
  await page.getByRole("button", { name: "Bag", exact: true }).click();
  const bag = page.getByRole("dialog", { name: "Bag" });
  await bag.getByRole("button", { name: "Healing potion ×3" }).click();
  await bag.getByRole("button", { name: "Use", exact: true }).click();
  await expect(
    bag.getByRole("button", { name: "Healing potion ×2" }),
  ).toBeVisible();
  await expect(page.locator("#potion-count")).toHaveText("2");
  await bag.getByRole("button", { name: "Close" }).click();

  const friend = await browser.newContext();
  try {
    const second = await friend.newPage();
    await openLogin(second);
    await second.getByRole("button", { name: "Continue as guest" }).click();
    await openCreator(second);
    await second.locator("#create [name=name]").fill(`Guard ${stamp}`);
    await second.getByRole("button", { name: "Create and enter" }).click();
    await skipOpening(second);
    await expect(second.locator("#combat-resources")).toContainText(
      "Resolve 0",
    );
    const original = await second.locator("#training-health").textContent();
    await second.keyboard.down("ArrowRight");
    await second.waitForTimeout(780);
    await second.keyboard.up("ArrowRight");
    await second.getByRole("button", { name: /Shield Bash/ }).click();
    await expect(second.locator("#training-health")).not.toHaveText(
      original || "",
    );
  } finally {
    await friend.close();
  }
});
test("enter Whisperwood and cast at its monsters in daylight and darkness", async ({
  page,
  request,
  browser,
}) => {
  const polish = process.env.HUD_POLISH_CAPTURE === "1";
  const capture = polish || process.env.SPEC10_CAPTURE === "1";
  const capturePrefix = polish ? "polish" : "spec10";
  test.setTimeout(capture ? 90_000 : 55_000);
  const api = "http://localhost:27568/api";
  const email = "whisperwood-review@example.com";
  const password = "whisperwood-browser-fixture";
  let response = await request.post(`${api}/auth/register`, {
    data: { email, password },
  });
  if (response.status() !== 201)
    response = await request.post(`${api}/auth/login`, {
      data: { email, password },
    });
  expect(response.ok()).toBe(true);
  const { accessToken, refreshToken, account } = await response.json();
  const headers = { Authorization: `Bearer ${accessToken}` };
  const name = `Wick ${Date.now().toString(36)}`;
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
    db.prepare('UPDATE "Character" SET x = ?, y = ? WHERE id = ?').run(
      (capture ? HEARTHHOLD.spawn : WOOD_GATE).x,
      (capture ? HEARTHHOLD.spawn : WOOD_GATE).y,
      character.id,
    );
  } finally {
    db.close();
  }
  const phase = async (value: string) => {
    const result = await request.post(`${api}/admin/commands`, {
      headers,
      data: { command: `/time ${value}` },
    });
    expect(result.status()).toBe(200);
    await expect(page.locator("#world-time")).toHaveText(
      new RegExp(value, "i"),
    );
  };
  await page.setViewportSize(
    capture ? { width: 1920, height: 1080 } : { width: 1280, height: 800 },
  );
  await page.addInitScript(
    (token) => sessionStorage.setItem("last-lantern.refresh", token),
    refreshToken,
  );
  await page.goto("/play.html?lang=en");
  await enterCharacter(page, name, "Emberweaver");
  await skipOpening(page);
  await expect(page.locator("#loading")).toBeHidden();
  await phase("day");
  if (capture) {
    await page.screenshot({
      path: `docs/screenshots/${capturePrefix}-hearthhold-1920-day.png`,
    });
    await phase("night");
    await page.screenshot({
      path: `docs/screenshots/${capturePrefix}-hearthhold-1920-night.png`,
    });
    await phase("day");
    await page.getByRole("button", { name: "Leave Hearthhold" }).click();
    await expect(
      page.getByRole("button", { name: `${name} · Emberweaver` }),
    ).toBeVisible();
    const db = new DatabaseSync("server/prisma/playwright.db");
    try {
      db.prepare('UPDATE "Character" SET x = ?, y = ? WHERE id = ?').run(
        WOOD_GATE.x,
        WOOD_GATE.y,
        character.id,
      );
    } finally {
      db.close();
    }
    await enterCharacter(page, name, "Emberweaver");
    await expect(page.locator("#loading")).toBeHidden();
    await expect(
      page.getByRole("button", { name: "Travel", exact: true }),
    ).toBeVisible();
  }
  await page.keyboard.press("KeyE");
  await expect(page.locator("#map-name")).toHaveText("1-1 · Lantern Gate Path");
  await page.keyboard.down("ArrowRight");
  await expect(page.locator("#training-health")).toContainText("Moss Slime", {
    timeout: 6000,
  });
  await page.waitForTimeout(970);
  await page.keyboard.up("ArrowRight");

  await page
    .getByRole("button", { name: "Light lantern", exact: true })
    .click();
  const post = page.getByRole("dialog", { name: "Lantern Post" });
  await expect(post).toBeVisible();
  await expect(post.getByRole("button", { name: /Light post/ })).toBeDisabled();
  await expect(
    post.getByText("Light this post to use it for travel."),
  ).toBeVisible();
  await post.getByRole("button", { name: "Close" }).click();
  await expect(page.locator("#world-clock")).toHaveText(/\d{2}:\d{2}/);

  const bolt = page.getByRole("button", { name: /Ember Bolt/ });
  const curtain = page.locator("#game .light-layer");
  for (const time of ["day", "night"]) {
    if (time === "night") {
      await phase(time);
      // A critical hit can defeat the first slime outright. Wait for its respawn.
      await expect(page.locator("#training-health")).toContainText(
        "Moss Slime",
        { timeout: 18_000 },
      );
    }
    const before = await page.locator("#training-health").textContent();
    await expect(bolt).toBeEnabled();
    await bolt.click();
    await expect(bolt).toBeDisabled();
    if (capture && time === "day") {
      await page.waitForTimeout(105);
      await page.screenshot({
        path: `docs/screenshots/${capturePrefix}-whisperwood-1920-day.png`,
      });
    }
    await expect(page.locator("#training-health")).not.toHaveText(before ?? "");
    await expect(curtain).toBeVisible();
    if (capture && time === "night") {
      await page.waitForTimeout(82);
      await page.screenshot({
        path: `docs/screenshots/${capturePrefix}-whisperwood-1920-night.png`,
      });
    }
  }
  if (capture) {
    await page.getByRole("button", { name: "Leave world" }).click();
    await expect(
      page.getByRole("button", { name: `${name} · Emberweaver` }),
    ).toBeVisible();
    const position = WHISPERWOOD[9].eventPoint;
    const db = new DatabaseSync("server/prisma/playwright.db");
    try {
      db.prepare(
        'UPDATE "Character" SET map = ?, x = ?, y = ? WHERE id = ?',
      ).run("1-10", position.x - 195, position.y + 32, character.id);
    } finally {
      db.close();
    }
    await enterCharacter(page, name, "Emberweaver");
    await expect(page.locator("#map-name")).toHaveText("1-10 · Elder Stump");
    await expect(page.locator("#training-health")).toContainText(
      "Grandmother Bark",
    );
    await bolt.click();
    await expect(page.locator("#combat-resources")).toContainText("Heat 10");
    await page.waitForFunction(() => {
      const overlay =
        document.querySelector<HTMLCanvasElement>(".combat-layer");
      if (!overlay) return false;
      const pixels = overlay
        .getContext("2d")!
        .getImageData(
          overlay.width * 0.25,
          overlay.height * 0.35,
          overlay.width * 0.5,
          overlay.height * 0.45,
        ).data;
      for (let i = 0; i < pixels.length; i += 4)
        if (
          pixels[i] === 255 &&
          pixels[i + 1] === 97 &&
          pixels[i + 2] === 75 &&
          pixels[i + 3] === 255
        )
          return true;
      return false;
    });
    await page.screenshot({
      path: `docs/screenshots/${capturePrefix}-elder-stump-1920-night.png`,
    });
    await page.getByRole("button", { name: "Leave world" }).click();
    await expect(
      page.getByRole("button", { name: `${name} · Emberweaver` }),
    ).toBeVisible();
    const phone = await browser.newContext({
      viewport: { width: 844, height: 390 },
      isMobile: true,
      hasTouch: true,
      deviceScaleFactor: 1,
    });
    try {
      const map = WHISPERWOOD[3];
      const [first, second] = map.spawns;
      const x = Math.round((first.x + second.x) / 2) + 30;
      const y = Math.round((first.y + second.y) / 2);
      const db = new DatabaseSync("server/prisma/playwright.db");
      try {
        db.prepare(
          'UPDATE "Character" SET map = ?, x = ?, y = ? WHERE id = ?',
        ).run(map.id, x, y, character.id);
      } finally {
        db.close();
      }
      const phoneSession = await request.post(`${api}/auth/login`, {
        data: { email, password },
      });
      expect(phoneSession.ok()).toBe(true);
      const phoneToken = (await phoneSession.json()).refreshToken;
      await phone.addInitScript(
        (token) => sessionStorage.setItem("last-lantern.refresh", token),
        phoneToken,
      );
      const handset = await phone.newPage();
      await handset.goto("/play.html?lang=en");
      await enterCharacter(handset, name, "Emberweaver");
      await expect(
        handset.getByRole("group", { name: "Movement joystick" }),
      ).toBeVisible();
      await expect(handset.locator("#map-name")).toHaveText(
        `${map.id} · ${map.name}`,
      );
      await expect(handset.locator("#target-frame")).toBeVisible();
      for (const [index, light] of ["day", "night"].entries()) {
        await request.post(`${api}/admin/commands`, {
          headers,
          data: { command: `/time ${light}` },
        });
        await expect(handset.locator("#world-time")).toHaveText(
          new RegExp(light, "i"),
        );
        const projectile = handset.getByRole("button", { name: "Ember Bolt" });
        await expect(projectile).toBeEnabled();
        await projectile.tap();
        await handset.waitForTimeout(120);
        await handset.screenshot({
          path: `docs/screenshots/${capturePrefix}-whisperwood-phone-${light}.png`,
        });
        await expect(handset.locator("#combat-resources")).toContainText(
          `Heat ${(index + 1) * 10}`,
        );
      }
    } finally {
      await phone.close();
    }
  }
});
