import { Room, ServerError, type Client } from "@colyseus/core";
import { Encoder, MapSchema, Schema, defineTypes } from "@colyseus/schema";
import {
  BALANCE,
  CHAPTER,
  dailyDate,
  lanternTier,
  EQUIPMENT_SLOTS,
  STAT_KEYS,
  TOWNSFOLK,
  autoAllocate,
  deathXpLoss,
  equipmentStats,
  gainXp,
  isVendor,
  itemFor,
  killXp,
  rollDrops,
  statPoints,
  xpNeeded,
  type Allocation,
  type GearStats,
  type Vendor,
  WHISPERWOOD,
  daylight,
  forestWalkable,
  HEARTHHOLD,
  TRAINING,
  walkable,
  type CombatFacing,
  type Job,
} from "@last-lantern/shared";
import { z } from "zod";
import type { PrismaClient } from "../generated/client.js";
import type { accountAuth } from "./auth.js";
import { worldClock } from "./clock.js";
import { Monster, Whisperwood, WoodlandObject } from "./whisperwood.js";
import { PracticeEncounter } from "./encounter.js";
import { filterChat } from "./profanity.js";
import { buy, equip, insert, sell, take, unequip } from "./inventory.js";
import { chapterStep, type ChapterAction } from "./chapter.js";
import { changeProgress, progressFor, type Progress } from "./progression.js";
import { directionFor, positionStep } from "./movement.js";

// The initial snapshot includes static objects and spawns for all ten fields.
Encoder.BUFFER_SIZE = Math.max(Encoder.BUFFER_SIZE, 32 * 1024);

class Player extends Schema {
  id = "";
  name = "";
  race = "";
  job: Job = "Lanternguard";
  level = 1;
  experience = 0;
  allocated: Allocation = {};
  gear: GearStats = {};
  checkpoint = 0;
  protectedUntil = 0;
  zone = 0;
  oil = 0;
  potions = 0;
  defeats = 0;
  guildId: string | null = null;
  targetId = "";
  session = "";
  colors = "{}";
  x = 0;
  y = 0;
  direction: CombatFacing = "down";
  pose = "idle";
  online = true;
  hp = 0;
  maxHp = 0;
  mana = 0;
  maxMana = 0;
  stamina = 100;
  heat = 0;
  resolve = 0;
  shield = 0;
  guarding = false;
}
defineTypes(Player, {
  id: "string",
  name: "string",
  race: "string",
  job: "string",
  level: "uint16",
  experience: "uint32",
  protectedUntil: "float64",
  zone: "uint8",
  oil: "uint16",
  potions: "uint16",
  defeats: "uint16",
  targetId: "string",
  session: "string",
  colors: "string",
  x: "float64",
  y: "float64",
  direction: "string",
  pose: "string",
  online: "boolean",
  hp: "uint16",
  maxHp: "uint16",
  mana: "float32",
  maxMana: "uint16",
  stamina: "float32",
  heat: "uint8",
  resolve: "float32",
  shield: "uint16",
  guarding: "boolean",
});

class Target extends Schema {
  hp = BALANCE.combat.maxTrainingHp;
  maxHp = BALANCE.combat.maxTrainingHp;
  x = TRAINING.x;
  y = TRAINING.y;
  stunUntil = 0;
  tauntedUntil = 0;
}
defineTypes(Target, {
  hp: "uint16",
  maxHp: "uint16",
  x: "uint16",
  y: "uint16",
});

class HubState extends Schema {
  players = new MapSchema<Player>();
  cycle = 0;
  lanternOil = 0;
  questDay = dailyDate();
  lanternLevel: number = HEARTHHOLD.lanternLevel;
  target = new Target();
  monsters = new MapSchema<Monster>();
  woodland = new MapSchema<WoodlandObject>();
}
defineTypes(HubState, {
  players: { map: Player },
  cycle: "uint16",
  lanternOil: "uint32",
  questDay: "uint32",
  lanternLevel: "uint8",
  target: Target,
  monsters: { map: Monster },
  woodland: { map: WoodlandObject },
});

type Options = {
  db: PrismaClient;
  authenticate: ReturnType<typeof accountAuth>["authenticate"];
};
type Connection = {
  id: string;
  client: Client;
  room: Hearthhold;
  player: Player;
};
type Input = { dx: number; dy: number; at: number };
const current = new Map<string, Connection>();
let donatedOil = 0;
const savingProgress = new Map<string, Promise<void>>();

export const worldPlayers = {
  list() {
    return [...current.values()]
      .filter(({ player }) => player.online)
      .map(({ player }) => ({
        name: player.name,
        job: player.job,
      }));
  },
  announce(message: string) {
    for (const { client } of current.values()) client.send("notice", message);
  },
  kick(name: string) {
    const connection = [...current.values()].find(
      ({ player }) => player.name === name,
    );
    if (!connection) return false;
    connection.client.leave(4001, "Removed by a moderator");
    return true;
  },
};
const inputPayload = z.object({
  dx: z.number().int().min(-1).max(1),
  dy: z.number().int().min(-1).max(1),
});
const chatPayload = z.object({
  scope: z.enum(["map", "world", "guild", "whisper"]),
  text: z.string().trim().min(1).max(160),
  target: z.string().max(20).optional(),
});
const emotePayload = z.enum(["wave", "sit"]);
const combatAction = z.union([
  z.literal("basic"),
  z.literal("dodge"),
  z.number().int().min(1).max(6),
]);
const slot = z
  .number()
  .int()
  .min(0)
  .max(BALANCE.progression.bagSlots - 1);
const itemId = z.string().max(40);
const vendorId = z
  .string()
  .refine(isVendor, "Unknown shop") as z.ZodType<Vendor>;
const progressAction = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("read") }),
  z.object({ kind: z.literal("shop"), vendor: vendorId }),
  z.object({ kind: z.literal("buy"), vendor: vendorId, itemId }),
  z.object({ kind: z.literal("sell"), vendor: vendorId, slot, itemId }),
  z.object({ kind: z.literal("equip"), slot, itemId }),
  z.object({
    kind: z.literal("unequip"),
    slot: z.enum(EQUIPMENT_SLOTS),
    itemId,
  }),
  z.object({ kind: z.literal("use"), slot, itemId }),
  z.object({ kind: z.literal("allocate"), stat: z.enum(STAT_KEYS) }),
  z.object({ kind: z.literal("auto"), enabled: z.boolean() }),
]);
type ProgressAction = z.infer<typeof progressAction>;

function potionCount(progress: Progress) {
  return progress.bag.reduce(
    (total, entry) =>
      total + (entry.itemId === "healing-potion" ? entry.quantity : 0),
    0,
  );
}

function nearVendor(player: Player, vendor: Vendor) {
  const npc = TOWNSFOLK.find(([id]) => id === vendor);
  return (
    player.zone === 0 &&
    npc &&
    Math.hypot(player.x - npc[2], player.y - npc[3]) <= 150
  );
}

const chapterRequest = z.enum([
  "opening",
  "skip",
  "garrick",
  "solenne",
  "board",
  "daily-accept",
  "daily-claim",
  "lantern",
  "donate",
]);
const near = (player: Player, point: { x: number; y: number }, radius = 130) =>
  Math.hypot(player.x - point.x, player.y - point.y) <= radius;

export const characterOnline = (id: string) =>
  [...current.values()].some((entry) => entry.id === id) ||
  savingProgress.has(id);

const reservation = z.object({ characterId: z.string().min(1).max(50) });

export class Hearthhold extends Room<{ state: HubState }> {
  maxClients = 40;
  state = new HubState();
  private options!: Options;
  private forest!: Whisperwood;
  private chapterPending = new Map<string, Set<string>>();
  private activeCommands = new Set<string>();
  private progress = new Map<string, Progress>();
  private lastInteraction = new Map<string, number>();
  private encounter!: PracticeEncounter;
  private inputs = new Map<string, Input>();
  private owners = new Map<string, string>();
  private lastChat = new Map<string, number>();
  private lastEmote = new Map<string, number>();
  private saving = false;

  onCreate(options: Options) {
    this.options = options;
    void options.db.lanternFund
      .findUnique({ where: { id: 1 } })
      .then((fund) => {
        donatedOil = Math.max(donatedOil, fund?.oil ?? 0);
      })
      .catch((error: unknown) => this.reportError(error));
    this.forest = new Whisperwood(
      this.state.monsters,
      this.state.woodland,
      (delay, action) => {
        this.clock.setTimeout(action, delay);
      },
      (event) => this.broadcast("combat", event),
    );
    this.encounter = new PracticeEncounter(
      this.state.target,
      {
        once: (delay, action) => {
          this.clock.setTimeout(action, delay);
        },
        emit: (event) => this.broadcast("combat", event),
        current: (session) => {
          const player = this.state.players.get(session);
          return player?.online ? player : undefined;
        },
        players: () =>
          [...this.state.players.values()].filter(
            (player) => player.online && player.hp > 0,
          ),
      },
      Math.random,
      {
        target: (player) => this.forest.target(player),
        walkable: forestWalkable,
        respawn: (member) => {
          this.forest.respawn(member);
          const player = this.state.players.get(member.session);
          if (player) void this.queue(player, () => this.save(player));
        },
        defeated: (member, target) => {
          const player = this.state.players.get(member.session);
          if (player && target instanceof Monster) {
            this.forest.rewardOil(player, target);
            this.reward(player, target);
          }
        },
        practice: (member, mark) => {
          const player = this.state.players.get(member.session);
          const story = player && this.progress.get(player.id)?.chapter;
          if (player && story?.stage === "training" && !(story.practice & mark))
            this.chapter(player, { kind: "practice", mark });
        },
        died: (member) => {
          const player = this.state.players.get(member.session);
          if (player) {
            this.inputs.delete(player.session);
            this.deathPenalty(player);
          }
        },
      },
    );
    this.onMessage("chapter", (client, payload: unknown) => {
      const action = chapterRequest.safeParse(payload);
      const player = this.state.players.get(client.sessionId);
      if (!action.success || !player?.online || !player.hp) return;
      const kind = action.data;
      if (kind === "opening" || kind === "skip") {
        this.chapter(player, { kind });
        return;
      }
      if (player.zone) return;
      if (kind === "garrick" || kind === "solenne") {
        const npc = TOWNSFOLK.find(([id]) => id === kind);
        if (npc && near(player, { x: npc[2], y: npc[3] }, 140))
          this.chapter(player, { kind });
      } else if (
        kind === "board" ||
        kind === "daily-accept" ||
        kind === "daily-claim"
      ) {
        if (!near(player, CHAPTER.board, 105)) return;
        if (kind === "board") client.send("chapter-panel", "board");
        else this.chapter(player, { kind, day: dailyDate() });
      } else if (near(player, CHAPTER.lantern, 115)) {
        if (kind === "lantern") client.send("chapter-panel", "lantern");
        else this.chapter(player, { kind });
      }
    });
    this.onMessage("field", (client, payload: unknown) => {
      const action = z
        .union([
          z.enum(["interact", "post-menu", "light-post"]),
          z.object({ select: z.string().regex(/^\d{1,8}$/) }),
          z.object({ post: z.number().int().min(1).max(10) }),
        ])
        .safeParse(payload);
      const player = this.state.players.get(client.sessionId);
      if (!action.success || !player?.online || !player.hp) return;
      if (typeof action.data === "object" && "select" in action.data) {
        this.forest.select(player, action.data.select);
        return;
      }
      const now = Date.now();
      if (now - (this.lastInteraction.get(client.sessionId) ?? 0) < 350) return;
      this.lastInteraction.set(client.sessionId, now);
      const zone = player.zone;
      const stage = this.progress.get(player.id)?.chapter.stage;
      const checkpoint = player.checkpoint;
      const oil = player.oil;
      const openPost = () => {
        const menu = this.forest.postMenu(player);
        if (menu) {
          client.send("lantern-post", menu);
          if (zone === 1 && stage === "light" && menu.lit)
            this.chapter(player, { kind: "light" });
        }
      };
      let message;
      if (
        action.data === "interact" &&
        zone === 1 &&
        stage === "oil" &&
        near(player, WHISPERWOOD[0].chest, 106)
      ) {
        this.chapter(player, { kind: "collect" });
      } else if (action.data === "interact") {
        const result = this.forest.interact(player);
        if (result === "lantern-post") openPost();
        else message = result;
      } else if (action.data === "post-menu") openPost();
      else if (action.data === "light-post") {
        message = this.forest.lightPost(player);
        openPost();
      } else {
        message = this.forest.teleport(player, action.data.post)
          ? "Travelled to a lantern post."
          : "That lantern post is unavailable.";
      }
      if (message) client.send("notice", message);
      if (zone === 1 && player.zone === 2 && stage === "trail")
        this.chapter(player, { kind: "trail" });
      if (checkpoint !== player.checkpoint || oil !== player.oil)
        void this.queue(player, () => this.save(player));
      player.pose = "idle";
      this.inputs.delete(client.sessionId);
    });
    this.onMessage("combat", (client, payload: unknown) => {
      const action = combatAction.safeParse(payload);
      const player = this.state.players.get(client.sessionId);
      if (action.success && player?.online)
        this.encounter.act(player, action.data);
    });
    this.onMessage("potion", (client) => {
      const player = this.state.players.get(client.sessionId);
      const entry =
        player &&
        this.progress
          .get(player.id)
          ?.bag.find((item) => item.itemId === "healing-potion");
      if (player && entry && player.hp < player.maxHp)
        this.command(client, player, {
          kind: "use",
          slot: entry.slot,
          itemId: entry.itemId,
        });
    });
    this.onMessage("progress", (client, payload: unknown) => {
      const action = progressAction.safeParse(payload);
      const player = this.state.players.get(client.sessionId);
      if (action.success && player?.online)
        this.command(client, player, action.data);
    });
    this.state.cycle = worldClock.read();
    this.clock.setInterval(() => {
      this.state.cycle = worldClock.read();
      this.state.lanternOil = donatedOil;
      this.state.questDay = dailyDate();
      this.state.lanternLevel = lanternTier(
        donatedOil,
        HEARTHHOLD.lanternLevel,
      ).level;
    }, 500);
    this.onMessage("move", (client, payload: unknown) => {
      const valid = inputPayload.safeParse(payload);
      const now = Date.now();
      if (
        !valid.success ||
        now - (this.inputs.get(client.sessionId)?.at ?? 0) < 40
      )
        return;
      this.inputs.set(client.sessionId, { ...valid.data, at: now });
    });
    this.onMessage("emote", (client, payload: unknown) => {
      const valid = emotePayload.safeParse(payload);
      const entity = this.state.players.get(client.sessionId);
      const now = Date.now();
      if (
        !entity ||
        !valid.success ||
        now - (this.lastEmote.get(client.sessionId) ?? 0) < 800
      )
        return;
      this.lastEmote.set(client.sessionId, now);
      this.inputs.delete(client.sessionId);
      entity.pose =
        valid.data === "sit" && entity.pose !== "sit" ? "sit" : "idle";
      if (valid.data === "wave")
        this.broadcast("emote", { session: client.sessionId, kind: "wave" });
    });
    this.onMessage("chat", (client, payload: unknown) =>
      this.chat(client, payload),
    );
    this.setSimulationInterval(() => this.step(), 50);
    this.clock.setInterval(
      () =>
        void this.autosave().catch((error: unknown) => this.reportError(error)),
      15_000,
    );
  }

  async onAuth(_client: Client, input: unknown, context: { token?: string }) {
    const { characterId } = reservation.parse(input);
    const { account } = await this.options.authenticate(
      context.token ? `Bearer ${context.token}` : undefined,
    );
    const saved = await this.options.db.character.findFirst({
      where: { id: characterId, accountId: account.id },
    });
    if (!saved) throw new ServerError(403, "Character not available");
    await savingProgress.get(saved.id);
    return progressFor(this.options.db, saved.id);
  }

  onJoin(
    client: Client,
    _input: unknown,
    { saved, progress }: Awaited<ReturnType<Hearthhold["onAuth"]>>,
  ) {
    const prior = current.get(saved.accountId);
    if (prior?.id === saved.id)
      progress = prior.room.progress.get(saved.id) ?? progress;
    const savedZone = WHISPERWOOD.findIndex((map) => map.id === saved.map) + 1;
    const zone = prior?.id === saved.id ? prior.player.zone : savedZone;
    const position =
      prior?.id === saved.id
        ? prior.player
        : (
              zone
                ? forestWalkable(zone, saved.x, saved.y)
                : walkable(saved.x, saved.y)
            )
          ? saved
          : zone
            ? WHISPERWOOD[zone - 1].west
            : HEARTHHOLD.spawn;
    const player = new Player().assign({
      id: saved.id,
      name: saved.name,
      race: saved.race,
      job: saved.job === "Emberweaver" ? "Emberweaver" : "Lanternguard",
      session: client.sessionId,
      level: progress.level,
      guildId: saved.guildId,
      experience: progress.experience,
      protectedUntil: saved.protectedUntil,
      allocated: progress.allocated,
      gear: equipmentStats(progress.equipment),
      potions: potionCount(progress),
      defeats: prior?.id === saved.id ? prior.player.defeats : 0,
      zone,
      oil: prior?.id === saved.id ? prior.player.oil : saved.oil,
      checkpoint:
        prior?.id === saved.id ? prior.player.checkpoint : saved.checkpoint,
      colors: JSON.stringify(saved.appearance),
      x: position.x,
      y: position.y,
    });
    this.owners.set(client.sessionId, saved.accountId);
    current.set(saved.accountId, { id: saved.id, client, room: this, player });
    this.progress.set(player.id, progress);
    this.encounter.join(player);
    if (prior?.id === player.id) {
      this.encounter.inherit(player, prior.player, prior.room.encounter);
    } else if (saved.respawnPending) {
      this.forest.respawn(player);
      player.protectedUntil = Date.now() + BALANCE.progression.protectionMs;
      void this.queue(player, () => this.save(player));
    }
    this.state.players.set(client.sessionId, player);
    client.send("progress", progress);
    if (prior) prior.client.leave(4001, "Account active in another connection");
  }

  async onDrop(client: Client, code?: number) {
    this.inputs.delete(client.sessionId);
    const player = this.state.players.get(client.sessionId);
    if (player) {
      player.online = false;
      if (player.pose === "walk") player.pose = "idle";
    }
    const owner = this.owners.get(client.sessionId);
    if (code !== 4001 && owner && current.get(owner)?.client === client) {
      try {
        await this.allowReconnection(client, 60);
      } catch {
        /* Expiry triggers onLeave. */
      }
    }
  }

  onReconnect(client: Client) {
    const owner = this.owners.get(client.sessionId);
    const connection = owner ? current.get(owner) : undefined;
    if (
      !connection ||
      connection.client.sessionId !== client.sessionId ||
      connection.room !== this
    ) {
      client.leave(4001);
    } else {
      connection.client = client;
      connection.player.online = true;
      const progress = this.progress.get(connection.id);
      if (progress) client.send("progress", progress);
    }
  }

  async onLeave(client: Client) {
    this.encounter.remove(client.sessionId);
    this.inputs.delete(client.sessionId);
    this.lastChat.delete(client.sessionId);
    this.lastEmote.delete(client.sessionId);
    this.lastInteraction.delete(client.sessionId);
    const player = this.state.players.get(client.sessionId);
    this.state.players.delete(client.sessionId);
    if (
      player &&
      ![...this.state.players.values()].some(
        (member) => member.id === player.id,
      )
    )
      this.progress.delete(player.id);
    if (player) this.forest.leave(player);
    const owner = this.owners.get(client.sessionId);
    this.owners.delete(client.sessionId);
    if (
      player &&
      owner &&
      current.get(owner)?.client.sessionId === client.sessionId &&
      current.get(owner)?.room === this
    ) {
      current.delete(owner);
      await this.queue(player, () => this.save(player));
    }
  }

  private step() {
    const now = Date.now();
    const online = [...this.state.players.values()].filter(
      (player) => player.online,
    );
    this.encounter.tick(online, now);
    this.forest.tick(
      online,
      this.encounter,
      daylight(this.state.cycle).phase === "night",
      now,
    );
    this.state.players.forEach((player, session) => {
      if (
        !player.online ||
        !player.hp ||
        this.encounter.frozen(player, now) ||
        this.encounter.posing(player, now)
      )
        return;
      if (!["idle", "walk", "sit"].includes(player.pose)) player.pose = "idle";
      const input = this.inputs.get(session);
      if (!input || now - input.at > 300 || (!input.dx && !input.dy)) {
        if (player.pose === "walk") player.pose = "idle";
        return;
      }
      player.direction = directionFor(input.dx, input.dy);
      const next = positionStep(
        player.x,
        player.y,
        input.dx * (player.guarding ? 0.5 : 1),
        input.dy * (player.guarding ? 0.5 : 1),
        0.05,
        player.zone ? (x, y) => forestWalkable(player.zone, x, y) : walkable,
      );
      player.pose =
        next.x !== player.x || next.y !== player.y ? "walk" : "idle";
      if (
        player.zone ||
        Math.hypot(next.x - this.state.target.x, next.y - this.state.target.y) >
          TRAINING.radius
      ) {
        player.x = next.x;
        player.y = next.y;
      }
    });
  }

  private chat(client: Client, payload: unknown) {
    const valid = chatPayload.safeParse(payload);
    const sender = this.state.players.get(client.sessionId);
    const now = Date.now();
    if (
      !valid.success ||
      !sender ||
      now - (this.lastChat.get(client.sessionId) ?? 0) < 1000
    )
      return;
    this.lastChat.set(client.sessionId, now);
    const { scope, text, target } = valid.data;
    const message = {
      scope,
      from: sender.name,
      text: filterChat(text),
      to: target,
    };
    if (scope === "map")
      for (const entry of current.values())
        if (entry.room === this && entry.player.zone === sender.zone)
          entry.client.send("chat", message);
    if (scope === "world")
      for (const entry of current.values()) entry.client.send("chat", message);
    if (scope === "guild") {
      if (!sender.guildId) {
        client.send("notice", "Join a guild to use guild chat.");
        return;
      }
      for (const entry of current.values())
        if (entry.player.guildId === sender.guildId)
          entry.client.send("chat", message);
    }
    if (scope === "whisper") {
      const recipient = [...current.values()].find(
        (entry) => entry.player.name === target,
      );
      if (!recipient) {
        client.send("notice", "Player not online");
        return;
      }
      if (recipient.client !== client) recipient.client.send("chat", message);
      client.send("chat", message);
    }
  }

  private queue(player: Player, job: () => Promise<void>) {
    const pending = (savingProgress.get(player.id) ?? Promise.resolve())
      .then(job)
      .catch((error: unknown) => this.reportError(error));
    savingProgress.set(player.id, pending);
    void pending.then(() => {
      if (savingProgress.get(player.id) === pending)
        savingProgress.delete(player.id);
    });
    return pending;
  }

  private publish(
    player: Player,
    progress: Progress,
    owner: string | undefined,
  ) {
    const connection = owner ? current.get(owner) : undefined;
    if (connection?.id !== player.id) return;
    const { client, player: live, room } = connection;
    room.progress.set(live.id, progress);
    live.level = progress.level;
    live.experience = progress.experience;
    live.potions = potionCount(progress);
    live.allocated = progress.allocated;
    live.gear = equipmentStats(progress.equipment);
    room.encounter.refresh(live);
    if (live.online) client.send("progress", progress);
  }

  private command(client: Client, player: Player, action: ProgressAction) {
    const live = this.progress.get(player.id);
    if (!live) return;
    if (action.kind === "read") {
      client.send("progress", live);
      return;
    }
    if ("vendor" in action && !nearVendor(player, action.vendor)) {
      client.send("notice", "Move closer to the shopkeeper.");
      return;
    }
    if (!player.hp) return;
    if (action.kind === "shop") {
      client.send("shop", action.vendor);
      return;
    }
    const owner = this.owners.get(player.session);
    if (this.activeCommands.has(player.id)) return;
    this.activeCommands.add(player.id);
    void this.queue(player, async () => {
      try {
        const result = await changeProgress(
          this.options.db,
          player.id,
          (progress) => {
            if (
              !owner ||
              current.get(owner)?.player !== player ||
              !player.online ||
              !player.hp
            )
              return { error: "Action unavailable." };
            if ("vendor" in action && !nearVendor(player, action.vendor))
              return { error: "Move closer to the shopkeeper." };
            if (action.kind === "allocate") {
              if (
                progress.autoAssign ||
                statPoints(progress.level, progress.allocated) <= 0
              )
                return { error: "No stat points available." };
              progress.allocated[action.stat] =
                (progress.allocated[action.stat] ?? 0) + 1;
              return { value: undefined };
            }
            if (action.kind === "auto") {
              progress.autoAssign = action.enabled;
              if (action.enabled)
                progress.allocated = autoAllocate(
                  player.job,
                  progress.level,
                  progress.allocated,
                );
              return { value: undefined };
            }
            if (action.kind === "buy") {
              const error = buy(
                progress,
                action.vendor,
                action.itemId,
                this.state.lanternLevel,
              );
              return error ? { error } : { value: undefined, items: true };
            }
            if (action.kind === "unequip") {
              if (
                !progress.equipment.some(
                  (entry) =>
                    entry.slot === action.slot &&
                    entry.itemId === action.itemId,
                )
              )
                return { error: "That equipment slot changed." };
              return unequip(progress, action.slot)
                ? { value: undefined, items: true }
                : { error: "Your bag is full." };
            }
            const entry = progress.bag.find(
              (item) =>
                item.slot === action.slot && item.itemId === action.itemId,
            );
            if (!entry) return { error: "That bag slot changed." };
            if (action.kind === "equip")
              return equip(progress, player.job, entry)
                ? { value: undefined, items: true }
                : { error: "Your job cannot equip this item." };
            if (action.kind === "sell") {
              const error = sell(progress, entry);
              return error ? { error } : { value: undefined, items: true };
            }
            const effect = itemFor(entry.itemId)?.effect;
            if (!effect) return { error: "That item cannot be used." };
            if (effect === "heal" && player.hp === player.maxHp)
              return { error: "HP is already full." };
            if (effect === "recall" && !player.zone)
              return { error: "You are already in Hearthhold." };
            take(progress.bag, entry);
            return { value: effect, items: true };
          },
        );
        if ("error" in result) {
          client.send("notice", result.error);
          return;
        }
        this.publish(player, result.progress, owner);
        const latest = owner && current.get(owner);
        if (!latest || latest.id !== player.id) return;
        const live = latest.player;
        if (result.value === "heal" && live.hp) {
          const amount = Math.min(
            live.maxHp - live.hp,
            Math.ceil(live.maxHp * 0.4),
          );
          live.hp += amount;
          latest.room.broadcast("combat", {
            owner: live.session,
            zone: live.zone,
            kind: "heal",
            x: live.x,
            y: live.y - 47,
            amount,
          });
        } else if (result.value === "oil") {
          live.oil++;
          await latest.room.save(live);
        } else if (result.value === "recall" && live.hp) {
          Object.assign(live, HEARTHHOLD.spawn, {
            zone: 0,
            pose: "idle",
            targetId: "",
          });
          latest.room.inputs.delete(live.session);
          await latest.room.save(live);
        }
      } finally {
        this.activeCommands.delete(player.id);
      }
    });
  }

  private chapter(player: Player, action: ChapterAction) {
    const owner = this.owners.get(player.session);
    const tracked = this.progress.get(player.id)?.chapter;
    if (!tracked) return;
    const pending = this.chapterPending.get(player.id) ?? new Set<string>();
    const key =
      action.kind === "practice" ? `practice-${action.mark}` : action.kind;
    if (pending.has(key)) return;
    pending.add(key);
    this.chapterPending.set(player.id, pending);
    void this.queue(player, async () => {
      try {
        const result = await changeProgress(
          this.options.db,
          player.id,
          (progress) => {
            // Spatial claims must still be valid when processed.
            if (
              action.kind === "donate" &&
              (current.get(owner ?? "")?.player !== player ||
                !player.online ||
                !player.hp ||
                player.zone ||
                !near(player, CHAPTER.lantern, 115))
            )
              return { error: "unavailable" };
            const outcome = chapterStep(progress.chapter, action, player.oil);
            if (!outcome) return { error: "unchanged" };
            const before = progress.level;
            Object.assign(
              progress,
              gainXp(progress.level, progress.experience, outcome.xp),
            );
            progress.gold += outcome.gold;
            if (progress.autoAssign)
              progress.allocated = autoAllocate(
                player.job,
                progress.level,
                progress.allocated,
              );
            return {
              value: { ...outcome, before },
              quest: true,
              oil: outcome.oil ? player.oil + outcome.oil : undefined,
              donation: outcome.donation,
            };
          },
        );
        if ("error" in result || !result.value) return;
        if (result.fund) {
          donatedOil = Math.max(donatedOil, result.fund.oil);
          this.state.lanternOil = donatedOil;
          this.state.lanternLevel = lanternTier(
            donatedOil,
            HEARTHHOLD.lanternLevel,
          ).level;
        }
        const latest = owner && current.get(owner);
        const live = latest && latest.id === player.id ? latest.player : player;
        live.oil += result.value.oil;
        this.publish(player, result.progress, owner);
        if (
          latest &&
          latest.id === player.id &&
          result.progress.level > result.value.before
        )
          latest.room.broadcast("combat", {
            owner: live.session,
            zone: live.zone,
            kind: "level-up",
            x: live.x,
            y: live.y,
            level: result.progress.level,
          });
      } finally {
        pending.delete(key);
        if (!pending.size) this.chapterPending.delete(player.id);
      }
    });
  }

  private reward(player: Player, monster: Monster) {
    const boss = monster.kind === "grandmother-bark";
    const { x, y, zone, night, level } = monster;
    const day = dailyDate();
    const owner = this.owners.get(player.session);
    void this.queue(player, async () => {
      const result = await changeProgress(
        this.options.db,
        player.id,
        (progress) => {
          const quest = Boolean(
            chapterStep(progress.chapter, { kind: "kill", day }, player.oil),
          );
          const before = progress.level;
          const xp = xpNeeded(before)
            ? killXp(before, level, night, this.state.lanternLevel)
            : 0;
          Object.assign(progress, gainXp(before, progress.experience, xp));
          if (progress.autoAssign)
            progress.allocated = autoAllocate(
              player.job,
              progress.level,
              progress.allocated,
            );
          const loot = rollDrops(level, boss);
          progress.gold += loot.gold;
          const collected = loot.items.filter(({ itemId, quantity }) =>
            insert(progress.bag, itemId, quantity),
          );
          return {
            value: { ...loot, before, xp, collected },
            items: collected.length > 0,
            quest,
          };
        },
      );
      if ("error" in result) return;
      this.publish(player, result.progress, owner);
      const { before, collected, items, gold, xp } = result.value;
      const latest = owner && current.get(owner);
      if (!latest || latest.id !== player.id) return;
      const live = latest.player;
      if (night) await latest.room.save(live);
      const noteworthy = collected.reduce<
        (typeof collected)[number] | undefined
      >((best, entry) => {
        const order = ["common", "rare", "epic", "legendary"];
        const rank = (id: string) =>
          order.indexOf(itemFor(id)?.rarity ?? "common");
        return !best || rank(entry.itemId) >= rank(best.itemId) ? entry : best;
      }, undefined);
      this.broadcast("combat", {
        owner: live.session,
        zone,
        kind: "item-loot",
        x,
        y,
        rarity: noteworthy ? itemFor(noteworthy.itemId)?.rarity : "common",
        label: noteworthy ? itemFor(noteworthy.itemId)?.name : undefined,
      });
      latest.client.send(
        "notice",
        [
          xp ? `+${xp} XP` : "",
          `+${gold} gold`,
          ...collected.map(
            ({ itemId, quantity }) => `${itemFor(itemId)?.name} ×${quantity}`,
          ),
          collected.length < items.length
            ? "Bag full · some loot left behind"
            : "",
        ]
          .filter(Boolean)
          .join(" · "),
      );
      if (result.progress.level > before)
        latest.room.broadcast("combat", {
          owner: live.session,
          zone: live.zone,
          kind: "level-up",
          x: live.x,
          y: live.y,
          level: result.progress.level,
        });
    });
  }

  private deathPenalty(player: Player) {
    const owner = this.owners.get(player.session);
    void this.queue(player, async () => {
      const result = await changeProgress(
        this.options.db,
        player.id,
        (progress) => {
          const lost = deathXpLoss(progress.level, progress.experience);
          progress.experience -= lost;
          return { value: lost };
        },
      );
      if ("error" in result) return;
      this.publish(player, result.progress, owner);
      const latest = owner && current.get(owner);
      await this.save(
        latest && latest.id === player.id ? latest.player : player,
      );
      if (result.value && latest && latest.id === player.id)
        latest.client.send("notice", `Defeated · ${result.value} XP lost`);
    });
  }

  private async autosave() {
    if (this.saving) return;
    this.saving = true;
    try {
      await Promise.all(
        [...this.state.players.entries()].map(([session, player]) => {
          const owner = this.owners.get(session);
          if (owner && current.get(owner)?.player === player)
            return this.queue(player, () => this.save(player));
        }),
      );
    } finally {
      this.saving = false;
    }
  }

  private async save(player: Player) {
    await this.options.db.character.updateMany({
      where: { id: player.id },
      data: {
        x: Math.round(player.x),
        y: Math.round(player.y),
        map: WHISPERWOOD[player.zone - 1]?.id ?? "hearthhold",
        oil: player.oil,
        checkpoint: player.checkpoint,
        respawnPending: !player.hp,
        protectedUntil: player.protectedUntil,
      },
    });
  }

  private reportError(error: unknown) {
    console.error(
      "Hearthhold persistence failed",
      error instanceof Error ? error.name : "unknown",
    );
  }
}
