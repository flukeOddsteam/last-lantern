import { expect, test } from "vitest";
import { HEARTHHOLD, walkable } from "@last-lantern/shared";
import { directionFor, positionStep } from "./movement.js";

test("position step caps speed, including diagonal input and delayed ticks", () => {
  const { x, y } = HEARTHHOLD.spawn;
  const step = positionStep(x, y, 1, 1, 5);
  expect(Math.hypot(step.x - x, step.y - y)).toBeCloseTo(11);
  expect(directionFor(-1, 0)).toBe("left");
});
test("movement stops at a landmark or the palisade boundary", () => {
  const plaza = HEARTHHOLD.landmarks[0];
  expect(walkable(plaza.x, plaza.y)).toBe(false);
  expect(positionStep(plaza.x, plaza.y + 30, 0, -1, 0.05)).toEqual({
    x: plaza.x,
    y: plaza.y + 30,
  });
  const x = 88;
  const y = 1088;
  expect(walkable(x, y)).toBe(true);
  expect(positionStep(x, y, -1, 0, 0.05)).toEqual({ x, y });
});
