import { BALANCE, STAT_KEYS, type Allocation } from "@last-lantern/shared";
import type { PrismaClient } from "../generated/client.js";
import { insert, type Inventory } from "./inventory.js";

export type Progress = Inventory & {
  level: number;
  experience: number;
  allocated: Allocation;
  autoAssign: boolean;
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

type CharacterProgress = {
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
  };
}

export function progressFor(db: PrismaClient, characterId: string) {
  return db.$transaction(async (tx) => {
    // Lock the character row before reading or changing its item slots.
    const saved = await tx.character.update({
      where: { id: characterId },
      data: { gold: { increment: 0 } },
      include: { inventory: true, equipment: true },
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
  action: (
    progress: Progress,
  ) => { error: string } | { value: T; items?: boolean },
) {
  return db.$transaction(async (tx) => {
    // Lock the character row before reading or changing its item slots.
    const saved = await tx.character.update({
      where: { id: characterId },
      data: { gold: { increment: 0 } },
      include: { inventory: true, equipment: true },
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
      },
    });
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
    return { progress, value: result.value };
  });
}
