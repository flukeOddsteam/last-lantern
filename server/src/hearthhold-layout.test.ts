import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import {
  HEARTHHOLD,
  HEARTHHOLD_BUILDING_HEIGHT,
  TOWNSFOLK,
  isBuilding,
  walkable,
} from "@last-lantern/shared";

function spriteBounds(id: string, x: number, y: number, height?: number) {
  const png = readFileSync(
    new URL(`../../public/art/hearthhold/${id}.png`, import.meta.url),
  );
  const artHeight = png.readUInt32BE(20);
  const displayHeight = height ?? artHeight;
  const width = Math.round((png.readUInt32BE(16) * displayHeight) / artHeight);
  return {
    left: x - width / 2,
    right: x + width / 2,
    top: y - displayHeight,
    bottom: y,
  };
}
type Bounds = ReturnType<typeof spriteBounds>;
const intersects = (a: Bounds, b: Bounds) =>
  a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

test("townsfolk stand inside the walkable town with room for their full sprites", () => {
  const buildings = HEARTHHOLD.landmarks
    .filter(({ kind }) => isBuilding(kind))
    .map(({ kind, x, y }) => ({
      kind,
      bounds: spriteBounds(kind, x, y, HEARTHHOLD_BUILDING_HEIGHT),
    }));
  for (const [i, [id, , , y]] of TOWNSFOLK.entries()) {
    const x = TOWNSFOLK[i][2];
    expect(walkable(x, y), id).toBe(true);
    const sprite = spriteBounds(id, x, y);
    for (const building of buildings) {
      expect(
        intersects(sprite, building.bounds),
        `${id} against ${building.kind}`,
      ).toBe(false);
    }
    for (const [other, , ax, ay] of TOWNSFOLK.slice(i + 1)) {
      expect(
        intersects(sprite, spriteBounds(other, ax, ay)),
        `${id} against ${other}`,
      ).toBe(false);
    }
  }
});
