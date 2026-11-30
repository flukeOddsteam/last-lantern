const tile = 128;
const chunk = 512;
const grass = [
  ["#254338", "#365443", "#42604a", "#537353"],
  ["#284438", "#385740", "#466449", "#657b4e"],
  ["#27463c", "#33564a", "#406858", "#527767"],
  ["#2c493a", "#3b5943", "#48674b", "#5c7950"],
];
const dirt = [
  ["#62523f", "#715d46", "#79644a", "#897451"],
  ["#65563f", "#705e44", "#7e6b4e", "#8c7857"],
  ["#5d503f", "#695843", "#786149", "#8b7357"],
];

function random(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function makeVariant(palette, isGrass, seed) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = tile;
  const ctx = canvas.getContext("2d");
  const roll = random(seed);
  ctx.fillStyle = isGrass ? "#2c483b" : "#695842";
  ctx.fillRect(0, 0, tile, tile);
  // Vary the direction, density and color of the marks as well as their position.
  for (let i = 0; i < 630; i++) {
    const x = Math.floor(roll() * tile);
    const y = Math.floor(roll() * tile);
    ctx.fillStyle = palette[Math.floor(roll() * palette.length)];
    ctx.globalAlpha = 0.25 + roll() * 0.45;
    ctx.fillRect(x, y, 2 + Math.floor(roll() * 10), 1 + Math.floor(roll() * 3));
  }
  if (isGrass)
    for (let i = 0; i < 42; i++) {
      const x = Math.floor(roll() * tile);
      const y = Math.floor(roll() * tile);
      ctx.fillStyle = palette[2 + (i % 2)];
      ctx.fillRect(x, y, 2, 4);
      ctx.fillRect(x - 2, y + 1, 2, 2);
      ctx.fillRect(x + 2, y - 2, 1, 3);
    }
  return canvas;
}

function decal(ctx, kind, x, y, roll) {
  if (kind === "flower") {
    const petals = roll() > 0.5 ? "#d3b680" : "#a699c0";
    for (let i = 0; i < 3; i++) {
      const dx = i * 5 - 5;
      const dy = (i % 2) * 4;
      ctx.fillStyle = "#72925c";
      ctx.fillRect(x + dx, y + dy, 1, 7);
      ctx.fillRect(x + dx - 2, y + dy + 4, 3, 1);
      ctx.fillStyle = petals;
      ctx.fillRect(x + dx - 1, y + dy - 1, 3, 3);
      ctx.fillStyle = "#f0d89b";
      ctx.fillRect(x + dx, y + dy, 1, 1);
    }
  } else if (kind === "pebble") {
    for (let i = 0; i < 3; i++) {
      const px = x + i * 5;
      const py = y + (i % 2) * 3;
      ctx.fillStyle = "#463f35";
      ctx.fillRect(px, py, 5, 3);
      ctx.fillStyle = "#94816a";
      ctx.fillRect(px + 1, py - 1, 3, 2);
    }
  } else {
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(x - 15, y + 6);
    ctx.lineTo(x - 5, y + 4);
    ctx.lineTo(x + 2, y - 2);
    ctx.lineTo(x + 13, y - 6);
    ctx.lineTo(x + 23, y - 6);
    ctx.moveTo(x + 2, y - 2);
    ctx.lineTo(x + 10, y + 3);
    ctx.lineTo(x + 19, y + 4);
    ctx.strokeStyle = "#342f27";
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.strokeStyle = "#7e6247";
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

export function woodlandGround(scene, map, zone) {
  const grassTiles = grass.map((palette, i) =>
    makeVariant(palette, true, 13 + i * 97),
  );
  const dirtTiles = dirt.map((palette, i) =>
    makeVariant(palette, false, 53 + i * 31),
  );
  const active = new Map();
  let lastBounds;
  const pathY = (x) => map.middle + (zone === 3 ? 0 : 23 * Math.sin(x / 130));
  const verge = (x) =>
    47 + 9 * Math.sin(x / 67) + 5 * Math.sin(x / 21) + 3 * Math.sin(x / 7);
  const arena = map.eventPoint;
  const make = (key, col, row) => {
    const left = col * chunk;
    const top = row * chunk;
    const texture = scene.textures.createCanvas(key, chunk, chunk);
    const ctx = texture.getContext();
    const roll = random((zone * 3989 + col * 104729 + row * 65537) >>> 0);
    const stamp = (tiles) => {
      for (let y = 0; y < chunk; y += tile)
        for (let x = 0; x < chunk; x += tile)
          ctx.drawImage(tiles[Math.floor(roll() * tiles.length)], x, y);
    };
    stamp(grassTiles);
    ctx.save();
    ctx.beginPath();
    for (let x = 0; x < chunk; x += 2) {
      const mid = pathY(left + x) - top;
      const width = verge(left + x);
      ctx.rect(x, Math.round(mid - width), 2, Math.round(width * 2));
    }
    if (zone === 10) {
      ctx.moveTo(arena.x - left + 380, arena.y - top - 18);
      ctx.ellipse(
        arena.x - left,
        arena.y - top - 18,
        380,
        215,
        0,
        0,
        Math.PI * 2,
      );
    }
    ctx.clip();
    stamp(dirtTiles);
    ctx.restore();
    if (zone === 10) {
      ctx.strokeStyle = "#8e8570";
      ctx.lineWidth = 5;
      ctx.setLineDash([17, 7, 7, 5]);
      ctx.beginPath();
      ctx.ellipse(
        arena.x - left,
        arena.y - top - 18,
        391,
        227,
        0,
        0,
        Math.PI * 2,
      );
      ctx.stroke();
    }
    for (let i = 0; i < 65; i++) {
      const x = Math.floor(roll() * (chunk - 36)) + 18;
      const y = Math.floor(roll() * (chunk - 36)) + 18;
      const distance = Math.abs(top + y - pathY(left + x));
      const insideRing =
        zone === 10 &&
        Math.hypot((left + x - arena.x) / 380, (top + y - arena.y + 18) / 215) <
          1;
      const kind = roll();
      if (insideRing || distance < verge(left + x) + 3) {
        if (kind < 0.65) decal(ctx, "pebble", x, y, roll);
      } else if (kind < 0.65) {
        decal(
          ctx,
          kind < 0.34 ? "flower" : kind < 0.46 ? "root" : "pebble",
          x,
          y,
          roll,
        );
      }
    }
    texture.refresh();
    return scene.add.image(left, top, key).setOrigin(0).setDepth(-100);
  };
  const remove = (key, image) => {
    image.destroy();
    scene.textures.remove(key);
    active.delete(key);
  };
  return {
    update(camera) {
      const left = Math.max(0, Math.floor(camera.scrollX / chunk));
      const top = Math.max(0, Math.floor(camera.scrollY / chunk));
      const right = Math.min(
        Math.ceil(map.width / chunk) - 1,
        Math.floor((camera.scrollX + camera.width) / chunk),
      );
      const bottom = Math.min(
        Math.ceil(map.height / chunk) - 1,
        Math.floor((camera.scrollY + camera.height) / chunk),
      );
      const bounds = `${left}:${top}:${right}:${bottom}`;
      if (bounds === lastBounds) return;
      lastBounds = bounds;
      const visible = new Set();
      for (let row = top; row <= bottom; row++)
        for (let col = left; col <= right; col++) {
          const key = `woodland:${zone}:${col}:${row}`;
          visible.add(key);
          if (!active.has(key)) active.set(key, make(key, col, row));
        }
      for (const [key, image] of active)
        if (!visible.has(key)) remove(key, image);
    },
    destroy() {
      for (const [key, image] of active) remove(key, image);
    },
  };
}
