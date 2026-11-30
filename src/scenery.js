export function seededRandom(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

// Short bends near the portals widen into longer meanders out in the woods.
export function woodlandTrailY(map, x) {
  const endBlend = Math.max(
    0,
    Math.min(1, (x - map.west.x) / 440, (map.east.x - x) / 550),
  );
  const bridgeBlend =
    map.landmark === "creek"
      ? Math.max(0, Math.min(1, (Math.abs(x - 44.5 * 64) - 245) / 330))
      : 1;
  return (
    map.middle +
    endBlend *
      bridgeBlend *
      (95 * Math.sin(x / 390 + map.height / 900) + 39 * Math.sin(x / 167))
  );
}

export function traceWoodlandTrail(
  ctx,
  map,
  x,
  y,
  start = map.west.x,
  end = map.east.x,
) {
  ctx.beginPath();
  ctx.moveTo(x(start), y(woodlandTrailY(map, start)));
  for (let px = start + 48; px < end; px += 48)
    ctx.lineTo(x(px), y(woodlandTrailY(map, px)));
  ctx.lineTo(x(end), y(woodlandTrailY(map, end)));
  ctx.stroke();
}

const props = [
  ["tree", 0.66, 1.04],
  ["tree", 0.57, 0.83],
  ["mushroom", 0.36, 0.64],
  ["log", 0.34, 0.65],
  ["rock", 0.22, 0.45],
  ["hedge", 0.28, 0.5],
];

export function scatterGroves(scene, groves, seed, allowed) {
  const roll = seededRandom(seed);
  const planted = [];
  for (const [cx, cy, radius, count] of groves) {
    let placed = 0;
    for (let attempt = 0; placed < count && attempt < count * 7; attempt++) {
      const angle = roll() * Math.PI * 2;
      const reach = radius * Math.sqrt(roll());
      const x = Math.round(cx + Math.cos(angle) * reach);
      const y = Math.round(cy + Math.sin(angle) * reach * 0.78);
      const [kind, min, max] = props[Math.floor(roll() * props.length)];
      const scale = min + roll() * (max - min);
      const separation = kind === "tree" ? 87 : 48;
      if (
        !allowed(x, y, kind) ||
        planted.some((prop) => Math.hypot(prop.x - x, prop.y - y) < separation)
      )
        continue;
      const prop = scene.add
        .image(x, y, `wood:${kind}`)
        .setOrigin(0.5, 1)
        .setScale(scale)
        .setFlipX(roll() > 0.5)
        .setDepth(y);
      planted.push(prop);
      placed++;
    }
  }
  return planted;
}
