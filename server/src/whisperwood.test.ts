import { MapSchema } from "@colyseus/schema";
import { expect, test } from "vitest";
import { WHISPERWOOD, WOOD_GATE, forestWalkable } from "@last-lantern/shared";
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
  expect(player.x).toBe(first.post.x);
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
