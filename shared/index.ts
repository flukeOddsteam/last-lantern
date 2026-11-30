export const ART = {
  frame: 256,
  tile: 64,
  zoom: 1,
  footBaseline: 232,
} as const;
export const RACES = ["Human", "Dracari"] as const;
export const CLASSES = ["Lanternguard", "Emberweaver"] as const;
export const PALETTE_SLOTS = ["hair", "skin", "eyes", "outfit"] as const;

export const HEARTHHOLD = {
  lanternLevel: 3,
  columns: 40,
  rows: 34,
  spawn: { x: 832, y: 768 },
  landmarks: [
    { name: "Lantern Plaza", x: 832, y: 650, kind: "lantern" },
    { name: "Campfire", x: 1040, y: 780, kind: "campfire" },
    { name: "Forge Row", x: 1450, y: 930, kind: "forge" },
    { name: "Market Lane", x: 930, y: 1330, kind: "market" },
    { name: "Guild Row", x: 400, y: 930, kind: "guild" },
    { name: "Tailor & Wardrobe", x: 560, y: 425, kind: "tailor" },
    { name: "Farmstead", x: 1470, y: 435, kind: "farm" },
    { name: "Stables", x: 1930, y: 1325, kind: "stable" },
    { name: "Watchtower & Gate", x: 980, y: 1920, kind: "gate" },
    { name: "Teleport Lantern Circle", x: 994, y: 355, kind: "circle" },
  ],
} as const;

export const HEARTHHOLD_TORCHES = [
  { x: 560, y: 780 },
  { x: 1200, y: 790 },
  { x: 960, y: 1110 },
  { x: 690, y: 1290 },
  { x: 1670, y: 1370 },
  { x: 1080, y: 1770 },
] as const;

export const HEARTHHOLD_BUILDING_HEIGHT = 252;

export function isBuilding(kind: string) {
  return kind !== "lantern" && kind !== "campfire" && kind !== "circle";
}

export function walkable(x: number, y: number) {
  const centerX = (ART.tile * HEARTHHOLD.columns) / 2;
  const centerY = (ART.tile * HEARTHHOLD.rows) / 2;
  const within =
    ((x - centerX) / (centerX - 85)) ** 2 +
      ((y - centerY) / (centerY - 85)) ** 2 <
    1;
  return (
    within &&
    HEARTHHOLD.landmarks.every((item) =>
      isBuilding(item.kind)
        ? Math.abs(item.x - x) > 106 || y < item.y - 126 || y > item.y + 13
        : Math.abs(item.x - x) > 30 || Math.abs(item.y - y) > 25,
    )
  );
}

export const CYCLE_SECONDS = 1200;
export type LightPhase = "dawn" | "day" | "dusk" | "night";
export const PHASE_START: Record<LightPhase, number> = {
  dawn: 0,
  day: 60,
  dusk: 720,
  night: 780,
};

export function daylight(second: number) {
  const elapsed = ((second % CYCLE_SECONDS) + CYCLE_SECONDS) % CYCLE_SECONDS;
  if (elapsed < PHASE_START.day)
    return { phase: "dawn", darkness: 0.94 * (1 - elapsed / 60) } as const;
  if (elapsed < PHASE_START.dusk) return { phase: "day", darkness: 0 } as const;
  if (elapsed < PHASE_START.night)
    return { phase: "dusk", darkness: (0.94 * (elapsed - 720)) / 60 } as const;
  return { phase: "night", darkness: 0.94 } as const;
}

export const ARTWORK = {
  Human: {
    Lanternguard: "human-lanternguard",
    Emberweaver: "human-emberweaver",
  },
  Dracari: {
    Lanternguard: "dracari-lanternguard",
    Emberweaver: "dracari-emberweaver",
  },
} as const;

export const TOWNSFOLK = [
  [
    "solenne",
    "Elder Solenne",
    708,
    782,
    "The flame has watched over Hearthhold longer than any of us. Its warmth is yours while you stay.",
  ],
  [
    "brann",
    "Brann",
    1290,
    1130,
    "A dull blade is an expensive mistake. Give me a moment to ready the forge.",
  ],
  [
    "ivo",
    "Ivo",
    1450,
    1130,
    "I am sorting the weapon racks. The good blades will be ready soon.",
  ],
  [
    "maren",
    "Maren",
    1620,
    1130,
    "Armor only works if it fits. The measuring bench will open soon.",
  ],
  [
    "pip",
    "Pip",
    750,
    1515,
    "I have oil, string and everything in between. Come back when my stall opens!",
  ],
  [
    "corvina",
    "Lady Corvina",
    930,
    1515,
    "A small flourish can make even the darkest evening memorable.",
  ],
  [
    "otto",
    "Banker Otto",
    1110,
    1515,
    "The vault has a place for every item. We are counting the last of the shelves.",
  ],
  [
    "hale",
    "Guild Registrar Hale",
    280,
    1120,
    "Please make sure the name of your guild fits on the form. The forms are nearly ready.",
  ],
  [
    "seraphine",
    "Job Master Seraphine",
    480,
    1120,
    "A path is chosen in deeds as much as in words.",
  ],
  [
    "mimi",
    "Mimi",
    525,
    615,
    "You have a good eye for color. I'll have the dye table ready soon.",
  ],
  ["fern", "Granny Fern", 1290, 630, "Seeds need time, dear. So do people."],
  [
    "rook",
    "Old Rook",
    1470,
    630,
    "The biggest fish I ever caught was this long. A little longer, perhaps.",
  ],
  [
    "basil",
    "Chef Basil",
    1650,
    630,
    "Something warm and a little spice will put you right.",
  ],
  [
    "wren",
    "Wren",
    1940,
    1530,
    "Walk softly by the stables. Some of the birds are shy.",
  ],
  [
    "garrick",
    "Captain Garrick",
    1200,
    965,
    "Come to the practice yard. I’ll show you how to keep your footing.",
  ],
] as const;

export function characterArtwork(
  race: keyof typeof ARTWORK,
  job: keyof (typeof ARTWORK)["Human"],
  body: string,
) {
  const art = ARTWORK[race][job];
  return body === "B" ? `${art}-b` : art;
}

export const HAIRSTYLES = [
  "Natural",
  "High tail",
  "Side braid",
  "Knot bun",
  "Long curl",
  "Twin tufts",
] as const;
export {
  BALANCE,
  SKILLS,
  TRAINING,
  FACING_VECTOR,
  combatStats,
  damage,
  insideTelegraph,
  telegraphRadii,
} from "./combat.js";
export type { Job, CombatFacing } from "./combat.js";

export * from "./whisperwood.js";
export * from "./progression.js";
export * from "./chapter.js";
