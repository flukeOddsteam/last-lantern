import { ART, HEARTHHOLD } from "@last-lantern/shared";

const [width, height] = [HEARTHHOLD.columns, HEARTHHOLD.rows].map(
  (length) => length * ART.tile,
);
const chunkSize = ART.tile * 8;
const step = 8;
const bands = [
  [
    [832, 650],
    [590, 780],
    [400, 930],
  ],
  [
    [832, 650],
    [1060, 790],
    [1450, 930],
  ],
  [
    [832, 650],
    [570, 620],
    [560, 425],
  ],
  [
    [832, 650],
    [994, 355],
    [1280, 450],
    [1470, 435],
  ],
  [
    [832, 650],
    [845, 1000],
    [930, 1330],
    [1000, 1610],
    [980, 1920],
  ],
  [
    [930, 1330],
    [1400, 1370],
    [1930, 1325],
  ],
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
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < columns; x++) {
      const [px, py] = [x * step, y * step];
      const index = y * columns + x;
      const wiggle =
        Math.sin(px * 0.031 + py * 0.027) * 9 +
        Math.sin(px * 0.019 - py * 0.024) * 12;
      edges[index] =
        Math.sqrt(Math.min(...bands.map((path) => distance(px, py, path)))) -
        57 +
        wiggle;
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
          image.data[dest] = source[pos] + (dirt ? 23 : 0);
          image.data[dest + 1] = source[pos + 1] - (dirt ? 8 : 0);
          image.data[dest + 2] = source[pos + 2] - (dirt ? 9 : 0);
          image.data[dest + 3] = 255;
        }
      context.putImageData(image, 0, 0);
      texture.refresh();
      scene.add.image(left, top, texture.key).setOrigin(0).setDepth(-1);
    }
}
