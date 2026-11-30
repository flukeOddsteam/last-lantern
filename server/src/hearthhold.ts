import { Room, ServerError, type Client } from "@colyseus/core";
import { MapSchema, Schema, defineTypes } from "@colyseus/schema";
import {
  BALANCE,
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
import { PracticeEncounter } from "./encounter.js";
import { filterChat } from "./profanity.js";
import { directionFor, positionStep } from "./movement.js";

class Player extends Schema {
  id = "";
  name = "";
  race = "";
  job: Job = "Lanternguard";
  level = 1;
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
}
defineTypes(HubState, {
  players: { map: Player },
  cycle: "uint16",
  target: Target,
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
  scope: z.enum(["map", "world", "whisper"]),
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
  private encounter!: PracticeEncounter;
  private inputs = new Map<string, Input>();
  private owners = new Map<string, string>();
  private lastChat = new Map<string, number>();
  private lastEmote = new Map<string, number>();
  private saving = false;

  onCreate(options: Options) {
    this.options = options;
    this.encounter = new PracticeEncounter(this.state.target, {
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
    });
    this.onMessage("combat", (client, payload: unknown) => {
      const action = combatAction.safeParse(payload);
      const player = this.state.players.get(client.sessionId);
      if (action.success && player?.online)
        this.encounter.act(player, action.data);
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
    return saved;
  }

  onJoin(
    client: Client,
    _input: unknown,
    saved: Awaited<ReturnType<Hearthhold["onAuth"]>>,
  ) {
    const prior = current.get(saved.accountId);
    const position =
      prior?.id === saved.id
        ? prior.player
        : walkable(saved.x, saved.y)
          ? saved
          : HEARTHHOLD.spawn;
    const player = new Player().assign({
      id: saved.id,
      name: saved.name,
      race: saved.race,
      job: saved.job === "Emberweaver" ? "Emberweaver" : "Lanternguard",
      session: client.sessionId,
      level: saved.level,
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
    const player = this.state.players.get(client.sessionId);
    this.state.players.delete(client.sessionId);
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
      );
      player.pose =
        next.x !== player.x || next.y !== player.y ? "walk" : "idle";
      if (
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
    if (scope === "map") this.broadcast("chat", message);
    if (scope === "world")
      for (const entry of current.values()) entry.client.send("chat", message);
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
      data: { x: Math.round(player.x), y: Math.round(player.y) },
    });
  }

  private reportError(error: unknown) {
    console.error(
      "Hearthhold persistence failed",
      error instanceof Error ? error.name : "unknown",
    );
  }
}
