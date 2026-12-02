import {
  ART,
  BALANCE,
  CYCLE_SECONDS,
  FACING_VECTOR,
  HEARTHHOLD,
  SKILLS,
  WHISPERWOOD,
  xpNeeded,
} from "@last-lantern/shared";
import { traceWoodlandTrail } from "./scenery.js";

const $ = (id) => document.getElementById(id);

export function gameHud(artRoot, text, sendCombat) {
  const cooldowns = new Map();
  let slots = [];
  let animation;
  let feedTimer;
  let lastKill = 0;
  let streak = 0;
  let targetArt;
  let buffState;
  let skillList;
  const icon = (node, id) => {
    node.dataset.icon = id;
    node.style.setProperty(
      "--glyph",
      `url("${new URL(`hud/${id}.png`, artRoot)}")`,
    );
  };
  const mapCanvas = $("minimap");
  const ctx = mapCanvas.getContext("2d");
  const track = (id, value, max) => {
    const meter = $(id);
    meter.max = max;
    meter.value = Math.floor(value);
    if (meter.nextElementSibling?.tagName === "OUTPUT")
      meter.nextElementSibling.textContent = `${Math.floor(value)}/${max}`;
  };

  function paintButton(button, id, title, key, action, passive) {
    const art = document.createElement("span");
    art.className = "skill-art painted-glyph";
    const keyArt =
      { basic: "hud-0", magic: "hud-4", dodge: "hud-3" }[id] ?? `skill-${id}`;
    art.style.setProperty(
      "--icon",
      `url("${new URL(`v2/${keyArt}.webp`, artRoot)}")`,
    );
    const sweep = document.createElement("span");
    sweep.className = "cooldown-sweep";
    const count = document.createElement("span");
    count.className = "cooldown-count";
    const shortcut = document.createElement("kbd");
    shortcut.className = "skill-key";
    shortcut.textContent = key;
    for (const child of [art, sweep, count, shortcut])
      child.setAttribute("aria-hidden", "true");
    button.replaceChildren(art, sweep, count, shortcut);
    button.type = "button";
    button.title = key ? `${title} · ${key}` : title;
    button.setAttribute("aria-label", title);
    button.disabled = passive;
    button.dataset.passive = passive;
    button.onclick = () => sendCombat(action);
    return { button, count };
  }

  function cooldownFrame(now) {
    for (const [slot, { until, duration }] of cooldowns) {
      const item = slots[slot - 1];
      const remaining = Math.max(0, until - now);
      item.button.style.setProperty(
        "--sweep",
        `${(360 * remaining) / duration}deg`,
      );
      item.count.textContent = remaining > 0 ? Math.ceil(remaining / 1000) : "";
      if (!remaining) {
        item.button.disabled = false;
        cooldowns.delete(slot);
      }
    }
    animation = cooldowns.size
      ? requestAnimationFrame(cooldownFrame)
      : undefined;
  }

  return {
    setup(job) {
      cancelAnimationFrame(animation);
      animation = undefined;
      cooldowns.clear();
      clearTimeout(feedTimer);
      $("combat-feed").hidden = true;
      streak = lastKill = 0;
      skillList = SKILLS[job];
      slots = SKILLS[job].map((skill, i) =>
        paintButton(
          document.createElement("button"),
          skill.id,
          text(skill.name, skill.thai),
          skill.id === "unbreakable" ? "" : i + 1,
          i + 1,
          skill.id === "unbreakable",
        ),
      );
      $("skills").replaceChildren(...slots.map(({ button }) => button));
      paintButton(
        $("attack"),
        job === "Emberweaver" ? "magic" : "basic",
        text("Attack", "โจมตี"),
        "F",
        "basic",
        false,
      );
      paintButton(
        $("dodge"),
        "dodge",
        text("Dodge", "หลบ"),
        "␣",
        "dodge",
        false,
      );
      $("target-frame").hidden = true;
    },
    cooldown(slot, duration) {
      if (!slots[slot - 1] || !duration) return;
      slots[slot - 1].button.disabled = true;
      cooldowns.set(slot, { until: performance.now() + duration, duration });
      animation ??= requestAnimationFrame(cooldownFrame);
    },
    portrait(source, cropped) {
      const portrait = $("hud-portrait");
      const context = portrait.getContext("2d");
      context.clearRect(0, 0, portrait.width, portrait.height);
      context.imageSmoothingEnabled = !!cropped;
      if (cropped)
        context.drawImage(source, 0, 0, portrait.width, portrait.height);
      else
        context.drawImage(
          source,
          78,
          44,
          101,
          101,
          0,
          0,
          portrait.width,
          portrait.height,
        );
    },
    status(player, target) {
      $("hero-name").textContent = player.name;
      $("hero-level").textContent = player.level;
      const experience = $("hero-xp");
      const next = xpNeeded(player.level);
      experience.hidden = !next;
      experience.max = next || 1;
      experience.value = player.experience ?? 0;
      experience.title = next
        ? `${experience.value} / ${next} XP`
        : text("Max level", "ถึงระดับสูงสุด");
      $("potion-count").textContent = player.potions ?? 0;
      $("potion").disabled = !player.potions || player.hp >= player.maxHp;
      for (const [index, skill] of skillList.entries()) {
        slots[index].button.dataset.unavailable =
          player.mana < skill.mana ||
          player.resolve < skill.resolve ||
          (skill.id === "vent" && !player.heat);
      }
      const buffs = [
        player.shield
          ? [
              "shield",
              text(`Shield · ${player.shield}`, `โล่ · ${player.shield}`),
            ]
          : undefined,
        player.guarding ? ["guard", text("Guarding", "ตั้งรับ")] : undefined,
        player.protectedUntil > Date.now()
          ? ["light", text("Respawn protection", "คุ้มกันหลังเกิดใหม่")]
          : undefined,
      ].filter(Boolean);
      const labels = buffs.map(([, label]) => label).join(",");
      if (labels !== buffState) {
        buffState = labels;
        $("hero-buffs").replaceChildren(
          ...buffs.map(([id, title]) => {
            const badge = document.createElement("span");
            badge.title = title;
            badge.setAttribute("aria-label", title);
            icon(badge, id);
            return badge;
          }),
        );
      }
      track("hero-hp", player.hp, player.maxHp);
      track("hero-mp", player.mana, player.maxMana);
      track("hero-stamina", player.stamina, BALANCE.stamina.max);
      $("combat-resources").textContent =
        player.job === "Emberweaver"
          ? `${text("Heat", "ความร้อน")} ${player.heat}`
          : `${text("Resolve", "ความมุ่งมั่น")} ${Math.floor(player.resolve)}`;
      $("target-frame").hidden = !target;
      $("target-frame").dataset.boss = !!target?.boss;
      $("training-health").textContent = target
        ? `${text(target.name, target.nameTh)}${target.phase === 2 ? " · II" : ""} · ${target.hp}/${target.maxHp}`
        : "";
      if (target) {
        track("target-hp", target.hp, target.maxHp);
        $("target-level").textContent = `Lv. ${target.level}`;
        const src =
          target.kind === "gloam-wolf"
            ? "v2/portrait-wolf.webp"
            : target.kind && player.zone === 1
              ? `v2/portrait-${target.kind === "moss-slime" ? "slime" : "twig"}.webp`
              : target.kind
                ? `whisperwood/${target.kind}.png`
                : "v2/town-dummy.webp";
        if (src !== targetArt) {
          targetArt = src;
          $("target-portrait").src = new URL(src, artRoot);
        }
        $("boss-phases").hidden = !target.boss;
        for (const [i, pip] of [...$("boss-phases").children].entries())
          pip.toggleAttribute("data-active", i + 1 <= target.phase);
      }
      $("lantern-oil").textContent = player.zone
        ? `${text("Oil", "น้ำมัน")} ${player.oil}`
        : "";
    },
    combatFeedback(event) {
      let label;
      const now = performance.now();
      if (event.kind === "defeated" && event.zone) {
        streak = now - lastKill < 15000 ? streak + 1 : 1;
        lastKill = now;
        if (streak > 1)
          label = text(`${streak} defeats!`, `ชนะต่อเนื่อง ${streak}`);
      } else if (event.kind === "loot")
        label = text(
          `+ ${event.amount} Lantern Oil`,
          `+ น้ำมันโคม ${event.amount}`,
        );
      else if (event.kind === "level-up")
        label = text(`Level ${event.level} reached!`, `ถึงระดับ ${event.level}!`);
      else if (event.kind === "item-loot" && event.label)
        label = `+ ${event.label}`;
      else if (event.combo > 1)
        label = text(`${event.combo}× Combo`, `คอมโบ ${event.combo}×`);
      if (!label) return;
      const feed = $("combat-feed");
      if (
        !feed.hidden &&
        feed.dataset.kind === "level-up" &&
        event.kind !== "level-up"
      )
        return;
      feed.dataset.kind = event.kind;
      feed.dataset.rarity = event.rarity ?? "";
      feed.textContent = label;
      feed.hidden = false;
      clearTimeout(feedTimer);
      feedTimer = setTimeout(
        () => {
          feed.hidden = true;
        },
        event.kind === "level-up" ? 2200 : 1350,
      );
    },
    map(player, state, objective) {
      const cycle = state.cycle ?? 0;
      const minutes = (360 + Math.floor((cycle * 1440) / CYCLE_SECONDS)) % 1440;
      $("world-clock").textContent =
        `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
      $("lantern-level").textContent =
        `${text("Lantern Lv.", "ระดับโคม")} ${state.lanternLevel ?? HEARTHHOLD.lanternLevel}`;
      const { width, height } = mapCanvas;
      const map = WHISPERWOOD[player.zone - 1];
      const event = map && state.woodland?.get(`${player.zone}:event`);
      const remaining = Math.max(
        0,
        Math.ceil(((event?.until ?? 0) - Date.now()) / 1000),
      );
      const banner = $("world-event");
      banner.hidden = !remaining;
      if (remaining) {
        const label = map.event
          .replaceAll("-", " ")
          .replace(/\b[a-z]/g, (letter) => letter.toUpperCase());
        const next = `${label} · ${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, "0")}`;
        if (banner.textContent !== next) banner.textContent = next;
      }
      $("map-coordinates").textContent =
        `${Math.round(player.x / ART.tile)} · ${Math.round(player.y / ART.tile)}`;
      if ($("minimap-panel").hidden) return;
      const scale = 1 / (map ? 9 : 15);
      const x = (world) => Math.round((world - player.x) * scale + width / 2);
      const y = (world) => Math.round((world - player.y) * scale + height / 2);
      const mark = (point, color, size) => {
        ctx.fillStyle = color;
        ctx.fillRect(x(point.x) - size / 2, y(point.y) - size / 2, size, size);
      };
      ctx.fillStyle = "#14211f";
      ctx.fillRect(0, 0, width, height);
      ctx.fillStyle = "#284438";
      ctx.fillRect(
        x(0),
        y(0),
        scale * (map?.width ?? HEARTHHOLD.columns * ART.tile),
        scale * (map?.height ?? HEARTHHOLD.rows * ART.tile),
      );
      if (map) {
        ctx.strokeStyle = "#877052";
        ctx.lineWidth = 8;
        traceWoodlandTrail(
          ctx,
          map,
          x,
          y,
          Math.max(map.west.x, player.x - width / scale / 2 - 48),
          Math.min(map.east.x, player.x + width / scale / 2 + 48),
        );
        for (const feature of map.features) {
          ctx.fillStyle = feature.kind === "water" ? "#39646a" : "#4b5844";
          ctx.fillRect(
            x(feature.x),
            y(feature.y),
            feature.w * scale,
            feature.h * scale,
          );
        }
        mark(map.west, "#eac778", 5);
        if (player.zone < WHISPERWOOD.length) mark(map.east, "#eac778", 5);
        const post = state.woodland?.get(`${player.zone}:post`);
        mark(map.post, post?.until > Date.now() ? "#ffe2a2" : "#bdae7d", 5);
        for (const mob of state.monsters?.values() ?? [])
          if (mob.zone === player.zone && mob.hp && !mob.hidden)
            mark(mob, "#d47c71", mob.kind === "grandmother-bark" ? 8 : 3);
      } else {
        for (const place of HEARTHHOLD.landmarks)
          mark(place, place.kind === "lantern" ? "#ffe2a2" : "#aa8664", 7);
      }
      for (const other of state.players?.values() ?? [])
        if (
          other.id !== player.id &&
          other.online &&
          other.zone === player.zone
        )
          mark(other, "#8bd5dd", 4);
      if (objective) {
        ctx.save();
        ctx.translate(x(objective.x), y(objective.y));
        ctx.rotate(Math.PI / 4);
        ctx.strokeStyle = "#ffd19b";
        ctx.strokeRect(-4, -4, 8, 8);
        ctx.restore();
      }
      const [dx, dy] = FACING_VECTOR[player.direction] ?? [0, 1];
      ctx.save();
      ctx.translate(width / 2, height / 2);
      ctx.rotate(Math.atan2(dy, dx));
      ctx.beginPath();
      ctx.moveTo(7, 0);
      ctx.lineTo(-5, -4);
      ctx.lineTo(-3, 0);
      ctx.lineTo(-5, 4);
      ctx.closePath();
      ctx.fillStyle = "#fff3d0";
      ctx.strokeStyle = "#402a38";
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fill();
      ctx.restore();
    },
  };
}
