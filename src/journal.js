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

export function journal(artRoot, text, actions) {
  const dialog = $("journal-dialog");
  const content = $("journal-content");
  const entries = {
    map: ["Map", "แผนที่"],
    quests: ["Quests", "ภารกิจ"],
    bag: ["Bag", "กระเป๋า"],
    equipment: ["Equipment", "อุปกรณ์"],
    skills: ["Skills", "ทักษะ"],
    emotes: ["Emotes", "ท่าทาง"],
  };
  let current;
  let player;
  let objective;
  let destination;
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
    if (section === "map") return map();
    if (section === "quests") {
      content.append(
        paragraph(text("First Light", "แสงแรก")),
        paragraph(objective),
      );
      return;
    }
    const grid = document.createElement("div");
    grid.className = "journal-grid";
    if (section === "bag")
      grid.append(
        tile(
          `${text("Healing potion", "ยารักษา")} ×${player?.potions ?? 0}`,
          "potion",
          text("Restores 40% of maximum HP in combat.", "ฟื้นพลังชีวิต 40%"),
          () => actions.potion(),
        ),
      );
    if (section === "equipment")
      grid.append(
        tile(
          player?.job ?? "",
          "shield",
          text("Starter class equipment", "อุปกรณ์เริ่มต้น"),
          () => render("skills"),
        ),
      );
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
    update(local, state) {
      const changed =
        player?.potions !== local.potions || player?.zone !== local.zone;
      const { id, zone, potions, job, x, y, defeats } = local;
      player = { id, zone, potions, job, x, y, defeats };
      const stageKey = `last-lantern.first-light.${player.id}`;
      const remembered = Number(sessionStorage.getItem(stageKey)) || 0;
      const post = state.woodland?.get(`${player.zone}:post`);
      const observed = player.zone
        ? post?.until > Date.now()
          ? player.defeats
            ? 3
            : 2
          : 1
        : 0;
      const stage = Math.max(remembered, observed);
      if (stage > remembered) sessionStorage.setItem(stageKey, stage);
      objective = [
        text("Take the south road into Whisperwood.", "ใช้ทางใต้ไปป่ากระซิบ"),
        text(
          "Find and light a lantern post using 5 oil.",
          "จุดเสาโคมโดยใช้น้ำมัน 5",
        ),
        text("Defeat a Whisperwood monster.", "กำจัดมอนสเตอร์ในป่ากระซิบ"),
        text("Whisperwood is lit. First Light complete.", "จุดแสงแรกสำเร็จ"),
      ][stage];
      $("quest-objective").textContent = objective;
      if (changed && dialog.open) render(current);
      const map = WHISPERWOOD[player.zone - 1];
      destination =
        stage < 3
          ? map
            ? stage === 2
              ? map.eventPoint
              : map.post
            : WOOD_GATE
          : undefined;
      return destination;
    },
    objective() {
      return destination;
    },
  };
}
