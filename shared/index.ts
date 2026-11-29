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
  columns: 26,
  rows: 22,
  spawn: { x: 832, y: 768 },
  landmarks: [
    { name: "Lantern Plaza", x: 832, y: 650, kind: "lantern" },
    { name: "Campfire", x: 948, y: 736, kind: "campfire" },
    { name: "Forge Row", x: 1248, y: 672, kind: "forge" },
    { name: "Market Lane", x: 860, y: 1060, kind: "market" },
    { name: "Guild Row", x: 448, y: 726, kind: "guild" },
    { name: "Tailor & Wardrobe", x: 510, y: 419, kind: "tailor" },
    { name: "Farmstead", x: 1090, y: 370, kind: "farm" },
    { name: "Stables", x: 1150, y: 992, kind: "stable" },
    { name: "Watchtower & Gate", x: 832, y: 1230, kind: "gate" },
    { name: "Teleport Lantern Circle", x: 800, y: 390, kind: "circle" },
  ],
} as const;

export function walkable(x: number, y: number) {
  const centerX = (ART.tile * HEARTHHOLD.columns) / 2;
  const centerY = (ART.tile * HEARTHHOLD.rows) / 2;
  const within =
    ((x - centerX) / (centerX - 85)) ** 2 +
      ((y - centerY) / (centerY - 85)) ** 2 <
    1;
  return (
    within &&
    HEARTHHOLD.landmarks.every(
      (item) => Math.abs(item.x - x) > 30 || Math.abs(item.y - y) > 25,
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
    return { phase: "dawn", darkness: 0.68 * (1 - elapsed / 60) } as const;
  if (elapsed < PHASE_START.dusk) return { phase: "day", darkness: 0 } as const;
  if (elapsed < PHASE_START.night)
    return { phase: "dusk", darkness: (0.68 * (elapsed - 720)) / 60 } as const;
  return { phase: "night", darkness: 0.68 } as const;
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
    758,
    736,
    "The flame has watched over Hearthhold longer than any of us. Its warmth is yours while you stay.",
  ],
  [
    "brann",
    "Brann",
    1226,
    728,
    "A dull blade is an expensive mistake. Give me a moment to ready the forge.",
  ],
  [
    "ivo",
    "Ivo",
    1320,
    728,
    "I am sorting the weapon racks. The good blades will be ready soon.",
  ],
  [
    "maren",
    "Maren",
    1296,
    609,
    "Armor only works if it fits. The measuring bench will open soon.",
  ],
  [
    "pip",
    "Pip",
    780,
    1070,
    "I have oil, string and everything in between. Come back when my stall opens!",
  ],
  [
    "corvina",
    "Lady Corvina",
    926,
    1100,
    "A small flourish can make even the darkest evening memorable.",
  ],
  [
    "otto",
    "Banker Otto",
    970,
    1030,
    "The vault has a place for every item. We are counting the last of the shelves.",
  ],
  [
    "hale",
    "Guild Registrar Hale",
    415,
    787,
    "Please make sure the name of your guild fits on the form. The forms are nearly ready.",
  ],
  [
    "seraphine",
    "Job Master Seraphine",
    518,
    686,
    "A path is chosen in deeds as much as in words.",
  ],
  [
    "mimi",
    "Mimi",
    570,
    460,
    "You have a good eye for color. I'll have the dye table ready soon.",
  ],
  ["fern", "Granny Fern", 1055, 420, "Seeds need time, dear. So do people."],
  [
    "rook",
    "Old Rook",
    1160,
    420,
    "The biggest fish I ever caught was this long. A little longer, perhaps.",
  ],
  [
    "basil",
    "Chef Basil",
    1005,
    493,
    "Something warm and a little spice will put you right.",
  ],
  [
    "wren",
    "Wren",
    1210,
    1031,
    "Walk softly by the stables. Some of the birds are shy.",
  ],
  [
    "garrick",
    "Captain Garrick",
    740,
    1200,
    "Keep your boots inside the palisade for now. We'll practice drills soon.",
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
