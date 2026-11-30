import {
  CHAPTER,
  HEARTHHOLD,
  WHISPERWOOD,
  gainXp,
  killXp,
  xpNeeded,
} from "../shared/index.js";

const rule = CHAPTER.pacing;
let seconds = CHAPTER.openingSeconds;
let state = { level: 1, experience: 0 };
const rows = [{ level: 1, elapsed: "0:00", source: "Creation" }];
const elapsed = (time: number) =>
  `${Math.floor(time / 60)}:${String(Math.round(time % 60)).padStart(2, "0")}`;
for (const [xp, duration, source] of [
  [CHAPTER.trainingXp, rule.trainingSeconds, "Garrick drills"],
  [CHAPTER.suppliesXp, rule.supplySeconds, "Whisperwood supply cache"],
  [CHAPTER.lightingXp, rule.lightingSeconds, "Light the lantern post"],
  [CHAPTER.donationXp, rule.donationSeconds, "Donate in Lantern Plaza"],
] as const) {
  seconds += duration;
  state = gainXp(state.level, state.experience, xp);
  rows.push({ level: state.level, elapsed: elapsed(seconds), source });
}
if (state.level !== 5 || seconds < 480 || seconds > 660)
  throw new Error("Chapter rewards should reach level 5 around ten minutes.");
while (xpNeeded(state.level)) {
  const before = state.level;
  const map = WHISPERWOOD.findLast((field) => field.levels[0] <= before)!;
  const normal = map.levels.map((level) =>
    killXp(before, level, false, HEARTHHOLD.lanternLevel),
  );
  const night = map.levels.map((level) =>
    killXp(before, level, true, HEARTHHOLD.lanternLevel),
  );
  const average = (values: number[]) =>
    values.reduce((sum, value) => sum + value, 0) / values.length;
  const xpPerKill =
    average(normal) * (1 - rule.nightFraction) +
    average(night) * rule.nightFraction;
  const kills = Math.ceil((xpNeeded(before) - state.experience) / xpPerKill);
  seconds += Math.ceil((kills / rule.killsPerMinute) * 60);
  state = gainXp(before, state.experience, Math.round(kills * xpPerKill));
  rows.push({
    level: state.level,
    elapsed: elapsed(seconds),
    source: `${map.id}, ${kills} kills`,
  });
}
console.table(rows);
