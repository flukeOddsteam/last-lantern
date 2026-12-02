import {
  BALANCE,
  EQUIPMENT_SLOTS,
  HEARTHHOLD,
  SHOPS,
  STAT_KEYS,
  combatStats,
  equipmentStats,
  itemFor,
  shopPrice,
  sellPrice,
  statPoints,
  xpNeeded,
} from "@last-lantern/shared";

const statNames = {
  STR: ["Strength", "พละกำลัง"],
  AGI: ["Agility", "ความคล่องตัว"],
  INT: ["Intellect", "ปัญญา"],
  VIT: ["Vitality", "ความทนทาน"],
  WIS: ["Wisdom", "ภูมิปัญญา"],
  LUK: ["Luck", "โชค"],
};
const attributes = { atk: "ATK", matk: "MATK", def: "DEF", mdef: "MDEF" };
const rarities = {
  common: ["Common", "ทั่วไป"],
  rare: ["Rare", "หายาก"],
  epic: ["Epic", "มหากาพย์"],
  legendary: ["Legendary", "ตำนาน"],
};
const groups = {
  all: ["All", "ทั้งหมด"],
  gear: ["Gear", "อุปกรณ์"],
  supplies: ["Supplies", "เสบียง"],
  materials: ["Materials", "วัสดุ"],
};
const slots = {
  head: ["Head", "ศีรษะ", "head"],
  neck: ["Neck", "สร้อย", "amulet"],
  cloak: ["Cloak", "ผ้าคลุม", "cape"],
  body: ["Body", "เสื้อเกราะ", "coat"],
  hands: ["Hands", "ถุงมือ", "gloves"],
  feet: ["Feet", "รองเท้า", "boots"],
  weapon: ["Weapon", "อาวุธ", "sword"],
  offhand: ["Off hand", "มือรอง", "shield"],
  ring1: ["Ring I", "แหวน 1", "ring"],
  ring2: ["Ring II", "แหวน 2", "ring"],
  charm: ["Charm", "เครื่องราง", "charm"],
};
const $ = (id) => document.getElementById(id);

function element(tag, className, label) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (label !== undefined) node.textContent = label;
  return node;
}

function button(label, click, className) {
  return Object.assign(element("button", className, label), {
    type: "button",
    onclick: click,
  });
}

export function progressionUi(artRoot, text, send) {
  const root = $("journal-content");
  const shop = $("shop-dialog");
  const shopBody = $("shop-content");
  let data;
  let section;
  let job;
  let vendor;
  let lanternLevel = HEARTHHOLD.lanternLevel;
  let portrait;
  let portraitCropped;
  let group = "all";
  let sort = "slot";
  let trade = "buy";
  let selected;
  let shopSelected;

  function icon(id) {
    const path = ["potion", "shield"].includes(id) ? "hud" : "items";
    return Object.assign(element("img", "item-icon"), {
      src: new URL(`${path}/${id}.png`, artRoot),
      alt: "",
      width: 32,
      height: 32,
    });
  }

  function coins(value) {
    const pouch = element("span", "item-coins");
    pouch.setAttribute("aria-label", text(`${value} gold`, `${value} ทอง`));
    pouch.append(icon("coin"), document.createTextNode(String(value)));
    return pouch;
  }

  function details(panel, item, prompt, action, money) {
    panel.dataset.rarity = item?.rarity ?? "";
    panel.replaceChildren();
    if (!item) {
      panel.append(element("p", "item-quiet", prompt));
      return;
    }
    const headline = element("div", "item-title");
    const words = element("div");
    words.append(
      element("strong", "", item.name),
      element("small", "", text(...rarities[item.rarity])),
    );
    headline.append(icon(item.icon), words);
    panel.append(headline, element("p", "", item.description));
    if (item.job) panel.append(element("p", "item-job", item.job));
    if (item.stats) {
      const bonuses = element("div", "item-bonuses");
      for (const [stat, value] of Object.entries(item.stats))
        bonuses.append(
          element("span", "", `+${value} ${attributes[stat] ?? stat}`),
        );
      panel.append(bonuses);
    }
    if (action) {
      const footer = element("div", "item-detail-action");
      if (money !== undefined) footer.append(coins(money));
      footer.append(action);
      panel.append(footer);
    }
  }

  function tile(item, label, image, click, preview) {
    const entry = button(undefined, click, "item-tile");
    entry.setAttribute("aria-label", label);
    if (item) entry.dataset.rarity = item.rarity;
    entry.append(icon(image));
    if (preview) {
      entry.onpointerenter = preview;
      entry.onfocus = preview;
    }
    return entry;
  }

  function inventory() {
    const filters = element("div", "item-toolbar");
    const tabs = element("div", "item-pills");
    const sortOptions = {
      slot: text("Slot", "ช่อง"),
      name: text("Name", "ชื่อ"),
      rarity: text("Rarity", "ความหายาก"),
    };
    for (const [id, label] of Object.entries(groups)) {
      const tab = button(text(...label), () => {
        group = id;
        selected = undefined;
        renderJournal("bag");
      });
      tab.setAttribute("aria-pressed", String(id === group));
      tabs.append(tab);
    }
    const sortButton = button(
      text(`Sort · ${sortOptions[sort]}`, `เรียง · ${sortOptions[sort]}`),
      () => {
        const options = Object.keys(sortOptions);
        sort = options[(options.indexOf(sort) + 1) % options.length];
        renderJournal("bag");
      },
    );
    filters.append(tabs, sortButton);
    const usage = element("div", "item-usage");
    usage.append(
      element(
        "span",
        "",
        text(
          `${data.bag.length} / ${BALANCE.progression.bagSlots} slots`,
          `${data.bag.length} / ${BALANCE.progression.bagSlots} ช่อง`,
        ),
      ),
      coins(data.gold),
    );
    const entries = data.bag
      .filter(({ itemId }) => {
        const item = itemFor(itemId);
        return (
          group === "all" ||
          (item &&
            group ===
              (item.slot ? "gear" : item.effect ? "supplies" : "materials"))
        );
      })
      .sort((a, b) => {
        const left = itemFor(a.itemId),
          right = itemFor(b.itemId);
        if (sort === "name")
          return (left?.name ?? "").localeCompare(right?.name ?? "");
        if (sort === "rarity") {
          const order = Object.keys(rarities);
          return (
            order.indexOf(right?.rarity) - order.indexOf(left?.rarity) ||
            a.slot - b.slot
          );
        }
        return a.slot - b.slot;
      });
    const grid = element("div", "inventory-grid");
    const panel = element("section", "item-detail");
    panel.setAttribute("aria-label", text("Item details", "รายละเอียดไอเทม"));
    const prompt = text(
      "Choose an item to inspect it.",
      "เลือกไอเทมเพื่อดูรายละเอียด",
    );
    function inspect(entry) {
      const item = entry && itemFor(entry.itemId);
      const payload = { slot: entry?.slot, itemId: entry?.itemId };
      const choice = item?.slot
        ? button(text("Equip", "สวมใส่"), () =>
            send({ kind: "equip", ...payload }),
          )
        : item?.effect
          ? button(text("Use", "ใช้"), () => send({ kind: "use", ...payload }))
          : undefined;
      if (choice && item.job && item.job !== job) choice.disabled = true;
      details(panel, item, prompt, choice);
    }
    const filled = new Map();
    for (const [i, entry] of entries.entries()) {
      const item = itemFor(entry.itemId);
      if (!item) continue;
      const label =
        item.effect === "heal" ? text("Healing potion", "ยารักษา") : item.name;
      const cell = tile(
        item,
        `${label} ×${entry.quantity}`,
        item.icon,
        () => {
          selected = entry;
          inspect(entry);
        },
        () => {
          if (!selected) inspect(entry);
        },
      );
      cell.dataset.focus = `bag-${entry.slot}`;
      if (item.stack > 1)
        cell.append(element("small", "item-count", entry.quantity));
      filled.set(sort === "slot" && group === "all" ? entry.slot : i, cell);
    }
    for (let i = 0; i < BALANCE.progression.bagSlots; i++)
      grid.append(filled.get(i) ?? element("span", "item-empty"));
    selected = entries.find(
      ({ slot, itemId }) =>
        selected?.slot === slot && selected?.itemId === itemId,
    );
    inspect(selected);
    root.append(filters, usage, grid, panel);
  }

  function equipment() {
    const board = element("div", "equipment-board");
    const doll = element("canvas", "equipment-doll");
    doll.width = 128;
    doll.height = 128;
    doll.setAttribute("aria-label", job ?? text("Character", "ตัวละคร"));
    if (portrait) {
      const ctx = doll.getContext("2d");
      ctx.imageSmoothingEnabled = false;
      if (portraitCropped) ctx.drawImage(portrait, 0, 0, 128, 128);
      else ctx.drawImage(portrait, 0, 0, 256, 256, 0, 0, 128, 128);
    }
    board.append(doll);
    const panel = element("section", "item-detail");
    const prompt = text(
      "Choose a slot to inspect your equipment.",
      "เลือกช่องเพื่อดูอุปกรณ์",
    );
    const inspect = (slot) => {
      const id = data.equipment.find((entry) => entry.slot === slot)?.itemId;
      const item = id && itemFor(id);
      details(
        panel,
        item,
        slot ? text(...slots[slot]) + text(" · Empty", " · ว่าง") : prompt,
        item &&
          button(text("Unequip", "ถอด"), () =>
            send({ kind: "unequip", slot, itemId: id }),
          ),
      );
    };
    for (const slot of EQUIPMENT_SLOTS) {
      const [en, th, placeholder] = slots[slot];
      const id = data.equipment.find((entry) => entry.slot === slot)?.itemId;
      const item = id && itemFor(id);
      const label = text(en, th);
      const cell = tile(
        item,
        `${label} · ${item?.name ?? text("Empty", "ว่าง")}`,
        item?.icon ?? placeholder,
        () => {
          selected = slot;
          inspect(slot);
        },
        item
          ? () => {
              if (!selected) inspect(slot);
            }
          : undefined,
      );
      cell.dataset.slot = slot;
      cell.dataset.focus = `gear-${slot}`;
      if (!item) cell.classList.add("gear-empty");
      cell.append(element("small", "", label));
      board.append(cell);
    }
    inspect(typeof selected === "string" ? selected : undefined);
    root.append(board, panel);
  }

  function stats() {
    if (!job) return;
    const available = statPoints(data.level, data.allocated);
    const next = xpNeeded(data.level);
    const derived = combatStats(
      job,
      data.level,
      data.allocated,
      equipmentStats(data.equipment),
    );
    const header = element("div", "stat-header");
    header.append(
      element("strong", "", `Lv. ${data.level} · ${job}`),
      element(
        "span",
        "",
        next
          ? `${data.experience.toLocaleString()} / ${next.toLocaleString()} XP`
          : text("Max level", "ถึงระดับสูงสุด"),
      ),
    );
    if (next) {
      const bar = element("progress", "experience");
      bar.max = next;
      bar.value = data.experience;
      bar.setAttribute("aria-label", text("Experience", "ประสบการณ์"));
      header.append(bar);
    }
    const spending = element("div", "item-toolbar stat-controls");
    const auto = button(text("Auto-assign", "จัดสรรอัตโนมัติ"), () =>
      send({ kind: "auto", enabled: !data.autoAssign }),
    );
    auto.setAttribute("aria-pressed", String(data.autoAssign));
    auto.dataset.focus = "auto-assign";
    spending.append(
      element(
        "strong",
        "",
        text(`${available} points available`, `แต้มที่เหลือ ${available}`),
      ),
      auto,
    );
    const list = element("div", "stat-list");
    for (const key of STAT_KEYS) {
      const label = text(...statNames[key]);
      const row = element("div", "stat-row");
      const plus = button("+", () => send({ kind: "allocate", stat: key }));
      plus.disabled = !available || data.autoAssign;
      plus.dataset.focus = `allocate-${key}`;
      plus.setAttribute("aria-label", text(`Add ${label}`, `เพิ่ม ${label}`));
      row.append(
        element("strong", "", key),
        element("span", "", label),
        element("output", "", derived.attributes[key]),
        plus,
      );
      list.append(row);
    }
    const totals = element("div", "item-bonuses stat-totals");
    for (const [label, value] of [
      ["HP", derived.hp],
      ["MP", derived.mana],
      ["ATK", derived.physical],
      ["MATK", derived.magic],
      ["DEF", derived.defense],
      ["MDEF", derived.magicDefense],
      [text("Crit", "คริติคอล"), `${(derived.crit * 100).toFixed(1)}%`],
      [text("Speed", "ความเร็ว"), `${derived.speed.toFixed(2)}×`],
      [text("Dodge", "หลบหลีก"), `${(derived.dodge * 100).toFixed(1)}%`],
    ])
      totals.append(
        element(
          "span",
          "",
          `${label} ${typeof value === "number" ? +value.toFixed(1) : value}`,
        ),
      );
    root.append(header, spending, list, totals);
  }

  function renderJournal(next) {
    if (section !== next) selected = undefined;
    section = next;
    if (!["bag", "equipment", "stats"].includes(section)) return;
    root.replaceChildren();
    if (!data) {
      root.append(
        element(
          "p",
          "item-quiet",
          text("Loading character…", "กำลังโหลดตัวละคร…"),
        ),
      );
      return;
    }
    if (section === "bag") inventory();
    else if (section === "equipment") equipment();
    else stats();
  }

  function renderShop() {
    if (!data || !vendor) return;
    const stock = SHOPS[vendor];
    $("shop-title").textContent = stock.title;
    $("shop-description").textContent = stock.description;
    $("shop-portrait").src = new URL(
      `hearthhold/${vendor}-portrait.png`,
      artRoot,
    );
    const bar = element("div", "item-toolbar");
    const tabs = element("div", "item-pills");
    for (const [mode, label] of [
      ["buy", text("Buy", "ซื้อ")],
      ["sell", text("Sell", "ขาย")],
    ]) {
      const tab = button(label, () => {
        trade = mode;
        shopSelected = undefined;
        renderShop();
      });
      tab.setAttribute("aria-pressed", String(mode === trade));
      tabs.append(tab);
    }
    bar.append(tabs, coins(data.gold));
    const listing = element("div", "shop-list");
    const panel = element("section", "item-detail");
    const prompt = text(
      "Choose an item to see its details.",
      "เลือกไอเทมเพื่อดูรายละเอียด",
    );
    const entries =
      trade === "buy" ? stock.stock.map((itemId) => ({ itemId })) : data.bag;
    const price = (item) =>
      trade === "buy" ? shopPrice(item, lanternLevel) : sellPrice(item);
    function inspect(entry) {
      const item = entry && itemFor(entry.itemId);
      if (!item) return details(panel, undefined, prompt);
      const action = button(
        trade === "buy"
          ? text("Buy one", "ซื้อหนึ่งชิ้น")
          : text("Sell one", "ขายหนึ่งชิ้น"),
        () =>
          send({ kind: trade, vendor, itemId: entry.itemId, slot: entry.slot }),
      );
      action.disabled = trade === "buy" && data.gold < price(item);
      action.dataset.focus = `trade-${entry.itemId}`;
      details(panel, item, prompt, action, price(item));
    }
    for (const entry of entries) {
      const item = itemFor(entry.itemId);
      if (!item) continue;
      const key = entry.slot ?? entry.itemId;
      const row = button(
        undefined,
        () => {
          shopSelected = key;
          inspect(entry);
        },
        "shop-row",
      );
      row.dataset.focus = `stock-${key}`;
      row.dataset.rarity = item.rarity;
      row.onpointerenter = row.onfocus = () => {
        if (shopSelected === undefined) inspect(entry);
      };
      row.append(
        icon(item.icon),
        element(
          "strong",
          "",
          item.name + (entry.quantity ? ` ×${entry.quantity}` : ""),
        ),
        coins(price(item)),
      );
      listing.append(row);
    }
    if (!listing.children.length)
      listing.append(
        element("p", "item-quiet", text("Your bag is empty.", "กระเป๋าว่าง")),
      );
    const selectedStock = entries.find(
      (entry) => (entry.slot ?? entry.itemId) === shopSelected,
    );
    if (!selectedStock) shopSelected = undefined;
    inspect(selectedStock);
    shopBody.replaceChildren(bar, listing, panel);
  }

  return {
    renderJournal,
    lantern(level) {
      if (level === undefined || level === lanternLevel) return;
      lanternLevel = level;
      if (shop.open) renderShop();
    },
    character(currentJob) {
      job = currentJob;
    },
    portrait(source, cropped) {
      portrait = source;
      portraitCropped = cropped;
    },
    update(progress) {
      data = progress;
      const focus = document.activeElement?.dataset.focus;
      if ($("journal-dialog").open) renderJournal(section);
      if (shop.open) renderShop();
      if (focus)
        document.querySelector(`[data-focus="${CSS.escape(focus)}"]`)?.focus();
    },
    reset() {
      data = undefined;
      selected = shopSelected = undefined;
      if (shop.open) shop.close();
    },
    openShop(id) {
      vendor = id;
      trade = "buy";
      shopSelected = undefined;
      renderShop();
      if (!shop.open) shop.showModal();
    },
    closeShop() {
      if (shop.open) shop.close();
    },
  };
}
