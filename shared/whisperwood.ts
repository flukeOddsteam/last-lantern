import animations from "./data/woodland-animation.json" with { type: "json" };
import data from "./data/whisperwood.json" with { type: "json" };

export const WHISPERWOOD_MONSTERS = data.monsters;
export const WOODLAND_ANIMATIONS = animations;
export const WOODLAND_BASELINE = 233;
export const WORLD_ACTOR_SCALE = 0.5;
export type MonsterKind = keyof typeof WHISPERWOOD_MONSTERS;
export type Point = { x: number; y: number };
type Feature = Point & { w: number; h: number; kind: string };

const landmarks: Record<string, [string, number, number, number, number][]> = {
  gate: [
    ["hedge", 10, 16, 12, 1],
    ["hedge", 10, 29, 12, 1],
  ],
  pond: [
    ["water", 33, 13, 17, 8],
    ["log", 31, 37, 5, 1],
  ],
  creek: [
    ["water", 42, 1, 5, 19],
    ["water", 42, 23, 5, 8],
    ["water", 42, 35, 5, 29],
    ["bridge", 42, 20, 5, 3],
    ["bridge", 42, 31, 5, 4],
  ],
  camp: [
    ["tent", 37, 25, 3, 2],
    ["tent", 42, 37, 3, 2],
    ["log", 46, 26, 4, 1],
  ],
  mushrooms: [
    ["mushroom", 25, 22, 3, 2],
    ["mushroom", 40, 36, 3, 2],
    ["mushroom", 54, 25, 3, 2],
  ],
  maze: [
    ["hedge", 37, 31, 1, 11],
    ["hedge", 45, 37, 17, 1],
    ["hedge", 49, 48, 1, 11],
    ["hedge", 57, 51, 18, 1],
    ["hedge", 70, 32, 1, 11],
  ],
  grove: [
    ["tree", 40, 31, 5, 4],
    ["tree", 51, 52, 5, 4],
    ["tree", 56, 34, 5, 4],
    ["tree", 70, 50, 5, 4],
  ],
  ridge: [
    ["rock", 35, 25, 8, 4],
    ["rock", 49, 36, 10, 5],
    ["rock", 59, 27, 4, 3],
  ],
  rootheart: [
    ["arch", 43, 24, 5, 3],
    ["log", 36, 39, 9, 2],
    ["log", 56, 25, 9, 2],
  ],
  arena: [
    ["stump", 50, 36, 18, 5],
    ["rock", 49, 49, 2, 2],
    ["rock", 68, 49, 2, 2],
  ],
};

const tile = data.tileSize;
export const WOOD_GATE = { x: 1135, y: 1910 };
const point = (x: number, y: number) => ({
  x: Math.round(x * tile),
  y: Math.round(y * tile),
});
export const WHISPERWOOD = data.maps.map((map, index) => {
  const [columns, rows] = map.size;
  const middle = Math.floor(rows / 2);
  const event = point(index === 9 ? 59 : 12, middle + 2);
  const features: Feature[] = landmarks[map.landmark].map(
    ([kind, x, y, w, h]) => ({
      ...point(x, y),
      w: w * tile,
      h: h * tile,
      kind,
    }),
  );
  const open = (location: Point) => {
    for (const offset of [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6, -6]) {
      const y = location.y + offset * tile;
      if (!blocked(features, location.x, y)) return { ...location, y };
    }
    return location;
  };
  return {
    ...map,
    width: columns * tile,
    height: rows * tile,
    middle: middle * tile,
    features,
    west: point(2, middle),
    east: point(columns - 2, middle),
    post: point(6, middle - 1),
    chest: open(point(index === 5 ? 51 : columns / 2 + 7, middle + 5)),
    eventPoint: event,
    nodes: Array.from({ length: map.gather.length ? 8 : 0 }, (_, n) => ({
      ...open(point(7 + n * 3, middle + (n % 2 ? 5 : -5))),
      kind: map.gather[n % map.gather.length],
    })),
    spawns: [
      ...Array.from({ length: 8 }, (_, n) => ({
        ...open(point(9 + (n * (columns - 16)) / 8, middle + (n % 2 ? 3 : -2))),
        kind: map.monsters[n % map.monsters.length] as MonsterKind,
      })),
      ...(index === 0
        ? [{ ...open(point(17, middle - 1)), kind: "gloam-wolf" as const }]
        : []),
    ],
  };
});

function blocked(features: Feature[], x: number, y: number) {
  return features.some(
    ({ kind, x: left, y: top, w, h }) =>
      kind !== "bridge" &&
      kind !== "mushroom" &&
      x >= left &&
      y >= top &&
      x < left + w &&
      y < top + h,
  );
}

export function forestWalkable(zone: number, x: number, y: number) {
  const map = WHISPERWOOD[zone - 1];
  return (
    !!map &&
    x >= tile &&
    y >= tile &&
    x < map.width - tile &&
    y < map.height - tile &&
    !blocked(map.features, x, y)
  );
}
