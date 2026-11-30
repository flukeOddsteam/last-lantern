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
      effects = [],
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
        ? [...forest]
        : [
            [lantern.x, lantern.y - 85, ART.tile * 4, 0.98],
            [campfire.x, campfire.y - 22, 110, 0.93],
            ...HEARTHHOLD_TORCHES.map(({ x, y }) => [x, y - 69, 95, 0.83]),
          ];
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
      if (darkness)
        for (const { atlas, rect, x: px, y: py, scale } of emissives) {
          ctx.drawImage(
            atlas,
            ...rect.slice(1, 5),
            x(px),
            y(py),
            rect[3] * scale,
            rect[4] * scale,
          );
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
      for (const event of effects) {
        const remaining = Math.max(
          0,
          (event.until - performance.now()) / event.duration,
        );
        if (event.from) {
          const progress = 1 - remaining;
          const tx =
            x(event.from.x) +
            (x(event.x) - x(event.from.x)) * Math.min(1, progress * 2.5);
          const ty =
            y(event.from.y) +
            (y(event.y) - y(event.from.y)) * Math.min(1, progress * 2.5);
          ctx.globalAlpha = 0.88 * remaining;
          ctx.strokeStyle = "#f58535";
          ctx.lineWidth = 9;
          ctx.beginPath();
          ctx.moveTo(x(event.from.x), y(event.from.y));
          ctx.lineTo(tx, ty);
          ctx.stroke();
          ctx.strokeStyle = "#ffeab5";
          ctx.lineWidth = 3;
          ctx.stroke();
          disk(tx, ty, 25, "#ffa238", remaining);
          continue;
        }
        const radius = event.radius ?? 32;
        const danger = event.kind === "telegraph";
        const color = danger
          ? "#ff4a63"
          : event.kind === "poison"
            ? "#b7e553"
            : event.kind === "howl"
              ? "#7dece0"
              : "#ffb255";
        ctx.globalAlpha = 0.14 + 0.6 * remaining;
        ctx.fillStyle = color;
        ctx.strokeStyle = color;
        ctx.lineWidth = danger ? 3 : 2;
        ctx.beginPath();
        ctx.ellipse(
          x(event.x),
          y(event.y),
          radius,
          radius * 0.63,
          0,
          0,
          Math.PI * 2,
        );
        ctx.stroke();
        ctx.globalAlpha *= 0.23;
        ctx.fill();
        if (!danger)
          disk(x(event.x), y(event.y), radius, color, remaining * 0.45);
      }
      ctx.globalAlpha = 1;
      return phase;
    },
    destroy() {
      canvas.remove();
    },
  };
}
