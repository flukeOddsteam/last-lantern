import { expect, test, type Page } from "@playwright/test";

async function create(page: Page, name: string) {
  await page.locator("#create [name=name]").fill(name);
  await page.locator("#create [name=hair]").selectOption("2");
  await page.getByRole("button", { name: "Create and enter" }).click();
  await expect(page.locator("#game canvas:not(.light-layer)")).toBeVisible();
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
        return characters[0].x;
      })
      .toBeGreaterThan(832);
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
  await page.goto("/play.html");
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
    await other.goto("/play.html");
    await other.locator("#auth [name=email]").fill(email);
    await other.locator("#auth [name=password]").fill("test-passphrase");
    await other.getByRole("button", { name: "Sign in", exact: true }).click();
    await other.getByRole("button", { name: `${name} · Lanternguard` }).click();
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
    await page.goto("/play.html");
    await page.getByRole("button", { name: "Continue as guest" }).tap();
    await create(page, `Wick ${Date.now().toString(36)}`);
    await expect(
      page.getByRole("button", { name: "Move right" }),
    ).toBeVisible();
    const viewport = await page
      .locator("#game canvas:not(.light-layer)")
      .evaluate((node) => {
        const canvas = node as HTMLCanvasElement;
        return {
          width: canvas.width,
          layout: canvas.getBoundingClientRect().width,
        };
      });
    expect(viewport.width).toBe(Math.round(viewport.layout));
    await page.getByRole("button", { name: "Talk", exact: true }).tap();
    await expect(page.locator("#npc-name")).toHaveText("Elder Solenne");
  } finally {
    await context.close();
  }
});
