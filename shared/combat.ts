import balance from "./data/balance.json" with { type: "json" };
import skillData from "./data/skills.json" with { type: "json" };
import type { Point } from "./whisperwood.js";

export const BALANCE = balance;
export const SKILLS = skillData;
export type Job = keyof typeof SKILLS;
export const TRAINING = {
  id: "west-practice",
  name: "Training dummy",
  x: 1110,
  y: 828,
};
export const FACING_VECTOR = {
  down: [0, 1],
  up: [0, -1],
  left: [-1, 0],
  right: [1, 0],
} as const;
export type CombatFacing = keyof typeof FACING_VECTOR;

export function telegraphRadii(radius: number) {
  return { radiusX: radius, radiusY: radius * 0.68 };
}

export function insideTelegraph(
  point: Point,
  marker: Point & { radius: number },
) {
  const { radiusX, radiusY } = telegraphRadii(marker.radius);
  const dx = (point.x - marker.x) / radiusX;
  const dy = (point.y - marker.y) / radiusY;
  return dx * dx + dy * dy <= 1;
}

export function combatStats(job: Job, level: number) {
  const stats = balance.classes[job];
  return {
    hp: Math.floor(
      (100 + stats.vitality * 12 + level * 15) *
        stats.hpMultiplier *
        (job === "Lanternguard" ? 1.1 : 1),
    ),
    mana: 50 + stats.wisdom * 8 + stats.intellect * 3 + level * 5,
    physical: stats.strength * 2 + stats.weaponPower,
    magic: stats.intellect * 2.2 + stats.weaponPower,
  };
}
export function damage(
  attack: number,
  power: number,
  defense: number,
  roll: number,
  bonus = 0,
) {
  const { minimumDamage, variance } = balance.combat;
  return Math.max(
    minimumDamage,
    Math.round(
      attack *
        power *
        (1 + bonus) *
        (100 / (100 + Math.max(0, defense))) *
        (1 + variance * (2 * Math.min(1, Math.max(0, roll)) - 1)),
    ),
  );
}
