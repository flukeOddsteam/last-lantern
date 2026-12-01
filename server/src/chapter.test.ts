import { expect, test } from "vitest";
import {
  CHAPTER,
  dailyFor,
  gainXp,
  initialChapter,
  lanternTier,
} from "@last-lantern/shared";
import { chapterStep } from "./chapter.js";

test("Chapter One gates rewards on completed objectives and reaches level five", () => {
  const story = initialChapter();
  let player = { level: 1, experience: 0 };
  expect(chapterStep(story, { kind: "skip" }, 0)).toBeUndefined();
  expect(chapterStep(story, { kind: "solenne" }, 0)).toBeUndefined();
  chapterStep(story, { kind: "opening" }, 0);
  chapterStep(story, { kind: "garrick" }, 0);
  for (const mark of [4, 2, 1, 4, 8])
    chapterStep(story, { kind: "practice", mark }, 0);
  expect(story.practice).toBe(15);
  const drill = chapterStep(story, { kind: "garrick" }, 0)!;
  player = gainXp(player.level, player.experience, drill.xp);
  chapterStep(story, { kind: "solenne" }, 0);
  const supply = chapterStep(story, { kind: "collect" }, 0)!;
  expect(supply.oil).toBe(5);
  player = gainXp(player.level, player.experience, supply.xp);
  expect(chapterStep(story, { kind: "collect" }, 0)).toBeUndefined();
  const light = chapterStep(story, { kind: "light" }, 0)!;
  expect(light.oil).toBe(5);
  player = gainXp(player.level, player.experience, light.xp);
  expect(chapterStep(story, { kind: "donate" }, 4)).toBeUndefined();
  const turnIn = chapterStep(story, { kind: "donate" }, 5)!;
  expect(turnIn).toMatchObject({ donation: 5, oil: -5 });
  player = gainXp(player.level, player.experience, turnIn.xp);
  expect(player).toEqual({ level: 5, experience: 0 });
  expect(chapterStep(story, { kind: "donate" }, 5)?.xp).toBe(0);
  chapterStep(story, { kind: "trail" }, 0);
  expect(story.stage).toBe("complete");
});

test("the daily board accepts and pays once per UTC day", () => {
  const story = initialChapter();
  const day = 20_001;
  chapterStep(story, { kind: "daily-accept", day }, 0);
  expect(chapterStep(story, { kind: "daily-claim", day }, 0)).toBeUndefined();
  for (let i = 0; i < dailyFor(day).count; i++)
    chapterStep(story, { kind: "kill", day }, 0);
  expect(chapterStep(story, { kind: "daily-claim", day }, 0)).toMatchObject({
    xp: dailyFor(day).xp,
    gold: dailyFor(day).gold,
  });
  expect(chapterStep(story, { kind: "daily-claim", day }, 0)).toBeUndefined();
  expect(chapterStep(story, { kind: "daily-accept", day }, 0)).toBeUndefined();
  chapterStep(story, { kind: "daily-accept", day: day + 1 }, 0);
  expect(story.daily).toEqual({ day: day + 1, kills: 0, claimed: false });
});

test("repeat characters can skip drills once and donations raise the shared tier", () => {
  const story = initialChapter(true);
  expect(chapterStep(story, { kind: "skip" }, 0)?.xp).toBe(CHAPTER.trainingXp);
  expect(chapterStep(story, { kind: "skip" }, 0)).toBeUndefined();
  expect(lanternTier(20_005, 3)).toEqual({
    level: 4,
    current: 5,
    needed: 25_000,
  });
});
