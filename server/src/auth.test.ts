import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createServer, type Server } from "node:http";
import { execFileSync } from "node:child_process";
import { type PrismaClient } from "../generated/client.js";
import { afterAll, beforeAll, expect, test } from "vitest";
import { createApp } from "./app.js";
import { openDatabase } from "./db.js";

let db: PrismaClient;
let server: Server;
let dir: string;
let endpoint: string;
const emails: { email: string; kind: string; token: string }[] = [];

beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), "last-lantern-auth-"));
  const url = process.env.TEST_DATABASE_URL ?? `file:${join(dir, "test.db")}`;
  execFileSync(process.execPath, ["tools/database.mjs", "--schema-only"], {
    env: { ...process.env, DATABASE_URL: url },
  });
  db = openDatabase(url);
  const { app } = createApp(db, {
    secret: new Uint8Array(32).fill(7),
    origin: "http://localhost:5173",
    moderators: new Set(["operator@example.com"]),
    async mail(email, kind, token) {
      emails.push({ email, kind, token });
    },
  });
  server = createServer(app);
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  if (!address || typeof address === "string")
    throw new Error("No test server address");
  endpoint = `http://127.0.0.1:${address.port}`;
}, 30_000);

afterAll(async () => {
  if (server)
    await new Promise<void>((resolve) => server.close(() => resolve()));
  await db?.$disconnect();
  if (dir) await rm(dir, { recursive: true, force: true });
});

function call(path: string, data?: object, accessToken?: string) {
  const headers = new Headers(
    data ? { "Content-Type": "application/json" } : undefined,
  );
  if (accessToken) headers.set("Authorization", `Bearer ${accessToken}`);
  return fetch(`${endpoint}/api/auth/${path}`, {
    method: data ? "POST" : "GET",
    headers,
    body: data ? JSON.stringify(data) : undefined,
  });
}

test("registration, case-insensitive login, single-use verification and logout", async () => {
  const response = await call("register", {
    email: "Player@Example.com",
    password: "secure-password",
  });
  expect(response.status).toBe(201);
  const { account, accessToken } = await response.json();
  expect(account.email).toBe("player@example.com");
  expect(account.verifiedAt).toBeNull();
  expect(account.passwordHash).toBeUndefined();
  const verification = emails.find(
    (message) => message.email === account.email && message.kind === "verify",
  );
  expect(verification).toBeDefined();
  const input = { token: verification!.token };
  expect((await call("verify-email", input)).status).toBe(204);
  expect((await call("verify-email", input)).status).toBe(400);
  expect(
    (await (await call("me", undefined, accessToken)).json()).account
      .verifiedAt,
  ).toBeTruthy();
  expect(
    (
      await call("login", {
        email: "PLAYER@example.com",
        password: "wrong-password",
      })
    ).status,
  ).toBe(401);
  expect(
    (
      await call("login", {
        email: "PLAYER@example.com",
        password: "secure-password",
      })
    ).status,
  ).toBe(200);
  expect((await call("logout", {}, accessToken)).status).toBe(204);
  expect((await call("me", undefined, accessToken)).status).toBe(401);
}, 15_000);

test("guest upgrade preserves identity, refresh rotates, reset revokes old sessions", async () => {
  const guest = await call("guest", {});
  expect(guest.status).toBe(201);
  const session = await guest.json();
  expect(session.account.email).toBeNull();
  const upgrade = await call(
    "upgrade",
    { email: "guest@example.com", password: "guest-password" },
    session.accessToken,
  );
  expect(upgrade.status).toBe(200);
  expect((await upgrade.json()).account.id).toBe(session.account.id);
  const refresh = await call("refresh", { token: session.refreshToken });
  expect(refresh.status).toBe(200);
  const next = await refresh.json();
  expect(next.refreshToken).not.toBe(session.refreshToken);
  expect((await call("refresh", { token: session.refreshToken })).status).toBe(
    401,
  );
  expect(
    (await call("forgot-password", { email: "guest@example.com" })).status,
  ).toBe(204);
  expect(
    (await call("forgot-password", { email: "missing@example.com" })).status,
  ).toBe(204);
  const reset = emails.find(
    (message) =>
      message.email === "guest@example.com" && message.kind === "reset",
  );
  expect(reset).toBeDefined();
  expect(
    (
      await call("reset-password", {
        token: reset!.token,
        password: "new-password",
      })
    ).status,
  ).toBe(204);
  expect((await call("me", undefined, next.accessToken)).status).toBe(401);
  expect(
    (
      await call("login", {
        email: "guest@example.com",
        password: "new-password",
      })
    ).status,
  ).toBe(200);
}, 15_000);

test("health probes database, malformed input is rejected", async () => {
  expect(await (await fetch(`${endpoint}/health`)).json()).toEqual({
    status: "ok",
  });
  expect(
    (await call("register", { email: "x", password: "weak" })).status,
  ).toBe(400);
  expect((await call("me", undefined, "invalid")).status).toBe(401);
});

test("settings persist and admin requires a verified configured email", async () => {
  const response = await call("register", {
    email: "operator@example.com",
    password: "operator-password",
  });
  expect(response.status).toBe(201);
  const { accessToken } = await response.json();
  const headers = {
    Authorization: `Bearer ${accessToken}`,
    "Content-Type": "application/json",
  };
  const api = (path: string, body?: object) =>
    fetch(`${endpoint}/api/${path}`, {
      headers,
      method: body ? "POST" : "GET",
      body: body ? JSON.stringify(body) : undefined,
    });
  expect((await api("admin/players")).status).toBe(403);
  const preferences = {
    language: "th",
    lighting: "low",
    effects: false,
    movement: "arrows",
  };
  expect((await api("settings", preferences)).status).toBe(200);
  expect((await (await api("settings")).json()).settings).toEqual(preferences);
  const sent = emails.find(
    (item) => item.email === "operator@example.com" && item.kind === "verify",
  );
  expect((await call("verify-email", { token: sent!.token })).status).toBe(204);
  expect((await api("admin/players")).status).toBe(200);
  expect(
    await (await api("admin/commands", { command: "/time night" })).json(),
  ).toEqual({ time: "night" });
  expect(
    (await api("admin/commands", { command: "/time nonsense" })).status,
  ).toBe(400);
}, 15_000);

test("character deletion requires the owning account and the exact confirmation name", async () => {
  const owner = await (await call("guest", {})).json();
  const stranger = await (await call("guest", {})).json();
  const postCharacter = (path: string, token: string, data: object) =>
    fetch(`${endpoint}/api/characters${path}`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    });
  const creation = await postCharacter("", owner.accessToken, {
    name: "ประกายแห่งรุ่งอรุณ",
    race: "Dracari",
    job: "Lanternguard",
    appearance: {
      body: "A",
      hairstyle: 1,
      face: 2,
      hair: 0,
      skin: 0,
      eyes: 0,
      outfit: 0,
    },
  });
  expect(creation.status).toBe(201);
  const { character } = await creation.json();
  expect(character.appearance.face).toBe(2);
  const path = `/${character.id}/delete`;
  expect(
    (await postCharacter(path, stranger.accessToken, { name: character.name }))
      .status,
  ).toBe(404);
  expect(
    (await postCharacter(path, owner.accessToken, { name: "Wrong name" }))
      .status,
  ).toBe(404);
  expect(
    (await postCharacter(path, owner.accessToken, { name: character.name }))
      .status,
  ).toBe(204);
  expect(
    await db.character.findUnique({ where: { id: character.id } }),
  ).toBeNull();
});
