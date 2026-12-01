import Phaser from "phaser";
import {
  ART,
  ARTWORK,
  BALANCE,
  CHAPTER,
  HEARTHHOLD,
  HEARTHHOLD_TORCHES,
  HEARTHHOLD_BUILDING_HEIGHT,
  isBuilding,
  TOWNSFOLK,
  TRAINING,
  WHISPERWOOD,
  WHISPERWOOD_MONSTERS,
  WOOD_GATE,
  characterArtwork,
} from "@last-lantern/shared";
import { hairTextures } from "./hairstyles.js";
import { dressHearthhold, paintHearthhold } from "./hearthhold-ground.js";
import { combatFxLayer, loadCombatFx } from "./combat-fx.js";
import { lightingLayer } from "./lighting.js";
import { loadWoodland, openWoodland } from "./whisperwood.js";
import { routeTo } from "./wayfinding.js";
import { recolor } from "./palette.js";
import {
  ACTOR_SCALE,
  PLAYER_ART_SCALE,
  screenPoint,
  worldCamera,
} from "./world-camera.js";

const artRoot = new URL(`${import.meta.env.BASE_URL}art/`, location.href);
const artSets = Object.values(ARTWORK)
  .flatMap(Object.values)
  .flatMap((art) => [art, `${art}-b`]);
const facings = ["down", "up", "right", "left"];
const poses = ["idle", "walk", "sit"];
const combatPoses = [
  "attack_1",
  "attack_2",
  "attack_3",
  "cast",
  "dodge",
  "hit",
  "death",
];
const boards = [
  ["quest", CHAPTER.board.x, CHAPTER.board.y],
  ["bounty", 675, 574],
  ["notice", 1005, 610],
  ["board", 720, 1240],
];
const districtNotes = {
  lantern: "The Last Lantern is Hearthhold’s heart. Stay near its light.",
  forge: "The forge is warm. Brann is preparing his tools.",
  market: "Pip is getting the market stalls ready.",
  guild: "Ask Hale about Hearthhold’s guilds when the hall opens.",
  tailor: "Mimi is preparing her palette and fabric.",
  farm: "Granny Fern is tending the farmstead.",
  stable: "Wren is looking after the animals.",
  gate: "Captain Garrick keeps watch over the road to Whisperwood.",
};

export function launchHub({
  room,
  onNearby,
  onNpc,
  onPresence,
  onCombatState,
  onPortrait,
  onMinimap,
  onContext,
  onGuided,
  onChapter,
  chapterStage,
  questGoal,
  ember,
  onStep,
  onMap,
  onReady,
  onLoading,
  onLoadError,
  onPhase,
  settings,
}) {
  let lighting;
  let effects;
  let lastMinimap = 0;
  let scene;
  let lastCombatState = "";
  let lastLight = 0;
  let shownPhase;
  const held = new Set();
  const capture = (event) => held.add(event.code);
  const release = (event) => held.delete(event.code);
  const clear = () => held.clear();
  window.addEventListener("keydown", capture);
  window.addEventListener("keyup", release);
  window.addEventListener("blur", clear);
  let lastPresence = -1;
  let touch = { dx: 0, dy: 0 };
  let waved = new Map();
  const actors = new Map();
  const paint = new Map();

  function nearbyAction(local) {
    const distance = (item) => Math.hypot(item.x - local.x, item.y - local.y);
    const map = WHISPERWOOD[local.zone - 1];
    if (!map) {
      if (distance(WOOD_GATE) <= 116) return "travel";
      const npcDistance = Math.min(
        ...TOWNSFOLK.map(([, , x, y]) => distance({ x, y })),
      );
      if (distance(CHAPTER.board) <= Math.min(105, npcDistance)) return "board";
      if (distance(CHAPTER.lantern) <= Math.min(115, npcDistance))
        return "lantern";
      if (npcDistance < 140) return "talk";
      return;
    }
    if (
      distance(map.west) <= 105 ||
      (local.zone < 10 && distance(map.east) <= 105)
    )
      return "travel";
    if (
      local.zone === 1 &&
      chapterStage() === "oil" &&
      distance(map.chest) <= 106
    )
      return "interact";
    let closest;
    let range = 107;
    for (const item of room.state.woodland?.values() ?? []) {
      if (item.zone !== local.zone || !item.available) continue;
      const delta = distance(item);
      if (delta < range) {
        range = delta;
        closest = item;
      }
    }
    if (!closest) return;
    if (closest.kind === "post")
      return closest.until > Date.now() ? "travel" : "light";
    return ["chest", map.event].includes(closest.kind) ? "interact" : "gather";
  }

  function interact() {
    const local = room.state?.players?.get(room.sessionId);
    if (!local) return;
    const action = nearbyAction(local);
    if (["board", "lantern"].includes(action)) return onChapter(action);
    if (local.zone || action === "travel") {
      room.send("field", "interact");
      return;
    }
    let closest;
    let range = 140;
    for (const [id, name, x, y, line] of TOWNSFOLK) {
      const distance = Math.hypot(local.x - x, local.y - y);
      if (distance < range) {
        range = distance;
        closest = [name, line, id];
      }
    }
    if (closest) onNpc(...closest);
  }

  class Plaza extends Phaser.Scene {
    preload() {
      loadCombatFx(this, artRoot);
      this.load.spritesheet(
        "ember",
        new URL("chapter/ember.png", artRoot).href,
        { frameWidth: 48, frameHeight: 48 },
      );

      this.load.on("progress", onLoading);
      this.load.on("loaderror", onLoadError);
      loadWoodland(this, artRoot);

      this.load.image(
        "training-dummy",
        new URL("hearthhold/training-dummy.png", artRoot).href,
      );
      this.load.image(
        "hair-styles",
        new URL("hearthhold/hair.png", artRoot).href,
      );
      this.load.json("terrain", new URL("plaza-64.json", artRoot).href);
      this.load.image("tiles", new URL("plaza-64.png", artRoot).href);
      for (const set of artSets) {
        const spriteRoot = new URL(`${set}/`, artRoot);
        this.load.json(set, new URL("sprite.json", spriteRoot).href);
        for (const pose of set === "dracari-lanternguard"
          ? [...poses, ...combatPoses]
          : poses)
          for (const direction of facings) {
            const name = `${pose}_${direction}`;
            this.load.spritesheet(
              `${set}:${name}`,
              new URL(`${name}.png`, spriteRoot).href,
              {
                frameWidth: ART.frame,
                frameHeight: ART.frame,
              },
            );
          }
      }
      const district = HEARTHHOLD.landmarks
        .map(({ kind }) => kind)
        .filter((kind) => !["lantern", "campfire"].includes(kind));
      const sprites = [
        ...district,
        "palisade",
        ...TOWNSFOLK.map(([id]) => id),
        ...boards.map(([id]) => id),
      ];
      for (const id of sprites)
        this.load.image(
          `town:${id}`,
          new URL(`hearthhold/${id}.png`, artRoot).href,
        );
    }

    create() {
      scene = this;
      this.dummy = this.add
        .image(TRAINING.x, TRAINING.y, "training-dummy")
        .setOrigin(0.5, 1)
        .setDepth(TRAINING.y)
        .setScale(0.72)
        .setInteractive();
      this.dummy.on("pointerup", () => room.send("combat", "basic"));
      this.dummyLabel = this.add
        .text(TRAINING.x, TRAINING.y + 8, TRAINING.name, {
          color: "#f4d79f",
          fontFamily: "system-ui",
          fontSize: "13px",
          stroke: "#181019",
          strokeThickness: 4,
        })
        .setOrigin(0.5, 0)
        .setDepth(2000);
      this.hairStyle = hairTextures(
        this.textures.get("hair-styles").getSourceImage(),
      );
      const terrain = this.cache.json.get("terrain").resources;
      const tiles = this.textures.get("tiles");
      for (const [name, rect] of Object.entries(terrain))
        tiles.add(name, 0, ...rect.slice(1, 5));
      this.atlas = tiles.getSourceImage();
      paintHearthhold(this, this.atlas, terrain);
      dressHearthhold(this);
      this.labels = [
        { tag: this.dummyLabel, x: TRAINING.x, y: TRAINING.y + 8 },
      ];
      this.flames = [];
      for (const landmark of HEARTHHOLD.landmarks) {
        const prop =
          landmark.kind === "lantern"
            ? `lantern_${HEARTHHOLD.lanternLevel}_0`
            : landmark.kind === "campfire"
              ? "campfire_0_0"
              : undefined;
        if (terrain[prop]) {
          const frame = terrain[prop];
          const scale = landmark.kind === "lantern" ? 1.65 : 1.35;
          this.add
            .image(
              landmark.x + (frame[5] - 64) * scale,
              landmark.y + (frame[6] - 111) * scale,
              "tiles",
              prop,
            )
            .setOrigin(0)
            .setScale(scale)
            .setDepth(landmark.y);
          const prefix =
            landmark.kind === "lantern"
              ? `lantern_${HEARTHHOLD.lanternLevel}`
              : "campfire_0";
          this.flames.push({
            landmark,
            prefix,
            scale,
            sprite: this.add
              .image(0, 0, "tiles", `${prefix}_0_glow`)
              .setOrigin(0)
              .setScale(scale)
              .setDepth(landmark.y + 0.5),
          });
        }
        if (!prop) {
          const building = this.add
            .image(landmark.x, landmark.y, `town:${landmark.kind}`)
            .setOrigin(0.5, 1)
            .setDepth(landmark.y);
          const height = isBuilding(landmark.kind)
            ? HEARTHHOLD_BUILDING_HEIGHT
            : 92;
          building.setDisplaySize(
            Math.round((building.width * height) / building.height),
            height,
          );
        }
        const labelX = landmark.x + (landmark.kind === "lantern" ? 110 : 0);
        const tag = this.add.text(labelX, landmark.y + 24, landmark.name, {
          fontFamily: "system-ui",
          fontSize: "13px",
          color: "#f4e5ca",
          backgroundColor: "#27212ddb",
          padding: { x: 5, y: 3 },
        });
        this.labels.push({ tag, x: labelX, y: landmark.y + 24 });
        tag
          .setOrigin(0.5)
          .setDepth(1800)
          .setInteractive()
          .on("pointerup", () => {
            const local = room.state?.players?.get(room.sessionId);
            if (
              !local ||
              Phaser.Math.Distance.Between(
                local.x,
                local.y,
                landmark.x,
                landmark.y,
              ) > 130
            ) {
              onNearby("Move closer to interact.");
              return;
            }
            if (landmark.kind === "lantern") onChapter("lantern");
            else onNearby(districtNotes[landmark.kind] || landmark.name);
          });
      }
      const ringX = (HEARTHHOLD.columns * ART.tile) / 2;
      const ringY = (HEARTHHOLD.rows * ART.tile) / 2;
      for (let i = 0; i < 68; i++) {
        const angle = (i * 2 * Math.PI) / 68;
        const x = Math.round(ringX + (ringX - 85) * Math.cos(angle));
        const y = Math.round(ringY + (ringY - 85) * Math.sin(angle));
        if (Math.abs(x - 980) < 130 && y > 1800) continue;
        this.add.image(x, y, "town:palisade").setOrigin(0.5, 1).setDepth(y);
      }
      for (const { x, y } of HEARTHHOLD_TORCHES) {
        const post = this.add.graphics({ x, y }).setDepth(y);
        post.fillStyle(0x251815).fillRect(-4, -66, 8, 66);
        post.fillStyle(0x76503a).fillRect(-2, -64, 3, 60);
        post.fillStyle(0x423041).fillRect(-7, -68, 14, 7);
      }
      for (const [id, x, y] of boards) {
        const board = this.add
          .image(x, y, `town:${id}`)
          .setOrigin(0.5, 1)
          .setDepth(y);
        if (id === "quest")
          board.setInteractive().on("pointerup", () => onChapter("board"));
      }
      for (const [id, name, x, y, line] of TOWNSFOLK) {
        const person = this.add
          .image(x, y, `town:${id}`)
          .setOrigin(0.5, 1)
          .setDepth(y)
          .setInteractive();
        person.setScale(0.66);
        const tag = this.add
          .text(x, y + 7, name, {
            fontFamily: "system-ui",
            fontSize: "12px",
            color: "#ffe0a4",
            stroke: "#171019",
            strokeThickness: 4,
          })
          .setOrigin(0.5, 0)
          .setDepth(1900)
          .setInteractive();
        this.labels.push({ tag, x, y: y + 7 });
        const interact = () => {
          const local = room.state?.players?.get(room.sessionId);
          if (
            !local ||
            Phaser.Math.Distance.Between(local.x, local.y, x, y) > 140
          ) {
            onNearby("Move closer to talk.");
            return;
          }
          onNpc(name, line, id);
        };
        person.on("pointerup", interact);
        tag.on("pointerup", interact);
      }
      this.add
        .text(WOOD_GATE.x, WOOD_GATE.y, "Whisperwood ›", {
          color: "#ffeab1",
          backgroundColor: "#252c23",
          padding: { x: 7, y: 5 },
        })
        .setOrigin(0.5)
        .setDepth(2500)
        .setInteractive()
        .on("pointerup", () => room.send("field", "interact"));
      this.hubObjects = [...this.children.list];
      this.ember = this.add
        .sprite(0, 0, "ember")
        .setScale(0.93)
        .setVisible(false);
      this.arrow = document.getElementById("quest-arrow");

      this.zone = 0;
      this.input.keyboard.on("keydown-E", (event) => {
        if (
          event.repeat ||
          ["INPUT", "TEXTAREA", "SELECT"].includes(event.target?.tagName) ||
          document.querySelector("dialog[open]")
        )
          return;
        interact();
      });
      this.keys = this.input.keyboard.addKeys("W,A,S,D,UP,DOWN,LEFT,RIGHT");
      this.cameras.main.setBounds(
        0,
        0,
        HEARTHHOLD.columns * ART.tile,
        HEARTHHOLD.rows * ART.tile,
      );
      this.rig = worldCamera(
        this.cameras.main,
        document.getElementById("game"),
      );
      this.terrain = terrain;
      this.lastInput = "";
      this.lastSent = 0;
      this.cameras.main.centerOn(HEARTHHOLD.spawn.x, HEARTHHOLD.spawn.y);
      lighting = lightingLayer(document.getElementById("game"));
      effects = combatFxLayer(document.getElementById("game"), this);
      onReady();
    }

    enterZone(zone, local) {
      this.zone = zone;
      const camera = this.cameras.main;
      const map = WHISPERWOOD[zone - 1];
      this.forest?.destroy();
      this.forest = zone ? openWoodland(this, room, zone) : undefined;
      for (const item of this.hubObjects) item.setVisible(!zone);
      for (const actor of actors.values()) {
        actor.sprite.destroy();
        actor.name.destroy();
      }
      actors.clear();
      effects.clear();
      this.rig.reset();
      this.stopGuide();
      camera.setBounds(
        0,
        0,
        map?.width ?? HEARTHHOLD.columns * ART.tile,
        map?.height ?? HEARTHHOLD.rows * ART.tile,
      );
      camera.centerOn(local.x, local.y);
      lastCombatState = "";
      onMap(map);
    }

    placeLabels(players) {
      const camera = this.cameras.main;
      const placed = [];
      for (const { tag, x, y } of [
        ...players,
        ...(this.zone ? [] : this.labels),
      ]) {
        let visible = false;
        for (const offset of [0, 20, -20, 40, -40]) {
          const yy = y + offset;
          const box = new Phaser.Geom.Rectangle(
            x - tag.width / 2 - 4,
            yy - tag.height * tag.originY - 2,
            tag.width + 8,
            tag.height + 5,
          );
          if (
            box.right < camera.worldView.left ||
            box.left > camera.worldView.right ||
            box.bottom < camera.worldView.top ||
            box.top > camera.worldView.bottom ||
            placed.some((other) =>
              Phaser.Geom.Intersects.RectangleToRectangle(other, box),
            )
          )
            continue;
          tag.setPosition(x, yy);
          placed.push(box);
          visible = true;
          break;
        }
        tag.setVisible(visible);
      }
    }

    variant(base, colors, manifest, direction, pose) {
      const key = `${base}:${JSON.stringify(colors)}`;
      if (paint.has(key)) return key;
      const raw = this.textures.get(base).getSourceImage();
      const source = this.hairStyle(
        raw,
        colors.hairstyle,
        direction,
        manifest.paletteSwaps.hair,
        pose,
      );
      const canvas = document.createElement("canvas");
      canvas.width = source.width;
      canvas.height = source.height;
      recolor(
        source,
        canvas.getContext("2d", { willReadFrequently: true }),
        colors,
        manifest.paletteSwaps,
      );
      const aligned = document.createElement("canvas");
      aligned.width = canvas.width;
      aligned.height = canvas.height;
      const context = aligned.getContext("2d");
      context.imageSmoothingEnabled = false;
      for (let i = 0; i < source.width; i += ART.frame) {
        context.save();
        context.beginPath();
        context.rect(i, 0, ART.frame, ART.frame);
        context.clip();
        context.translate(i + ART.frame / 2, ART.footBaseline);
        context.scale(PLAYER_ART_SCALE, PLAYER_ART_SCALE);
        context.drawImage(
          canvas,
          i,
          0,
          ART.frame,
          ART.frame,
          -ART.frame / 2,
          -ART.footBaseline,
          ART.frame,
          ART.frame,
        );
        context.restore();
      }
      const texture = this.textures.addCanvas(key, aligned);
      for (let i = 0; i < source.width / ART.frame; i++)
        texture.add(i, 0, i * ART.frame, 0, ART.frame, ART.frame);
      paint.set(key, true);
      return key;
    }

    stopGuide() {
      if (this.waypoints) onGuided(false);
      this.waypoints = undefined;
      this.guideGoal = undefined;
    }

    update(time, dt) {
      const chatFocused =
        document.querySelector("dialog[open]") ||
        ["INPUT", "SELECT", "TEXTAREA"].includes(
          document.activeElement?.tagName,
        );
      const active = (a, b, binding) =>
        Number(
          !chatFocused &&
            !document.querySelector("dialog[open]") &&
            (settings().movement === "custom"
              ? held.has(settings()[binding])
              : (settings().movement !== "arrows" && this.keys[a].isDown) ||
                (settings().movement !== "wasd" && this.keys[b].isDown)),
        );
      let dx =
        touch.dx ||
        active("D", "RIGHT", "keyRight") - active("A", "LEFT", "keyLeft");
      let dy =
        touch.dy || active("S", "DOWN", "keyDown") - active("W", "UP", "keyUp");
      const emissives = [];
      for (const { landmark, prefix, sprite, scale } of this.flames) {
        const key = `${prefix}_${Math.floor(time / 130) % 6}_glow`;
        const rect = this.terrain[key];
        if (!rect) continue;
        const x = landmark.x + (rect[5] - 64) * scale;
        const y = landmark.y + (rect[6] - 111) * scale;
        sprite.setFrame(key).setPosition(x, y);
        emissives.push({ atlas: this.atlas, rect, x, y, scale });
      }
      const snapshot = room.state?.players;
      if (!snapshot) return;
      const local = snapshot.get(room.sessionId);
      if (local && local.zone !== this.zone) this.enterZone(local.zone, local);
      if (this.waypoints && local) {
        const goal = this.guideGoal;
        const inRange =
          goal?.radius &&
          Math.hypot(local.x - goal.x, local.y - goal.y) <= goal.radius;
        if (
          dx ||
          dy ||
          inRange ||
          document.querySelector("dialog[open]") ||
          !local.hp
        )
          this.stopGuide();
        else {
          const arrived = ({ x, y }) =>
            Math.abs(local.x - x) <= 10 && Math.abs(local.y - y) <= 10;
          while (this.waypoints.length && arrived(this.waypoints[0]))
            this.waypoints.shift();
          const waypoint = this.waypoints[0];
          if (!waypoint || performance.now() - this.guideStarted > 70_000)
            this.stopGuide();
          else {
            dx =
              Math.abs(waypoint.x - local.x) > 10
                ? Math.sign(waypoint.x - local.x)
                : 0;
            dy =
              Math.abs(waypoint.y - local.y) > 10
                ? Math.sign(waypoint.y - local.y)
                : 0;
          }
        }
      }
      const next = `${dx},${dy}`;
      if (
        next !== this.lastInput ||
        (next !== "0,0" && time - this.lastSent >= 85)
      ) {
        this.lastInput = next;
        this.lastSent = time;
        if (room.connection.isOpen) room.send("move", { dx, dy });
      }

      const camera = this.cameras.main;
      const arena = this.zone === 10 ? WHISPERWOOD[9].eventPoint : undefined;
      this.rig.update(local, dx, dy, dt, arena);
      this.forest?.update(time, dt, camera);
      const target = room.state.target;
      if (target && !this.zone) {
        this.dummy
          .setPosition(target.x, target.y)
          .setDepth(target.y)
          .setAlpha(target.hp ? 1 : 0.32);
        this.labels[0].x = target.x;
        this.labels[0].y = target.y + 8;
      }
      if (local) {
        let focus = target &&
          Math.hypot(local.x - target.x, local.y - target.y) <= 512 && {
            hp: target.hp,
            maxHp: target.maxHp,
            name: "Training dummy",
            nameTh: "หุ่นฝึกซ้อม",
            level: 1,
          };
        if (this.zone) {
          const valid = (mob, range) =>
            mob?.zone === local.zone &&
            mob.hp &&
            !mob.hidden &&
            Math.hypot(mob.x - local.x, mob.y - local.y) <= range;
          let selected = room.state.monsters?.get(local.targetId);
          if (!valid(selected, 512)) {
            selected = undefined;
            let best = 512;
            for (const mob of room.state.monsters?.values() ?? []) {
              if (!valid(mob, best)) continue;
              selected = mob;
              best = Math.hypot(mob.x - local.x, mob.y - local.y);
            }
          }
          focus = selected && {
            kind: selected.kind,
            level: selected.level,
            ...WHISPERWOOD_MONSTERS[selected.kind],
            hp: selected.hp,
            maxHp: selected.maxHp,
            phase: selected.phase,
            boss: selected.kind === "grandmother-bark",
          };
        }
        if (time - lastMinimap >= 100) {
          lastMinimap = time;
          onMinimap(local, room.state);
        }
        const status = [
          local.hp,
          local.level,
          local.experience,
          local.protectedUntil,
          Math.floor(local.stamina),
          Math.floor(local.mana),
          local.heat,
          Math.floor(local.resolve),
          local.oil,
          local.shield,
          local.guarding,
          local.potions,
          local.defeats,
          settings().language,
          focus?.name,
          focus?.hp,
          focus?.maxHp,
          focus?.phase,
        ].join(":");
        if (status !== lastCombatState) {
          lastCombatState = status;
          onCombatState(local, focus);
        }
      }
      if (time - lastLight >= 32) {
        lastLight = time;
        const nextPhase = lighting.draw(
          this.cameras.main,
          room.state.cycle ?? 120,
          snapshot.get(room.sessionId),
          settings().lighting,
          [...emissives, ...(this.forest?.emissives ?? [])],
          Math.floor(time / 130) % 3,
          this.zone
            ? [...(room.state.woodland?.values() ?? [])]
                .filter(
                  (item) =>
                    item.zone === this.zone &&
                    item.kind === "post" &&
                    item.until > Date.now(),
                )
                .map((item) => [item.x + 14, item.y - 59, 235, 0.94])
            : undefined,
          this.zone
            ? [...(room.state.monsters?.values() ?? [])]
                .filter(
                  (mob) =>
                    mob.zone === this.zone &&
                    mob.kind !== "grandmother-bark" &&
                    mob.night &&
                    !mob.hidden &&
                    mob.hp,
                )
                .map((mob) => [
                  mob.x,
                  mob.y -
                    WHISPERWOOD_MONSTERS[mob.kind].standingHeight *
                      WHISPERWOOD_MONSTERS[mob.kind].scale *
                      0.33,
                ])
            : [],
          this.forest?.braziers,
          arena,
          room.state.lanternLevel,
        );
        if (nextPhase !== shownPhase) {
          shownPhase = nextPhase;
          onPhase(nextPhase);
        }
      }
      let present = 0;
      const playerLabels = [];
      for (const [session, player] of snapshot.entries()) {
        if (!player.online || player.zone !== this.zone) continue;
        present++;

        let actor = actors.get(session);
        const colors = actor?.colors ?? JSON.parse(player.colors);
        const set = characterArtwork(player.race, player.job, colors.body);
        const manifest = this.cache.json.get(set);
        if (!actor) {
          const sprite = this.add
            .sprite(player.x, player.y, `${set}:idle_down`, 0)
            .setOrigin(0.5, ART.footBaseline / ART.frame)
            .setScale(ACTOR_SCALE);
          const name = this.add
            .text(player.x, player.y - 104, player.name, {
              fontFamily: "system-ui",
              fontSize: "14px",
              color: session === room.sessionId ? "#ffd68a" : "#f2e9dc",
              stroke: "#15131c",
              strokeThickness: 4,
            })
            .setOrigin(0.5, 1);
          actor = { sprite, name, colors };
          actors.set(session, actor);

          if (session === room.sessionId) {
            const portrait = this.variant(
              `${set}:idle_down`,
              colors,
              manifest,
              "down",
              "idle",
            );
            onPortrait(this.textures.get(portrait).getSourceImage());
          }
        }
        const stopped = performance.now() < (actor.frozenUntil ?? 0);
        const ratio = stopped ? 0 : Math.min(1, dt / 90);
        const { sprite, name } = actor;
        sprite.setPosition(
          Phaser.Math.Linear(sprite.x, player.x, ratio),
          Phaser.Math.Linear(sprite.y, player.y, ratio),
        );
        playerLabels.push({ tag: name, x: sprite.x, y: sprite.y - 101 });
        name.setText(
          (waved.get(session) ?? 0) > performance.now()
            ? `${player.name} ✋`
            : player.name,
        );
        sprite.setDepth(sprite.y);
        if (stopped) {
          actor.poseAt += dt;
          continue;
        }
        name.setDepth(2000 + sprite.y);
        const style = manifest.clips[player.pose] ? player.pose : "idle";
        const clip = manifest.clips[style];
        if (actor.pose !== player.pose) {
          actor.pose = player.pose;
          actor.poseAt = time;
        }
        const age = time - actor.poseAt;
        const frame = combatPoses.includes(player.pose)
          ? Math.min(clip.frames - 1, Math.floor((age * clip.fps) / 1000))
          : Math.floor((time * clip.fps) / 1000) % clip.frames;
        sprite.setTexture(
          this.variant(
            `${set}:${style}_${player.direction}`,
            actor.colors,
            manifest,
            player.direction,
            style,
          ),
          frame,
        );
      }
      for (const [session, actor] of actors)
        if (
          !snapshot.get(session)?.online ||
          snapshot.get(session)?.zone !== this.zone
        ) {
          actor.sprite.destroy();
          actor.name.destroy();
          actors.delete(session);
        }
      this.placeLabels(playerLabels);
      const own = local && actors.get(room.sessionId)?.sprite;
      this.ember.setVisible(!!own && ember.present());
      if (this.ember.visible) {
        this.ember
          .setPosition(own.x - 48, own.y - 63 + Math.sin(time / 270) * 4)
          .setDepth(own.y + 2)
          .setFrame((Math.floor(time / 145) % 4) + (ember.talking() ? 4 : 0));
        ember.move(screenPoint(camera, this.ember.x, this.ember.y));
        if (local.pose === "walk" && time - (this.lastStep ?? 0) >= 340) {
          this.lastStep = time;
          onStep();
        }
      }
      const goal = questGoal();
      this.arrow.hidden =
        !own ||
        !goal ||
        !local.hp ||
        Math.hypot(goal.x - local.x, goal.y - local.y) < 44;
      if (!this.arrow.hidden) {
        const origin = screenPoint(camera, own.x, own.y);
        const target = screenPoint(camera, goal.x, goal.y);
        this.arrow.style.left = `${Math.min(camera.width - 26, Math.max(26, target.x))}px`;
        this.arrow.style.top = `${Math.min(camera.height - 90, Math.max(108, target.y - 28))}px`;
        const angle = Math.atan2(target.y - origin.y, target.x - origin.x);
        this.arrow.firstElementChild.style.transform = `rotate(${Math.PI / 2 + angle}rad)`;
      }

      if (local) {
        const sprite = actors.get(room.sessionId)?.sprite;
        if (sprite)
          onContext(
            nearbyAction(local),
            screenPoint(camera, sprite.x, sprite.y),
          );
      }
      effects.draw(this.cameras.main, (id) =>
        id === TRAINING.id
          ? this.dummy
          : (actors.get(id)?.sprite ?? this.forest?.creature(id)),
      );
      if (present !== lastPresence) {
        lastPresence = present;
        onPresence(present);
      }
    }
  }

  const parent = document.getElementById("game");
  const game = new Phaser.Game({
    type: Phaser.CANVAS,
    parent,
    width: parent.clientWidth,
    height: parent.clientHeight,
    pixelArt: true,
    roundPixels: true,
    backgroundColor: "#211e2b",
    scale: { mode: Phaser.Scale.RESIZE },
    scene: Plaza,
    input: { windowEvents: false },
    render: { antialias: false },
  });
  return {
    combatEffect(event) {
      if (
        !scene ||
        (event.zone ?? 0) !== scene.zone ||
        event.kind === "cooldown"
      )
        return;
      effects.add(event);
      if (
        event.amount === undefined ||
        event.kind === "heal" ||
        event.kind === "loot"
      )
        return;
      const until = performance.now() + BALANCE.combat.hitStopMs;
      const freeze = (id) => {
        const actor = actors.get(id);
        if (actor) actor.frozenUntil = until;
        else scene.forest?.freeze(id, until);
      };
      freeze(event.owner);
      if (event.target !== event.owner) freeze(event.target);
    },
    talk: interact,
    resetZoom() {
      scene?.rig.resetZoom();
    },
    guide(goal) {
      const local = room.state?.players?.get(room.sessionId);
      if (!scene || !local) return;
      if (!goal) return scene.stopGuide();
      if (
        goal.radius &&
        Math.hypot(local.x - goal.x, local.y - goal.y) <= goal.radius
      )
        return scene.stopGuide();
      const path = routeTo(local, goal);
      if (!path.length) return;
      scene.waypoints = path;
      scene.guideGoal = goal;
      scene.guideStarted = performance.now();
      onGuided(true);
    },
    lockTarget() {
      const player = room.state?.players?.get(room.sessionId);
      if (!player?.zone) return;
      const options = [...room.state.monsters.entries()]
        .filter(
          ([, mob]) =>
            mob.zone === player.zone &&
            mob.hp &&
            !mob.hidden &&
            Math.hypot(player.x - mob.x, player.y - mob.y) <= 512,
        )
        .sort(
          ([, a], [, b]) =>
            Math.hypot(player.x - a.x, player.y - a.y) -
            Math.hypot(player.x - b.x, player.y - b.y),
        );
      if (!options.length) return;
      const index = options.findIndex(([id]) => player.targetId === id);
      room.send("field", { select: options[(index + 1) % options.length][0] });
    },
    move(dx, dy) {
      touch = { dx, dy };
    },
    wave(session) {
      waved.set(session, performance.now() + 2500);
    },
    destroy() {
      waved.clear();
      window.removeEventListener("keydown", capture);
      window.removeEventListener("keyup", release);
      window.removeEventListener("blur", clear);
      scene?.rig?.destroy();
      lighting?.destroy();
      effects?.destroy();
      game.destroy(true);
    },
  };
}
