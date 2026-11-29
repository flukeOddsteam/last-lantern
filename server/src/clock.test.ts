import { expect, test } from "vitest";
import { daylight } from "@last-lantern/shared";
import { WorldClock } from "./clock.js";

test("the world clock follows the 20-minute cycle and snaps when a moderator overrides it", () => {
  const clock = new WorldClock();
  expect(
    [0, 60, 720, 780, 1200].map(
      (time) => daylight(clock.read(time * 1000)).phase,
    ),
  ).toEqual(["dawn", "day", "dusk", "night", "dawn"]);
  expect(daylight(750).darkness).toBeCloseTo(0.34);
  clock.set("night", 6000);
  expect(daylight(clock.read(6000)).phase).toBe("night");
  expect(daylight(clock.read(426_000)).phase).toBe("dawn");
});
