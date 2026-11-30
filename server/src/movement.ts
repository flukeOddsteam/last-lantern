import { walkable } from "@last-lantern/shared";

export type Direction = "down" | "up" | "right" | "left";

export function positionStep(
  x: number,
  y: number,
  dx: number,
  dy: number,
  seconds: number,
  canWalk = walkable,
) {
  const length = Math.max(1, Math.hypot(dx, dy));
  const distance = 220 * Math.min(seconds, 0.05);
  const nextX = x + (dx / length) * distance;
  const nextY = y + (dy / length) * distance;
  if (canWalk(nextX, y)) x = nextX;
  if (canWalk(x, nextY)) y = nextY;
  return { x, y };
}

export function directionFor(dx: number, dy: number): Direction {
  if (Math.abs(dx) > Math.abs(dy)) return dx < 0 ? "left" : "right";
  return dy < 0 ? "up" : "down";
}
