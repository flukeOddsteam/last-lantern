import {
  WHISPERWOOD,
  WHISPERWOOD_MONSTERS,
  PHASE_START,
  forestWalkable,
} from "@last-lantern/shared";

import { woodlandGround } from "./woodland-ground.js";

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
const clips = {
  idle: [4, 5],
  move: [6, 11],
  attack: [6, 10],
  hit: [2, 10],
  death: [6, 9],
  spawn: [4, 9],
};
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
  fontFamily: "system-ui",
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
    for (const clip of Object.keys(clips)) {
      scene.load.spritesheet(
        `${kind}:${clip}`,
        new URL(`whisperwood/${kind}/${clip}_side.png`, artRoot).href,
        {
          frameWidth: frame,
          frameHeight: frame,
        },
      );
      if (kind === boss)
        scene.load.image(
          `wood:glow:${clip}`,
          new URL(`whisperwood/${boss}/${clip}_emissive.png`, artRoot).href,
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

export function openWoodland(scene, room, zone) {
  const map = WHISPERWOOD[zone - 1];
  const floor = woodlandGround(scene, map, zone);
  const objects = [];
  const braziers = zone === 10 ? arenaBraziers(scene, map, objects) : [];
  const emissives = [];
  const live = new Map();
  const water = scene.add.graphics().setDepth(-90);
  objects.push(water);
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
      for (let row = 0; row < h; row += stride)
        objects.push(
          art(
            scene,
            kind,
            x + Math.min(w / 2, stride / 2) + col,
            y + Math.min(h, row + stride),
          ),
        );
  }
  for (let x = 75, i = 0; x < map.width - 64; x += 138, i++)
    for (const side of [-1, 1]) {
      const y = map.middle + side * (233 + ((i * 27) % 176));
      if (
        !forestWalkable(zone, x, y) ||
        (zone === 10 && Math.abs(x - map.eventPoint.x) < 600)
      )
        continue;
      const kind = i % 7 === 3 ? "mushroom" : i % 9 === 4 ? "log" : "tree";
      const prop = art(scene, kind, x, y).setScale(0.65 + (i % 3) * 0.15);
      objects.push(prop);
    }
  for (const [where, point, phrase] of [
    ["west", map.west, zone === 1 ? "Hearthhold" : WHISPERWOOD[zone - 2].name],
    ...(zone < 10 ? [["east", map.east, WHISPERWOOD[zone].name]] : []),
  ]) {
    const arch = art(scene, "arch", point.x, point.y - 12).setScale(0.55);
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
      const add = (id, item, kind) => {
        if (
          item.zone !== zone ||
          (kind !== "monster" && item.kind === "grandmother-bark") ||
          (kind !== "monster" &&
            eventArt[item.kind] &&
            (room.state.cycle < PHASE_START.night ||
              (item.progress >= 4 && !item.until))) ||
          Math.abs(item.x - camera.midPoint.x) > camera.width / 2 + 280 ||
          Math.abs(item.y - camera.midPoint.y) >
            camera.height / 2 + (item.kind === boss ? 520 : 260)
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
          const texture =
            kind === "monster" ? `${item.kind}:idle` : `wood:${prop}`;
          const sprite = scene.add
            .sprite(item.x, item.y, texture)
            .setOrigin(
              0.5,
              kind === "monster"
                ? 1 - 4 / WHISPERWOOD_MONSTERS[item.kind].frame
                : 1,
            );
          if (kind === "monster")
            sprite.setScale(WHISPERWOOD_MONSTERS[item.kind].scale);
          if (kind !== "monster" && !objectArt[item.kind])
            sprite.setScale(0.27);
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
          const shadow =
            kind === "monster"
              ? scene.add.ellipse(
                  item.x,
                  item.y,
                  sprite.displayWidth * 0.68,
                  14 * sprite.scaleY,
                  0x14221e,
                  0.65,
                )
              : undefined;
          view = { sprite, name, shadow, pose: "", at: time };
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
          name.setVisible(item.available);
          sprite.setAlpha(item.available ? 1 : 0.22);
          if (item.kind === "moth-swarm")
            sprite
              .setScale(0.85 + Math.sin(time / 108) * 0.15)
              .setY(y - 30 + 10 * Math.sin(time / 360));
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
        const [frames, fps] = clips[pose];
        const elapsed = Math.floor(((time - view.at) * fps) / 1000);
        const frame =
          pose === "move" || pose === "idle"
            ? elapsed % frames
            : Math.min(frames - 1, elapsed);
        sprite
          .setFlipX(item.direction === "right")
          .setTexture(`${item.kind}:${pose}`, frame);
        sprite.setVisible(!item.hidden || item.kind === "treeling");
        sprite.setAlpha(
          item.hidden ? 0.2 : !item.hp && elapsed >= frames ? 0 : 1,
        );
        if (item.kind === boss && !item.hidden && item.hp) {
          const size = sprite.width;
          emissives.push({
            atlas: scene.textures.get(`wood:glow:${pose}`).getSourceImage(),
            rect: [null, frame * size, 0, size, size],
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
