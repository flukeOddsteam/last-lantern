import { Room, ServerError, type Client } from "@colyseus/core";
import { Encoder, MapSchema, Schema, defineTypes } from "@colyseus/schema";
import {
  BALANCE,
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
import { directionFor, positionStep } from "./movement.js";

// The initial snapshot includes static objects and spawns for all ten fields.
Encoder.BUFFER_SIZE = Math.max(Encoder.BUFFER_SIZE, 32 * 1024);

class Player extends Schema {
  id = "";
  name = "";
  race = "";
  job: Job = "Lanternguard";
  level = 1;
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
  zone: "uint8",
  oil: "uint16",
  potions: "uint8",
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
  target = new Target();
  monsters = new MapSchema<Monster>();
  woodland = new MapSchema<WoodlandObject>();
}
defineTypes(HubState, {
  players: { map: Player },
  cycle: "uint16",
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
const reservation = z.object({ characterId: z.string().min(1).max(50) });

export class Hearthhold extends Room<{ state: HubState }> {
  maxClients = 40;
  state = new HubState();
  private options!: Options;
  private forest!: Whisperwood;
  private usingPotion = new Set<string>();
  private lastInteraction = new Map<string, number>();
  private encounter!: PracticeEncounter;
  private inputs = new Map<string, Input>();
  private owners = new Map<string, string>();
  private lastChat = new Map<string, number>();
  private lastEmote = new Map<string, number>();
  private saving = false;

  onCreate(options: Options) {
    this.options = options;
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
        respawn: (player) => this.forest.respawn(player),
      },
    );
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
      const openPost = () => {
        const menu = this.forest.postMenu(player);
        if (menu) client.send("lantern-post", menu);
      };
      let message;
      if (action.data === "interact") {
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
      if (player?.online)
        void this.potion(player).catch((error: unknown) =>
          this.reportError(error),
        );
    });
    this.state.cycle = worldClock.read();
    this.clock.setInterval(() => {
      this.state.cycle = worldClock.read();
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
    const potion = await this.options.db.inventory.upsert({
      where: { characterId_slot: { characterId: saved.id, slot: 0 } },
      create: {
        characterId: saved.id,
        slot: 0,
        itemId: "healing-potion",
        quantity: 3,
      },
      update: {},
    });
    return {
      ...saved,
      potions: potion.itemId === "healing-potion" ? potion.quantity : 0,
    };
  }

  onJoin(
    client: Client,
    _input: unknown,
    saved: Awaited<ReturnType<Hearthhold["onAuth"]>>,
  ) {
    const prior = current.get(saved.accountId);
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
      level: saved.level,
      guildId: saved.guildId,
      potions: saved.potions,
      defeats: prior?.id === saved.id ? prior.player.defeats : 0,
      zone,
      oil: prior?.id === saved.id ? prior.player.oil : 0,
      colors: JSON.stringify(saved.appearance),
      x: position.x,
      y: position.y,
    });
    this.owners.set(client.sessionId, saved.accountId);
    current.set(saved.accountId, { id: saved.id, client, room: this, player });
    this.encounter.join(player);
    this.state.players.set(client.sessionId, player);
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
      await this.save(player);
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
          25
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

  private async potion(player: Player) {
    if (
      !player.hp ||
      player.hp === player.maxHp ||
      !player.potions ||
      this.usingPotion.has(player.id)
    )
      return;
    this.usingPotion.add(player.id);
    try {
      const [spent] = await this.options.db.inventory.updateManyAndReturn({
        where: {
          characterId: player.id,
          itemId: "healing-potion",
          slot: 0,
          quantity: { gt: 0 },
        },
        data: { quantity: { decrement: 1 } },
      });
      if (!spent) {
        player.potions = 0;
        return;
      }
      const owner = this.owners.get(player.session);
      const live = (owner && current.get(owner)?.player) || player;
      const recipient = live.id === player.id ? live : player;
      recipient.potions = spent.quantity;
      if (!recipient.hp) return;
      const amount = Math.min(
        recipient.maxHp - recipient.hp,
        Math.ceil(recipient.maxHp * 0.4),
      );
      recipient.hp += amount;
      if (amount)
        this.broadcast("combat", {
          owner: recipient.session,
          zone: recipient.zone,
          kind: "heal",
          x: recipient.x,
          y: recipient.y - 47,
          amount,
        });
    } finally {
      this.usingPotion.delete(player.id);
    }
  }

  private async autosave() {
    if (this.saving) return;
    this.saving = true;
    try {
      await Promise.all(
        [...this.state.players.entries()].map(([session, player]) => {
          const owner = this.owners.get(session);
          if (owner && current.get(owner)?.player === player)
            return this.save(player);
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
