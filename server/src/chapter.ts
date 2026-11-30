import {
  CHAPTER,
  dailyFor,
  type Chapter,
  type Stage,
} from "@last-lantern/shared";

type Action =
  | {
      kind:
        | "opening"
        | "skip"
        | "garrick"
        | "solenne"
        | "collect"
        | "light"
        | "donate"
        | "trail";
    }
  | { kind: "practice"; mark: number }
  | { kind: "daily-accept" | "daily-claim" | "kill"; day: number };

export const REQUIRED_PRACTICE = 0b1111;

export function chapterStep(
  chapter: Chapter,
  action: Action,
  carriedOil: number,
) {
  const result = { xp: 0, gold: 0, oil: 0, donation: 0 };
  function advance(stage: Stage, xp = 0, oil = 0) {
    chapter.stage = stage;
    result.xp = xp;
    result.oil = oil;
    return result;
  }
  switch (action.kind) {
    case "opening":
      if (chapter.stage === "opening") return advance("wake");
      break;
    case "skip":
      if (
        chapter.repeat &&
        ["opening", "wake", "training"].includes(chapter.stage)
      )
        return advance("solenne", CHAPTER.trainingXp);
      break;
    case "garrick":
      if (chapter.stage === "wake") return advance("training");
      if (
        chapter.stage === "training" &&
        chapter.practice === REQUIRED_PRACTICE
      )
        return advance("solenne", CHAPTER.trainingXp);
      break;
    case "solenne":
      if (chapter.stage === "solenne") return advance("oil");
      break;
    case "practice":
      if (chapter.stage === "training" && !(chapter.practice & action.mark)) {
        chapter.practice |= action.mark;
        return result;
      }
      break;
    case "collect":
      if (chapter.stage === "oil")
        return advance("light", CHAPTER.suppliesXp, CHAPTER.oilRequired);
      break;
    case "light":
      if (chapter.stage === "light")
        return advance(
          "donate",
          CHAPTER.lightingXp,
          Math.max(0, CHAPTER.oilRequired - carriedOil),
        );
      break;
    case "donate":
      if (carriedOil < CHAPTER.oilRequired) break;
      result.donation = CHAPTER.oilRequired;
      result.oil = -result.donation;
      if (chapter.stage === "donate")
        return advance("trail", CHAPTER.donationXp, result.oil);
      return result;
    case "trail":
      if (chapter.stage === "trail") return advance("complete");
      break;
    case "daily-accept":
      if (chapter.daily?.day === action.day) break;
      chapter.daily = { day: action.day, kills: 0, claimed: false };
      return result;
    case "kill":
    case "daily-claim": {
      const progress = chapter.daily;
      if (!progress || progress.day !== action.day || progress.claimed) break;
      const daily = dailyFor(action.day);
      if (action.kind === "kill" && progress.kills < daily.count) {
        progress.kills++;
        return result;
      }
      if (action.kind === "daily-claim" && progress.kills === daily.count) {
        progress.claimed = true;
        result.xp = daily.xp;
        result.gold = daily.gold;
        return result;
      }
      break;
    }
  }
}

export type ChapterAction = Action;
