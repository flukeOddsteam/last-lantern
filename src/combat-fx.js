import { FACING_VECTOR, telegraphRadii } from "@last-lantern/shared";
import { bitmapAmount } from "./bitmap-numbers.js";
import { worldTransform } from "./world-camera.js";
import fx from "../shared/data/combat-fx.json";

const skills = new Map(fx.rows.map((id, row) => [id, row]));
const stages = ["cast", "area", "impact"];
const passes = ["area", "cast", "projectile", "impact"];
const lootColors = {
  common: "#eab88c",
  rare: "#8bdbff",
  epic: "#dfacff",
  legendary: "#ffd080",
};
const progressionFx = {
  "level-up": 1550,
  "item-loot": 1000,
  protected: 3000,
  evade: 570,
};

export function loadCombatFx(scene, artRoot) {
  for (const stage of stages)
    scene.load.image(
      `combat:${stage}`,
      new URL(`combat/${stage}.png`, artRoot).href,
    );
}

function geometry(event, progress) {
  const [dx, dy] = FACING_VECTOR[event.facing] ?? [1, 0];
  const radius = event.radius ?? 32;
  if (event.stage === "projectile" && event.from) {
    const { from } = event;
    return [
      from.x + (event.x - from.x) * progress,
      from.y + (event.y - from.y) * progress,
      100,
      100,
      Math.atan2(event.y - from.y, event.x - from.x),
    ];
  }
  if (event.stage === "area") {
    switch (event.skill) {
      case "wall":
        return [event.x, event.y - 8, 100, 90, 0];
      case "bash":
      case "bulwark":
      case "unbreakable":
        return [event.x + dx * 39, event.y - 64 + dy * 18, 112, 112, 0];
      case "cleave":
      case "basic":
        return [
          event.x + dx * 48,
          event.y - 61 + dy * 25,
          190,
          150,
          Math.atan2(dy, dx),
        ];
      case "blink":
        return [event.x, event.y - 75, 140, 180, 0];
      case "meteor":
        return [event.x, event.y, radius * 2, radius * 1.2, 0];
      case "magic":
      case "vent":
        return [event.x, event.y - 55, 175, 160, 0];
      case "dodge":
        return [event.x, event.y - 14, 145, 70, 0];
      default:
        return [event.x, event.y, radius * 2.15, radius * 1.26, 0];
    }
  }
  if (event.stage === "cast")
    return [event.x + dx * 31, event.y + dy * 14, 78, 78, 0];
  return [
    event.x,
    event.y,
    event.skill === "meteor" ? 230 : 110,
    event.skill === "meteor" ? 210 : 110,
    0,
  ];
}

function paintedAmount(ctx, event, x, y) {
  const heal = event.kind === "heal";
  const crit = event.critical;
  const label = `${heal ? "+" : ""}${event.amount}${crit ? "!" : ""}`;
  const color = heal
    ? "#a7ffab"
    : event.kind === "burn"
      ? "#edbaff"
      : crit
        ? "#ffd870"
        : "#fff5d9";
  ctx.save();
  ctx.font = `600 ${crit ? 41 : 32}px Kanit, sans-serif`;
  ctx.textAlign = "center";
  ctx.lineWidth = crit ? 6 : 4;
  ctx.lineJoin = "round";
  ctx.strokeStyle = "#252032";
  ctx.shadowColor = "#222136";
  ctx.shadowBlur = 5;
  ctx.fillStyle = color;
  ctx.strokeText(label, x, y);
  ctx.fillText(label, x, y);
  ctx.restore();
}

export function combatFxLayer(parent, scene) {
  const canvas = document.createElement("canvas");
  canvas.className = "combat-layer";
  canvas.setAttribute("aria-hidden", "true");
  parent.append(canvas);
  const ctx = canvas.getContext("2d");
  const scratch = document.createElement("canvas");
  const mask = scratch.getContext("2d");
  const images = Object.fromEntries(
    stages.map((stage) => [
      stage,
      scene.textures.get(`combat:${stage}`).getSourceImage(),
    ]),
  );
  let events = [];
  let painted = false;

  function cel(event, frame, x, y, width, height, angle = 0) {
    const source = images[event.stage === "projectile" ? "area" : event.stage];
    const row = skills.get(event.skill);
    if (row === undefined) return;
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    if (angle) ctx.rotate(angle);
    const args = [
      source,
      frame * fx.cell,
      row * fx.cell,
      fx.cell,
      fx.cell,
      -Math.round(width / 2),
      -Math.round(height / 2),
      width,
      height,
    ];
    ctx.drawImage(...args);
    ctx.globalAlpha *= 0.36;
    ctx.globalCompositeOperation = "lighter";
    ctx.drawImage(...args);
    ctx.restore();
  }

  function whiteFlash(sprite, x, y) {
    if (!sprite?.visible || sprite.alpha <= 0) return;
    const { cutX, cutY, cutWidth, cutHeight, source } = sprite.frame;
    scratch.width = cutWidth;
    scratch.height = cutHeight;
    mask.drawImage(
      source.image,
      cutX,
      cutY,
      cutWidth,
      cutHeight,
      0,
      0,
      cutWidth,
      cutHeight,
    );
    mask.globalCompositeOperation = "source-in";
    mask.fillStyle = "white";
    mask.fillRect(0, 0, cutWidth, cutHeight);
    ctx.save();
    ctx.translate(x(sprite.x), y(sprite.y));
    ctx.rotate(sprite.rotation);
    ctx.scale(sprite.scaleX * (sprite.flipX ? -1 : 1), sprite.scaleY);
    ctx.globalAlpha = 0.82;
    ctx.drawImage(scratch, -sprite.displayOriginX, -sprite.displayOriginY);
    ctx.restore();
  }

  function telegraph(event, x, y, elapsed) {
    const { radiusX, radiusY } = telegraphRadii(event.radius ?? 32);
    const progress = Math.min(1, elapsed / event.duration);
    ctx.save();
    ctx.translate(x(event.x), y(event.y));
    ctx.scale(1, radiusY / radiusX);
    ctx.beginPath();
    ctx.arc(0, 0, radiusX, 0, Math.PI * 2);
    ctx.fillStyle = "#ab241f63";
    ctx.fill();
    ctx.lineWidth = 3 + 1.5 * Math.sin(elapsed / 56) ** 2;
    ctx.strokeStyle = progress >= 0.8 ? "#fff0b1" : "#ff614b";
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(
      0,
      0,
      radiusX - 2,
      -Math.PI / 2,
      -Math.PI / 2 + Math.PI * 2 * progress,
    );
    ctx.closePath();
    ctx.fillStyle = "#ff573e60";
    ctx.fill();
    ctx.restore();
  }

  function drawProgression(event, progress, spriteFor) {
    const sprite =
      (event.kind === "level-up" || event.kind === "protected") &&
      spriteFor(event.owner);
    const x = sprite?.x ?? event.x,
      y = sprite?.y ?? event.y;
    const loot = event.kind === "item-loot";
    const color = loot
      ? (lootColors[event.rarity] ?? lootColors.common)
      : "#ffce7a";
    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha = 1 - progress;
    ctx.fillStyle = ctx.strokeStyle = color;
    if (event.kind === "evade") {
      ctx.font = "700 17px Georgia";
      ctx.textAlign = "center";
      ctx.fillText("Evade", 0, -progress * 24);
      ctx.restore();
      return;
    }
    const protectedAura = event.kind === "protected";
    const radius = loot ? 29 : protectedAura ? 42 : 42 + progress * 95;
    ctx.lineWidth = protectedAura ? 2 : 3;
    ctx.beginPath();
    ctx.ellipse(0, 0, radius, radius * 0.53, 0, 0, Math.PI * 2);
    ctx.stroke();
    if (event.kind === "level-up") {
      const height = 80 + 160 * Math.sin(Math.PI * progress);
      const pillar = ctx.createLinearGradient(0, -height, 0, 0);
      pillar.addColorStop(0, "#ffe7ab00");
      pillar.addColorStop(0.75, "#ffc66a4f");
      pillar.addColorStop(1, "#ffe68bc5");
      ctx.fillStyle = pillar;
      ctx.beginPath();
      ctx.moveTo(-49, -height);
      ctx.lineTo(49, -height);
      ctx.lineTo(27, 0);
      ctx.lineTo(-27, 0);
      ctx.fill();
    }
    for (let i = 0; i < (loot ? 8 : protectedAura ? 8 : 24); i++) {
      const theta = i * 2.399;
      const distance = (loot ? 13 : 26) + progress * (loot ? 48 : 64);
      const px = Math.cos(theta) * (protectedAura ? radius : distance);
      const py =
        Math.sin(theta) * (protectedAura ? 26 : distance * 0.46) -
        (loot ? 70 : protectedAura ? 38 : 146) *
          Math.sin(progress * Math.PI * 0.82);
      const size = i % 3 === 0 ? 5 : 2;
      ctx.fillStyle = i % 2 ? color : "#fff2c8";
      ctx.fillRect(px - size, py, 2 * size, 2);
      ctx.fillRect(px, py - size, 2, 2 * size);
    }
    if (loot) {
      const lift = -25 - 64 * Math.sin(progress * Math.PI * 0.75);
      ctx.strokeStyle = "#fff2c8";
      ctx.lineWidth = 2;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, lift - 12);
      ctx.lineTo(10, lift);
      ctx.lineTo(0, lift + 12);
      ctx.lineTo(-10, lift);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  return {
    add(event) {
      if (event.kind === "defeated" || event.kind === "loot") return;
      const stage = event.stage ?? "area";
      const skill =
        event.skill ??
        {
          slash: "basic",
          fire: "magic",
          hurt: "basic",
          burn: "magic",
          dust: "dodge",
          overheat: "vent",
        }[event.kind] ??
        event.kind;
      events.push({
        ...event,
        skill,
        stage,
        start: performance.now(),
        duration:
          event.duration ??
          progressionFx[event.kind] ??
          (stage === "cast" ? 250 : stage === "impact" ? 360 : 460),
      });
    },
    draw(camera, spriteFor, HD) {
      if (!events.length && !painted) return;
      if (canvas.width !== camera.width || canvas.height !== camera.height) {
        canvas.width = camera.width;
        canvas.height = camera.height;
      }
      const now = performance.now();
      ctx.resetTransform();
      if (painted) ctx.clearRect(0, 0, canvas.width, canvas.height);
      worldTransform(ctx, camera);
      ctx.imageSmoothingEnabled = HD;
      const x = (world) => world;
      const y = x;
      events = events.filter(
        (event) =>
          now - event.start <
          (event.amount === undefined ? event.duration : 650),
      );
      painted = events.length > 0;
      for (const event of events) {
        if (!event.target || event.flashed || now - event.start > 100) continue;
        const sprite = spriteFor(event.target);
        if (!sprite) continue;
        event.flashed = true;
        whiteFlash(sprite, x, y);
      }
      for (const pass of passes)
        for (const event of events) {
          const elapsed = now - event.start;
          if (
            event.stage !== pass ||
            elapsed >= event.duration ||
            event.kind === "telegraph" ||
            progressionFx[event.kind]
          )
            continue;
          const progress = elapsed / event.duration;
          const [px, py, width, height, angle] = geometry(event, progress);
          const loop =
            event.skill === "wall" ||
            event.stage === "projectile" ||
            event.skill === "meteor";
          const frame = loop
            ? Math.floor(elapsed / 50) % fx.frames
            : Math.floor(progress * fx.frames);
          ctx.globalAlpha = loop ? 1 : 1 - progress * 0.8;
          if (event.skill === "wall" && event.stage === "area") {
            const [dx, dy] = FACING_VECTOR[event.facing];
            for (let n = -event.radius + 25; n < event.radius; n += 46)
              cel(event, frame, x(px + dx * n), y(py + dy * n), width, height);
          } else if (event.skill === "meteor" && event.stage === "area") {
            cel(
              { ...event, skill: "ring" },
              frame,
              x(px),
              y(py),
              width,
              height,
            );
            if (progress > 0.62)
              cel(event, frame, x(px), y(py) - (1 - progress) * 790, 132, 132);
          } else {
            cel(event, frame, x(px), y(py), width, height, angle);
          }
          const particles = fx.particles[fx.elements[event.skill]];
          if (
            event.stage === "impact" &&
            particles &&
            elapsed < particles.life
          ) {
            const age = elapsed / 1000;
            ctx.globalAlpha = 1 - elapsed / particles.life;
            for (let i = 0; i < particles.count; i++) {
              const a = i * 2.4;
              const speed =
                particles.speed[0] +
                ((i % 4) / 3) * (particles.speed[1] - particles.speed[0]);
              ctx.fillStyle = particles.ramp[i % particles.ramp.length];
              ctx.fillRect(
                x(px + Math.cos(a) * speed * age),
                y(py + Math.sin(a) * speed * age),
                2,
                2,
              );
            }
          }
          ctx.globalAlpha = 1;
        }
      for (const event of events) {
        if (event.amount === undefined) continue;
        const progress = (now - event.start) / 650;
        const px = x(event.x),
          py = y(event.y) - progress * 54;
        ctx.globalAlpha = 1 - progress;
        const drawAmount = HD ? paintedAmount : bitmapAmount;
        drawAmount(ctx, event, px, py);
        ctx.globalAlpha = 1;
      }
      for (const event of events)
        if (progressionFx[event.kind])
          drawProgression(
            event,
            (now - event.start) / event.duration,
            spriteFor,
          );
      for (const event of events)
        if (event.kind === "telegraph")
          telegraph(event, x, y, now - event.start);
    },
    clear() {
      events = [];
    },
    destroy() {
      canvas.remove();
    },
  };
}
