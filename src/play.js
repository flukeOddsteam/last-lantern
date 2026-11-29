import "./play.css";
import { Client } from "@colyseus/sdk";
import {
  HAIRSTYLES,
  PALETTE_SLOTS,
  characterArtwork,
} from "@last-lantern/shared";
import { hairTextures } from "./hairstyles.js";
import { recolor } from "./palette.js";

const $ = (id) => document.getElementById(id);
const api =
  import.meta.env.VITE_API_URL ||
  `${location.protocol}//${location.hostname}:${location.port === "4180" ? "27568" : "2567"}`;
const client = new Client(api);
const artRoot = new URL(`${import.meta.env.BASE_URL}art/`, location.href);
let previewRequest = 0;
const hash = new URLSearchParams(location.hash.slice(1));
const refreshStorageKey = "last-lantern.refresh";
let accessToken;
let room;
let world;
let ramp;
let preview;
let previewHair;
let entryGeneration = 0;
let refreshing;
let moderator = false;
let settings = {
  language: "en",
  lighting: "full",
  effects: true,
  movement: "both",
};
let phase;
let audio;
const thai = { dawn: "รุ่งสาง", day: "กลางวัน", dusk: "พลบค่ำ", night: "กลางคืน" };
const text = (en, th) => (settings.language === "th" ? th : en);

function chime() {
  if (!settings.effects || !audio || audio.state !== "running") return;
  const oscillation = audio.createOscillator();
  const gain = audio.createGain();
  oscillation.type = "sine";
  oscillation.frequency.value = 587.33;
  gain.gain.setValueAtTime(0.07, audio.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.27);
  oscillation.connect(gain).connect(audio.destination);
  oscillation.start();
  oscillation.stop(audio.currentTime + 0.28);
}
document.addEventListener(
  "pointerdown",
  () => {
    if (!settings.effects || typeof AudioContext === "undefined") return;
    audio ??= new AudioContext();
    void audio.resume().catch(() => {});
  },
  { passive: true, once: true },
);

function setPhase(value) {
  if (phase && value !== phase) chime();
  phase = value;
  $("world-time").textContent = text(
    value[0].toUpperCase() + value.slice(1),
    thai[value],
  );
}

function applyPreferences(result) {
  settings = result.settings;
  moderator = result.moderator;
  document.documentElement.lang = settings.language;
  $("entry").querySelector("h1").textContent = text(
    "Enter Hearthhold",
    "เข้าสู่เฮิร์ทโฮลด์",
  );
  $("characters").querySelector("h1").textContent = text(
    "Choose your character",
    "เลือกตัวละคร",
  );
  $("open-settings").textContent = text("Settings", "การตั้งค่า");
  $("logout").textContent = text("Sign out", "ออกจากระบบ");
  $("open-admin").hidden = !moderator;
  if (phase) setPhase(phase);
}

function feedback(message) {
  $("feedback").textContent = message;
}
function guarded(action) {
  return async (event) => {
    event?.preventDefault();
    const button = event?.submitter;
    if (button) button.disabled = true;
    try {
      await action(event);
    } catch (error) {
      feedback(
        error instanceof Error
          ? error.message.replaceAll("_", " ")
          : "Request failed",
      );
    } finally {
      if (button) button.disabled = false;
    }
  };
}
async function request(path, body, authed = true, retry = true) {
  const headers = new Headers();
  if (accessToken && authed)
    headers.set("Authorization", `Bearer ${accessToken}`);
  if (body !== undefined) headers.set("Content-Type", "application/json");
  const result = await fetch(`${api}/api/${path}`, {
    headers,
    method: body === undefined ? "GET" : "POST",
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (
    result.status === 401 &&
    authed &&
    retry &&
    sessionStorage.getItem(refreshStorageKey)
  ) {
    refreshing ??= request(
      "auth/refresh",
      { token: sessionStorage.getItem(refreshStorageKey) },
      false,
    )
      .then(stash)
      .finally(() => {
        refreshing = undefined;
      });
    await refreshing;
    return request(path, body, true, false);
  }
  if (result.status === 204) return;
  const data = await result.json();
  if (!result.ok)
    throw new Error(data.error || `Request failed (${result.status})`);
  return data;
}
function stash(session) {
  accessToken = session.accessToken;
  client.auth.token = accessToken;
  sessionStorage.setItem(refreshStorageKey, session.refreshToken);
}
function show(id) {
  for (const panel of ["entry", "characters", "world-panel"])
    $(panel).hidden = panel !== id;
  $("logout").hidden = id === "entry";
  $("open-settings").hidden = id === "entry";
  $("open-admin").hidden = id === "entry" || !moderator;
}
async function roster() {
  const [{ characters }, preferences] = await Promise.all([
    request("characters"),
    request("settings"),
  ]);
  applyPreferences(preferences);
  $("roster").replaceChildren(
    ...characters.map((character) => {
      const item = document.createElement("li");
      const button = document.createElement("button");
      button.textContent = `${character.name} · ${character.job}`;
      button.onclick = guarded(() => enter(character));
      item.append(button);
      return item;
    }),
  );
  show("characters");
  feedback("");
}
function announce(text) {
  const entry = document.createElement("li");
  entry.textContent = text;
  $("messages").append(entry);
  while ($("messages").children.length > 50) $("messages").firstChild.remove();
  $("messages").scrollTop = $("messages").scrollHeight;
}
async function enter(character) {
  const generation = ++entryGeneration;
  feedback("Entering Hearthhold…");
  const { launchHub } = await import("./hub.js");
  await request("auth/me");
  const connection = await client.joinOrCreate("hearthhold", {
    characterId: character.id,
  });
  if (generation !== entryGeneration) {
    await connection.leave();
    return;
  }
  room = connection;
  room.reconnection.minUptime = 0;
  $("messages").replaceChildren();
  room.onMessage("chat", (message) =>
    announce(
      `[${message.scope}] ${message.from} → ${message.to ? message.to + ": " : ""}${message.text}`,
    ),
  );
  room.onMessage("emote", ({ session }) => world?.wave(session));
  room.onMessage("notice", (value) => {
    announce(value);
    chime();
  });
  room.onDrop(() => feedback("Connection dropped. Reconnecting…"));
  room.onReconnect(() => feedback("Reconnected to Hearthhold."));
  room.onLeave(() => {
    if (room !== connection) return;
    world?.destroy();
    world = undefined;
    room = undefined;
    void roster().catch(() => show("entry"));
  });
  show("world-panel");
  world = launchHub({
    room,
    onNearby: feedback,
    settings: () => settings,
    onNpc: (name, line, id) => {
      $("npc-name").textContent = name;
      $("npc-line").textContent = line;
      $("npc-portrait").src = new URL(`hearthhold/${id}-portrait.png`, artRoot);
      $("npc-dialog").showModal();
    },
    onPhase: setPhase,
    onLoading: (progress) =>
      feedback(`Loading Hearthhold… ${Math.round(progress * 100)}%`),
    onPresence: (count) => {
      $("game").setAttribute("aria-label", `Hearthhold · ${count} online`);
    },
    onReady: () =>
      feedback(
        "WASD or arrow keys to move. Select a district sign when nearby.",
      ),
  });
}
async function leave() {
  ++entryGeneration;
  const existing = room;
  room = undefined;
  world?.destroy();
  world = undefined;
  if (existing) await existing.leave();
}
const fields = (form) => Object.fromEntries(new FormData(form));
$("auth").onsubmit = guarded(async (event) => {
  stash(
    await request(
      `auth/${event.submitter.value}`,
      fields(event.currentTarget),
      false,
    ),
  );
  await roster();
});
$("guest").onclick = guarded(async () => {
  stash(await request("auth/guest", {}, false));
  await roster();
});
$("forgot").onclick = guarded(async () => {
  const email = $("auth").elements.email;
  if (!email.reportValidity()) return;
  await request("auth/forgot-password", { email: email.value }, false);
  feedback("If the account exists, a reset link was sent.");
});
$("reset").onsubmit = guarded(async (event) => {
  const { password } = fields(event.currentTarget);
  await request(
    "auth/reset-password",
    { password, token: hash.get("token") },
    false,
  );
  history.replaceState(null, "", location.pathname);
  $("reset").hidden = true;
  feedback("Password changed. Sign in to continue.");
});
$("logout").onclick = guarded(async () => {
  await leave();
  try {
    await request("auth/logout", {});
  } finally {
    accessToken = undefined;
    client.auth.token = undefined;
    sessionStorage.removeItem(refreshStorageKey);
    show("entry");
    feedback("");
  }
});
$("leave").onclick = guarded(async () => {
  await leave();
  await roster();
});
$("talk").onclick = () => world?.talk();
$("wave").onclick = () => room?.send("emote", "wave");
$("sit").onclick = () => room?.send("emote", "sit");
$("chat").elements.scope.onchange = () => {
  $("chat").elements.target.hidden =
    $("chat").elements.scope.value !== "whisper";
};
$("chat").onsubmit = guarded((event) => {
  const { scope, target, text } = fields(event.currentTarget);
  room?.send("chat", { scope, text, target: target || undefined });
  $("chat").elements.text.value = "";
});
for (const button of document.querySelectorAll("[data-move]")) {
  button.onpointerdown = (event) => {
    button.setPointerCapture(event.pointerId);
    world?.move(...button.dataset.move.split(",").map(Number));
  };
  button.onpointerup = button.onpointercancel = () => world?.move(0, 0);
}

for (const button of document.querySelectorAll("[data-close]")) {
  button.onclick = () => $(button.dataset.close).close();
}
$("open-settings").onclick = () => {
  const form = $("settings");
  for (const [key, value] of Object.entries(settings)) {
    if (typeof value === "boolean") form.elements[key].checked = value;
    else form.elements[key].value = value;
  }
  $("settings-dialog").showModal();
};
$("settings").onsubmit = guarded(async (event) => {
  const form = event.currentTarget;
  applyPreferences(
    await request("settings", {
      ...fields(form),
      effects: form.elements.effects.checked,
    }),
  );
  $("settings-dialog").close();
});
async function adminPlayers() {
  const { players, time } = await request("admin/players");
  $("admin-result").textContent = `Current phase: ${time}`;
  $("admin-players").replaceChildren(
    ...players.map(({ name, job }) => {
      const item = document.createElement("li");
      item.textContent = `${name} · ${job}`;
      return item;
    }),
  );
}
$("open-admin").onclick = guarded(async () => {
  await adminPlayers();
  $("admin-dialog").showModal();
});
$("admin-refresh").onclick = guarded(adminPlayers);
$("admin-command").onsubmit = guarded(async (event) => {
  const form = event.currentTarget;
  try {
    await request("admin/commands", fields(form));
    form.reset();
    await adminPlayers();
  } catch (error) {
    $("admin-result").textContent = error.message.replaceAll("_", " ");
  }
});

const shadeLabels = {
  hair: ["Plum", "Slate", "Violet", "Sage"],
  skin: ["Peach", "Warm", "Copper", "Umber"],
  eyes: ["Amber", "Aqua", "Green", "Lavender"],
  outfit: ["Ember", "Rose", "Azure", "Lilac"],
};
HAIRSTYLES.forEach((name, index) =>
  $("hairstyle").add(new Option(name, index)),
);
for (const role of PALETTE_SLOTS) {
  const label = document.createElement("label");
  label.textContent = role[0].toUpperCase() + role.slice(1);
  const select = document.createElement("select");
  select.name = role;
  shadeLabels[role].forEach((name, value) =>
    select.add(new Option(name, value)),
  );
  label.append(select);
  $("colors").append(label);
}
function appearance(form) {
  return {
    body: form.body,
    hairstyle: Number(form.hairstyle),
    ...Object.fromEntries(
      PALETTE_SLOTS.map((role) => [role, Number(form[role])]),
    ),
  };
}
function drawPreview() {
  if (!ramp || !preview || !previewHair) return;
  const context = $("preview").getContext("2d", { willReadFrequently: true });
  context.clearRect(0, 0, 256, 256);
  const styles = appearance(fields($("create")));
  recolor(
    previewHair(preview, styles.hairstyle, "down", ramp.hair),
    context,
    styles,
    ramp,
  );
}
$("create").onchange = (event) => {
  if (["race", "job", "body"].includes(event.target.name))
    void guarded(loadPreview)();
  else drawPreview();
};
$("create").onsubmit = guarded(async (event) => {
  const selected = fields(event.currentTarget);
  const { character } = await request("characters", {
    name: selected.name,
    race: selected.race,
    job: selected.job,
    appearance: appearance(selected),
  });
  await enter(character);
});

async function start() {
  const refreshToken = sessionStorage.getItem(refreshStorageKey);
  if (hash.get("action") === "verify" && hash.get("token")) {
    await request("auth/verify-email", { token: hash.get("token") }, false);
    history.replaceState(null, "", location.pathname);
    feedback("Email verified.");
  }
  if (hash.get("action") === "reset" && hash.get("token"))
    $("reset").hidden = false;
  else if (refreshToken) {
    try {
      stash(await request("auth/refresh", { token: refreshToken }, false));
      await roster();
    } catch {
      sessionStorage.removeItem(refreshStorageKey);
      show("entry");
    }
  }
  const image = new Image();
  await new Promise((resolve, reject) => {
    image.onload = resolve;
    image.onerror = reject;
    image.src = new URL("hearthhold/hair.png", artRoot).href;
  });
  previewHair = hairTextures(image);
  await loadPreview();
}

async function loadPreview() {
  const current = ++previewRequest;
  const { race, job, body } = fields($("create"));
  const folder = new URL(`${characterArtwork(race, job, body)}/`, artRoot);
  const [manifest, source] = await Promise.all([
    fetch(new URL("sprite.json", folder)).then((result) => result.json()),
    new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = reject;
      image.src = new URL("idle_down.png", folder).href;
    }),
  ]);
  if (current !== previewRequest) return;
  preview = document.createElement("canvas");
  preview.width = preview.height = 256;
  preview.getContext("2d").drawImage(source, 0, 0, 256, 256, 0, 0, 256, 256);
  ramp = manifest.paletteSwaps;
  drawPreview();
}
void guarded(start)();
