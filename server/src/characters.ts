import {
  Router,
  type NextFunction,
  type Request,
  type Response,
} from "express";
import { z } from "zod";
import {
  BALANCE,
  CHAPTER,
  CHAPTER_ID,
  CLASSES,
  RACES,
  initialChapter,
} from "@last-lantern/shared";
import type { PrismaClient } from "../generated/client.js";
import { Prisma } from "../generated/client.js";
import type { accountAuth } from "./auth.js";

const color = z.number().int().min(0).max(3);
export const appearance = z.object({
  body: z.enum(["A", "B"]),
  hairstyle: z.number().int().min(0).max(5),
  hair: color,
  skin: color,
  eyes: color,
  outfit: color,
});
const creation = z.object({
  name: z
    .string()
    .trim()
    .min(3)
    .max(20)
    .regex(/^[\p{L}\p{M}\p{N} _-]+$/u),
  race: z.enum(RACES),
  job: z.enum(CLASSES),
  appearance,
});
const fields = {
  id: true,
  name: true,
  race: true,
  job: true,
  appearance: true,
  level: true,
  map: true,
  x: true,
  y: true,
} as const;

export function characterRoutes(
  db: PrismaClient,
  authenticate: ReturnType<typeof accountAuth>["authenticate"],
) {
  const router = Router();
  router.get("/", async (req, res) => {
    const { account } = await authenticate(req.get("Authorization"));
    const characters = await db.character.findMany({
      where: { accountId: account.id },
      select: fields,
    });
    res.json({ characters });
  });
  router.post("/", async (req, res) => {
    const { account } = await authenticate(req.get("Authorization"));
    const parsed = creation.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "invalid_character" });
      return;
    }
    try {
      const repeat =
        (await db.character.count({ where: { accountId: account.id } })) > 0;
      const character = await db.character.create({
        data: {
          ...parsed.data,
          accountId: account.id,
          gold: BALANCE.progression.starterGold,
          ...CHAPTER.wake,
          quests: {
            create: { questId: CHAPTER_ID, state: initialChapter(repeat) },
          },
        },
        select: fields,
      });
      res.status(201).json({ character });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        res.status(409).json({ error: "name_taken" });
        return;
      }
      throw error;
    }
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
