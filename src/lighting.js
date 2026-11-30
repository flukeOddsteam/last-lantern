import {
  ART,
  daylight,
  HEARTHHOLD,
  HEARTHHOLD_TORCHES,
} from "@last-lantern/shared";

const lantern = HEARTHHOLD.landmarks.find((item) => item.kind === "lantern");
const campfire = HEARTHHOLD.landmarks.find((item) => item.kind === "campfire");

export function lightingLayer(parent) {
  const canvas = document.createElement("canvas");
  canvas.className = "light-layer";
  canvas.setAttribute("aria-hidden", "true");
  parent.append(canvas);
  const ctx = canvas.getContext("2d");
  const disk = (x, y, r, color, power = 1) => {
    if (x + r < 0 || y + r < 0 || x - r > canvas.width || y - r > canvas.height)
      return;
    const radial = ctx.createRadialGradient(x, y, 0, x, y, r);
    radial.addColorStop(0, color);
    radial.addColorStop(0.24, color);
    radial.addColorStop(1, "transparent");
    ctx.globalAlpha = power;
    ctx.fillStyle = radial;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  };
  return {
    draw(
      camera,
      second,
      player,
      quality,
      emissives = [],
      flicker = 0,
      forest,
      creatures = [],
      braziers = [],
      arena,
    ) {
      if (canvas.width !== camera.width || canvas.height !== camera.height) {
        canvas.width = camera.width;
        canvas.height = camera.height;
      }
      const { phase, darkness } = daylight(second);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const x = (world) => Math.round(world - camera.scrollX);
      const y = (world) => Math.round(world - camera.scrollY);
      const pools = forest
        ? [...forest, ...braziers]
        : [
            [lantern.x, lantern.y - 85, ART.tile * 4, 0.98],
            [campfire.x, campfire.y - 22, 110, 0.93],
            ...HEARTHHOLD_TORCHES.map(({ x, y }) => [x, y - 69, 95, 0.83]),
          ];
      if (arena) pools.push([arena.x, arena.y - 230, 300, 0.76]);
      if (player) pools.push([player.x, player.y - 43, ART.tile * 4, 0.96]);
      if (darkness) {
        ctx.globalCompositeOperation = "source-over";
        ctx.globalAlpha = 1;
        ctx.fillStyle = `rgba(4, 4, 16, ${darkness})`;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.globalCompositeOperation = "destination-out";
        for (const [px, py, r, power] of pools)
          disk(x(px), y(py), r, "white", power);
        ctx.globalCompositeOperation = "source-over";
        if (quality !== "low")
          for (const [px, py, r] of pools)
            disk(
              x(px),
              y(py),
              Math.round(r * 0.64),
              "#f5a047",
              darkness * 0.13,
            );
      }
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;
      ctx.imageSmoothingEnabled = false;
      for (const {
        atlas,
        rect,
        x: px,
        y: py,
        scale,
        flip,
        glow,
      } of emissives) {
        if (!darkness && glow === undefined) continue;
        ctx.save();
        ctx.translate(x(px) + (flip ? rect[3] * scale : 0), y(py));
        if (flip) ctx.scale(-1, 1);
        if (glow !== undefined) {
          ctx.shadowColor = "#ffb03e";
          ctx.shadowBlur = 12;
          ctx.globalAlpha = glow;
        }
        ctx.drawImage(
          atlas,
          ...rect.slice(1, 5),
          0,
          0,
          rect[3] * scale,
          rect[4] * scale,
        );
        ctx.restore();
      }
      if (forest) {
        for (const [px, py] of forest) {
          disk(x(px), y(py), 16, "#ffbe63", darkness * 0.85);
        }
        for (const [px, py] of creatures)
          disk(x(px), y(py), 13, "#cd82f7", darkness * 0.6);
      }
      for (const torch of forest ? [] : HEARTHHOLD_TORCHES) {
        const px = x(torch.x),
          py = y(torch.y - 68);
        ctx.fillStyle = "#e67129";
        ctx.fillRect(px - 4, py - 5 - flicker, 8, 9 + flicker);
        ctx.fillStyle = "#ffcf75";
        ctx.fillRect(px - 2, py - 4, 4, 6);
        ctx.fillStyle = "#fff0be";
        ctx.fillRect(px - 1, py - 2, 2, 3);
      }
      for (const [px, py] of braziers) {
        const bx = x(px),
          by = y(py);
        disk(bx, by, 44, "#ffc65a", 0.28 + darkness * 0.27);
        ctx.globalAlpha = 1;
        ctx.fillStyle = "#db612a";
        ctx.beginPath();
        ctx.moveTo(bx - 14, by + 6);
        ctx.lineTo(bx - 10, by - 10);
        ctx.lineTo(bx - 4, by - 6);
        ctx.lineTo(bx + flicker * 4 - 8, by - 23);
        ctx.lineTo(bx + 10, by - 12);
        ctx.lineTo(bx + 14, by + 6);
        ctx.fill();
        ctx.fillStyle = "#ffb742";
        ctx.fillRect(bx - 8, by - 5, 16, 12);
        ctx.fillRect(bx - 3, by - 12, 8, 10);
        ctx.fillStyle = "#fff2b0";
        ctx.fillRect(bx - 3, by - 2, 7, 8);
      }
      ctx.globalAlpha = 1;
      return phase;
    },
    destroy() {
      canvas.remove();
    },
  };
}
