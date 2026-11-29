import { ART, daylight, HEARTHHOLD } from "@last-lantern/shared";

const lantern = HEARTHHOLD.landmarks.find((item) => item.kind === "lantern");
const campfire = HEARTHHOLD.landmarks.find((item) => item.kind === "campfire");

export function lightingLayer(parent) {
  const canvas = document.createElement("canvas");
  canvas.className = "light-layer";
  canvas.setAttribute("aria-hidden", "true");
  parent.append(canvas);
  const ctx = canvas.getContext("2d");
  const disk = (x, y, r, color, power = 1) => {
    const radial = ctx.createRadialGradient(x, y, 0, x, y, r);
    radial.addColorStop(0, color);
    radial.addColorStop(0.32, color);
    radial.addColorStop(1, "transparent");
    ctx.globalAlpha = power;
    ctx.fillStyle = radial;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  };
  return {
    draw(camera, second, player, quality) {
      if (canvas.width !== camera.width || canvas.height !== camera.height) {
        canvas.width = camera.width;
        canvas.height = camera.height;
      }
      const { phase, darkness } = daylight(second);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (!darkness) return phase;
      const x = (world) => world - camera.scrollX;
      const y = (world) => world - camera.scrollY;
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;
      ctx.fillStyle = `rgba(12, 10, 39, ${quality === "low" ? darkness * 0.65 : darkness})`;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      if (quality === "low") return phase;
      ctx.globalCompositeOperation = "destination-out";
      disk(x(lantern.x), y(lantern.y - 30), ART.tile * 4, "white", 0.95);
      disk(x(campfire.x), y(campfire.y - 12), 106, "white", 0.85);
      if (player)
        disk(x(player.x), y(player.y - 43), ART.tile * 4, "white", 0.84);
      ctx.globalCompositeOperation = "source-over";
      disk(x(lantern.x), y(lantern.y - 39), 154, "#ef953d", darkness * 0.24);
      disk(x(campfire.x), y(campfire.y - 19), 76, "#ff823c", darkness * 0.2);
      if (player)
        disk(x(player.x), y(player.y - 43), 75, "#ef953d", darkness * 0.16);
      ctx.globalAlpha = 1;
      return phase;
    },
    destroy() {
      canvas.remove();
    },
  };
}
