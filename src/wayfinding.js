import { ART, TRAINING, forestWalkable, walkable } from "@last-lantern/shared";

const step = ART.tile / 2;

export function routeTo(start, goal) {
  const open = start.zone
    ? (x, y) => forestWalkable(start.zone, x, y)
    : (x, y) =>
        walkable(x, y) &&
        Math.hypot(x - TRAINING.x, y - TRAINING.y) > TRAINING.radius + 16;
  const at = (value) => Math.round(value / step) * step;
  const initial = { x: at(start.x), y: at(start.y) };
  const end = { x: at(goal.x), y: at(goal.y) };
  const key = ({ x, y }) => `${x},${y}`;
  const distance = ({ x, y }) =>
    (Math.abs(x - end.x) + Math.abs(y - end.y)) / step;
  const frontier = [{ ...initial, cost: 0 }];
  const visited = new Set([key(initial)]);
  while (frontier.length) {
    frontier.sort((a, b) => b.cost + distance(b) - (a.cost + distance(a)));
    const current = frontier.pop();
    const reached = goal.radius
      ? Math.hypot(current.x - goal.x, current.y - goal.y) <= goal.radius - 8
      : distance(current) <= 1;
    if (reached) {
      const path = [];
      for (let node = current; node.previous; node = node.previous)
        path.push({ x: node.x, y: node.y });
      return path.reverse();
    }
    for (const [dx, dy] of [
      [0, step],
      [0, -step],
      [step, 0],
      [-step, 0],
    ]) {
      const x = current.x + dx;
      const y = current.y + dy;
      if (
        !open(x, y) ||
        (open(current.x, current.y) &&
          !open(current.x + dx / 2, current.y + dy / 2))
      )
        continue;
      const next = { x, y, cost: current.cost + 1, previous: current };
      const id = key(next);
      if (visited.has(id)) continue;
      visited.add(id);
      frontier.push(next);
    }
  }
  return [];
}
