import { worldTransform } from "./world-camera.js";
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
  let view;
  const disk = (x, y, r, color, power = 1) => {
    if (
      x + r < view.left ||
      y + r < view.top ||
      x - r > view.right ||
      y - r > view.bottom
    )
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
      lanternLevel = HEARTHHOLD.lanternLevel,
      painted,
    ) {
      if (canvas.width !== camera.width || canvas.height !== camera.height) {
        canvas.width = camera.width;
        canvas.height = camera.height;
      }
      const { phase, darkness } = daylight(second);
      ctx.resetTransform();
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      view = camera.worldView ?? {
        left: camera.scrollX,
        right: camera.scrollX + camera.width,
        top: camera.scrollY,
        bottom: camera.scrollY + camera.height,
      };
      const pools = forest
        ? [...forest, ...braziers]
        : [
            [
              lantern.x,
              painted?.lantern.y ?? lantern.y - 70,
              ART.tile * (4 + 2 * (lanternLevel - HEARTHHOLD.lanternLevel)),
              0.98,
            ],
            [campfire.x, campfire.y - 17, 110, 0.93],
            ...HEARTHHOLD_TORCHES.map(({ x, y }) => [x, y - 69, 95, 0.83]),
          ];
      if (arena) pools.push([arena.x, arena.y - 119, 300, 0.76]);
      if (player) pools.push([player.x, player.y - 36, ART.tile * 4, 0.96]);
      if (painted && quality !== "low") {
        const grade = ctx.createLinearGradient(
          0,
          0,
          canvas.width,
          canvas.height,
        );
        grade.addColorStop(0, phase === "day" ? "#f9dc8b21" : "#849ada30");
        grade.addColorStop(0.6, "#0000");
        grade.addColorStop(1, "#31496032");
        ctx.fillStyle = grade;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
      if (darkness) {
        ctx.globalCompositeOperation = "source-over";
        ctx.globalAlpha = 1;
        ctx.fillStyle = painted
          ? `rgba(25, 37, 87, ${darkness * 0.82})`
          : `rgba(4, 4, 16, ${darkness})`;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        worldTransform(ctx, camera);
        ctx.globalCompositeOperation = "destination-out";
        for (const [px, py, r, power] of pools) disk(px, py, r, "white", power);
        ctx.globalCompositeOperation = "source-over";
        if (quality !== "low")
          for (const [px, py, r] of pools)
            disk(px, py, Math.round(r * 0.64), "#f5a047", darkness * 0.13);
      }
      worldTransform(ctx, camera);
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;
      ctx.imageSmoothingEnabled = !!painted;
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
        ctx.translate(px + (flip ? rect[3] * scale : 0), py);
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
          disk(px, py, 16, "#ffbe63", darkness * 0.85);
        }
        for (const [px, py] of creatures)
          disk(px, py, 13, "#cd82f7", darkness * 0.6);
      }
      if (painted) {
        const drift = painted.time / 850;
        if (!painted.zone) {
          const at = painted.lantern;
          disk(
            at.x,
            at.y,
            138 + flicker * 3,
            "#ffb04d",
            0.15 + darkness * 0.26,
          );
          disk(at.x, at.y, 48, "#ffd483", 0.22 + darkness * 0.31);
          disk(
            campfire.x,
            campfire.y - 28,
            53,
            "#ffab40",
            0.31 + darkness * 0.29,
          );
        }
        if (quality !== "low")
          for (let i = 0; i < 34; i++) {
            const x =
              (Math.sin(i * 56.29) * 0.5 + 0.5) * (painted.zone ? 3840 : 2560) +
              22 * Math.cos(i + drift);
            const y =
              (Math.sin(i * 13.68) * 0.5 + 0.5) * (painted.zone ? 2880 : 2176) +
              18 * Math.sin(drift * 0.8 + i);
            const opacity =
              (0.5 + 0.5 * Math.cos(i + drift)) * (0.48 + darkness * 0.35);
            disk(
              x,
              y,
              darkness ? 6 : 4,
              darkness ? "#efca7e" : "#fff5bd",
              opacity,
            );
          }
      }
      for (const torch of forest ? [] : HEARTHHOLD_TORCHES) {
        const px = torch.x,
          py = torch.y - 68;
        if (painted) {
          disk(px, py, 38, "#ffc66a", 0.16 + darkness * 0.24);
          continue;
        }
        ctx.fillStyle = "#e67129";
        ctx.fillRect(px - 4, py - 5 - flicker, 8, 9 + flicker);
        ctx.fillStyle = "#ffcf75";
        ctx.fillRect(px - 2, py - 4, 4, 6);
        ctx.fillStyle = "#fff0be";
        ctx.fillRect(px - 1, py - 2, 2, 3);
      }
      for (const [px, py] of braziers) {
        const bx = px,
          by = py;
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
