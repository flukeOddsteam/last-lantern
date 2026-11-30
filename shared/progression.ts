import { BALANCE, type Job } from "./combat.js";
import data from "./data/items.json" with { type: "json" };

export const STAT_KEYS = ["STR", "AGI", "INT", "VIT", "WIS", "LUK"] as const;
export type Stat = (typeof STAT_KEYS)[number];
export type Allocation = Partial<Record<Stat, number>>;
export type GearStats = Allocation &
  Partial<Record<"atk" | "matk" | "def" | "mdef", number>>;
export const EQUIPMENT_SLOTS = [
  "head",
  "neck",
  "cloak",
  "body",
  "hands",
  "feet",
  "weapon",
  "offhand",
  "ring1",
  "ring2",
  "charm",
] as const;
export type EquipSlot = (typeof EQUIPMENT_SLOTS)[number];
export type Rarity = "common" | "rare" | "epic" | "legendary";
export type Item = {
  name: string;
  icon: string;
  description: string;
  rarity: Rarity;
  stack: number;
  slot?: Exclude<EquipSlot, "ring1" | "ring2"> | "ring";
  job?: Job;
  stats?: GearStats;
  effect?: "heal" | "oil" | "recall";
  price: number;
};
export type ItemId = keyof typeof data.catalog;
export const ITEMS: Readonly<Record<ItemId, Item>> = data.catalog as Record<
  ItemId,
  Item
>;
export const SHOPS = data.shops;
export type Vendor = keyof typeof SHOPS;
export type BagEntry = { slot: number; itemId: string; quantity: number };
export type Equipped = { slot: string; itemId: string };

export function itemFor(id: string) {
  return Object.hasOwn(ITEMS, id) ? ITEMS[id as ItemId] : undefined;
}

export function isVendor(id: string): id is Vendor {
  return Object.hasOwn(SHOPS, id);
}

const rules = BALANCE.progression;
export function xpNeeded(level: number) {
  return level >= rules.maxLevel
    ? 0
    : Math.floor(
        rules.xpBase * level ** rules.xpExponent + rules.xpLinear * level,
      );
}

export function killXp(
  level: number,
  monsterLevel: number,
  night = false,
  lantern = 0,
) {
  const gap = monsterLevel - level;
  const modifier =
    gap < 0
      ? Math.max(rules.minimumXpMultiplier, 1 + gap * rules.overLevelPenalty)
      : 1 + Math.min(rules.maximumUnderLevelBonus, gap * rules.underLevelBonus);
  return Math.round(
    Math.round(rules.killBase * monsterLevel ** rules.killExponent) *
      modifier *
      (night ? rules.nightXpMultiplier : 1) *
      (1 + lantern * rules.lanternXpBonus),
  );
}

export function gainXp(level: number, experience: number, amount: number) {
  let needed = xpNeeded(level);
  experience += amount;
  while (needed && experience >= needed) {
    experience -= needed;
    needed = xpNeeded(++level);
  }
  return { level, experience: needed ? experience : 0 };
}

export function deathXpLoss(level: number, experience: number) {
  return level < rules.deathPenaltyLevel
    ? 0
    : Math.floor(experience * rules.deathXpFraction);
}

export function statPoints(level: number, allocated: Allocation) {
  return (
    (level - 1) * rules.pointsPerLevel -
    STAT_KEYS.reduce((spent, stat) => spent + (allocated[stat] ?? 0), 0)
  );
}

export function autoAllocate(job: Job, level: number, allocated: Allocation) {
  const plan = rules.autoAssign[job] as Stat[];
  const next = { ...allocated };
  const available = statPoints(level, next);
  const spent = (level - 1) * rules.pointsPerLevel - available;
  for (let i = 0; i < available; i++) {
    const stat = plan[(spent + i) % plan.length];
    next[stat] = (next[stat] ?? 0) + 1;
  }
  return next;
}

export function equipmentStats(equipment: Equipped[]) {
  const total: GearStats = {};
  for (const { itemId } of equipment) {
    const stats = itemFor(itemId)?.stats;
    if (!stats) continue;
    for (const key of Object.keys(stats) as (keyof GearStats)[])
      total[key] = (total[key] ?? 0) + (stats[key] ?? 0);
  }
  return total;
}

export function shopPrice(item: Item, lantern: number) {
  return Math.max(
    1,
    Math.round(item.price * (1 - lantern * rules.lanternShopDiscount)),
  );
}

export function sellPrice(item: Item) {
  return Math.max(1, Math.floor(item.price / 4));
}

type DropTable = {
  goldBase: number;
  goldPerLevel: number;
  materials: [string, number][];
} & Partial<Record<Rarity, string[]>>;

export function rollDrops(level: number, boss: boolean, random = Math.random) {
  const table = (
    boss ? data.drops["grandmother-bark"] : data.drops.woodland
  ) as DropTable;
  const rates: Partial<Record<Rarity, number>> = boss
    ? rules.bossDropRates
    : rules.dropRates;
  const items = table.materials.map(([itemId, quantity]) => ({
    itemId,
    quantity,
  }));
  for (const rarity of Object.keys(rates) as Rarity[]) {
    const pool = table[rarity];
    const roll = random();
    if (pool?.length && (rates[rarity] === 1 || roll < (rates[rarity] ?? 0))) {
      // Reuse the uniform roll conditioned on the tier dropping.
      const index = Math.min(
        pool.length - 1,
        Math.floor((roll / (rates[rarity] ?? 1)) * pool.length),
      );
      items.push({ itemId: pool[index], quantity: 1 });
    }
  }
  return { gold: table.goldBase + level * table.goldPerLevel, items };
}
