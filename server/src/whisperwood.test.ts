import { MapSchema } from "@colyseus/schema";
import { expect, test } from "vitest";
import {
  HEARTHHOLD,
  WHISPERWOOD,
  WOOD_GATE,
  forestWalkable,
} from "@last-lantern/shared";
import { Monster, Whisperwood, WoodlandObject } from "./whisperwood.js";
import { PracticeEncounter, type Event } from "./encounter.js";

function fixture() {
  const monsters = new MapSchema<Monster>();
  const objects = new MapSchema<WoodlandObject>();
  const events: Event[] = [];
  const pending: (() => void)[] = [];
  const schedule = (_delay: number, callback: () => void) =>
    pending.push(callback);
  const player = {
    id: "character",
    session: "player",
    online: true,
    zone: 0,
    checkpoint: 0,
    oil: 5,
    ...WOOD_GATE,
    job: "Emberweaver" as const,
    level: 1,
    direction: "right" as const,
    pose: "idle",
    hp: 0,
    maxHp: 0,
    mana: 0,
    maxMana: 0,
    stamina: 0,
    heat: 0,
    resolve: 0,
    shield: 0,
    guarding: false,
  };
  const forest = new Whisperwood(monsters, objects, schedule, (event) =>
    events.push(event),
  );
  const practice = {
    x: 1,
    y: 1,
    hp: 100,
    maxHp: 100,
    stunUntil: 0,
    tauntedUntil: 0,
  };
  const combat = new PracticeEncounter(
    practice,
    {
      emit: (event) => events.push(event),
      once: schedule,
      current: () => player,
      players: () => [player],
    },
    () => 0.5,
    {
      target: (fighter) => forest.target(fighter),
      walkable: forestWalkable,
      respawn: (fighter) => forest.respawn(fighter),
    },
  );
  combat.join(player);
  return {
    monsters,
    objects,
    events,
    pending,
    forest,
    combat,
    player,
    practice,
  };
}

test("route links all ten fields, and portals reject remote use", () => {
  const { forest, player } = fixture();
  expect(forest.portal(player, "west")).toBeUndefined();
  expect(forest.interact(player)).toContain("Entered");
  for (const [index, map] of WHISPERWOOD.entries()) {
    expect(player.zone).toBe(index + 1);
    expect(forest.portal(player, "east")).toBeUndefined();
    for (const position of [
      map.west,
      map.east,
      map.post,
      map.chest,
      map.eventPoint,
      ...map.nodes,
      ...map.spawns,
    ])
      expect(
        forestWalkable(index + 1, position.x, position.y),
        `${map.id}: ${position.x},${position.y}`,
      ).toBe(true);
    Object.assign(player, map.east);
    if (index < 9) expect(forest.portal(player, "east")).toBe(true);
  }
  expect(player.zone).toBe(10);
  expect(forestWalkable(3, 44 * 64, 10 * 64)).toBe(false);
  expect(forestWalkable(3, 44 * 64, 32 * 64)).toBe(true);
});

test("gather nodes deplete and lit posts offer a teleport and respawn checkpoint", () => {
  const { forest, player, objects, combat } = fixture();
  const [first, second] = WHISPERWOOD;
  player.zone = 1;
  Object.assign(player, first.post);
  expect(forest.postMenu(player)).toMatchObject({
    lit: false,
    destinations: [],
  });
  expect(player.oil).toBe(5);
  expect(forest.lightPost(player)).toContain("ten minutes");
  expect(player.oil).toBe(0);
  Object.assign(player, first.nodes[0]);
  expect(forest.interact(player)).toContain("Gathered oak");
  expect(objects.get("1:node-0")?.available).toBe(false);
  forest.tick([player], combat, false, Date.now() + 46_000);
  expect(objects.get("1:node-0")?.available).toBe(true);
  player.zone = 2;
  player.oil = 5;
  Object.assign(player, second.post);
  expect(forest.interact(player)).toBe("lantern-post");
  expect(forest.lightPost(player)).toContain("ten minutes");
  expect(forest.postMenu(player)).toMatchObject({
    lit: true,
    destinations: [1],
  });
  expect(forest.teleport(player, 1)).toBe(true);
  expect(player.zone).toBe(1);
  Object.assign(player, first.east);
  expect(forest.postMenu(player)).toBeUndefined();
  forest.respawn(player);
  expect(player).toMatchObject({ ...second.post, zone: 2 });
  player.checkpoint = 0;
  forest.respawn(player);
  expect(player).toMatchObject({ ...HEARTHHOLD.spawn, zone: 0 });
});

test("skills hit field monsters and nighttime triggers events and both boss phases", () => {
  const { forest, player, combat, practice, monsters, events, pending } =
    fixture();
  player.zone = 1;
  const slime = [...monsters.values()].find(
    (mob) => mob.kind === "moss-slime",
  )!;
  const now = Date.now();
  Object.assign(player, { x: slime.x - 100, y: slime.y });
  combat.act(player, 1, now);
  expect(slime.hp).toBe(slime.maxHp);
  pending.shift()?.();
  expect(slime.hp).toBeLessThan(slime.maxHp);
  expect(practice.hp).toBe(100);
  expect(events).toContainEqual(
    expect.objectContaining({
      zone: 1,
      kind: "fire",
      amount: expect.any(Number),
    }),
  );
  forest.tick([player], combat, true, now);
  Object.assign(player, WHISPERWOOD[0].eventPoint);
  expect(forest.interact(player)).toContain("moth swarm started");
  forest.tick([player], combat, true, now + 8000);
  expect(player.oil).toBe(7);

  const boss = [...monsters.values()].find(
    (mob) => mob.kind === "grandmother-bark",
  )!;
  expect(boss.night).toBe(true);
  player.zone = 10;
  Object.assign(player, { x: boss.x - 200, y: boss.y });
  forest.tick([player], combat, true, now + 9000);
  expect(boss.pose).toBe("attack");
  expect(boss.phase).toBe(1);
  expect(
    events.filter((event) => event.zone === 10 && event.kind === "telegraph"),
  ).toHaveLength(5);
  for (const callback of pending.splice(0)) callback();
  boss.hp = Math.floor(boss.maxHp / 2);
  forest.tick([player], combat, true, now + 12_000);
  expect(boss.phase).toBe(2);
});

test("Lantern Taunt keeps a field monster focused through other players' hits until expiry", () => {
  const { forest, player, combat, monsters, events } = fixture();
  const boar = [...monsters.values()].find(
    (mob) => mob.kind === "thornback-boar",
  )!;
  monsters.clear();
  monsters.set(boar.id, boar);
  Object.assign(player, { zone: boar.zone, x: boar.x - 80, y: boar.y });
  const guard = {
    ...player,
    id: "guard",
    session: "guard",
    job: "Lanternguard" as const,
    x: boar.x + 120,
  };
  combat.join(guard);
  const now = Date.now();

  combat.act(player, "basic", now);
  expect(boar.focus).toBe(player.session);
  combat.act(guard, 2, now + 100);
  expect(boar.focus).toBe(guard.session);
  expect(boar.tauntedUntil).toBe(now + 4100);

  const before = boar.hp;
  combat.act(player, "basic", now + 800);
  expect(boar.hp).toBeLessThan(before);
  expect(boar.focus).toBe(guard.session);
  expect(boar.lastHitBy).toBe(player.session);
  forest.tick([player, guard], combat, false, now + 1100);
  expect(events).toContainEqual(
    expect.objectContaining({ kind: "telegraph", owner: guard.session }),
  );

  combat.act(player, "basic", now + 4100);
  expect(boar.focus).toBe(player.session);
});

test.each([
  { kind: "thornback-boar", radius: 40, dx: 0, dy: 26, hit: true },
  { kind: "thornback-boar", radius: 40, dx: 0, dy: 30, hit: false },
  { kind: "thornback-boar", radius: 40, dx: -43, dy: 0, hit: false },
  { kind: "spore-cap", radius: 100, dx: 0, dy: 67, hit: true },
  { kind: "spore-cap", radius: 100, dx: 0, dy: 70, hit: false },
])(
  "$kind telegraph at ($dx, $dy) applies damage = $hit",
  ({ kind, radius, dx, dy, hit }) => {
    const { forest, player, combat, monsters, events, pending } = fixture();
    const mob = [...monsters.values()].find((mob) => mob.kind === kind)!;
    monsters.clear();
    monsters.set(mob.id, mob);
    Object.assign(player, { zone: mob.zone, x: mob.x - 150, y: mob.y });
    forest.tick([player], combat, false, Date.now());
    expect(events).toContainEqual(
      expect.objectContaining({
        kind: "telegraph",
        x: player.x,
        y: player.y,
        radius,
      }),
    );

    const centerY = player.y;
    player.x += dx;
    player.y += dy;
    expect(pending).toHaveLength(1);
    pending.shift()!();
    if (hit) expect(player.hp).toBeLessThan(player.maxHp);
    else expect(player.hp).toBe(player.maxHp);

    if (kind === "spore-cap" && hit) {
      const afterImpact = player.hp;
      player.y = centerY + 70;
      expect(pending).toHaveLength(2);
      for (const tick of pending.splice(0)) tick();
      expect(player.hp).toBe(afterImpact);
    }
  },
);
