import { expect, test, vi } from "vitest";
import { BALANCE, SKILLS, TRAINING, damage } from "@last-lantern/shared";
import { PracticeEncounter } from "./encounter.js";

type Fighter = Parameters<PracticeEncounter["join"]>[0];

function practice(job: Fighter["job"]) {
  const dummy = {
    hp: BALANCE.combat.maxTrainingHp,
    maxHp: BALANCE.combat.maxTrainingHp,
    x: TRAINING.x,
    y: TRAINING.y,
    stunUntil: 0,
    tauntedUntil: 0,
  };
  const fighter: Fighter = {
    session: "tester",
    job,
    level: 1,
    x: dummy.x - 85,
    y: dummy.y,
    direction: "right",
    hp: 0,
    maxHp: 0,
    mana: 0,
    maxMana: 0,
    stamina: 0,
    heat: 0,
    resolve: 0,
    shield: 0,
    guarding: false,
    pose: "idle",
  };
  const emit = vi.fn();
  const encounter = new PracticeEncounter(
    dummy,
    {
      once(delay, action) {
        setTimeout(action, delay);
      },
      emit,
      current: () => fighter,
      players: () => [fighter],
    },
    () => 0.5,
  );
  encounter.join(fighter);
  return { dummy, fighter, encounter, emit };
}

test("combat formula respects defense, bounded variance and minimum hit", () => {
  expect(damage(100, 1.2, 100, 0.5)).toBe(60);
  expect(damage(100, 1, 0, 0)).toBe(95);
  expect(damage(100, 1, 0, 1)).toBe(105);
  expect(damage(0, 1, 20, 0.5)).toBe(1);
  for (const abilities of Object.values(SKILLS)) {
    expect(abilities).toHaveLength(6);
    expect(new Set(abilities.map((ability) => ability.id)).size).toBe(6);
  }
});

test("Lanternguard repeats the combo only at an allowed cadence and blocks with Resolve", () => {
  const { dummy, fighter, encounter } = practice("Lanternguard");
  encounter.act(fighter, "basic", 1000);
  const after = dummy.hp;
  expect(after).toBeLessThan(dummy.maxHp);
  expect(fighter.pose).toBe("attack_1");
  encounter.act(fighter, "basic", 1100);
  expect(dummy.hp).toBe(after);
  encounter.act(fighter, "basic", 1450);
  expect(fighter.pose).toBe("attack_2");
  encounter.act(fighter, "basic", 1900);
  expect(fighter.pose).toBe("attack_3");
  fighter.resolve = 30;
  encounter.act(fighter, 3, 2300);
  expect(fighter.guarding).toBe(true);
  encounter.act(fighter, 5, 2800);
  expect(fighter.shield).toBe(Math.round(fighter.maxHp * 0.15));
});

test("Emberweaver spends mana, gains heat, and hits only after the meteor warning", () => {
  vi.useFakeTimers();
  try {
    vi.setSystemTime(1000);
    const { dummy, fighter, encounter, emit } = practice("Emberweaver");
    encounter.act(fighter, 1);
    expect(dummy.hp).toBe(dummy.maxHp);
    expect(emit).toHaveBeenCalledWith(
      expect.objectContaining({ skill: "bolt", stage: "projectile" }),
    );
    vi.advanceTimersByTime(240);
    const after = dummy.hp;
    expect(after).toBeLessThan(dummy.maxHp);
    expect(fighter.heat).toBe(10);
    expect(fighter.mana).toBe(fighter.maxMana - 8);
    encounter.act(fighter, 1, 1300);
    expect(dummy.hp).toBe(after);
    vi.setSystemTime(2000);
    encounter.act(fighter, 5);
    expect(emit).toHaveBeenCalledWith(
      expect.objectContaining({ kind: "spell-mark" }),
    );
    vi.advanceTimersByTime(1199);
    expect(dummy.hp).toBe(after);
    vi.advanceTimersByTime(1);
    expect(dummy.hp).toBeLessThan(after);
  } finally {
    vi.useRealTimers();
  }
});

test("dodge spends stamina and prevents a scheduled hit during the invulnerable window", () => {
  vi.useFakeTimers();
  try {
    vi.setSystemTime(2000);
    const { fighter, encounter, emit } = practice("Lanternguard");
    encounter.tick([fighter]);
    expect(emit).toHaveBeenCalledWith(
      expect.objectContaining({ kind: "telegraph" }),
    );
    vi.advanceTimersByTime(350);
    encounter.act(fighter, "dodge");
    expect(fighter.stamina).toBe(75);
    vi.advanceTimersByTime(250);
    expect(fighter.hp).toBe(fighter.maxHp);
    encounter.tick([fighter], 2850);
    expect(fighter.stamina).toBeGreaterThan(75);
  } finally {
    vi.useRealTimers();
  }
});

test("respawn grants exactly three seconds of immunity even after a missed tick", () => {
  const { fighter, encounter, emit } = practice("Lanternguard");
  expect(encounter.receive(fighter, 1000, fighter.x, fighter.y, 1000)).toBe(
    true,
  );
  expect(fighter.hp).toBe(0);
  encounter.tick([fighter], 2199);
  expect(fighter.hp).toBe(0);
  encounter.tick([fighter], 2500);
  expect(fighter.hp).toBe(fighter.maxHp);
  expect(emit).toHaveBeenCalledWith(
    expect.objectContaining({ kind: "protected", duration: 3000 }),
  );
  expect(encounter.receive(fighter, 20, fighter.x, fighter.y, 5499)).toBe(
    false,
  );
  expect(encounter.receive(fighter, 20, fighter.x, fighter.y, 5500)).toBe(true);
});

test("unequipping and re-equipping HP and MP gear cannot restore spent resources", () => {
  const { fighter, encounter } = practice("Emberweaver");
  const base = { hp: fighter.maxHp, mana: fighter.maxMana };
  fighter.gear = { VIT: 25, WIS: 25, INT: 15 };
  encounter.refresh(fighter);
  expect(fighter.maxHp).toBeGreaterThan(base.hp);
  expect(fighter.maxMana).toBeGreaterThan(base.mana);
  fighter.hp = 4;
  fighter.mana = 0;
  for (const gear of [{}, { VIT: 25, WIS: 25, INT: 15 }]) {
    fighter.gear = gear;
    encounter.refresh(fighter);
    expect(fighter.hp).toBe(4);
    expect(fighter.mana).toBe(0);
  }
  fighter.hp = fighter.maxHp;
  fighter.mana = fighter.maxMana;
  fighter.gear = {};
  encounter.refresh(fighter);
  expect(fighter.hp).toBe(base.hp);
  expect(fighter.mana).toBe(base.mana);
});
