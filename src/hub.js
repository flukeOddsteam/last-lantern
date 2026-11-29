import Phaser from "phaser";
import {
  ART,
  ARTWORK,
  HEARTHHOLD,
  TOWNSFOLK,
  characterArtwork,
  walkable,
} from "@last-lantern/shared";
import { hairTextures } from "./hairstyles.js";
import { lightingLayer } from "./lighting.js";
import { recolor } from "./palette.js";

const artRoot = new URL(`${import.meta.env.BASE_URL}art/`, location.href);
const artSets = Object.values(ARTWORK)
  .flatMap(Object.values)
  .flatMap((art) => [art, `${art}-b`]);
const facings = ["down", "up", "right", "left"];
const poses = ["idle", "walk", "sit"];
const boards = [
  ["quest", 675, 680],
  ["bounty", 727, 621],
  ["notice", 908, 645],
  ["board", 917, 1010],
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
  onReady,
  onLoading,
  onLoadError,
  onPhase,
  settings,
}) {
  let lighting;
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

      this.load.image(
        "hair-styles",
        new URL("hearthhold/hair.png", artRoot).href,
      );
      this.load.json("terrain", new URL("plaza-64.json", artRoot).href);
      this.load.image("tiles", new URL("plaza-64.png", artRoot).href);
      for (const set of artSets) {
        const spriteRoot = new URL(`${set}/`, artRoot);
        this.load.json(set, new URL("sprite.json", spriteRoot).href);
        for (const pose of poses)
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
      this.hairStyle = hairTextures(
        this.textures.get("hair-styles").getSourceImage(),
      );
      const terrain = this.cache.json.get("terrain").resources;
      const tiles = this.textures.get("tiles");
      for (const [name, rect] of Object.entries(terrain))
        tiles.add(name, 0, ...rect.slice(1, 5));
      for (let row = 0; row < HEARTHHOLD.rows; row++)
        for (let col = 0; col < HEARTHHOLD.columns; col++) {
          const x = col * ART.tile + ART.tile / 2;
          const y = row * ART.tile + ART.tile / 2;
          const core =
            Math.abs(x - HEARTHHOLD.spawn.x) < 190 || Math.abs(y - 700) < 84;
          const sample = (row * 11 + col * 7) % 4;
          const key =
            walkable(x, y) || core
              ? `hearthhold_${core ? sample : 4 + (sample % 2)}`
              : `whisperwood_${sample}`;
          this.add.image(x, y, "tiles", key);
        }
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
          this.add
            .image(
              landmark.x - 64 + frame[5],
              landmark.y - 111 + frame[6],
              "tiles",
              prop,
            )
            .setOrigin(0)
            .setDepth(landmark.y);
          const prefix =
            landmark.kind === "lantern" ? "lantern_3" : "campfire_0";
          this.flames.push({
            landmark,
            prefix,
            sprite: this.add
              .image(0, 0, "tiles", `${prefix}_0_glow`)
              .setOrigin(0)
              .setDepth(landmark.y + 0.5),
          });
        }
        if (!prop)
          this.add
            .image(landmark.x, landmark.y, `town:${landmark.kind}`)
            .setOrigin(0.5, 1)
            .setDepth(landmark.y);
        const text = landmark.name;
        this.add
          .text(landmark.x, landmark.y + 18, text, {
            fontFamily: "system-ui",
            fontSize: "13px",
            color: "#f4e5ca",
            backgroundColor: "#27212ddb",
            padding: { x: 5, y: 3 },
          })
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
      for (let index = 0; index < 32; index++) {
        const angle = (index * Math.PI) / 16;
        const x = Math.round(832 + 748 * Math.cos(angle));
        const y = Math.round(704 + 618 * Math.sin(angle));
        if (Math.abs(x - 832) < 75 && y > 1200) continue;
        this.add.image(x, y, "town:palisade").setOrigin(0.5, 1).setDepth(y);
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

      for (const { landmark, prefix, sprite } of this.flames) {
        const key = `${prefix}_${Math.floor(time / 130) % 6}_glow`;
        const flame = this.terrain[key];
        if (flame)
          sprite
            .setFrame(key)
            .setPosition(
              landmark.x - 64 + flame[5],
              landmark.y - 111 + flame[6],
            );
      }
      const snapshot = room.state?.players;
      if (!snapshot) return;
      if (time - lastLight >= 32) {
        lastLight = time;
        const nextPhase = lighting.draw(
          this.cameras.main,
          room.state.cycle ?? 120,
          snapshot.get(room.sessionId),
          settings().lighting,
        );
        if (nextPhase !== shownPhase) {
          shownPhase = nextPhase;
          onPhase(nextPhase);
        }
      }
      let present = 0;
      for (const [session, player] of snapshot.entries()) {
        if (!player.online) continue;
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
        name.setPosition(sprite.x, sprite.y - 170);
        name.setText(
          (waved.get(session) ?? 0) > performance.now()
            ? `${player.name} ✋`
            : player.name,
        );
        sprite.setDepth(sprite.y);
        name.setDepth(2000 + sprite.y);
        const clip = manifest.clips[player.pose];
        const frame = Math.floor((time * clip.fps) / 1000) % clip.frames;
        sprite.setTexture(
          this.variant(
            `${set}:${player.pose}_${player.direction}`,
            actor.colors,
            manifest,
            player.direction,
            player.pose,
          ),
          frame,
        );
      }
      for (const [session, actor] of actors)
        if (!snapshot.get(session)?.online) {
          actor.sprite.destroy();
          actor.name.destroy();
          actors.delete(session);
        }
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
    height: Math.min(innerHeight * 0.58, 510),
    pixelArt: true,
    roundPixels: true,
    backgroundColor: "#211e2b",
    scale: { mode: Phaser.Scale.RESIZE },
    scene: Plaza,
    render: { antialias: false },
  });
  return {
    talk() {
      const local = room.state?.players?.get(room.sessionId);
      if (!local) return;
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
