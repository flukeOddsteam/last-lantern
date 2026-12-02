import {
  Router,
  type NextFunction,
  type Request,
  type Response,
} from "express";
import { z } from "zod";
import pino from "pino";
import { daylight } from "@last-lantern/shared";
import type { PrismaClient } from "../generated/client.js";
import type { accountAuth } from "./auth.js";
import { worldClock } from "./clock.js";
import { worldPlayers } from "./hearthhold.js";

const key = z
  .string()
  .regex(/^Key[A-Z]$/)
  .optional();
const settingsBody = z
  .object({
    language: z.enum(["en", "th"]),
    lighting: z.enum(["full", "low"]),
    effects: z.boolean(),
    music: z.boolean().optional(),
    volume: z.number().int().min(0).max(100).optional(),
    uiScale: z.number().int().min(80).max(130).optional(),
    movement: z.enum(["both", "arrows", "wasd", "custom"]),
    keyUp: key,
    keyDown: key,
    keyLeft: key,
    keyRight: key,
  })
  .refine(
    (value) =>
      value.movement !== "custom" ||
      new Set(
        [value.keyUp, value.keyDown, value.keyLeft, value.keyRight].filter(
          Boolean,
        ),
      ).size === 4,
  );
const defaults = {
  language: "th",
  music: true,
  lighting: "full",
  effects: true,
  movement: "both",
} as const;
const phase = z.enum(["dawn", "day", "dusk", "night"]);
const audit = pino().child({ service: "moderation" });

type Authenticate = ReturnType<typeof accountAuth>["authenticate"];

export function optionsRoutes(
  db: PrismaClient,
  authenticate: Authenticate,
  moderators: ReadonlySet<string>,
) {
  const router = Router();
  const isModerator = (account: {
    email: string | null;
    verifiedAt: Date | null;
  }) =>
    !!account.email && !!account.verifiedAt && moderators.has(account.email);

  router.get("/settings", async (req, res) => {
    const { account } = await authenticate(req.get("Authorization"));
    const saved = await db.setting.findUnique({
      where: { accountId: account.id },
    });
    const settings = settingsBody.safeParse(saved?.data);
    res.json({
      settings: settings.success ? settings.data : defaults,
      moderator: isModerator(account),
    });
  });

  router.post("/settings", async (req, res) => {
    const { account } = await authenticate(req.get("Authorization"));
    const input = settingsBody.safeParse(req.body);
    if (!input.success) {
      res.status(400).json({ error: "invalid_settings" });
      return;
    }
    await db.setting.upsert({
      where: { accountId: account.id },
      create: { accountId: account.id, data: input.data },
      update: { data: input.data },
    });
    res.json({ settings: input.data, moderator: isModerator(account) });
  });

  async function requireModerator(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    const { account } = await authenticate(req.get("Authorization"));
    if (!isModerator(account)) {
      res.status(403).json({ error: "forbidden" });
      return;
    }
    res.locals.operator = account.id;
    next();
  }

  router.get("/admin/players", requireModerator, (_req, res) => {
    res.json({
      players: worldPlayers.list(),
      time: daylight(worldClock.read()).phase,
    });
  });

  router.post("/admin/commands", requireModerator, (req, res) => {
    const input = z
      .object({ command: z.string().trim().min(1).max(200) })
      .safeParse(req.body);
    if (!input.success) {
      res.status(400).json({ error: "invalid_command" });
      return;
    }
    const [, command, args] =
      /^(\/\w+)(?:\s+(.*))?$/.exec(input.data.command) || [];
    if (command === "/time") {
      const requested = phase.safeParse(args);
      if (!requested.success) {
        res.status(400).json({ error: "invalid_time" });
        return;
      }
      worldClock.set(requested.data);
    } else if (command === "/announce" && args) worldPlayers.announce(args);
    else if (command === "/kick" && args) {
      if (!worldPlayers.kick(args)) {
        res.status(404).json({ error: "player_offline" });
        return;
      }
    } else {
      res.status(400).json({ error: "invalid_command" });
      return;
    }
    audit.info(
      { operator: res.locals.operator, command },
      "Moderator command executed",
    );
    res.json({ time: daylight(worldClock.read()).phase });
  });

  router.use(
    (error: unknown, _req: Request, res: Response, next: NextFunction) => {
      if (error instanceof Error && "status" in error && error.status === 401) {
        res.status(401).json({ error: "unauthorized" });
        return;
      }
      next(error);
    },
  );
  return router;
}
