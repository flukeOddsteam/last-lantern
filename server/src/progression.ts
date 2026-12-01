import {
  BALANCE,
  CHAPTER_ID,
  QUEST_STAGES,
  STAT_KEYS,
  type Allocation,
  type Chapter,
} from "@last-lantern/shared";
import { z } from "zod";
import type { PrismaClient } from "../generated/client.js";
import { insert, type Inventory } from "./inventory.js";

export type Progress = Inventory & {
  level: number;
  experience: number;
  allocated: Allocation;
  autoAssign: boolean;
  chapter: Chapter;
};

function allocation(value: unknown): Allocation {
  const result: Allocation = {};
  if (value && typeof value === "object")
    for (const key of STAT_KEYS) {
      const amount = (value as Record<string, unknown>)[key];
      if (typeof amount === "number" && Number.isInteger(amount) && amount > 0)
        result[key] = amount;
    }
  return result;
}

const chapterSchema = z.object({
  stage: z.enum(QUEST_STAGES),
  practice: z.number().int().min(0).max(15),
  repeat: z.boolean(),
  daily: z
    .object({
      day: z.number().int(),
      kills: z.number().int(),
      claimed: z.boolean(),
    })
    .optional(),
});
const questInclude = { where: { questId: CHAPTER_ID } };

type CharacterProgress = {
  quests: { state: unknown }[];
  level: number;
  experience: number;
  attributes: unknown;
  autoAssign: boolean;
  inventory: Inventory["bag"];
  equipment: Inventory["equipment"];
  gold: number;
};

function snapshot(saved: CharacterProgress): Progress {
  return {
    level: saved.level,
    experience: saved.experience,
    autoAssign: saved.autoAssign,
    allocated: allocation(saved.attributes),
    bag: saved.inventory
      .filter((entry) => entry.quantity > 0)
      .map(({ slot, itemId, quantity }) => ({ slot, itemId, quantity })),
    equipment: saved.equipment.map(({ slot, itemId }) => ({ slot, itemId })),
    gold: saved.gold,
    chapter: chapterSchema.safeParse(saved.quests[0]?.state).data ?? {
      stage: "wake",
      practice: 0,
      repeat: true,
    },
  };
}

export function progressFor(db: PrismaClient, characterId: string) {
  return db.$transaction(async (tx) => {
    // Lock the character row before reading or changing its item slots.
    const saved = await tx.character.update({
      where: { id: characterId },
      data: { gold: { increment: 0 } },
      include: { inventory: true, equipment: true, quests: questInclude },
    });
    const progress = snapshot(saved);
    if (!saved.provisioned) {
      // A zero-quantity legacy row records that the original potions were spent.
      const grant =
        saved.inventory.length === 0 &&
        insert(
          progress.bag,
          "healing-potion",
          BALANCE.progression.starterPotions,
        );
      if (grant)
        await tx.inventory.createMany({
          data: progress.bag.map((entry) => ({ ...entry, characterId })),
        });
      await tx.character.update({
        where: { id: characterId },
        data: { provisioned: true },
      });
    }
    return { saved, progress };
  });
}

export function changeProgress<T>(
  db: PrismaClient,
  characterId: string,
  action: (progress: Progress) =>
    | { error: string }
    | {
        value: T;
        items?: boolean;
        quest?: boolean;
        oil?: number;
        donation?: number;
      },
) {
  return db.$transaction(async (tx) => {
    // Lock the character row before reading or changing its item slots.
    const saved = await tx.character.update({
      where: { id: characterId },
      data: { gold: { increment: 0 } },
      include: { inventory: true, equipment: true, quests: questInclude },
    });
    const progress = snapshot(saved);
    const result = action(progress);
    if ("error" in result) return result;
    await tx.character.update({
      where: { id: characterId },
      data: {
        level: progress.level,
        experience: progress.experience,
        attributes: progress.allocated,
        autoAssign: progress.autoAssign,
        gold: progress.gold,
        oil: result.oil,
      },
    });
    if (result.quest)
      await tx.questState.upsert({
        where: { characterId_questId: { characterId, questId: CHAPTER_ID } },
        create: { characterId, questId: CHAPTER_ID, state: progress.chapter },
        update: { state: progress.chapter },
      });
    const fund = result.donation
      ? await tx.lanternFund.upsert({
          where: { id: 1 },
          create: { id: 1, oil: result.donation },
          update: { oil: { increment: result.donation } },
        })
      : undefined;
    if (result.items) {
      await tx.inventory.deleteMany({ where: { characterId } });
      await tx.equipment.deleteMany({ where: { characterId } });
      if (progress.bag.length)
        await tx.inventory.createMany({
          data: progress.bag.map((item) => ({ ...item, characterId })),
        });
      if (progress.equipment.length)
        await tx.equipment.createMany({
          data: progress.equipment.map((item) => ({ ...item, characterId })),
        });
    }
    return { progress, value: result.value, fund };
  });
}
