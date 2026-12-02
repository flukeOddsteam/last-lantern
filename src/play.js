import "./play.css";
import "./world-hud.css";
import "./progression.css";
import "./chapter.css";
import "./ui-kit.css";
import "./front-end.css";
import "./painted-hud.css";
import { frontEnd, frontScreens } from "./front-end.js";
import { chapterUi } from "./chapter-ui.js";
import { worldAudio } from "./world-audio.js";
import { Client } from "@colyseus/sdk";
import { WHISPERWOOD, isVendor } from "@last-lantern/shared";
import { progressionUi } from "./progression-ui.js";
import { journal } from "./journal.js";
import { gameHud } from "./game-hud.js";

const $ = (id) => document.getElementById(id);
const api =
  import.meta.env.VITE_API_URL ||
  `${location.protocol}//${location.hostname}:${location.port === "4180" ? "27568" : "2567"}`;
const client = new Client(api);
const artRoot = new URL(`${import.meta.env.BASE_URL}art/`, location.href);
const hash = new URLSearchParams(location.hash.slice(1));
const refreshStorageKey = "last-lantern.refresh";
const refreshToken = () =>
  sessionStorage.getItem(refreshStorageKey) ??
  localStorage.getItem(refreshStorageKey);
let rememberAccount = false;
let accessToken;
let room;
let world;
let entryGeneration = 0;
let refreshing;
let moderator = false;
const languageQuery = new URLSearchParams(location.search).get("lang");
let entryLanguage = ["en", "th"].includes(languageQuery)
  ? languageQuery
  : sessionStorage.getItem("last-lantern.language");
let settings = {
  language: entryLanguage ?? "th",
  lighting: "full",
  effects: true,
  movement: "both",
  uiScale: Number(sessionStorage.getItem("last-lantern.ui-scale")) || 100,
};
const bindings = {
  keyUp: "KeyW",
  keyDown: "KeyS",
  keyLeft: "KeyA",
  keyRight: "KeyD",
};
const localized = [...document.querySelectorAll("[data-th]")].map((node) => [
  node,
  node.textContent,
]);
let phase;
let biome;
const audio = worldAudio();
const thai = { dawn: "รุ่งสาง", day: "กลางวัน", dusk: "พลบค่ำ", night: "กลางคืน" };
const text = (en, th) => (settings.language === "th" ? th : en);
const thaiDialogue = {
  solenne:
    "เปลวไฟเฝ้าคุ้มครองเฮิร์ทโฮลด์มานานกว่าพวกเราทุกคน ตราบใดที่เจ้าอยู่ที่นี่ ความอบอุ่นนี้เป็นของเจ้า",
  brann: "ดาบทื่อทำให้เสียหายหนัก ขอเวลาข้าเตรียมเตาหลอมสักครู่",
  ivo: "ข้ากำลังจัดชั้นอาวุธ ดาบดี ๆ จะพร้อมในไม่ช้า",
  maren: "เกราะจะใช้ได้ดีก็ต่อเมื่อสวมพอดี โต๊ะวัดตัวจะเปิดเร็ว ๆ นี้",
  pip: "ข้ามีทั้งน้ำมัน เชือก และของจิปาถะ ไว้กลับมาตอนร้านเปิดนะ",
  corvina: "รายละเอียดเล็ก ๆ ทำให้แม้แต่ค่ำคืนที่มืดที่สุดน่าจดจำ",
  otto: "ห้องนิรภัยมีที่สำหรับของทุกชิ้น เรากำลังตรวจนับชั้นเก็บของ",
  hale: "กรุณาตรวจว่าชื่อกิลด์ใส่ในแบบฟอร์มได้พอดี แบบฟอร์มใกล้พร้อมแล้ว",
  seraphine: "การกระทำมีส่วนกำหนดเส้นทางพอ ๆ กับคำพูด",
  mimi: "เจ้ามีตาดีเรื่องสี ข้าจะเตรียมโต๊ะย้อมผ้าเร็ว ๆ นี้",
  fern: "เมล็ดพืชต้องใช้เวลา คนเราก็เหมือนกันนะจ๊ะ",
  rook: "ปลาที่ใหญ่ที่สุดที่ข้าเคยจับได้ยาวขนาดนี้ หรืออาจยาวกว่านิดหน่อย",
  basil: "อาหารอุ่น ๆ กับเครื่องเทศสักหน่อยจะช่วยให้รู้สึกดีขึ้น",
  wren: "เดินเบา ๆ ตรงคอกนะ นกบางตัวขี้ตกใจ",
  garrick: "อยู่ในแนวรั้วไว้ก่อน อีกไม่นานเราจะฝึกการต่อสู้กัน",
};

function chime() {
  audio.cue("ui");
}

function setPhase(value) {
  if (phase && value !== phase) chime();
  phase = value;
  audio.scene(biome, phase);
  $("world-time").textContent = text(
    value[0].toUpperCase() + value.slice(1),
    thai[value],
  );
}

function applyPreferences(result) {
  settings = {
    music: true,
    ...result.settings,
    language: entryLanguage ?? result.settings.language,
  };
  moderator = result.moderator;
  audio.settings(settings);
  localize();
}
let frontInitialized = false;
function localize() {
  $("entry-language").value = settings.language;
  document.documentElement.lang = settings.language;
  document.documentElement.style.setProperty(
    "--ui-scale",
    String((settings.uiScale ?? 100) / 100),
  );
  for (const [node, en] of localized)
    node.textContent = text(en, node.dataset.th);
  const settingsLabel = text("Settings", "การตั้งค่า");
  $("open-settings").textContent = settingsLabel;
  $("map-settings").setAttribute("aria-label", settingsLabel);
  $("logout").textContent = text("Sign out", "ออกจากระบบ");
  $("open-admin").hidden = !moderator;
  if (phase) setPhase(phase);
  if (frontInitialized) front.locale();
  chapter.locale();
}

function feedback(message) {
  $("feedback").textContent = message;
}
function guarded(action) {
  return async (event) => {
    event?.preventDefault();
    const button =
      event?.submitter ??
      (event?.currentTarget instanceof HTMLButtonElement
        ? event.currentTarget
        : undefined);
    if (button) button.disabled = true;
    try {
      await action(event);
    } catch (error) {
      feedback(
        error instanceof Error
          ? ({
              invalid_credentials: text(
                "Email or password is incorrect.",
                "อีเมลหรือรหัสผ่านไม่ถูกต้อง",
              ),
              name_taken: text(
                "This character name is taken.",
                "ชื่อตัวละครนี้ถูกใช้แล้ว",
              ),
              invalid_character: text(
                "Check the character name and appearance.",
                "ตรวจสอบชื่อและรูปลักษณ์ตัวละคร",
              ),
              character_online: text(
                "Leave the world before deleting this character.",
                "ออกจากโลกก่อนลบตัวละคร",
              ),
            }[error.message] ?? error.message.replaceAll("_", " "))
          : text("Request failed", "คำขอล้มเหลว"),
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
  if (result.status === 401 && authed && retry && refreshToken()) {
    refreshing ??= request("auth/refresh", { token: refreshToken() }, false)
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
  if (rememberAccount)
    localStorage.setItem(refreshStorageKey, session.refreshToken);
  else localStorage.removeItem(refreshStorageKey);
}
function show(id) {
  if (id !== "world-panel" && $("lantern-post-dialog").open)
    $("lantern-post-dialog").close();
  if (id !== "world-panel") {
    progression.reset();
    chapter.reset();
    biome = undefined;
    audio.scene(undefined);
    if ($("journal-dialog").open) $("journal-dialog").close();
  }
  document.body.classList.toggle("in-world", id === "world-panel");
  for (const panel of [...frontScreens, "world-panel"])
    $(panel).hidden = panel !== id;
  $("logout").hidden = id !== "world-panel";
  $("open-settings").hidden = id !== "world-panel";
  $("open-admin").hidden = id !== "world-panel" || !moderator;
  $("settings-signout").hidden = !accessToken;
  if (id === "title-screen" || id === "entry") audio.scene("hearthhold", "day");
  front.screen(id);
}
async function roster(destination = "characters") {
  const started = performance.now();
  const [{ characters }, preferences] = await Promise.all([
    request("characters"),
    request("settings"),
  ]);
  const latency = performance.now() - started;
  applyPreferences(preferences);
  front.roster(characters, latency);
  show(destination);
  feedback("");
}
function announce(text, channel) {
  const entry = document.createElement("li");
  entry.textContent = text;
  if (channel) entry.dataset.channel = channel;
  else entry.dataset.announcement = "";
  entry.hidden = !!channel && channel !== $("chat").elements.scope.value;
  $("messages").append(entry);
  while ($("messages").children.length > 50) $("messages").firstChild.remove();
  $("messages").scrollTop = $("messages").scrollHeight;
}
async function enter(character) {
  const generation = ++entryGeneration;
  $("loading").hidden = false;
  $("loading-progress").removeAttribute("value");
  try {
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
    chapter.character(character.id);
    room.reconnection.minUptime = 0;
    $("messages").replaceChildren();
    room.onMessage("chat", (message) =>
      announce(
        `[${message.scope}] ${message.from} → ${message.to ? message.to + ": " : ""}${message.text}`,
        message.scope,
      ),
    );
    room.onMessage("emote", ({ session }) => world?.wave(session));
    room.onMessage("combat", (event) => {
      world?.combatEffect(event);
      if (event.owner === room?.sessionId) {
        hud.combatFeedback(event);
        const cue =
          event.stage === "cast"
            ? "cast"
            : event.amount && event.stage === "impact"
              ? "hit"
              : {
                  slash: "cast",
                  magic: "cast",
                  dust: "dodge",
                  "item-loot": "loot",
                  loot: "loot",
                  "level-up": "level-up",
                }[event.kind];
        if (cue) audio.cue(cue);
      }
      if (event.kind === "cooldown" && event.owner === room?.sessionId)
        hud.cooldown(event.slot, event.duration);
    });
    room.onMessage("lantern-post", (menu) => {
      if (room === connection) showPostMenu(menu);
    });
    room.onMessage("progress", (progress) => {
      if (room === connection) {
        progression.update(progress);
        chapter.receive(progress.chapter);
      }
    });
    room.onMessage("chapter-panel", (panel) => {
      if (room === connection) chapter.open(panel);
    });
    room.onMessage("shop", (vendor) => {
      if (room === connection) progression.openShop(vendor);
    });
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
    biome = "hearthhold";
    audio.scene(biome, phase);
    hud.setup(character.job);
    progression.character(character.job);
    $("map-name").textContent = text("Hearthhold", "เฮิร์ทโฮลด์");
    $("leave").setAttribute(
      "aria-label",
      text("Leave Hearthhold", "ออกจากเฮิร์ทโฮลด์"),
    );
    world = launchHub({
      room,
      onNearby: feedback,
      onMap: (map) => {
        biome = map ? "whisperwood" : "hearthhold";
        audio.scene(biome, phase);
        $("map-name").textContent = map
          ? `${map.id} · ${text(map.name, map.nameTh)}`
          : text("Hearthhold", "เฮิร์ทโฮลด์");
        if ($("lantern-post-dialog").open) $("lantern-post-dialog").close();
        progression.closeShop();
        $("leave").setAttribute(
          "aria-label",
          map
            ? text("Leave world", "ออกจากโลก")
            : text("Leave Hearthhold", "ออกจากเฮิร์ทโฮลด์"),
        );
        feedback("");
        $("talk").hidden = true;
      },
      onCombatState: hud.status,
      onPortrait(source, cropped) {
        hud.portrait(source, cropped);
        progression.portrait(source, cropped);
      },
      onMinimap(local, state) {
        diary.update(local);
        progression.lantern(state.lanternLevel);
        const next = chapter.update(local, state);
        if (
          questGoal &&
          (!next || questGoal.x !== next.x || questGoal.y !== next.y)
        )
          world?.guide();
        questGoal = next;
        hud.map(local, state, questGoal);
      },
      questGoal: () => questGoal,
      chapterStage: chapter.active,
      ember: chapter,
      onStep: () => audio.cue("step"),
      onChapter: sendChapter,
      onGuided(active) {
        $("quest-guide").setAttribute("aria-pressed", String(active));
      },
      onContext(action, point) {
        const button = $("talk");
        button.hidden = !action;
        if (!action) return;
        if (
          button.dataset.icon !== action ||
          button.dataset.language !== settings.language
        ) {
          const labels = {
            talk: ["Talk", "คุย"],
            travel: ["Travel", "เดินทาง"],
            light: ["Light lantern", "จุดโคม"],
            gather: ["Gather", "เก็บ"],
            interact: ["Interact", "โต้ตอบ"],
            board: ["Daily quests", "ภารกิจรายวัน"],
            lantern: ["Last Lantern", "โคมสุดท้าย"],
          };
          const label = text(...labels[action]);
          $("context-label").textContent = label;
          button.setAttribute("aria-label", label);
          button.dataset.language = settings.language;
          glyph(button, { board: "quest", lantern: "light" }[action] ?? action);
          button.dataset.icon = action;
        }
        button.style.left = `${point.x}px`;
        button.style.top = `${point.y}px`;
      },
      settings: () => settings,
      onNpc: (name, line, id) => {
        if (isVendor(id)) {
          room?.send("progress", { kind: "shop", vendor: id });
          return;
        }
        const stage = chapter.active();
        const story =
          id === "garrick" && stage === "wake"
            ? [
                "At the dummy, land an attack, dodge, and try skills 1 and 2. Then report back.",
                "โจมตีหุ่นฝึก หลบ และลองใช้ทักษะ 1 กับ 2 แล้วกลับมารายงาน",
              ]
            : id === "garrick" && stage === "report"
              ? [
                  "Good work. Find Elder Solenne in Lantern Plaza.",
                  "ทำได้ดี ไปพบผู้อาวุโสโซเลนน์ที่ลานโคมเถอะ",
                ]
              : id === "solenne" && stage === "solenne"
                ? [
                    "Take the south gate to Whisperwood. Collect five oil from the supply cache, light a trail post, then bring oil to the Last Lantern.",
                    "ออกประตูใต้ไปป่ากระซิบ เก็บน้ำมันห้าหน่วยจากหีบเสบียง จุดเสาโคม แล้วนำน้ำมันมาที่โคมสุดท้าย",
                  ]
                : undefined;
        if (story) sendChapter(id);
        $("npc-name").textContent = text(
          name,
          { solenne: "ผู้อาวุโสโซเลนน์", garrick: "กัปตันการ์ริก" }[id] ?? name,
        );
        $("npc-line").textContent = story
          ? text(...story)
          : text(line, thaiDialogue[id] ?? line);
        $("npc-portrait").src = new URL(
          id === "solenne"
            ? "v2/portrait-solenne.webp"
            : `hearthhold/${id}-portrait.png`,
          artRoot,
        );
        $("npc-dialog").showModal();
      },
      onPhase: setPhase,
      onStreaming: (loading) => {
        $("loading").hidden = !loading;
      },
      onLoading: (progress) => {
        $("loading-progress").value = progress;
      },
      onLoadError: () => {
        $("loading").hidden = true;
        feedback(
          text(
            "Some Hearthhold artwork failed to load.",
            "โหลดภาพเฮิร์ทโฮลด์บางส่วนไม่สำเร็จ",
          ),
        );
      },
      onPresence: (count) => {
        $("game").setAttribute(
          "aria-label",
          `${$("map-name").textContent || "Hearthhold"} · ${count} online`,
        );
      },
      onReady: () => {
        connection.send("progress", { kind: "read" });
        $("loading").hidden = true;
        feedback("");
      },
    });
  } catch (error) {
    if (generation === entryGeneration) $("loading").hidden = true;
    throw error;
  }
}
async function leave() {
  ++entryGeneration;
  $("loading").hidden = true;
  const existing = room;
  room = undefined;
  world?.destroy();
  world = undefined;
  if (existing) await existing.leave();
}
const fields = (form) => Object.fromEntries(new FormData(form));
$("auth").onsubmit = guarded(async (event) => {
  rememberAccount = $("remember-account").checked;
  stash(
    await request(
      `auth/${event.submitter.value}`,
      fields(event.currentTarget),
      false,
    ),
  );
  await roster("servers");
});
$("guest").onclick = guarded(async () => {
  rememberAccount = false;
  stash(await request("auth/guest", {}, false));
  await roster("servers");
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
    localStorage.removeItem(refreshStorageKey);
    show("title-screen");
    feedback("");
  }
});
$("leave").onclick = guarded(async () => {
  await leave();
  await roster();
});
function sendCombat(action) {
  if (room?.connection.isOpen) room.send("combat", action);
}
let questGoal;
function sendChapter(action) {
  if (room?.connection.isOpen) room.send("chapter", action);
}
const chapter = chapterUi(artRoot, text, sendChapter, audio);
$("entry-language").onchange = () => {
  entryLanguage = $("entry-language").value;
  sessionStorage.setItem("last-lantern.language", entryLanguage);
  settings.language = entryLanguage;
  document.documentElement.lang = entryLanguage;
  localize();
};
localize();
const hud = gameHud(artRoot, text, sendCombat);
const sendPotion = () => {
  if (room?.connection.isOpen) room.send("potion");
};
const progression = progressionUi(artRoot, text, (action) => {
  if (room?.connection.isOpen) room.send("progress", action);
});
const diary = journal(
  artRoot,
  text,
  {
    emote: (action) => room?.send("emote", action),
  },
  progression,
);
function glyph(node, icon) {
  const painted = {
    potion: "hud-2",
    bag: "hud-8",
    map: "hud-9",
    chat: "hud-10",
    quest: "hud-11",
    settings: "icon-settings",
    talk: "hud-10",
    target: "class-2",
    journal: "hud-11",
    travel: "hud-9",
    gather: "class-4",
    light: "class-0",
    confirm: "class-0",
    zoom: "hud-9",
    interact: "hud-8",
  }[icon];
  node.dataset.icon = icon;
  node.style.setProperty(
    "--glyph",
    `url("${new URL(painted ? `v2/${painted}.webp` : `hud/${icon}.png`, artRoot)}")`,
  );
}
for (const node of document.querySelectorAll("[data-icon]"))
  glyph(node, node.dataset.icon);
for (const button of document.querySelectorAll("[data-journal]"))
  button.onclick = () => diary.open(button.dataset.journal);
$("map-settings").onclick = () => $("open-settings").click();
$("potion").onclick = sendPotion;
$("target-lock").onclick = () => world?.lockTarget();
$("reset-camera").onclick = () => world?.resetZoom();
$("quest-guide").onclick = () => {
  const guide = $("quest-guide");
  const active = guide.getAttribute("aria-pressed") === "true";
  if (active) world?.guide();
  else if (questGoal) world?.guide(questGoal);
};

const compactHud = matchMedia(
  "(max-width: 560px), (max-width: 950px) and (pointer: coarse)",
);
const hudPanels = [
  ["quest-toggle", "quest-panel"],
  ["minimap-toggle", "minimap-panel"],
  ["chat-toggle", "chat-body"],
].map(([trigger, panel]) => ({ trigger: $(trigger), panel: $(panel) }));
function togglePanel({ trigger, panel }, open) {
  panel.hidden = !open;
  trigger.setAttribute("aria-expanded", String(open));
}
function resetPanels() {
  for (const entry of hudPanels) togglePanel(entry, !compactHud.matches);
}
for (const entry of hudPanels) {
  entry.trigger.onclick = () => {
    const open = entry.panel.hidden;
    if (open && compactHud.matches)
      for (const other of hudPanels) togglePanel(other, false);
    togglePanel(entry, open);
  };
}
compactHud.addEventListener("change", resetPanels);
resetPanels();
function sendField(action) {
  if (room?.connection.isOpen) room.send("field", action);
}

function showPostMenu({ zone, lit, oil, destinations }) {
  const dialog = $("lantern-post-dialog");
  $("post-status").textContent = lit
    ? text("Checkpoint active", "จุดพักทำงานแล้ว")
    : text(`Unlit · ${oil} Lantern Oil carried`, `ยังไม่จุด · มีน้ำมันโคม ${oil}`);
  const light = $("light-post");
  light.hidden = lit;
  light.disabled = oil < 5;
  $("post-map").replaceChildren(
    ...WHISPERWOOD.map((map, i) => {
      const marker = document.createElement("span");
      marker.textContent = String(i + 1);
      marker.title = text(map.name, map.nameTh);
      marker.toggleAttribute("data-active", i + 1 === zone);
      marker.toggleAttribute("data-lit", destinations.includes(i + 1));
      return marker;
    }),
  );
  const list = $("post-destinations");
  if (lit && destinations.length) {
    list.replaceChildren(
      ...destinations.map((post) => {
        const button = document.createElement("button");
        const map = WHISPERWOOD[post - 1];
        button.type = "button";
        button.textContent = text(
          `Travel to ${map.name}`,
          `เดินทางไป ${map.nameTh}`,
        );
        button.onclick = () => {
          sendField({ post });
          dialog.close();
        };
        return button;
      }),
    );
  } else {
    const message = document.createElement("p");
    message.textContent = lit
      ? text("Light other posts to unlock travel.", "จุดเสาโคมอื่นเพื่อเปิดเส้นทาง")
      : text("Light this post to use it for travel.", "จุดเสาโคมนี้เพื่อใช้เดินทาง");
    list.replaceChildren(message);
  }
  if (!dialog.open) dialog.showModal();
}
$("light-post").onclick = () => sendField("light-post");
window.addEventListener("keydown", (event) => {
  if (
    !room ||
    event.repeat ||
    event.ctrlKey ||
    event.metaKey ||
    document.querySelector("dialog[open]") ||
    ["INPUT", "SELECT", "TEXTAREA"].includes(document.activeElement?.tagName)
  )
    return;
  if (event.code === "Space") {
    if (document.activeElement?.tagName === "BUTTON") return;
    event.preventDefault();
    sendCombat("dodge");
  } else if (event.code === "KeyF") sendCombat("basic");
  else if (event.code === "KeyQ") sendPotion();
  else if (event.code === "KeyT") world?.lockTarget();
  else if (/^Digit[1-6]$/.test(event.code))
    sendCombat(Number(event.code.at(-1)));
});
$("talk").onclick = () => world?.talk();
for (const tab of document.querySelectorAll("[data-channel]")) {
  tab.onclick = () => {
    const channel = tab.dataset.channel;
    $("chat").elements.scope.value = channel;
    $("chat").elements.target.hidden = channel !== "whisper";
    for (const other of document.querySelectorAll(
      "[data-channel][aria-pressed], #chat-tabs button",
    ))
      other.setAttribute("aria-pressed", String(other === tab));
    for (const item of $("messages").children)
      item.hidden = !!item.dataset.channel && item.dataset.channel !== channel;
  };
}
$("chat").onsubmit = guarded(async (event) => {
  const { scope, target, text: message } = fields(event.currentTarget);
  if (/^\/(?:time|announce|kick)(?:\s|$)/.test(message.trim())) {
    const result = await request("admin/commands", { command: message.trim() });
    announce(`Command applied · ${result.time}`);
  } else
    room?.send("chat", { scope, text: message, target: target || undefined });
  $("chat").elements.text.value = "";
});
const stick = $("joystick");
let heldPointer;
function steer(event) {
  if (event.pointerId !== heldPointer) return;
  const bounds = stick.getBoundingClientRect();
  const x = event.clientX - bounds.left - bounds.width / 2;
  const y = event.clientY - bounds.top - bounds.height / 2;
  const distance = Math.hypot(x, y);
  const scale = Math.min(1, 29 / Math.max(1, distance));
  $("joystick-knob").style.transform =
    `translate(${x * scale}px,${y * scale}px)`;
  if (distance < 8) world?.move(0, 0);
  else world?.move(Math.round(x / distance), Math.round(y / distance));
}
stick.onpointerdown = (event) => {
  if (heldPointer !== undefined) return;
  heldPointer = event.pointerId;
  stick.setPointerCapture(event.pointerId);
  steer(event);
};
stick.onpointermove = steer;
stick.onpointerup =
  stick.onpointercancel =
  stick.onlostpointercapture =
    (event) => {
      if (heldPointer !== event.pointerId) return;
      heldPointer = undefined;
      $("joystick-knob").style.transform = "";
      world?.move(0, 0);
    };

for (const button of document.querySelectorAll("[data-close]")) {
  button.onclick = () => $(button.dataset.close).close();
}
const settingsForm = $("settings");
for (const [name, label] of Object.entries({
  keyUp: "Up",
  keyDown: "Down",
  keyLeft: "Left",
  keyRight: "Right",
})) {
  const field = document.createElement("label");
  field.textContent = label;
  const select = document.createElement("select");
  select.name = name;
  for (const letter of "ABCDEFGHIJKLMNOPQRSTUVWXYZ")
    select.add(new Option(letter, `Key${letter}`));
  field.append(select);
  $("keybindings").append(field);
}
function showBindings() {
  $("keybindings").hidden = settingsForm.elements.movement.value !== "custom";
}
settingsForm.elements.movement.onchange = showBindings;
$("open-settings").onclick = () => {
  for (const [name, value] of Object.entries({
    ...bindings,
    volume: 70,
    uiScale: 100,
    ...settings,
  })) {
    const field = settingsForm.elements[name];
    if (!field) continue;
    if (typeof value === "boolean") field.checked = value;
    else field.value = value;
  }
  showBindings();
  $("settings-dialog").showModal();
};
$("settings-signout").onclick = () => {
  $("settings-dialog").close();
  $("logout").click();
};
settingsForm.onsubmit = guarded(async (event) => {
  const form = event.currentTarget;
  const input = fields(form);
  entryLanguage = undefined;
  sessionStorage.removeItem("last-lantern.language");
  const preferences = {
    ...input,
    volume: Number(input.volume),
    uiScale: Number(input.uiScale),
    effects: form.elements.effects.checked,
    music: form.elements.music.checked,
  };
  sessionStorage.setItem("last-lantern.ui-scale", String(preferences.uiScale));
  if (accessToken) applyPreferences(await request("settings", preferences));
  else {
    settings = { ...settings, ...preferences };
    entryLanguage = preferences.language;
    sessionStorage.setItem("last-lantern.language", entryLanguage);
    audio.settings(settings);
    localize();
  }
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

const tips = [
  ["Follow the lantern light home.", "แสงโคมจะนำทางเจ้ากลับบ้าน"],
  [
    "Lit posts make the forest safer after dusk.",
    "จุดเสาโคมเพื่อให้ป่าปลอดภัยหลังพลบค่ำ",
  ],
  [
    "Return to Elder Solenne when you need a guide.",
    "กลับไปหาผู้อาวุโสโซเลนน์เมื่ออยากได้คำแนะนำ",
  ],
];
let tipTimer;
new MutationObserver(() => {
  clearInterval(tipTimer);
  if ($("loading").hidden) return;
  let index = 0;
  $("loading-tip").textContent = text(...tips[index]);
  tipTimer = setInterval(() => {
    index = (index + 1) % tips.length;
    $("loading-tip").textContent = text(...tips[index]);
  }, 3000);
}).observe($("loading"), { attributes: true, attributeFilter: ["hidden"] });

const front = frontEnd({
  artRoot,
  show,
  text,
  enter,
  guarded,
  request,
  chime,
  loadRoster: roster,
  settings: () => $("open-settings").onclick(),
});
frontInitialized = true;

async function start() {
  $("loading-progress").value = 0.2;
  const token = refreshToken();
  const wordmark = $("title-label").querySelector("img");
  const meadow = new Image();
  meadow.src = new URL("v2/meadow.webp", artRoot).href;
  await Promise.allSettled([
    wordmark.decode(),
    meadow.decode(),
    document.fonts.load("500 22px Kanit", "โคม"),
  ]);
  $("loading-progress").value = 1;
  $("loading").hidden = true;
  show("title-screen");
  if (hash.get("action") === "verify" && hash.get("token")) {
    show("entry");
    await request("auth/verify-email", { token: hash.get("token") }, false);
    history.replaceState(null, "", location.pathname);
    feedback(text("Email verified.", "ยืนยันอีเมลแล้ว"));
  }
  if (hash.get("action") === "reset" && hash.get("token")) {
    show("entry");
    $("reset").hidden = false;
  } else if (token) {
    try {
      rememberAccount = !!localStorage.getItem(refreshStorageKey);
      stash(await request("auth/refresh", { token }, false));
      await roster();
    } catch {
      accessToken = undefined;
      client.auth.token = undefined;
      sessionStorage.removeItem(refreshStorageKey);
      localStorage.removeItem(refreshStorageKey);
      show("title-screen");
    }
  }
}
void guarded(start)();
