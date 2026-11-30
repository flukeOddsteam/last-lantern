import { expect, test } from "vitest";
import {
  BALANCE,
  autoAllocate,
  combatStats,
  deathXpLoss,
  equipmentStats,
  gainXp,
  killXp,
  rollDrops,
  statPoints,
  xpNeeded,
} from "@last-lantern/shared";
import {
  buy,
  equip,
  insert,
  sell,
  take,
  unequip,
  type Inventory,
} from "./inventory.js";

test("experience formula applies capped level gaps and light bonuses", () => {
  expect(xpNeeded(1)).toBe(150);
  expect(xpNeeded(2)).toBe(429);
  expect(xpNeeded(10)).toBe(8924);
  expect(killXp(4, 4)).toBe(74);
  expect(killXp(9, 4)).toBe(37);
  expect(killXp(15, 1)).toBe(1);
  expect(killXp(1, 8)).toBe(Math.round(killXp(8, 8) * 1.25));
  expect(killXp(1, 1, true, 3)).toBe(12);
});

test("XP overflows through multiple levels, caps at 15, and death uses earned XP only", () => {
  expect(gainXp(1, 149, 435)).toEqual({ level: 3, experience: 5 });
  expect(gainXp(14, xpNeeded(14) - 1, 500)).toEqual({
    level: 15,
    experience: 0,
  });
  expect(gainXp(15, 0, 500)).toEqual({ level: 15, experience: 0 });
  expect(deathXpLoss(9, 2000)).toBe(0);
  expect(deathXpLoss(10, 1999)).toBe(19);
  expect(deathXpLoss(10, 5)).toBe(0);
});

test("auto-assign spends only unallocated points; gear and stats use the spec multipliers", () => {
  const allocated = autoAllocate("Lanternguard", 3, { LUK: 1 });
  expect(allocated).toEqual({ LUK: 1, STR: 3, VIT: 4, AGI: 2 });
  expect(statPoints(3, allocated)).toBe(0);
  const gear = equipmentStats([
    { slot: "body", itemId: "trail-coat" },
    { slot: "weapon", itemId: "iron-sword" },
  ]);
  const stats = combatStats("Lanternguard", 3, allocated, gear);
  expect(stats.attributes).toEqual({
    STR: 13,
    AGI: 2,
    INT: 3,
    VIT: 14,
    WIS: 4,
    LUK: 1,
  });
  expect(stats.hp).toBe(406);
  expect(stats.mana).toBe(106);
  expect(stats.physical).toBe(44);
  expect(stats.magic).toBe(18.6);
  expect(stats.defense).toBeCloseTo(22.8);
  expect(stats.magicDefense).toBeCloseTo(8.8);
  expect(stats.crit).toBeCloseTo(0.055);
  expect(stats.critDamage).toBeCloseTo(1.505);
  expect(stats.speed).toBe(1.008);
  expect(stats.dodge).toBe(0.003);
  expect(
    combatStats("Emberweaver", 10, { AGI: 1000, LUK: 1000 }),
  ).toMatchObject({
    crit: 0.75,
    speed: 2,
    dodge: 0.4,
  });
});

test("drop thresholds are exclusive and the boss guarantees a rare at any roll", () => {
  const sequence =
    (...rolls: number[]) =>
    () =>
      rolls.shift() ?? 0.99;
  expect(rollDrops(1, false, sequence(0.04, 0.008, 0.001))).toEqual({
    gold: 3,
    items: [{ itemId: "moss-thread", quantity: 1 }],
  });
  expect(
    rollDrops(1, false, sequence(0.039, 0.007, 0.0009)).items.map(
      (entry) => entry.itemId,
    ),
  ).toEqual(["moss-thread", "trail-boots", "firefly-loop", "gloam-mantle"]);
  expect(
    rollDrops(12, true, sequence(1, 0.25, 0.02)).items.map(
      (entry) => entry.itemId,
    ),
  ).toEqual(["moss-thread", "elderroot-amulet"]);
  expect(
    rollDrops(12, true, sequence(0, 0.24, 0.019)).items.map(
      (entry) => entry.itemId,
    ),
  ).toEqual([
    "moss-thread",
    "elderroot-amulet",
    "gloam-mantle",
    "heartfruit-charm",
  ]);
});

test("inventory stacks and removes items and never partially inserts into a full bag", () => {
  const bag: Inventory["bag"] = [];
  expect(insert(bag, "healing-potion", 21)).toBe(true);
  expect(bag.map((entry) => entry.quantity)).toEqual([20, 1]);
  take(bag, bag[1]);
  expect(bag).toHaveLength(1);
  expect(insert(bag, "iron-sword", BALANCE.progression.bagSlots - 2)).toBe(
    true,
  );
  const before = structuredClone(bag);
  expect(insert(bag, "healing-potion", 21)).toBe(false);
  expect(bag).toEqual(before);
  expect(insert(bag, "healing-potion", 3)).toBe(true);
  expect(bag.at(-1)?.slot).toBe(39);
});

test("equipment enforces class and preserves items through a swap in a full bag", () => {
  const inventory: Inventory = { bag: [], equipment: [], gold: 0 };
  insert(inventory.bag, "iron-sword", 1);
  expect(equip(inventory, "Emberweaver", inventory.bag[0])).toBe(false);
  expect(equip(inventory, "Lanternguard", inventory.bag[0])).toBe(true);
  insert(inventory.bag, "firefly-loop", 2);
  expect(equip(inventory, "Lanternguard", inventory.bag[0])).toBe(true);
  expect(equip(inventory, "Lanternguard", inventory.bag[0])).toBe(true);
  expect(inventory.equipment.map((item) => item.slot)).toEqual([
    "weapon",
    "ring1",
    "ring2",
  ]);
  insert(inventory.bag, "iron-sword", 40);
  expect(unequip(inventory, "weapon")).toBe(false);
  expect(equip(inventory, "Lanternguard", inventory.bag[0])).toBe(true);
  expect(inventory.bag).toHaveLength(40);
  expect(inventory.equipment).toHaveLength(3);
  take(inventory.bag, inventory.bag[0]);
  expect(unequip(inventory, "weapon")).toBe(true);
  expect(inventory.bag).toHaveLength(40);
});

test("vendor stock, discounts, money, sellbacks and bag space are enforced", () => {
  const inventory: Inventory = { bag: [], equipment: [], gold: 24 };
  expect(buy(inventory, "pip", "iron-sword", 3)).toMatch(/not sold/);
  expect(inventory.gold).toBe(24);
  expect(buy(inventory, "ivo", "iron-sword", 3)).toBeUndefined();
  expect(inventory.gold).toBe(1);
  expect(buy(inventory, "maren", "trail-boots", 3)).toMatch(/more gold/);
  expect(sell(inventory, inventory.bag[0])).toBeUndefined();
  expect(inventory.gold).toBe(7);
  insert(inventory.bag, "trail-boots", 40);
  expect(buy(inventory, "pip", "lantern-oil", 3)).toMatch(/bag is full/);
  expect(inventory.gold).toBe(7);
});
