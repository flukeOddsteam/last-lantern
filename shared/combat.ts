import balance from "./data/balance.json" with { type: "json" };
import skillData from "./data/skills.json" with { type: "json" };
import type { Allocation, GearStats } from "./progression.js";
import type { Point } from "./whisperwood.js";

export const BALANCE = balance;
export const SKILLS = skillData;
export type Job = keyof typeof SKILLS;
export const TRAINING = {
  id: "west-practice",
  name: "Training dummy",
  x: 1110,
  y: 828,
  radius: 25,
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

export function combatStats(
  job: Job,
  level: number,
  allocated: Allocation = {},
  gear: GearStats = {},
) {
  const base = balance.classes[job];
  const rules = balance.progression.stats;
  const STR = base.strength + (allocated.STR ?? 0) + (gear.STR ?? 0);
  const INT = base.intellect + (allocated.INT ?? 0) + (gear.INT ?? 0);
  const VIT = base.vitality + (allocated.VIT ?? 0) + (gear.VIT ?? 0);
  const WIS = base.wisdom + (allocated.WIS ?? 0) + (gear.WIS ?? 0);
  const AGI = (allocated.AGI ?? 0) + (gear.AGI ?? 0);
  const LUK = (allocated.LUK ?? 0) + (gear.LUK ?? 0);
  return {
    attributes: { STR, AGI, INT, VIT, WIS, LUK },
    hp: Math.floor(
      (rules.hpBase + VIT * rules.hpVit + level * rules.hpLevel) *
        base.hpMultiplier,
    ),
    mana:
      rules.mpBase +
      WIS * rules.mpWis +
      INT * rules.mpInt +
      level * rules.mpLevel,
    physical: STR * rules.atkStr + (gear.atk ?? base.weaponPower),
    magic: INT * rules.matkInt + (gear.matk ?? base.weaponPower),
    defense: VIT * rules.defVit + (gear.def ?? 0),
    magicDefense: WIS * rules.mdefWis + (gear.mdef ?? 0),
    crit:
      Math.min(
        rules.critCap,
        rules.critBase + LUK * rules.critLuk + AGI * rules.critAgi,
      ) / 100,
    critDamage: rules.critDamageBase + LUK * rules.critDamageLuk,
    speed: Math.min(rules.speedCap, 1 + AGI * rules.speedAgi),
    dodge: Math.min(rules.dodgeCap, AGI * rules.dodgeAgi) / 100,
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
