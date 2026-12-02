import {
  WHISPERWOOD,
  WHISPERWOOD_MONSTERS,
  WOODLAND_ANIMATIONS,
  WOODLAND_BASELINE,
  PHASE_START,
  forestWalkable,
} from "@last-lantern/shared";

import { ACTOR_SCALE } from "./world-camera.js";
import { scatterGroves, seededRandom, woodlandTrailY } from "./scenery.js";
import { woodlandGround } from "./woodland-ground.js";
import {
  actorFrame,
  contactShadow,
  fadeCanopy,
  forestProp,
  frontGrove,
  paintedForestFloor,
} from "./painted-world.js";

const boss = "grandmother-bark";
const props = [
  "tree",
  "log",
  "mushroom",
  "hedge",
  "tent",
  "rock",
  "arch",
  "post",
  "stump",
  "moth",
  "caravan",
  "rift",
  "chest",
  "herb",
  "reed",
];
const atlasColumns = 8;
const clips = Object.fromEntries(
  Object.entries(WOODLAND_ANIMATIONS).map(([name, clip], index, all) => [
    name,
    {
      ...clip,
      start: all
        .slice(0, index)
        .reduce((sum, [, prior]) => sum + prior.frames, 0),
    },
  ]),
);
const directionsFor = (kind) =>
  kind === "twig-sprite"
    ? ["down", "up", "right", "left"]
    : ["down", "up", "right"];
const atlasKey = (kind, phase, direction) =>
  `${kind}:phase${phase}-${direction}`;
const eventArt = {
  "moth-swarm": "moth",
  "lost-caravan": "caravan",
  "shade-rift": "rift",
  "ghost-market": "caravan",
  "unlit-ritual": "rift",
};
const objectArt = {
  post: "post",
  chest: "chest",
  herb: "herb",
  reed: "reed",
  ...eventArt,
};
const readable = (key) =>
  key.replaceAll("-", " ").replace(/^./, (c) => c.toUpperCase());
const labelStyle = {
  color: "#ffe7a4",
  fontFamily: "Lantern Sans",
  fontSize: "13px",
  stroke: "#10211c",
  strokeThickness: 4,
};

export function loadWoodland(scene, artRoot) {
  for (const id of props)
    scene.load.image(
      `wood:${id}`,
      new URL(`whisperwood/props/${id}.png`, artRoot).href,
    );
  for (const [kind, { frame }] of Object.entries(WHISPERWOOD_MONSTERS))
    for (const phase of kind === boss ? [1, 2] : [1])
      for (const direction of directionsFor(kind)) {
        const key = atlasKey(kind, phase, direction);
        const file = `whisperwood/${kind}/phase${phase}-${direction}`;
        scene.load.spritesheet(key, new URL(`${file}.png`, artRoot).href, {
          frameWidth: frame,
          frameHeight: frame,
        });
        if (kind === boss)
          scene.load.image(
            `${key}:glow`,
            new URL(`${file}-emissive.png`, artRoot).href,
          );
      }
}

function arenaBraziers(scene, map, objects) {
  const { x, y } = map.eventPoint;
  return [
    [-322, -140],
    [322, -140],
    [-315, 128],
    [315, 128],
  ].map(([dx, dy]) => {
    const px = x + dx,
      py = y + dy;
    const stone = scene.add.graphics({ x: px, y: py }).setDepth(py);
    stone.fillStyle(0x343629).fillEllipse(0, 0, 42, 15);
    stone.fillStyle(0x4b4940).fillRect(-12, -50, 24, 48);
    stone.fillStyle(0x83705b).fillRect(-9, -50, 6, 47);
    stone.fillStyle(0x2d2926).fillEllipse(0, -47, 42, 16);
    stone.fillStyle(0xa07651).fillEllipse(0, -51, 39, 13);
    stone.fillStyle(0x602f25).fillEllipse(0, -52, 31, 9);
    objects.push(stone);
    return [px, py - 59, 323, 0.9];
  });
}

function art(scene, kind, x, y) {
  return scene.add.image(x, y, `wood:${kind}`).setOrigin(0.5, 1).setDepth(y);
}

const propCanopy = (kind) => kind.includes("oak") || kind === "elderwood";

export function openWoodland(scene, room, zone) {
  const map = WHISPERWOOD[zone - 1];
  const hd = zone === 1;
  const floor = hd
    ? paintedForestFloor(scene)
    : woodlandGround(scene, map, zone);
  const makeProp = (kind, x, y) =>
    hd ? forestProp(scene, kind, x, y) : art(scene, kind, x, y);
  const paintedKinds = {
    "gloam-wolf": "wolf",
    "moss-slime": "slime",
    "twig-sprite": "twig",
  };
  const objects = [];
  const braziers = zone === 10 ? arenaBraziers(scene, map, objects) : [];
  const emissives = [];
  const live = new Map();
  const water = scene.add.graphics().setDepth(-90);
  objects.push(water);
  const featureRoll = seededRandom(4793 + zone * 997);
  for (const { kind, x, y, w, h } of map.features) {
    if (kind === "water") {
      water
        .fillStyle(0x172d30)
        .fillRoundedRect(x - 8, y - 8, w + 16, h + 16, 16);
      water.fillStyle(0x244854).fillRoundedRect(x, y, w, h, 12);
      water.fillStyle(0x37616a);
      for (let row = 12; row < h; row += 21)
        for (let col = 8; col < w - 20; col += 29)
          water.fillRect(x + col + (row % 7), y + row, 13, 2);
      continue;
    }
    if (kind === "bridge") {
      water.fillStyle(0x4f392c).fillRect(x - 12, y, w + 24, h);
      for (let col = -10; col < w + 8; col += 12)
        water
          .fillStyle(col % 5 ? 0x845f3e : 0x93724d)
          .fillRect(x + col, y + 4, 10, h - 8);
      continue;
    }
    const stride = kind === "hedge" ? 105 : kind === "stump" ? 570 : 205;
    for (let col = 0; col < w; col += stride)
      for (let row = 0; row < h; row += stride) {
        const item = makeProp(
          kind,
          x + Math.min(w / 2, stride / 2) + col + (featureRoll() - 0.5) * 24,
          y +
            Math.min(h, row + stride) +
            (featureRoll() - 0.5) * (kind === "tree" ? 72 : 16),
        );
        item.setScale(item.scaleX * (0.88 + featureRoll() * 0.24));
        objects.push(item);
        if (hd)
          objects.push(
            contactShadow(scene, item.x, item.y, item.displayWidth * 0.88),
          );
      }
  }
  const roll = seededRandom(7411 + zone * 1039);
  const groves = [];
  for (let x = 245; x < map.width - 230; x += 330 + roll() * 470) {
    const bank = roll() < 0.45 ? -1 : 1;
    groves.push([
      x,
      map.middle + bank * (170 + roll() * 390),
      140 + roll() * 150,
      5 + roll() * 7,
    ]);
    if (roll() > 0.23)
      groves.push([
        x + roll() * 255,
        map.middle - bank * (270 + roll() * 440),
        160 + roll() * 155,
        6 + roll() * 6,
      ]);
  }
  const protectedPoints = [
    map.west,
    map.east,
    map.post,
    map.chest,
    map.eventPoint,
    ...map.spawns,
    ...map.nodes,
  ];
  const canopies = hd ? frontGrove(scene, map, objects) : [];
  if (!hd)
    objects.push(
      ...scatterGroves(scene, groves, 1811 + zone * 233, (x, y, kind) => {
        const tree = kind === "tree";
        // A canopy north of the road is harmless. Keep taller props south of it
        // farther back so they cannot hide the fighting lane.
        const trail = y - woodlandTrailY(map, x);
        const margin = tree && trail > 0 ? 210 : 90;
        return (
          forestWalkable(zone, x, y) &&
          Math.abs(trail) > margin &&
          protectedPoints.every(
            (point) =>
              Math.hypot(x - point.x, y - point.y - (tree ? 55 : 0)) >
              (tree ? 120 : 67),
          ) &&
          (zone !== 10 ||
            Math.hypot(
              (x - map.eventPoint.x) / 530,
              (y - map.eventPoint.y) / 420,
            ) > 1)
        );
      }),
    );
  for (const [where, point, phrase] of [
    ["west", map.west, zone === 1 ? "Hearthhold" : WHISPERWOOD[zone - 2].name],
    ...(zone < 10 ? [["east", map.east, WHISPERWOOD[zone].name]] : []),
  ]) {
    const arch = makeProp("arch", point.x, point.y - 12);
    if (!hd) arch.setScale(0.55);
    else objects.push(contactShadow(scene, arch.x, arch.y, 175));
    const tag = scene.add
      .text(
        point.x,
        point.y + 15,
        where === "west" ? `‹ ${phrase}` : `${phrase} ›`,
        labelStyle,
      )
      .setOrigin(0.5)
      .setDepth(9000);
    tag.setInteractive().on("pointerup", () => room.send("field", "interact"));
    objects.push(arch, tag);
  }
  return {
    braziers,
    emissives,
    creature(id) {
      return live.get(id)?.sprite;
    },
    freeze(id, until) {
      const view = live.get(id);
      if (view) view.frozenUntil = until;
    },
    destroy() {
      floor.destroy();
      for (const item of objects) item.destroy();
      for (const { sprite, name, shadow } of live.values()) {
        sprite.destroy();
        name.destroy();
        shadow?.destroy();
      }
    },
    update(time, dt, camera) {
      floor.update(camera);
      emissives.length = 0;
      const seen = new Set();
      const local = room.state.players?.get(room.sessionId);
      for (const canopy of canopies) fadeCanopy(canopy, local);
      const add = (id, item, kind) => {
        if (
          item.zone !== zone ||
          (kind !== "monster" && item.kind === "grandmother-bark") ||
          (kind !== "monster" &&
            eventArt[item.kind] &&
            (room.state.cycle < PHASE_START.night ||
              (item.progress >= 4 && !item.until))) ||
          Math.abs(item.x - camera.midPoint.x) >
            camera.worldView.width / 2 + 280 ||
          Math.abs(item.y - camera.midPoint.y) >
            camera.worldView.height / 2 + (item.kind === boss ? 520 : 260)
        )
          return;
        seen.add(id);
        let view = live.get(id);
        if (!view) {
          const prop =
            objectArt[item.kind] ??
            (item.kind.includes("oak") || item.kind === "elderwood"
              ? "tree"
              : "mushroom");
          const actor = hd && kind === "monster" && paintedKinds[item.kind];
          const texture = actor
            ? `paint:${actor}-idle`
            : kind === "monster"
              ? atlasKey(item.kind, 1, "down")
              : `wood:${prop}`;
          const sprite =
            hd && kind !== "monster"
              ? forestProp(scene, prop, item.x, item.y)
              : scene.add
                  .sprite(item.x, item.y, texture)
                  .setOrigin(
                    0.5,
                    kind === "monster"
                      ? WOODLAND_BASELINE /
                          WHISPERWOOD_MONSTERS[item.kind].frame
                      : 1,
                  );
          if (kind === "monster")
            sprite.setScale(
              WHISPERWOOD_MONSTERS[item.kind].scale * ACTOR_SCALE,
            );
          if (kind !== "monster" && !hd)
            sprite.setScale(objectArt[item.kind] ? 0.72 : 0.23);
          if (kind !== "monster" && hd && !objectArt[item.kind]) {
            const scale = prop === "tree" ? 0.57 : 0.56;
            sprite.setScale(sprite.scaleX * scale);
          }
          const name = scene.add
            .text(item.x, item.y + 7, "", labelStyle)
            .setOrigin(0.5, 0);
          sprite.setInteractive().on("pointerup", () => {
            if (kind === "monster") {
              room.send("field", { select: id });
              room.send("combat", "basic");
            } else
              room.send(
                "field",
                item.kind === "post" ? "post-menu" : "interact",
              );
          });
          const shadow = hd
            ? contactShadow(
                scene,
                item.x,
                item.y,
                kind === "monster"
                  ? ({ wolf: 100, slime: 67, twig: 75 }[actor] ?? 76)
                  : sprite.displayWidth * 0.82,
              )
            : kind === "monster"
              ? scene.add.ellipse(
                  item.x,
                  item.y,
                  WHISPERWOOD_MONSTERS[item.kind].standingHeight *
                    sprite.scaleX *
                    0.63,
                  14 * sprite.scaleY,
                  0x14221e,
                  0.65,
                )
              : undefined;
          view = { sprite, name, shadow, actor, pose: "", at: time };
          if (id.includes(":node-"))
            sprite
              .on("pointerover", () => {
                view.hovered = true;
              })
              .on("pointerout", () => {
                view.hovered = false;
              });
          live.set(id, view);
        }
        const { sprite, name, shadow } = view;
        const stopped = performance.now() < (view.frozenUntil ?? 0);
        if (stopped) view.at += dt;
        const ratio = stopped ? 0 : Math.min(1, dt / 80);
        const x = sprite.x + (item.x - sprite.x) * ratio;
        const y = sprite.y + (item.y - sprite.y) * ratio;
        sprite.setPosition(x, y).setDepth(y);
        name.setPosition(x, y + 9).setDepth(10_000 + y);
        if (kind !== "monster") {
          const label =
            item.kind === "post"
              ? item.until > Date.now()
                ? "Lit lantern post"
                : "Lantern post"
              : item.progress
                ? `${readable(item.kind)} · ${item.progress}/4`
                : readable(item.kind);
          if (name.text !== label) name.setText(label);
          const node = id.includes(":node-");
          const near =
            local && Math.hypot(local.x - item.x, local.y - item.y) <= 140;
          name.setVisible(item.available && (!node || view.hovered || near));
          sprite.setAlpha(item.available ? 1 : 0.22);
          shadow?.setVisible(item.available);
          if (hd && propCanopy(item.kind)) {
            if (item.available) fadeCanopy(sprite, local);
          }
          return;
        }
        shadow
          .setPosition(x, y)
          .setDepth(y - 1)
          .setVisible(!item.hidden && !!item.hp);
        name.setVisible(!item.hidden && !!item.hp);
        const label = `${WHISPERWOOD_MONSTERS[item.kind].name}${item.phase === 2 ? " · II" : ""}`;
        if (name.text !== label) name.setText(label);
        const pose =
          stopped && view.pose
            ? view.pose
            : clips[item.pose]
              ? item.pose
              : "idle";
        if (view.pose !== pose) {
          view.pose = pose;
          view.at = time;
        }
        if (view.actor) {
          const running = actorFrame(
            sprite,
            view.actor,
            pose,
            item.direction,
            time - view.at,
            { wolf: 86, slime: 54, twig: 68 }[view.actor],
          );
          sprite
            .setVisible(!item.hidden)
            .setAlpha(!item.hp && !running ? 0 : 1);
          return;
        }
        const { frames, fps, start } = clips[pose];
        const elapsed = Math.floor(((time - view.at) * fps) / 1000);
        const frame =
          pose === "move" || pose === "idle"
            ? elapsed % frames
            : Math.min(frames - 1, elapsed);
        const flip = item.direction === "left" && item.kind !== "twig-sprite";
        const direction = flip ? "right" : item.direction;
        const key = atlasKey(
          item.kind,
          item.kind === boss ? item.phase : 1,
          direction,
        );
        const cel = start + frame;
        sprite.setFlipX(flip).setTexture(key, cel);
        sprite.setVisible(!item.hidden || item.kind === "treeling");
        sprite.setAlpha(
          item.hidden ? 0.2 : !item.hp && elapsed >= frames ? 0 : 1,
        );
        if (item.kind === boss && !item.hidden && item.hp) {
          const size = sprite.width;
          emissives.push({
            atlas: scene.textures.get(`${key}:glow`).getSourceImage(),
            rect: [
              null,
              (cel % atlasColumns) * size,
              Math.floor(cel / atlasColumns) * size,
              size,
              size,
            ],
            x: x - sprite.displayOriginX * sprite.scaleX,
            y: y - sprite.displayOriginY * sprite.scaleY,
            scale: sprite.scaleX,
            flip: sprite.flipX,
            glow: item.phase === 2 ? 0.86 + 0.12 * Math.sin(time / 92) : 0.7,
          });
        }
      };
      for (const [id, item] of room.state.monsters ?? [])
        add(id, item, "monster");
      for (const [id, item] of room.state.woodland ?? [])
        add(id, item, "object");
      for (const [id, view] of live)
        if (!seen.has(id)) {
          view.sprite.destroy();
          view.name.destroy();
          view.shadow?.destroy();
          live.delete(id);
        }
    },
  };
}
