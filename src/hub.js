import Phaser from "phaser";
import {
  ART,
  ARTWORK,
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
import { paintHearthhold } from "./hearthhold-ground.js";
import { lightingLayer } from "./lighting.js";
import { loadWoodland, openWoodland } from "./whisperwood.js";
import { recolor } from "./palette.js";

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
const effectColors = {
  physical: 0xffdfaa,
  slash: 0xffe8c7,
  fire: 0xff7d33,
  magic: 0xff7633,
  burn: 0xff592d,
  holy: 0xffdd86,
  dust: 0xc4a68d,
  hurt: 0xf98a92,
  "spell-mark": 0xffb068,
  "fire-wall": 0xff8139,
  telegraph: 0xf04756,
  overheat: 0xff421e,
  defeated: 0xf5ca7b,
  poison: 0xa0ca5c,
  howl: 0x6eead5,
};
const boards = [
  ["quest", 579, 712],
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
  onMap,
  onReady,
  onLoading,
  onLoadError,
  onPhase,
  settings,
}) {
  let lighting;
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

  class Plaza extends Phaser.Scene {
    preload() {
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
      this.labels = [
        { tag: this.dummyLabel, x: TRAINING.x, y: TRAINING.y + 8 },
      ];
      this.flames = [];
      for (const landmark of HEARTHHOLD.landmarks) {
        const prop =
          landmark.kind === "lantern"
            ? "lantern_3_0"
            : landmark.kind === "campfire"
              ? "campfire_0_0"
              : undefined;
        if (terrain[prop]) {
          const frame = terrain[prop];
          const scale = landmark.kind === "lantern" ? 2 : 1.7;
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
            landmark.kind === "lantern" ? "lantern_3" : "campfire_0";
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
            onNearby(districtNotes[landmark.kind] || landmark.name);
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
        this.add.image(x, y, `town:${id}`).setOrigin(0.5, 1).setDepth(y);
      }
      for (const [id, name, x, y, line] of TOWNSFOLK) {
        const person = this.add
          .image(x, y, `town:${id}`)
          .setOrigin(0.5, 1)
          .setDepth(y)
          .setInteractive();
        this.tweens.add({
          targets: person,
          y: y - 1,
          duration: 450,
          yoyo: true,
          repeat: -1,
          delay: (x % 4) * 100,
        });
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
      this.zone = 0;
      this.input.keyboard.on("keydown-E", (event) => {
        if (
          event.repeat ||
          ["INPUT", "TEXTAREA", "SELECT"].includes(event.target?.tagName) ||
          document.querySelector("dialog[open]")
        )
          return;
        room.send("field", "interact");
      });
      this.keys = this.input.keyboard.addKeys("W,A,S,D,UP,DOWN,LEFT,RIGHT");
      this.cameras.main.setBounds(
        0,
        0,
        HEARTHHOLD.columns * ART.tile,
        HEARTHHOLD.rows * ART.tile,
      );
      this.cameras.main.setZoom(ART.zoom);
      this.terrain = terrain;
      this.lastInput = "";
      this.lastSent = 0;
      this.cameras.main.centerOn(HEARTHHOLD.spawn.x, HEARTHHOLD.spawn.y);
      lighting = lightingLayer(document.getElementById("game"));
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
      this.effectLights = [];
      camera.stopFollow();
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
            box.right < camera.scrollX ||
            box.left > camera.scrollX + camera.width ||
            box.bottom < camera.scrollY ||
            box.top > camera.scrollY + camera.height ||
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
      const texture = this.textures.addCanvas(key, canvas);
      for (let i = 0; i < source.width / ART.frame; i++)
        texture.add(i, 0, i * ART.frame, 0, ART.frame, ART.frame);
      paint.set(key, true);
      return key;
    }

    update(time, dt) {
      const chatFocused = ["INPUT", "SELECT", "TEXTAREA"].includes(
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
      const dx =
        touch.dx ||
        active("D", "RIGHT", "keyRight") - active("A", "LEFT", "keyLeft");
      const dy =
        touch.dy || active("S", "DOWN", "keyDown") - active("W", "UP", "keyUp");
      const next = `${dx},${dy}`;
      if (
        next !== this.lastInput ||
        (next !== "0,0" && time - this.lastSent >= 85)
      ) {
        this.lastInput = next;
        this.lastSent = time;
        if (room.connection.isOpen) room.send("move", { dx, dy });
      }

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
      this.forest?.update(time, dt, this.cameras.main);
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
        let focus = target && {
          ...target,
          hp: target.hp,
          maxHp: target.maxHp,
          name: "Training dummy",
        };
        if (this.zone) {
          let best = 475;
          focus = undefined;
          for (const mob of room.state.monsters?.values() ?? []) {
            const range = Math.hypot(mob.x - local.x, mob.y - local.y);
            if (
              mob.zone !== local.zone ||
              !mob.hp ||
              mob.hidden ||
              range > best
            )
              continue;
            best = range;
            focus = {
              hp: mob.hp,
              maxHp: mob.maxHp,
              name: WHISPERWOOD_MONSTERS[mob.kind].name,
            };
          }
        }
        const status = [
          local.hp,
          Math.floor(local.stamina),
          Math.floor(local.mana),
          local.heat,
          Math.floor(local.resolve),
          local.oil,
          focus?.name,
          focus?.hp,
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
          emissives,
          Math.floor(time / 130) % 3,
          this.zone
            ? [...(room.state.woodland?.values() ?? [])]
                .filter(
                  (item) =>
                    item.zone === this.zone &&
                    item.kind === "post" &&
                    item.until > Date.now(),
                )
                .map((item) => [item.x + 20, item.y - 82, 235, 0.94])
            : undefined,
          this.zone
            ? [...(room.state.monsters?.values() ?? [])]
                .filter(
                  (mob) =>
                    mob.zone === this.zone &&
                    mob.night &&
                    !mob.hidden &&
                    mob.hp,
                )
                .map((mob) => [
                  mob.x,
                  mob.y - WHISPERWOOD_MONSTERS[mob.kind].frame * 0.42,
                ])
            : [],
          this.zone ? this.effectLights : [],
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
            .setOrigin(0.5, ART.footBaseline / ART.frame);
          const name = this.add
            .text(player.x, player.y - 174, player.name, {
              fontFamily: "system-ui",
              fontSize: "14px",
              color: session === room.sessionId ? "#ffd68a" : "#f2e9dc",
              stroke: "#15131c",
              strokeThickness: 4,
            })
            .setOrigin(0.5, 1);
          actor = { sprite, name, colors };
          actors.set(session, actor);

          if (session === room.sessionId)
            this.cameras.main.startFollow(sprite, true, 0.15, 0.15);
        }
        const ratio = Math.min(1, dt / 90);
        const { sprite, name } = actor;
        sprite.setPosition(
          Phaser.Math.Linear(sprite.x, player.x, ratio),
          Phaser.Math.Linear(sprite.y, player.y, ratio),
        );
        playerLabels.push({ tag: name, x: sprite.x, y: sprite.y - 170 });
        name.setText(
          (waved.get(session) ?? 0) > performance.now()
            ? `${player.name} ✋`
            : player.name,
        );
        sprite.setDepth(sprite.y);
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
        sprite.setAngle(
          style !== player.pose
            ? Math.sin(Math.min(1, age / 330) * Math.PI) * 8
            : 0,
        );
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
      const duration = event.duration ?? 420;
      if (
        scene.zone &&
        event.amount === undefined &&
        !["dust", "defeated"].includes(event.kind)
      ) {
        const list = (scene.effectLights ??= []);
        const effect = {
          ...event,
          until: performance.now() + duration,
          duration,
        };
        list.push(effect);
        scene.time.delayedCall(duration, () => {
          const i = list.indexOf(effect);
          if (i >= 0) list.splice(i, 1);
        });
      }
      if (event.from) return;
      const color = effectColors[event.kind] ?? effectColors.physical;
      if (event.amount !== undefined) {
        const number = scene.add
          .text(event.x, event.y, `−${event.amount}`, {
            color: `#${color.toString(16).padStart(6, "0")}`,
            fontFamily: "system-ui",
            fontStyle: "bold",
            fontSize: "20px",
            stroke: "#231728",
            strokeThickness: 5,
          })
          .setOrigin(0.5)
          .setDepth(5000);
        scene.tweens.add({
          targets: number,
          y: event.y - 45,
          alpha: 0,
          duration: 620,
          onComplete: () => number.destroy(),
        });
        return;
      }
      const marked = event.kind === "telegraph" || event.kind === "spell-mark";
      const radius = event.radius ?? 30;
      const ring = scene.add
        .ellipse(
          event.x,
          event.y,
          radius * 2,
          marked ? radius * 1.25 : radius,
          color,
          marked ? 0.22 : 0.13,
        )
        .setStrokeStyle(marked ? 3 : 2, color)
        .setDepth(marked ? 2 : 3500);
      scene.tweens.add({
        targets: ring,
        alpha: 0,
        duration: event.duration ?? 380,
        onComplete: () => ring.destroy(),
      });
    },
    talk() {
      const local = room.state?.players?.get(room.sessionId);
      if (!local) return;
      if (
        local.zone ||
        Math.hypot(local.x - WOOD_GATE.x, local.y - WOOD_GATE.y) < 125
      ) {
        room.send("field", "interact");
        return;
      }
      let closest;
      let range = 140;
      for (const [id, name, x, y, line] of TOWNSFOLK) {
        const distance = Phaser.Math.Distance.Between(local.x, local.y, x, y);
        if (distance < range) {
          range = distance;
          closest = [name, line, id];
        }
      }
      if (closest) onNpc(...closest);
      else onNearby("Move closer to talk.");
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
      lighting?.destroy();
      game.destroy(true);
    },
  };
}
