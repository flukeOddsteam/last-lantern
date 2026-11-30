import {
  ART,
  HEARTHHOLD,
  SKILLS,
  WHISPERWOOD,
  WOOD_GATE,
} from "@last-lantern/shared";

import { traceWoodlandTrail } from "./scenery.js";
import fx from "../shared/data/combat-fx.json";

const $ = (id) => document.getElementById(id);

export function journal(artRoot, text, actions, progression) {
  const dialog = $("journal-dialog");
  const content = $("journal-content");
  const entries = {
    bag: ["Bag", "กระเป๋า"],
    equipment: ["Equipment", "อุปกรณ์"],
    stats: ["Stats", "ค่าสถานะ"],
    skills: ["Skills", "ทักษะ"],
    quests: ["Quests", "ภารกิจ"],
    map: ["Map", "แผนที่"],
    emotes: ["Emotes", "ท่าทาง"],
  };
  let current;
  let player;

  const paragraph = (value) =>
    Object.assign(document.createElement("p"), { textContent: value });
  const button = (label, action) =>
    Object.assign(document.createElement("button"), {
      type: "button",
      textContent: label,
      onclick: action,
    });
  function map() {
    const canvas = document.createElement("canvas");
    canvas.width = 480;
    canvas.height = 280;
    canvas.setAttribute("aria-label", text("Area map", "แผนที่พื้นที่"));
    const ctx = canvas.getContext("2d");
    const zone = WHISPERWOOD[player?.zone - 1];
    const width = zone?.width ?? HEARTHHOLD.columns * ART.tile;
    const height = zone?.height ?? HEARTHHOLD.rows * ART.tile;
    const scale = Math.min(440 / width, 242 / height);
    const x = (world) => 240 + (world - width / 2) * scale;
    const y = (world) => 140 + (world - height / 2) * scale;
    ctx.fillStyle = "#37584a";
    ctx.fillRect(x(0), y(0), width * scale, height * scale);
    function mark(point, fill) {
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.arc(x(point.x), y(point.y), 4, 0, Math.PI * 2);
      ctx.fill();
    }
    if (zone) {
      ctx.strokeStyle = "#b28c5f";
      ctx.lineWidth = 5;
      traceWoodlandTrail(ctx, zone, x, y);
      for (const feature of zone.features) {
        ctx.fillStyle = feature.kind === "water" ? "#487991" : "#59755b";
        ctx.fillRect(
          x(feature.x),
          y(feature.y),
          feature.w * scale,
          feature.h * scale,
        );
      }
      mark(zone.west, "#cfc0ff");
      if (player.zone < 10) mark(zone.east, "#cfc0ff");
      mark(zone.post, "#ffbc7f");
    } else {
      for (const place of HEARTHHOLD.landmarks) mark(place, "#ffbc7f");
      mark(WOOD_GATE, "#cfc0ff");
    }
    if (player) mark(player, "#fffbd1");
    content.append(canvas);
  }
  function tile(label, icon, description, action) {
    const tile = button(label, action);
    tile.title = description;
    const describe = () => {
      const note = $("journal-tooltip");
      if (note) note.textContent = description;
    };
    tile.onfocus = describe;
    tile.onpointerenter = describe;
    if (icon) {
      const img = document.createElement("img");
      img.src = new URL(`hud/${icon}.png`, artRoot);
      img.alt = "";
      tile.prepend(img);
    }
    return tile;
  }
  function render(section) {
    current = section;
    $("journal-title").textContent = text(...entries[section]);
    $("journal-tabs").replaceChildren(
      ...Object.entries(entries).map(([id, label]) => {
        const tab = button(text(...label), () => render(id));
        tab.setAttribute("aria-current", String(section === id));
        return tab;
      }),
    );
    content.replaceChildren();
    progression.renderJournal(section);
    if (["bag", "equipment", "stats"].includes(section)) return;
    if (section === "map") return map();
    if (section === "quests") {
      content.append(
        paragraph(text("First Light", "แสงแรก")),
        paragraph($("quest-objective").textContent),
      );
      return;
    }
    const grid = document.createElement("div");
    grid.className = "journal-grid";
    if (section === "skills")
      for (const skill of SKILLS[player?.job] ?? []) {
        const entry = tile(
          text(skill.name, skill.thai),
          undefined,
          `${skill.element} · MP ${skill.mana} · ${skill.cooldown / 1000}s`,
        );
        const icon = document.createElement("span");
        icon.className = "journal-skill";
        icon.style.backgroundImage = `url("${new URL("combat/icons.png", artRoot)}")`;
        icon.style.backgroundPositionY = `${(fx.rows.indexOf(skill.id) / (fx.rows.length - 1)) * 100}%`;
        entry.prepend(icon);
        grid.append(entry);
      }
    if (section === "emotes")
      for (const [id, en, th] of [
        ["wave", "Wave", "โบกมือ"],
        ["sit", "Sit", "นั่ง"],
      ])
        grid.append(
          tile(text(en, th), "emote", text(en, th), () => {
            actions.emote(id);
            dialog.close();
          }),
        );
    const tooltip = document.createElement("output");
    tooltip.id = "journal-tooltip";
    tooltip.setAttribute("aria-live", "polite");
    content.append(grid, tooltip);
  }
  return {
    open(section) {
      render(section);
      if (!dialog.open) dialog.showModal();
    },
    update(local) {
      const changed = player?.zone !== local.zone;
      const { id, zone, job, x, y } = local;
      player = { id, zone, job, x, y };
      progression.character(job);
      if (changed && dialog.open && ["map", "quests"].includes(current))
        render(current);
    },
  };
}
