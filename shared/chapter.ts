import data from "./data/chapter-one.json" with { type: "json" };

export const CHAPTER = data;
export const CHAPTER_ID = "chapter-one";
export const QUEST_STAGES = [
  "opening",
  "wake",
  "training",
  "solenne",
  "oil",
  "light",
  "donate",
  "trail",
  "complete",
] as const;
export type Stage = (typeof QUEST_STAGES)[number];
export type Chapter = {
  stage: Stage;
  practice: number;
  repeat: boolean;
  daily?: { day: number; kills: number; claimed: boolean };
};
export const initialChapter = (repeat = false): Chapter => ({
  stage: "opening",
  practice: 0,
  repeat,
});

export function dailyDate(now = Date.now()) {
  return Math.floor(now / 86_400_000);
}
export function dailyFor(day: number) {
  return CHAPTER.daily[day % CHAPTER.daily.length];
}

export function lanternTier(total: number, base: number) {
  let level = base;
  while (
    level < CHAPTER.maxLanternLevel &&
    total >= CHAPTER.fundBase * (level + 1)
  ) {
    total -= CHAPTER.fundBase * (level + 1);
    level++;
  }
  return { level, current: total, needed: CHAPTER.fundBase * (level + 1) };
}
