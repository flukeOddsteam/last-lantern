import {
  ART,
  HEARTHHOLD,
  HEARTHHOLD_TORCHES,
  WHISPERWOOD,
} from "@last-lantern/shared";
import { seededRandom, woodlandTrailY } from "./scenery.js";

const townProps = [
  "lantern",
  "cottage",
  "inn",
  "shop",
  "tree",
  "twisted",
  "pine",
  "rocks",
  "stall",
  "post",
  "mushrooms",
  "crates",
];
const forestProps = [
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
  "chest",
];
const staff = [
  "smith",
  "captain",
  "farmer",
  "tailor",
  "innkeeper",
  "merchant",
  "monk",
  "dummy",
  "campfire",
  "board",
  "herb",
];
const actorClips = {
  player: {
    idle: [8, 6],
    run: [8, 13],
    attack: [8, 16],
    hit: [4, 16],
    death: [8, 12],
    "idle-back": [4, 6],
    "run-back": [4, 13],
  },
  mage: {
    idle: [8, 6],
    attack: [8, 13],
    run: [8, 13],
    hit: [4, 16],
    death: [8, 12],
  },
  wolf: {
    idle: [8, 7],
    run: [8, 13],
    attack: [8, 15],
    hit: [4, 14],
    death: [8, 12],
    "idle-back": [4, 7],
    "run-back": [4, 13],
  },
  slime: { idle: [4, 5], run: [4, 9] },
  twig: { idle: [4, 6], run: [4, 11] },
  solenne: { idle: [8, 5] },
  ember: { idle: [8, 9] },
};
const hdPreview = new Set(["player-idle", "player-attack", "mage-idle"]);
const sprites = Object.entries(actorClips).flatMap(([actor, clips]) =>
  Object.keys(clips).map((clip) => `${actor}-${clip}`),
);

export function loadPaintedWorld(scene, artRoot) {
  const image = (name) =>
    scene.load.image(`paint:${name}`, new URL(`v2/${name}.webp`, artRoot).href);
  for (const name of [
    ...[0, 1, 2, 3].flatMap((index) => [
      `hearth-ground-${index}`,
      `forest-ground-${index}`,
    ]),
    "shadow",
    "portrait-player",
    "portrait-mage",
    ...townProps.map((key) => `hearth-${key}`),
    ...forestProps.map((key) => `forest-${key}`),
    ...staff.map((key) => `town-${key}`),
  ])
    image(name);
  for (const name of sprites) {
    const size = hdPreview.has(name) ? 512 : 256;
    scene.load.spritesheet(
      `paint:${name}`,
      new URL(`v2/${name}.webp`, artRoot).href,
      { frameWidth: size, frameHeight: size },
    );
  }
}

export function prop(scene, key, x, y, height, shadows, width) {
  const image = scene.add
    .image(x, y, `paint:${key}`)
    .setOrigin(0.5, 1)
    .setDepth(y);
  image.setDisplaySize(width || (image.width * height) / image.height, height);
  if (shadows) {
    const shadow = contactShadow(
      scene,
      x,
      y,
      Math.min(image.displayWidth * 0.83, height * 1.2),
      Math.max(20, height * 0.22),
    );
    shadows.push(shadow);
  }
  return image;
}

export function contactShadow(scene, x, y, width, height = 29) {
  return scene.add
    .image(x, y + 2, "paint:shadow")
    .setDisplaySize(width, height)
    .setDepth(y - 0.5);
}

const lantern = HEARTHHOLD.landmarks[0];
export const lanternFlame = { x: lantern.x, y: lantern.y - 203 };
const buildings = {
  lantern: ["hearth-lantern", 428, 395],
  campfire: ["town-campfire", 76],
  forge: ["hearth-shop", 266],
  market: ["hearth-stall", 170],
  guild: ["hearth-inn", 255],
  tailor: ["hearth-cottage", 246],
  farm: ["hearth-cottage", 236],
  stable: ["hearth-inn", 255],
  gate: ["forest-arch", 222],
  circle: ["forest-post", 124],
};
export function townLandmark(scene, { kind, x, y }) {
  const [key, height, width] = buildings[kind];
  return prop(scene, key, x, y, height, [], width);
}
const npc = {
  brann: "smith",
  ivo: "smith",
  maren: "merchant",
  pip: "merchant",
  corvina: "tailor",
  otto: "innkeeper",
  hale: "captain",
  seraphine: "monk",
  mimi: "tailor",
  fern: "farmer",
  rook: "farmer",
  basil: "innkeeper",
  wren: "farmer",
  garrick: "captain",
};
export function townNpc(scene, id, x, y) {
  if (id === "solenne") {
    const sprite = scene.add.sprite(x, y, "paint:solenne-idle", 0).setDepth(y);
    actorFrame(sprite, "solenne", "idle", "down", 0, 100);
    contactShadow(scene, x, y, 90);
    return sprite;
  }
  return prop(scene, `town-${npc[id] ?? "monk"}`, x, y, 99, []);
}

export function townArt(scene) {
  const width = HEARTHHOLD.columns * ART.tile;
  const height = HEARTHHOLD.rows * ART.tile;
  groundChunks(scene, "hearth", width, height);
  const canopies = [];
  const random = seededRandom(57912);
  const groves = [
    [350, 540, 155],
    [533, 1050, 149],
    [890, 270, 175],
    [1125, 429, 124],
    [1265, 1005, 140],
    [367, 1340, 180],
    [1601, 670, 155],
    [1868, 1034, 205],
    [1993, 1507, 160],
    [837, 1608, 137],
    [1322, 1635, 145],
  ];
  for (const [cx, cy, reach] of groves) {
    for (let i = 0; i < 7; i++) {
      const angle = (i / 7) * 2 * Math.PI + random();
      const r = reach * (0.38 + random() * 0.65);
      const x = cx + Math.cos(angle) * r;
      const y = cy + Math.sin(angle) * r * 0.7;
      if (HEARTHHOLD.landmarks.some((p) => Math.hypot(x - p.x, y - p.y) < 139))
        continue;
      const key = [
        "tree",
        "pine",
        "rocks",
        "mushrooms",
        "tree",
        "crates",
        "tree",
      ][i];
      const tall = key === "tree" || key === "pine";
      const object = prop(
        scene,
        `hearth-${key}`,
        x,
        y,
        tall ? 184 + 104 * random() : 29 + 36 * random(),
        [],
      );
      object.setFlipX(random() > 0.5);
      if (tall) canopies.push(object);
    }
  }
  for (const { x, y } of HEARTHHOLD_TORCHES)
    prop(scene, "hearth-post", x, y, 95, []);
  for (let i = 0; i < 25; i++) {
    const angle = (i / 25) * 2 * Math.PI + random() * 0.13;
    const x = width / 2 + (width / 2 - 93 - random() * 75) * Math.cos(angle);
    const y = height / 2 + (height / 2 - 93 - random() * 55) * Math.sin(angle);
    if (Math.abs(x - 980) < 150 && y > 1800) continue;
    canopies.push(
      prop(
        scene,
        `hearth-${i % 3 ? "tree" : "pine"}`,
        x,
        y,
        228 + random() * 98,
        [],
      ),
    );
  }
  return canopies;
}

export function fadeCanopy(sprite, player) {
  if (!player) return;
  const behind =
    player.y < sprite.y &&
    player.y > sprite.y - sprite.displayHeight * 0.71 &&
    Math.abs(player.x - sprite.x) < sprite.displayWidth * 0.39;
  sprite.setAlpha(behind ? 0.48 : 1);
}

function groundChunks(scene, name, width, height) {
  return Array.from({ length: 4 }, (_, i) =>
    scene.add
      .image(
        ((i % 2) * width) / 2,
        (Math.floor(i / 2) * height) / 2,
        `paint:${name}-ground-${i}`,
      )
      .setOrigin(0)
      .setDisplaySize(width / 2 + 1, height / 2 + 1)
      .setDepth(-100),
  );
}

export function paintedForestFloor(scene) {
  const map = WHISPERWOOD[0];
  const chunks = groundChunks(scene, "forest", map.width, map.height);
  return {
    update() {},
    destroy: () => chunks.forEach((chunk) => chunk.destroy()),
  };
}

const forestHeight = {
  tree: 325,
  log: 79,
  mushroom: 98,
  hedge: 147,
  tent: 165,
  rock: 103,
  arch: 245,
  post: 163,
  stump: 238,
  moth: 118,
  caravan: 146,
  chest: 89,
  herb: 70,
  reed: 71,
};
export function forestProp(scene, kind, x, y) {
  const key =
    kind === "herb" || kind === "reed"
      ? "town-herb"
      : kind === "rift"
        ? "forest-moth"
        : `forest-${kind}`;
  return prop(scene, key, x, y, forestHeight[kind] ?? 140);
}
export function frontGrove(scene, map, objects) {
  const random = seededRandom(57931);
  const trees = [];
  const points = [
    map.west,
    map.east,
    map.post,
    map.chest,
    map.eventPoint,
    ...map.spawns,
    ...map.nodes,
  ];
  for (let cx = 105; cx < map.width; cx += 155 + random() * 212) {
    const mid = woodlandTrailY(map, cx);
    for (const bank of [-1, 1]) {
      const border = bank > 0 ? 360 : 225;
      for (let j = 0; j < 11; j++) {
        const x = Math.min(map.width - 16, cx + (random() - 0.5) * 390);
        const y = mid + bank * (border + random() * 1100);
        if (
          x < 32 ||
          y < 50 ||
          y > map.height - 44 ||
          points.some((point) => Math.hypot(x - point.x, y - point.y) < 135) ||
          trees.some((sprite) => Math.hypot(x - sprite.x, y - sprite.y) < 78)
        )
          continue;
        const kind = [
          "tree",
          "tree",
          "tree",
          "mushroom",
          "rock",
          "log",
          "hedge",
        ][Math.floor(random() * 7)];
        const view = forestProp(scene, kind, x, y);
        view.setScale(view.scaleX * (0.78 + random() * 0.54));
        view.setFlipX(random() < 0.5);
        objects.push(
          view,
          contactShadow(
            scene,
            x,
            y,
            view.displayWidth * 0.85,
            Math.max(24, view.displayHeight * 0.16),
          ),
        );
        if (kind === "tree") trees.push(view);
      }
    }
  }
  return trees;
}

export function actorFrame(sprite, actor, pose, direction, elapsed, height) {
  const available = actorClips[actor];
  let clip =
    {
      idle: "idle",
      move: "run",
      walk: "run",
      attack: "attack",
      attack_1: "attack",
      attack_2: "attack",
      attack_3: "attack",
      cast: "attack",
      skill: "attack",
      dodge: "run",
      hit: "hit",
      death: "death",
    }[pose] ?? "idle";
  const loop = clip === "idle" || (clip === "run" && pose !== "dodge");
  if (direction === "up" && available[`${clip}-back`]) clip += "-back";
  if (!available[clip])
    clip = clip === "attack" && available.run ? "run" : "idle";
  const [length, fps] = available[clip];
  const step = Math.max(0, Math.floor((elapsed * fps) / 1000));
  sprite.setTexture(
    `paint:${actor}-${clip}`,
    loop ? step % length : Math.min(length - 1, step),
  );
  sprite
    .setOrigin(0.5, 452 / 512)
    .setScale(((512 / sprite.width) * height) / (actor === "wolf" ? 305 : 405));
  sprite.setFlipX(direction === "left");
  return step < length;
}
