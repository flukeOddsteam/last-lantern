import { MapSchema, Schema, defineTypes } from "@colyseus/schema";
import {
  WHISPERWOOD,
  WHISPERWOOD_MONSTERS,
  WORLD_ACTOR_SCALE,
  WOOD_GATE,
  forestWalkable,
  HEARTHHOLD,
  insideTelegraph,
  type MonsterKind,
  type Point,
} from "@last-lantern/shared";
import type { Event, Fighter, PracticeEncounter } from "./encounter.js";
import { directionFor } from "./movement.js";

const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

export class Monster extends Schema {
  id = "";
  get visualHeight() {
    const { standingHeight, scale } = WHISPERWOOD_MONSTERS[this.kind];
    return standingHeight * scale * WORLD_ACTOR_SCALE;
  }
  zone = 0;
  level = 1;
  kind: MonsterKind = "moss-slime";
  x = 0;
  y = 0;
  hp = 0;
  maxHp = 0;
  pose = "idle";
  direction = "down";
  night = false;
  hidden = false;
  phase = 1;
  defense = 10;
  hitAt = 0;
  lastHitBy = "";
  stunUntil = 0;
  tauntedUntil = 0;
  focus = "";
  next = 0;
  death = 0;
  hold = 0;
  steps = 0;
  home: Point = { x: 0, y: 0 };
  temporary = false;
  eventWave = false;
}
defineTypes(Monster, {
  zone: "uint8",
  level: "uint8",
  kind: "string",
  x: "float32",
  y: "float32",
  hp: "uint16",
  maxHp: "uint16",
  pose: "string",
  direction: "string",
  night: "boolean",
  hidden: "boolean",
  phase: "uint8",
});

export class WoodlandObject extends Schema {
  zone = 0;
  kind = "";
  x = 0;
  y = 0;
  available = true;
  until = 0;
  progress = 0;
}
defineTypes(WoodlandObject, {
  zone: "uint8",
  kind: "string",
  x: "float32",
  y: "float32",
  available: "boolean",
  until: "float64",
  progress: "uint8",
});

type Explorer = Fighter & {
  id: string;
  zone: number;
  oil: number;
  defeats?: number;
  online: boolean;
};

export class Whisperwood {
  private supplies = new Map<string, Map<string, number>>();
  private checkpoints = new Map<string, Set<number>>();
  private night = false;
  private serial = 0;

  constructor(
    private mobs: MapSchema<Monster>,
    private objects: MapSchema<WoodlandObject>,
    private later: (ms: number, callback: () => void) => void,
    private emit: (event: Event) => void,
  ) {
    WHISPERWOOD.forEach((map, index) => {
      const zone = index + 1;
      map.spawns.forEach((spawn) => this.spawn(zone, spawn.kind, spawn));
      const put = (id: string, kind: string, position: Point) =>
        objects.set(
          `${zone}:${id}`,
          new WoodlandObject().assign({ zone, kind, ...position }),
        );
      put("post", "post", map.post);
      put("chest", "chest", map.chest);
      put("event", map.event, map.eventPoint);
      map.nodes.forEach(({ kind, ...point }, i) =>
        put(`node-${i}`, kind, point),
      );
    });
  }

  private spawn(
    zone: number,
    kind: MonsterKind,
    position: Point,
    temporary = false,
  ) {
    const map = WHISPERWOOD[zone - 1];
    const level =
      kind === "grandmother-bark" || kind === map.monsters[1]
        ? map.levels[1]
        : map.levels[0];
    const monster = new Monster().assign({
      id: String(++this.serial),
      zone,
      level,
      kind,
      ...position,
      temporary,
      home: position,
    });
    this.reset(monster);
    this.mobs.set(monster.id, monster);
    return monster;
  }

  private reset(mob: Monster) {
    const base = mob.kind === "grandmother-bark" ? 1120 : 54 + mob.zone * 12;
    mob.night = this.night;
    mob.maxHp = mob.hp = Math.round(base * (this.night ? 1.25 : 1));
    mob.x = mob.home.x;
    mob.y = mob.home.y;
    mob.pose = "idle";
    mob.hidden =
      mob.kind === "burrow-rabbit" || (this.night && mob.kind === "treeling");
    mob.death = mob.hitAt = mob.hold = mob.next = mob.steps = 0;
    mob.stunUntil = mob.tauntedUntil = 0;
    mob.lastHitBy = "";
    mob.focus = "";
    mob.phase = 1;
  }

  rewardOil(victor: Explorer, mob: Monster) {
    victor.defeats = (victor.defeats ?? 0) + 1;
    if (!mob.night) return;
    const oil = mob.kind === "grandmother-bark" ? 15 : 1;
    victor.oil += oil;
    this.emit({
      owner: victor.session,
      zone: mob.zone,
      kind: "loot",
      x: mob.x,
      y: mob.y,
      amount: oil,
    });
  }

  target(player: Fighter) {
    const chosen = this.mobs.get(player.targetId ?? "");
    if (
      chosen?.hp &&
      !chosen.hidden &&
      chosen.zone === player.zone &&
      distance(player, chosen) <= 512
    )
      return chosen;
    return [...this.mobs.values()]
      .filter((mob) => mob.zone === player.zone && mob.hp && !mob.hidden)
      .reduce<Monster | undefined>(
        (closest, mob) =>
          !closest || distance(player, mob) < distance(player, closest)
            ? mob
            : closest,
        undefined,
      );
  }

  select(player: Explorer, id: string) {
    const mob = this.mobs.get(id);
    if (
      mob &&
      mob.zone === player.zone &&
      mob.hp &&
      !mob.hidden &&
      distance(player, mob) <= 512
    )
      player.targetId = id;
  }

  leave(player: Explorer) {
    this.checkpoints.delete(player.id);
    this.supplies.delete(player.id);
  }

  respawn(player: Fighter) {
    const checkpoint = player.checkpoint ?? 0;
    const map = WHISPERWOOD[checkpoint - 1];
    player.zone = map ? checkpoint : 0;
    player.targetId = "";
    Object.assign(player, map?.post ?? HEARTHHOLD.spawn);
  }

  portal(player: Explorer, direction: string) {
    const map = WHISPERWOOD[player.zone - 1];
    const origin = map
      ? direction === "west"
        ? map.west
        : map.east
      : WOOD_GATE;
    if (distance(player, origin) > 116) return;
    const next = player.zone + (direction === "west" ? -1 : 1);
    if (next < 0 || next > WHISPERWOOD.length) return;
    player.zone = next;
    Object.assign(
      player,
      next
        ? direction === "west"
          ? WHISPERWOOD[next - 1].east
          : WHISPERWOOD[next - 1].west
        : WOOD_GATE,
    );
    return true;
  }

  private nearbyPost(player: Explorer) {
    const post = this.objects.get(`${player.zone}:post`);
    return post && distance(player, post) <= 106 ? post : undefined;
  }

  postMenu(player: Explorer) {
    const post = this.nearbyPost(player);
    if (!post) return;
    const now = Date.now();
    const lit = post.until > now;
    if (lit) this.rememberPost(player);
    const unlocked = this.checkpoints.get(player.id);
    return {
      zone: player.zone,
      lit,
      oil: player.oil,
      destinations: WHISPERWOOD.flatMap((_, index) => {
        const zone = index + 1;
        const destination = this.objects.get(`${zone}:post`);
        return zone !== player.zone &&
          unlocked?.has(zone) &&
          destination &&
          destination.until > now
          ? [zone]
          : [];
      }),
    };
  }

  lightPost(player: Explorer) {
    const post = this.nearbyPost(player);
    if (!post) return "Move closer to the lantern post.";
    const now = Date.now();
    const alreadyLit = post.until > now;
    if (!alreadyLit) {
      if (player.oil < 5) return "Lighting a post costs 5 Lantern Oil.";
      player.oil -= 5;
      post.until = now + 600_000;
    }
    this.rememberPost(player);
    return alreadyLit
      ? "Checkpoint active."
      : "Lantern post lit for ten minutes.";
  }

  private rememberPost(player: Explorer) {
    const posts = this.checkpoints.get(player.id) ?? new Set<number>();
    posts.add(player.zone);
    player.checkpoint = player.zone;
    this.checkpoints.set(player.id, posts);
  }

  interact(player: Explorer) {
    const map = WHISPERWOOD[player.zone - 1];
    if (!map)
      return this.portal(player, "east") ? "Entered Whisperwood." : undefined;
    if (distance(player, map.west) <= 105 && this.portal(player, "west"))
      return "Travelled west.";
    if (distance(player, map.east) <= 105 && this.portal(player, "east"))
      return "Travelled east.";
    const now = Date.now();
    const active = [...this.objects.values()].filter(
      (object) =>
        object.zone === player.zone &&
        object.available &&
        distance(player, object) <= 106,
    );
    const object = active.sort(
      (a, b) => distance(player, a) - distance(player, b),
    )[0];
    if (!object)
      return "Move closer to a trail marker, gather node, or lantern post.";
    if (object.kind === "post") return "lantern-post";
    if (object.kind === map.event) {
      if (!this.night) return "This event begins after dark.";
      if (object.kind === "grandmother-bark")
        return "Grandmother Bark waits in the Elder Stump arena.";
      if (object.until > now) return "The night event is already underway.";
      if (object.progress) return "This night event has ended.";
      object.until = now + 180_000;
      object.progress = 1;
      if (object.kind === "ghost-market") {
        player.oil += 5;
        object.progress = 4;
        object.until = 0;
        return "The wandering merchant gifted you 5 Lantern Oil.";
      }
      return `${object.kind.replaceAll("-", " ")} started.`;
    }
    object.available = false;
    object.until = now + (object.kind === "chest" ? 180_000 : 45_000);
    if (object.kind === "chest") {
      player.oil += 5;
      return "Hidden chest opened. Received 5 Lantern Oil.";
    }
    const materials = this.supplies.get(player.id) ?? new Map<string, number>();
    const total = (materials.get(object.kind) ?? 0) + 1;
    materials.set(object.kind, total);
    this.supplies.set(player.id, materials);
    return `Gathered ${object.kind} (${total} carried).`;
  }

  teleport(player: Explorer, zone: number) {
    const source = this.objects.get(`${player.zone}:post`);
    const target = this.objects.get(`${zone}:post`);
    const now = Date.now();
    if (
      !source ||
      !target ||
      distance(source, player) > 106 ||
      source.until <= now ||
      target.until <= now ||
      !this.checkpoints.get(player.id)?.has(zone)
    )
      return false;
    player.zone = zone;
    Object.assign(player, { x: target.x, y: target.y });
    return true;
  }

  private move(mob: Monster, target: Point, speed: number) {
    const dx = target.x - mob.x;
    const dy = target.y - mob.y;
    const extent = Math.hypot(dx, dy);
    if (extent < 2) return;
    const x = mob.x + (dx / extent) * speed;
    const y = mob.y + (dy / extent) * speed;
    if (forestWalkable(mob.zone, x, mob.y)) mob.x = x;
    if (forestWalkable(mob.zone, mob.x, y)) mob.y = y;
    mob.direction = directionFor(dx, dy);
    mob.pose = "move";
  }

  tick(
    players: Explorer[],
    combat: PracticeEncounter,
    night: boolean,
    now: number,
  ) {
    if (night !== this.night) {
      this.night = night;
      for (const mob of this.mobs.values()) {
        if (!mob.hp || mob.temporary) continue;
        const fraction = mob.hp / mob.maxHp;
        const base = 54 + mob.zone * 12;
        mob.maxHp = Math.round(base * (night ? 1.25 : 1));
        mob.hp = Math.max(1, Math.round(mob.maxHp * fraction));
        mob.night = night;
        if (mob.kind === "treeling" && !mob.focus) mob.hidden = night;
      }
      if (night) {
        const map = WHISPERWOOD[9];
        this.spawn(10, "grandmother-bark", map.eventPoint, true);
      }
    }
    for (const object of this.objects.values()) {
      if (!object.available && now >= object.until) object.available = true;
      if (!WHISPERWOOD.some((map) => map.event === object.kind)) continue;
      if (!night) {
        object.progress = 0;
        object.until = 0;
        Object.assign(object, WHISPERWOOD[object.zone - 1].eventPoint);
        continue;
      }
      if (!object.until) continue;
      if (now >= object.until) {
        object.until = 0;
        object.progress = 4;
        continue;
      }
      const near = players.find(
        (player) =>
          player.zone === object.zone &&
          player.hp &&
          distance(player, object) < 120,
      );
      const step = 1 + Math.floor((180_000 - (object.until - now)) / 7000);
      const waveEvent =
        object.kind === "shade-rift" || object.kind === "unlit-ritual";
      const enemiesRemain =
        waveEvent &&
        [...this.mobs.values()].some(
          (mob) => mob.zone === object.zone && mob.eventWave && mob.hp,
        );
      if (waveEvent && object.progress === 4 && !enemiesRemain) {
        if (near) near.oil += 8;
        object.until = 0;
        this.emit({
          owner: near?.session ?? "",
          zone: object.zone,
          kind: "holy",
          x: object.x,
          y: object.y,
          radius: 100,
        });
        continue;
      }
      if (object.kind === "moth-swarm" && near && step > object.progress) {
        near.oil += 2;
        object.progress++;
      }
      if (object.kind === "lost-caravan") {
        const post = WHISPERWOOD[object.zone - 1].post;
        const remaining = distance(object, post);
        if (remaining <= 15) {
          if (near) near.oil += 5;
          object.progress = 4;
          object.until = 0;
          Object.assign(object, WHISPERWOOD[object.zone - 1].eventPoint);
        } else if (near) {
          object.x += ((post.x - object.x) * 2) / remaining;
          object.y += ((post.y - object.y) * 2) / remaining;
        }
      }
      if (
        waveEvent &&
        !enemiesRemain &&
        near &&
        step > object.progress &&
        object.progress < 4
      ) {
        object.progress++;
        for (const dx of [-80, 80])
          this.spawn(
            object.zone,
            "treeling",
            { x: object.x + dx, y: object.y },
            true,
          ).eventWave = true;
      }
      if (object.kind === "moth-swarm" && object.progress >= 4)
        object.until = 0;
    }

    const byZone = new Map<number, Explorer[]>();
    for (const player of players) {
      if (!player.zone || !player.hp) continue;
      const group = byZone.get(player.zone) ?? [];
      group.push(player);
      byZone.set(player.zone, group);
    }
    for (const [id, mob] of this.mobs) {
      if (mob.temporary && !night) {
        this.mobs.delete(id);
        continue;
      }
      if (!mob.hp) {
        if (mob.pose !== "death") {
          mob.pose = "death";
          mob.death = now;
        }
        if (now - mob.death >= 900 && mob.temporary) this.mobs.delete(id);
        else if (now - mob.death >= 16_000 && !mob.temporary) this.reset(mob);
        continue;
      }
      const group = byZone.get(mob.zone) ?? [];
      const spec = WHISPERWOOD_MONSTERS[mob.kind];
      const radius = mob.hidden ? 135 : 320;
      const nearest = group.reduce<Explorer | undefined>(
        (best, player) =>
          distance(mob, player) <= radius &&
          (!best || distance(mob, player) < distance(mob, best))
            ? player
            : best,
        undefined,
      );
      const focused = group.find(
        (player) =>
          player.session === mob.focus && distance(player, mob.home) < 590,
      );
      const target =
        focused ?? (spec.ai !== "passive" || mob.hitAt ? nearest : undefined);
      if (mob.stunUntil > now || (mob.hitAt && now - mob.hitAt < 220)) {
        mob.pose = "hit";
        continue;
      }
      if (mob.hold > now) continue;
      if (now >= mob.tauntedUntil) mob.focus = target?.session ?? "";
      if (!target) {
        if (distance(mob, mob.home) > 10) this.move(mob, mob.home, 3);
        else mob.pose = "idle";
        continue;
      }
      if (mob.hidden) {
        mob.hidden = false;
        mob.pose = "spawn";
        mob.hold = now + 450;
        continue;
      }
      if (spec.ai === "pack") {
        for (const ally of this.mobs.values())
          if (
            ally !== mob &&
            ally.zone === mob.zone &&
            ally.kind === mob.kind &&
            !ally.focus &&
            distance(ally, mob) <= 512
          )
            ally.focus = target.session;
      }
      const range =
        spec.ai === "field-boss"
          ? 310
          : spec.ai === "caster" ||
              mob.kind === "twig-sprite" ||
              mob.kind === "creek-toad"
            ? 225
            : spec.ai === "charger"
              ? 200
              : 82;
      if (distance(mob, target) > range) {
        this.move(mob, target, spec.ai === "charger" ? 7 : 4);
        continue;
      }
      if (mob.kind === "twig-sprite" && distance(mob, target) < 95) {
        this.move(mob, { x: 2 * mob.x - target.x, y: 2 * mob.y - target.y }, 5);
        continue;
      }
      mob.pose = "idle";
      if (mob.next > now) continue;
      this.attack(mob, target, group, combat, now);
    }
  }

  private attack(
    mob: Monster,
    target: Explorer,
    group: Explorer[],
    combat: PracticeEncounter,
    now: number,
  ) {
    const boss = mob.kind === "grandmother-bark";
    if (boss && mob.hp <= mob.maxHp / 2) mob.phase = 2;
    const pattern = mob.steps++;
    const summon = boss && mob.phase === 1 && pattern % 3 === 1;
    const line =
      mob.kind === "thornback-boar" ||
      mob.kind === "treeling" ||
      (boss && mob.phase === 1);
    const sweep = boss && mob.phase === 2 && pattern % 2 === 1;
    const radius = sweep
      ? 175
      : mob.kind === "spore-cap"
        ? 100
        : boss
          ? 90
          : 63;
    const origin = { x: mob.x, y: mob.y };
    const center = sweep ? origin : { x: target.x, y: target.y };
    const dots = line
      ? Array.from({ length: 5 }, (_, i) => ({
          x: origin.x + ((center.x - origin.x) * (i + 1)) / 5,
          y: origin.y + ((center.y - origin.y) * (i + 1)) / 5,
        }))
      : [center];
    if (boss && mob.phase === 2 && !sweep)
      dots.push(
        { x: center.x - 115, y: center.y + 55 },
        { x: center.x + 115, y: center.y - 55 },
      );
    const markers = dots.map((point) => ({
      ...point,
      radius: line ? 40 : radius,
    }));
    const delay = boss ? 1050 : 680;
    mob.next = now + (boss ? 2200 : 2450);
    mob.hold = now + delay + 300;
    mob.direction = directionFor(center.x - origin.x, center.y - origin.y);
    mob.pose =
      summon ||
      (boss && mob.phase === 2 && !sweep) ||
      mob.kind === "spore-cap" ||
      (mob.kind === "gloam-wolf" && pattern % 3 === 2)
        ? "skill"
        : "attack";
    for (const marker of markers)
      this.emit({
        owner: target.session,
        zone: mob.zone,
        kind: "telegraph",
        ...marker,
        duration: delay,
      });
    this.later(delay, () => {
      if (
        !mob.hp ||
        mob.stunUntil > Date.now() ||
        (mob.temporary && !this.night)
      )
        return;
      if (summon) {
        for (const dx of [-76, 76])
          this.spawn(
            mob.zone,
            "treeling",
            { x: mob.x + dx, y: mob.y + 96 },
            true,
          );
        return;
      }
      if (mob.kind === "thornback-boar" || mob.kind === "creek-toad")
        for (let i = 0; i < 12; i++) this.move(mob, center, 14);
      if (mob.kind === "spore-cap")
        this.emit({
          owner: target.session,
          zone: mob.zone,
          kind: "poison",
          ...center,
          radius,
          duration: 1700,
        });
      if (mob.kind === "gloam-wolf" && pattern % 3 === 2)
        this.emit({
          owner: target.session,
          zone: mob.zone,
          kind: "howl",
          ...origin,
          radius: 120,
          duration: 650,
        });
      const damage = Math.round(
        (boss ? 36 : 9 + mob.zone * 1.6) *
          (mob.night ? 1.25 : 1) *
          (mob.kind === "gloam-wolf" && pattern % 3 === 2 ? 1.3 : 1),
      );
      for (const player of group) {
        if (
          !player.online ||
          player.zone !== mob.zone ||
          !markers.some((marker) => insideTelegraph(player, marker))
        )
          continue;
        if (
          [...this.objects.values()].some(
            (object) =>
              object.zone === mob.zone &&
              object.kind === "post" &&
              object.until > Date.now() &&
              distance(object, player) < 115,
          )
        )
          continue;
        if (
          !combat.receive(
            player,
            damage,
            origin.x,
            origin.y,
            Date.now(),
            ["spore-cap", "treeling", "grandmother-bark"].includes(mob.kind),
          )
        )
          continue;
        if (mob.kind === "creek-toad") {
          const x = (player.x + origin.x) / 2;
          const y = (player.y + origin.y) / 2;
          if (forestWalkable(player.zone, x, y))
            Object.assign(player, { x, y });
        }
        if (mob.kind === "spore-cap")
          for (const duration of [800, 1600])
            this.later(duration, () => {
              if (
                player.online &&
                player.zone === mob.zone &&
                insideTelegraph(player, markers[0])
              )
                combat.receive(player, 5, origin.x, origin.y, Date.now(), true);
            });
      }
    });
  }
}
