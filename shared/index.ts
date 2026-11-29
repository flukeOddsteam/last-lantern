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
