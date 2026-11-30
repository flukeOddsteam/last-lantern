import {
  ART,
  HEARTHHOLD,
  HEARTHHOLD_TORCHES,
  TOWNSFOLK,
  TRAINING,
  WOOD_GATE,
  walkable,
} from "@last-lantern/shared";

import { scatterGroves } from "./scenery.js";

const [width, height] = [HEARTHHOLD.columns, HEARTHHOLD.rows].map(
  (length) => length * ART.tile,
);
const chunkSize = ART.tile * 8;
const step = 8;
const roads = [
  [
    43,
    [
      [832, 650],
      [729, 727],
      [598, 734],
      [506, 796],
      [400, 930],
    ],
  ],
  [
    49,
    [
      [832, 650],
      [952, 684],
      [1111, 796],
      [1287, 808],
      [1450, 930],
    ],
  ],
  [
    32,
    [
      [832, 650],
      [712, 609],
      [627, 617],
      [580, 558],
      [560, 425],
    ],
  ],
  [
    33,
    [
      [832, 650],
      [898, 527],
      [994, 355],
      [1118, 369],
      [1257, 483],
      [1369, 487],
      [1470, 435],
    ],
  ],
  [
    60,
    [
      [832, 650],
      [849, 817],
      [798, 965],
      [840, 1119],
      [972, 1220],
      [930, 1330],
      [1012, 1489],
      [1125, 1619],
      [1104, 1752],
      [1135, 1910],
    ],
  ],
  [
    40,
    [
      [930, 1330],
      [1114, 1391],
      [1270, 1353],
      [1441, 1410],
      [1641, 1452],
      [1770, 1388],
      [1930, 1325],
    ],
  ],
];
const groves = [
  [375, 520, 132, 8],
  [569, 669, 105, 5],
  [626, 1090, 154, 7],
  [1034, 549, 128, 7],
  [1220, 628, 160, 9],
  [1440, 636, 159, 7],
  [1825, 635, 202, 9],
  [1937, 981, 172, 7],
  [1681, 1250, 161, 6],
  [1441, 1618, 225, 11],
  [740, 1655, 162, 8],
  [488, 1375, 175, 9],
  [1790, 1711, 172, 8],
  [2170, 1178, 143, 7],
];

function distance(x, y, points) {
  let min = Infinity;
  for (let i = 1; i < points.length; i++) {
    const [ax, ay] = points[i - 1];
    const [bx, by] = points[i];
    const dx = bx - ax,
      dy = by - ay;
    const t = Math.max(
      0,
      Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)),
    );
    min = Math.min(min, (x - ax - t * dx) ** 2 + (y - ay - t * dy) ** 2);
  }
  return min;
}

export function paintHearthhold(scene, atlas, resources) {
  const scratch = document.createElement("canvas");
  scratch.width = scratch.height = ART.tile;
  const read = scratch.getContext("2d", { willReadFrequently: true });
  const patterns = Array.from({ length: 6 }, (_, i) => {
    const [, x, y, w, h] = resources[`hearthhold_${i}`];
    read.drawImage(atlas, x, y, w, h, 0, 0, ART.tile, ART.tile);
    return read.getImageData(0, 0, ART.tile, ART.tile).data;
  });
  const columns = width / step + 1;
  const rows = height / step + 1;
  const edges = new Float32Array(columns * rows);
  const stone = new Float32Array(edges.length);
  const shade = new Float32Array(edges.length);
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < columns; x++) {
      const [px, py] = [x * step, y * step];
      const index = y * columns + x;
      const wiggle =
        Math.sin(px * 0.031 + py * 0.027) * 9 +
        Math.sin(px * 0.019 - py * 0.024) * 12;
      edges[index] =
        Math.min(
          ...roads.map(
            ([radius, path]) => Math.sqrt(distance(px, py, path)) - radius,
          ),
        ) +
        wiggle +
        Math.sin(px / 147 - py / 173) * 14;
      shade[index] =
        9 * Math.sin(px / 151 + py / 111) + 5 * Math.sin(px / 65 - py / 79);
      stone[index] = Math.hypot((px - 835) * 0.78, py - 673) - 144 + wiggle;
    }
  const sample = (field, x, y) => {
    const cx = Math.floor(x / step),
      cy = Math.floor(y / step);
    const a = (x % step) / step,
      b = (y % step) / step;
    const pos = cy * columns + cx;
    return (
      (field[pos] * (1 - a) + field[pos + 1] * a) * (1 - b) +
      (field[pos + columns] * (1 - a) + field[pos + columns + 1] * a) * b
    );
  };
  for (let top = 0; top < height; top += chunkSize)
    for (let left = 0; left < width; left += chunkSize) {
      const w = Math.min(chunkSize, width - left);
      const h = Math.min(chunkSize, height - top);
      const texture = scene.textures.createCanvas(
        `hearthhold-ground-${left}-${top}`,
        w,
        h,
      );
      const context = texture.getContext();
      const image = context.createImageData(w, h);
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const px = left + x,
            py = top + y;
          const variant =
            (Math.floor(px / 64) * 7 + Math.floor(py / 64) * 11) & 3;
          // A narrow stable dither band preserves the native pixels of both surfaces.
          const grit =
            ((Math.imul(px + 319, 7087) ^ Math.imul(py + 317, 7831)) & 15) - 8;
          const paving = sample(stone, px, py) < grit;
          const dirt = !paving && sample(edges, px, py) < grit;
          const source = patterns[paving ? variant : 4 + (variant % 2)];
          const pos = ((py % 64) * 64 + (px % 64)) * 4;
          const dest = (y * w + x) * 4;
          const tone = paving ? 0 : sample(shade, px, py);
          image.data[dest] = source[pos] + (dirt ? 23 : 0) + tone;
          image.data[dest + 1] = source[pos + 1] - (dirt ? 8 : 0) + tone;
          image.data[dest + 2] = source[pos + 2] - (dirt ? 9 : 0) + tone * 0.55;
          image.data[dest + 3] = 255;
        }
      context.putImageData(image, 0, 0);
      texture.refresh();
      scene.add.image(left, top, texture.key).setOrigin(0).setDepth(-1);
    }
}

export function dressHearthhold(scene) {
  const people = TOWNSFOLK.map(([, , x, y]) => ({ x, y }));
  const reserved = [
    HEARTHHOLD.spawn,
    WOOD_GATE,
    TRAINING,
    ...people,
    ...HEARTHHOLD_TORCHES,
  ];
  scatterGroves(scene, groves, 7101, (x, y, kind) => {
    const tree = kind === "tree";
    return (
      walkable(x, y) &&
      roads.every(
        ([radius, path]) =>
          distance(x, y - (tree ? 75 : 0), path) >
          (radius + (tree ? 67 : 19)) ** 2,
      ) &&
      reserved.every(
        (point) =>
          Math.hypot(x - point.x, y - (tree ? 82 : 0) - point.y) >
          (tree ? 125 : 67),
      ) &&
      HEARTHHOLD.landmarks.every(
        (point) =>
          Math.abs(x - point.x) > 197 || y < point.y - 260 || y > point.y + 106,
      )
    );
  });
}
