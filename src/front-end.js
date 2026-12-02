import { HAIRSTYLES, PALETTE_SLOTS } from "@last-lantern/shared";
import { colors, tint } from "./painted-appearance.js";

const $ = (id) => document.getElementById(id);
const roles = [
  ["Lanternguard", "ผู้พิทักษ์โคม"],
  ["Emberweaver", "ผู้ถักไฟถ่าน"],
  ["Ashwind Ranger", "พรานลมเถ้า"],
  ["Duskblade", "ดาบสนธยา"],
  ["Dawnkeeper", "ผู้เฝ้ารุ่งอรุณ"],
  ["Drakeborn", "สายเลือดมังกร"],
];
const hairNamesTh = ["ธรรมชาติ", "หางม้าสูง", "เปียข้าง", "มวยผม", "ลอนยาว", "มวยคู่"];
const faces = [
  ["Warm", "อ่อนโยน"],
  ["Bold", "มุ่งมั่น"],
  ["Bright", "สดใส"],
];
const names = [
  ["Body", "รูปร่าง"],
  ["Face", "ใบหน้า"],
  ["Eyes", "ดวงตา"],
  ["Hairstyle", "ทรงผม"],
  ["Hair color", "สีผม"],
  ["Skin", "สีผิว"],
  ["Outfit", "สีชุด"],
];
export const frontScreens = [
  "title-screen",
  "entry",
  "servers",
  "characters",
  "class-showcase",
  "creation",
];
const activePhases = ["characters", "creation"];
const validName = (value) =>
  value.length >= 3 &&
  value.length <= 20 &&
  /^[\p{L}\p{M}\p{N} _-]+$/u.test(value);

function node(tag, className, content) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (content) el.textContent = content;
  return el;
}
function button(className, label) {
  const el = node("button", className, label);
  el.type = "button";
  return el;
}
function icon(url, className, alt = "") {
  const el = node("img", className);
  el.src = url;
  el.alt = alt;
  return el;
}
function values(form) {
  const data = Object.fromEntries(new FormData(form));
  return {
    name: data.name.trim(),
    race: data.race,
    job: data.job,
    appearance: {
      body: data.body,
      face: Number(data.face),
      hairstyle: Number(data.hairstyle),
      ...Object.fromEntries(
        PALETTE_SLOTS.map((key) => [key, Number(data[key])]),
      ),
    },
  };
}

export function frontEnd({
  artRoot,
  show,
  text,
  enter,
  guarded,
  request,
  loadRoster,
  settings,
  chime,
}) {
  const art = (name) => new URL(`v2/${name}.webp`, artRoot).href;
  const form = $("create");
  const fields = form.elements;
  const canvases = { characters: $("roster-actor"), creation: $("preview") };
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const assets = new Map();
  const roleLabel = (job) =>
    text(...(roles.find(([en]) => en === job) ?? [job, job]));
  const roleIndex = (job) => roles.findIndex(([en]) => en === job);
  const portrait = (job) =>
    art(job === "Emberweaver" ? "portrait-mage" : "portrait-player");
  function image(name) {
    if (!assets.has(name)) {
      const img = new Image();
      img.src = art(name);
      assets.set(name, img);
    }
    return assets.get(name);
  }

  let visible,
    characters = [],
    selected,
    classChoice = 0,
    section = 3;
  let frameId,
    frameSignature,
    selectionAt = 0,
    facing = 1,
    zoom = false,
    dragX;
  let modalAction;
  const swatches = new Map();
  const parts = [
    $("appearance-body"),
    $("appearance-face"),
    null,
    $("appearance-style"),
  ];

  function modal(title, content, action) {
    $("front-modal-title").textContent = title;
    $("front-modal-content").replaceChildren(
      typeof content === "string" ? node("p", "", content) : content,
    );
    const confirm = $("front-modal-confirm");
    confirm.hidden = !action;
    confirm.textContent = text("Delete character", "ลบตัวละคร");
    modalAction = action;
    $("front-modal").returnValue = "";
    $("front-modal").showModal();
  }
  $("front-modal-form").onsubmit = guarded(async (event) => {
    if (event.submitter?.value === "confirm" && modalAction) {
      if ((await modalAction(new FormData(event.currentTarget))) === false)
        return;
    }
    $("front-modal").close();
  });

  function showNamed(name) {
    chime();
    show(name);
  }
  const click = (id, action) => {
    $(id).onclick = guarded(action);
  };
  ["title-start", "title-account"].forEach((id) =>
    click(id, () => showNamed("entry")),
  );
  $("title-screen").onclick = (event) => {
    if (!event.target.closest("button")) showNamed("entry");
  };
  click("account-back", () => showNamed("title-screen"));
  click("server-back", () => showNamed("entry"));
  click("server-hearthhold", () => showNamed("characters"));
  click("roster-back", () => showNamed("servers"));
  click("new-character", () => showNamed("class-showcase"));
  click("class-back", () => showNamed("characters"));
  click("creator-back", () => showNamed("class-showcase"));
  click("title-settings", settings);
  click("title-news", () =>
    modal(
      text("News", "ประกาศ"),
      text(
        "The Last Lantern welcomes travelers to Hearthhold.",
        "โคมสุดท้ายขอต้อนรับนักเดินทางสู่เฮิร์ธโฮลด์",
      ),
    ),
  );
  click("title-repair", async () => {
    await Promise.all(
      ["meadow", "title-logo"].map(async (name) => {
        const result = await fetch(art(name), { cache: "reload" });
        if (!result.ok)
          throw new Error(
            text("Unable to reload artwork.", "โหลดภาพใหม่ไม่สำเร็จ"),
          );
        await result.blob();
      }),
    );
    modal(
      text("Repair", "ซ่อมแซมไฟล์"),
      text("Title artwork refreshed.", "โหลดภาพหน้าจอเริ่มต้นใหม่แล้ว"),
    );
  });
  click("account-terms", () =>
    modal(
      text("Account terms", "ข้อกำหนดการใช้งาน"),
      text(
        "Keep your credentials private and treat other travelers with respect.",
        "เก็บข้อมูลบัญชีเป็นความลับและให้เกียรตินักเดินทางคนอื่น",
      ),
    ),
  );
  click("enter-character", async () => {
    if (selected) await enter(selected);
  });
  click("delete-character", () => {
    if (!selected) return;
    const target = selected;
    const label = node(
      "label",
      "",
      text(
        `Type “${target.name}” to permanently delete this character.`,
        `พิมพ์ “${target.name}” เพื่อลบตัวละครนี้อย่างถาวร`,
      ),
    );
    const input = node("input");
    input.name = "confirmation";
    input.autocomplete = "off";
    input.required = true;
    label.append(input);
    modal(text("Delete character", "ลบตัวละคร"), label, async (data) => {
      if (data.get("confirmation") !== target.name) {
        input.setCustomValidity(
          text("The character name does not match.", "ชื่อตัวละครไม่ตรงกัน"),
        );
        input.reportValidity();
        return false;
      }
      await request(`characters/${encodeURIComponent(target.id)}/delete`, {
        name: target.name,
      });
      $("front-modal").close();
      await loadRoster();
    });
    input.addEventListener("input", () => input.setCustomValidity(""));
  });

  function slot(character, active) {
    const item = node("li");
    const card = button("slot-card");
    card.setAttribute("aria-pressed", String(active));
    card.setAttribute(
      "aria-label",
      `${character.name} · ${roleLabel(character.job)}`,
    );
    const copy = node("span");
    copy.append(
      node("strong", "", character.name),
      node(
        "small",
        "",
        `${roleLabel(character.job)} · ${text("Lv.", "เลเวล")} ${character.level}`,
      ),
    );
    card.append(icon(portrait(character.job), "avatar-frame"), copy);
    card.addEventListener("click", () => {
      chime();
      select(character);
    });
    card.addEventListener(
      "dblclick",
      guarded(() => enter(character)),
    );
    item.append(card);
    return item;
  }
  function select(character, animate = true) {
    const buttons = [...$("roster").querySelectorAll("button")];
    buttons.forEach((el, i) =>
      el.setAttribute("aria-pressed", String(characters[i] === character)),
    );
    selected = character;
    $("roster-preview").hidden = !character;
    $("delete-character").hidden = !character;
    $("enter-character").disabled = !character;
    if (!character) return;
    $("roster-name").textContent = character.name;
    $("roster-class").textContent =
      `${roleLabel(character.job)} · ${text("Lv.", "เลเวล")} ${character.level}`;
    if (animate) selectionAt = performance.now();
    frameSignature = undefined;
  }
  function roster(list, latency) {
    characters = list;
    $("roster").replaceChildren(
      ...characters.map((character) => slot(character, false)),
    );
    select(
      characters.find((entry) => entry.id === selected?.id) ?? characters[0],
      false,
    );
    $("server-characters").replaceChildren(
      ...characters.slice(0, 6).map((character) => {
        const avatar = icon(
          portrait(character.job),
          "avatar-frame",
          character.name,
        );
        avatar.title = character.name;
        return avatar;
      }),
    );
    $("server-latency").textContent = Number.isFinite(latency)
      ? `${Math.round(latency)} ms`
      : "";
  }

  function chooseClass(index) {
    classChoice = index;
    const enabled = [...fields.job.options].some(
      ({ value }) => value === roles[index][0],
    );
    [...$("class-options").children].forEach((el, i) =>
      el.setAttribute("aria-pressed", String(i === index)),
    );
    $("class-note").hidden = enabled;
    $("class-note").textContent = text(
      "This class is available to preview. Its combat kit is still in development.",
      "ดูตัวอย่างอาชีพนี้ได้ ชุดทักษะต่อสู้ยังอยู่ระหว่างการพัฒนา",
    );
    $("customize-class").disabled = !enabled;
  }
  function drawClasses() {
    $("class-options").replaceChildren(
      ...roles.map(([en, th], i) => {
        const tile = button("class-tile");
        const orb = node("span", "round");
        orb.append(icon(art(`class-${i}`)));
        const label = node("span", "", text(en, th));
        if (document.documentElement.lang === "th")
          label.append(node("small", "", en));
        tile.append(orb, label);
        tile.onclick = () => {
          $("class-showcase").dataset.focused = "";
          chooseClass(i);
        };
        return tile;
      }),
    );
    chooseClass(classChoice);
  }
  click("customize-class", () => {
    fields.job.value = roles[classChoice][0];
    activate(3);
    showNamed("creation");
  });

  function addSwatches(container, select, labels, make) {
    const grid = node("div", "swatch-grid");
    for (let i = 0; i < labels.length; i++) {
      const sample = button("swatch");
      sample.setAttribute("aria-label", labels[i]);
      sample.title = labels[i];
      sample.append(make(i));
      sample.onclick = () => {
        select.value = String(i);
        select.dispatchEvent(new Event("change", { bubbles: true }));
      };
      grid.append(sample);
    }
    container.append(grid);
    swatches.set(select, grid);
  }
  function selectField(name, labels) {
    const select = node("select");
    select.name = name;
    select.setAttribute("aria-label", name);
    select.hidden = true;
    labels.forEach((label, i) => select.add(new Option(label, i)));
    return select;
  }
  const faceSelect = selectField(
    "face",
    faces.map((pair) => text(...pair)),
  );
  parts[1].append(faceSelect);
  addSwatches(
    parts[1],
    faceSelect,
    faces.map((pair) => text(...pair)),
    (i) => node("span", "", text(...faces[i])),
  );
  HAIRSTYLES.forEach((name, i) => fields.hairstyle.add(new Option(name, i)));
  fields.hairstyle.hidden = true;
  addSwatches(
    $("hairstyle-swatches"),
    fields.hairstyle,
    HAIRSTYLES.map((name, i) => text(name, hairNamesTh[i])),
    (i) => {
      const figure = node("span", "hair-choice");
      figure.append(
        icon(art(`hair-${[0, 1, 2, 3, 2, 3][i]}`)),
        node("small", "", text(HAIRSTYLES[i], hairNamesTh[i])),
      );
      return figure;
    },
  );
  const optionsFor = { eyes: 2, hair: 4, skin: 5, outfit: 6 };
  for (const key of PALETTE_SLOTS) {
    const group = node("div");
    parts[optionsFor[key]] = group;
    const select = selectField(key, colors[key]);
    group.append(select);
    addSwatches(
      group,
      select,
      colors[key].map((_, i) => `${text(...names[optionsFor[key]])} ${i + 1}`),
      (i) => {
        const sample = node("i");
        sample.style.setProperty("--sample", colors[key][i]);
        return sample;
      },
    );
    $("colors").append(group);
  }
  const tabs = $("appearance-tabs");
  tabs.setAttribute("role", "tablist");
  names.forEach((pair, index) => {
    const tab = button("");
    tab.setAttribute("role", "tab");
    tab.onclick = () => activate(index);
    tab.onkeydown = (event) => {
      const delta = ["ArrowDown", "ArrowRight"].includes(event.key)
        ? 1
        : ["ArrowUp", "ArrowLeft"].includes(event.key)
          ? -1
          : 0;
      if (delta) {
        event.preventDefault();
        activate((index + delta + names.length) % names.length);
        tabs.children[section].focus();
      }
    };
    tabs.append(tab);
  });
  function activate(index) {
    section = index;
    [...tabs.children].forEach((tab, i) => {
      tab.textContent = text(...names[i]);
      tab.setAttribute("aria-selected", String(i === index));
      tab.tabIndex = i === index ? 0 : -1;
      parts[i].hidden = i !== index;
    });
  }

  function changed() {
    for (const [select, grid] of swatches) {
      [...grid.children].forEach((el, i) =>
        el.setAttribute("aria-pressed", String(i === Number(select.value))),
      );
    }
    frameSignature = undefined;
  }
  form.onchange = changed;
  fields.name.oninput = () => {
    const value = fields.name.value.trim();
    const status = $("character-name-status");
    const valid = validName(value);
    const msg = value
      ? valid
        ? text("Name format is valid", "รูปแบบชื่อถูกต้อง")
        : text(
            "Use 3–20 letters, numbers, spaces, underscores or hyphens.",
            "ใช้ตัวอักษร ตัวเลข เว้นวรรค _ หรือ - ความยาว 3–20 ตัว",
          )
      : "";
    status.textContent = msg;
    status.toggleAttribute("data-invalid", !valid && !!value);
    fields.name.setCustomValidity(valid ? "" : msg);
  };
  form.onsubmit = guarded(async () => {
    const data = values(form);
    if (!validName(data.name)) {
      fields.name.oninput();
      fields.name.reportValidity();
      return;
    }
    const { character } = await request("characters", data);
    await enter(character);
    fields.name.value = "";
    fields.name.oninput();
  });
  click("rotate-preview", () => {
    facing *= -1;
    changed();
  });
  click("zoom-preview", () => {
    zoom = !zoom;
    $("zoom-preview").setAttribute("aria-pressed", String(zoom));
    changed();
  });
  canvases.creation.onpointerdown = (event) => {
    dragX = event.clientX;
    canvases.creation.setPointerCapture(event.pointerId);
  };
  canvases.creation.onpointerup = (event) => {
    if (Math.abs(event.clientX - dragX) > 24) {
      facing = Math.sign(event.clientX - dragX);
      changed();
    }
    dragX = undefined;
  };
  click("randomize-preview", () => {
    for (const select of swatches.keys())
      select.selectedIndex = Math.floor(Math.random() * select.length);
    changed();
  });
  click("skill-preview-button", () => {
    const mage = fields.job.value === "Emberweaver";
    modal(
      mage ? text("Ember Bolt", "ศรสะเก็ดไฟ") : text("Lantern Slash", "ฟันโคมไฟ"),
      icon(
        new URL(`v2/${mage ? "skill-mage" : "skill-player"}.gif`, artRoot).href,
        "",
        text("Skill preview", "ตัวอย่างสกิล"),
      ),
    );
  });

  function paint(now) {
    if (!activePhases.includes(visible)) return;
    frameId = requestAnimationFrame(paint);
    const rosterView = visible === "characters";
    if (rosterView && !selected) return;
    const current = rosterView ? selected : values(form);
    const mage = current.job === "Emberweaver";
    const flourish =
      !reduced.matches &&
      rosterView &&
      !mage &&
      now - selectionAt < 480 &&
      selectionAt > 0;
    const frame = reduced.matches
      ? 0
      : flourish
        ? Math.min(7, Math.floor((now - selectionAt) / 60))
        : Math.floor(now / 155) % 8;
    const source = image(
      mage ? "mage-idle" : flourish ? "player-attack" : "player-idle",
    );
    const appearance = current.appearance ?? {};
    if (!source.complete || !source.naturalWidth) return;
    const signature = [
      visible,
      source.src,
      frame,
      ...Object.values(appearance),
      facing,
      zoom,
    ].join(":");
    if (signature === frameSignature) return;
    frameSignature = signature;
    const canvas = canvases[visible];
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    const cel = source.naturalWidth / 4;
    const x = (frame % 4) * cel;
    const y = Math.floor(frame / 4) * cel;
    const height = !rosterView && zoom ? 590 : 512;
    ctx.clearRect(0, 0, 512, 512);
    ctx.fillStyle = "#18273452";
    ctx.beginPath();
    ctx.ellipse(256, 458, 99, 16, 0, 0, 2 * Math.PI);
    ctx.filter = "blur(10px)";
    ctx.fill();
    ctx.filter = "none";
    ctx.save();
    ctx.translate(256, 0);
    const silhouette = appearance.body === "B" ? 1.065 : 1;
    ctx.scale((!rosterView && facing < 0 ? -1 : 1) * silhouette, 1);
    ctx.drawImage(
      source,
      x,
      y,
      cel,
      cel,
      -height / 2,
      458 - (height * 452) / 512,
      height,
      height,
    );
    ctx.restore();
    if (appearance.hairstyle) {
      const hair = image(`hair-${(appearance.hairstyle - 1) % 4}`);
      if (hair.complete && hair.naturalWidth) {
        const w = appearance.hairstyle % 2 ? 145 : 176;
        ctx.drawImage(
          hair,
          256 - w / 2,
          height === 590 ? 35 : 62,
          w,
          (w * hair.naturalHeight) / hair.naturalWidth,
        );
      }
    }
    tint(ctx, appearance);
  }
  function screen(name) {
    visible = name;
    cancelAnimationFrame(frameId);
    frameSignature = undefined;
    if (activePhases.includes(name)) frameId = requestAnimationFrame(paint);
    if (name === "class-showcase") drawClasses();
    if (name === "creation") {
      activate(section);
      changed();
    }
    if (name === "characters") select(selected, false);
  }
  attachGamepad(() => visible);
  activate(3);
  return {
    screen,
    roster,
    locale() {
      activate(section);
      if (visible === "class-showcase") drawClasses();
      if (visible === "characters") roster(characters);
    },
  };
}

function attachGamepad(screen) {
  let polling = false;
  let previous = [];
  const back = {
    entry: "account-back",
    servers: "server-back",
    characters: "roster-back",
    "class-showcase": "class-back",
    creation: "creator-back",
  };
  function poll() {
    const gamepad = navigator
      .getGamepads?.()
      .find((item) => item?.mapping === "standard");
    if (!gamepad) {
      polling = false;
      previous = [];
      return;
    }
    requestAnimationFrame(poll);
    const current = gamepad.buttons.map((button) => button.pressed);
    const pressed = (button) => current[button] && !previous[button];
    const dialog = document.querySelector("dialog[open]");
    const panel = dialog ?? $(screen());
    if (panel && (dialog || frontScreens.includes(screen()))) {
      if (pressed(1)) {
        if (dialog)
          dialog.dispatchEvent(new Event("cancel", { cancelable: true })) &&
            dialog.close();
        else $(back[screen()])?.click();
      }
      const focusable = [
        ...panel.querySelectorAll("button, input, select, a[href]"),
      ].filter(
        (el) => !el.disabled && el.tabIndex >= 0 && el.getClientRects().length,
      );
      const index = focusable.indexOf(document.activeElement);
      const advance = pressed(13) || pressed(15) || pressed(5);
      const retreat = pressed(12) || pressed(14) || pressed(4);
      if (advance || retreat) {
        const target =
          index < 0
            ? 0
            : (index + (advance ? 1 : -1) + focusable.length) %
              focusable.length;
        focusable[target]?.focus();
      } else if (pressed(0)) {
        if (index < 0) focusable[0]?.focus();
        else if (focusable[index] instanceof HTMLSelectElement) {
          const select = focusable[index];
          select.selectedIndex = (select.selectedIndex + 1) % select.length;
          select.dispatchEvent(new Event("change", { bubbles: true }));
        } else focusable[index].click();
      }
    }
    previous = current;
  }
  window.addEventListener("gamepadconnected", () => {
    if (!polling) {
      polling = true;
      requestAnimationFrame(poll);
    }
  });
}
