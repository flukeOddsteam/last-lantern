import {
  CHAPTER,
  HEARTHHOLD,
  TOWNSFOLK,
  WHISPERWOOD,
  WOOD_GATE,
  dailyDate,
  dailyFor,
  lanternTier,
} from "@last-lantern/shared";

const $ = (id) => document.getElementById(id);
const people = Object.fromEntries(
  TOWNSFOLK.map(([id, , x, y]) => [id, { x, y }]),
);
const opening = [
  [
    "The sun died, and the long night swallowed the roads.",
    "ดวงอาทิตย์ดับลง และราตรีอันยาวนานกลืนกินทุกเส้นทาง",
  ],
  [
    "One wick still burned. Its keeper carried it through the dark.",
    "ยังมีไส้ตะเกียงหนึ่งดวงลุกอยู่ ผู้รักษาตะเกียงพามันฝ่าความมืด",
  ],
  [
    "Travelers followed that flame to the gates of Hearthhold.",
    "เหล่านักเดินทางตามเปลวไฟนั้นไปถึงประตูเฮิร์ทโฮลด์",
  ],
  [
    "They hung the Last Lantern above the town. By its fire, you wake.",
    "พวกเขาแขวนโคมสุดท้ายไว้เหนือเมือง ข้างกองไฟนั้น เจ้าลืมตาตื่น",
  ],
];
const objectives = {
  wake: [
    "Move around the campfire, then speak to Captain Garrick.",
    "ลองเดินรอบกองไฟ แล้วไปคุยกับกัปตันการ์ริก",
  ],
  training: [
    "Practice an attack, a dodge and your first two skills.",
    "ฝึกโจมตี หลบ และใช้ทักษะสองช่องแรก",
  ],
  report: ["Report back to Captain Garrick.", "กลับไปรายงานกัปตันการ์ริก"],
  solenne: [
    "Speak to Elder Solenne in Lantern Plaza.",
    "คุยกับผู้อาวุโสโซเลนน์ที่ลานโคม",
  ],
  oil: [
    "Collect 5 Lantern Oil from the supply cache in Whisperwood 1-1.",
    "เก็บน้ำมันโคม 5 จากหีบเสบียงในป่ากระซิบ 1-1",
  ],
  light: [
    "Light the lantern post in Whisperwood 1-1.",
    "จุดเสาโคมในป่ากระซิบ 1-1",
  ],
  donate: [
    "Return to the Last Lantern and donate 5 oil.",
    "กลับไปบริจาคน้ำมัน 5 ที่โคมสุดท้าย",
  ],
  trail: [
    "Follow the east trail to Whisperwood 1-2.",
    "ตามทางตะวันออกไปป่ากระซิบ 1-2",
  ],
  complete: [
    "First Light complete. New work is posted each day.",
    "จบภารกิจแสงแรกแล้ว กระดานจะมีงานใหม่ทุกวัน",
  ],
};
const prompts = {
  wake: [
    "I’m Ember! Move with WASD, arrows, or the stick. Tap Talk when you get close.",
    "ข้าคือเอมเบอร์! เดินด้วย WASD ปุ่มลูกศร หรือจอย แล้วกดคุยเมื่อเดินเข้าใกล้",
  ],
  training: [
    "Try Attack, Dodge, and skills 1 and 2 beside the dummy.",
    "ลองโจมตี หลบ และใช้ทักษะ 1 กับ 2 ข้างหุ่นฝึก",
  ],
  report: [
    "You’ve got it! Tell Garrick how the practice went.",
    "ทำได้แล้ว! ไปเล่าผลการฝึกให้การ์ริกฟัง",
  ],
  solenne: [
    "Solenne keeps watch over the Last Lantern.",
    "โซเลนน์เฝ้าดูแลโคมสุดท้ายอยู่",
  ],
  oil: [
    "Solenne left a supply cache near the trail in 1-1. Look for the arrow!",
    "โซเลนน์ฝากหีบเสบียงไว้ใกล้ทางเดินใน 1-1 ตามลูกศรไปเลย!",
  ],
  light: [
    "Five oil will light the post. At night, monsters can drop more.",
    "ใช้น้ำมันห้าหน่วยจุดเสาโคม ตอนกลางคืนมอนสเตอร์อาจดรอปเพิ่ม",
  ],
  donate: [
    "Here’s oil for the plaza. Bring it to the Last Lantern.",
    "นี่คือน้ำมันสำหรับลานโคม เอาไปให้โคมสุดท้ายกัน",
  ],
  trail: [
    "We’re ready for the clearing! Use Map chat to meet fellow travelers.",
    "พร้อมไปลานมอสแล้ว! ลองใช้แชตแผนที่เพื่อรู้จักนักเดินทางคนอื่น",
  ],
  complete: [
    "There’s more to see beyond the lantern line!",
    "ยังมีอีกหลายอย่างให้ค้นหานอกแนวโคม!",
  ],
};
const drills = [
  ["Hit the dummy with Attack", "โจมตีหุ่นฝึก"],
  ["Dodge near the dummy", "หลบใกล้หุ่นฝึก"],
  ["Use skill 1 nearby", "ใช้ทักษะ 1 ใกล้หุ่น"],
  ["Use skill 2 nearby", "ใช้ทักษะ 2 ใกล้หุ่น"],
];

export function chapterUi(artRoot, text, send, audio) {
  const scene = $("opening-dialog");
  const panel = $("chapter-dialog");
  const bubble = $("ember-bubble");
  let characterId,
    chapter,
    local,
    state,
    page,
    opened,
    openingIndex,
    captionTimer,
    bubbleTimer,
    activeStage,
    lastFund,
    lastDay;
  const stage = () =>
    chapter?.stage === "training" && chapter.practice === 15
      ? "report"
      : chapter?.stage;
  const localize = (pair) => pair && text(...pair);
  function caption(index) {
    openingIndex = index;
    $("opening-art").src = new URL(`chapter/opening-${index}.webp`, artRoot);
    $("opening-caption").textContent = localize(opening[index]);
    scene.dataset.frame = String(index);
  }
  function finishOpening(kind) {
    if (!scene.open) return;
    clearInterval(captionTimer);
    scene.close();
    send(kind);
  }
  function openScene() {
    if (opened) return;
    opened = true;
    caption(0);
    $("opening-skip-training").hidden = !chapter.repeat;
    scene.showModal();
    captionTimer = setInterval(
      () => {
        if (openingIndex === opening.length - 1) finishOpening("opening");
        else caption(openingIndex + 1);
      },
      (CHAPTER.openingSeconds * 1000) / opening.length,
    );
  }
  $("opening-skip").onclick = () => finishOpening("opening");
  $("opening-skip-training").onclick = () => finishOpening("skip");
  scene.oncancel = (event) => {
    event.preventDefault();
    finishOpening("opening");
  };

  function message() {
    const line = localize(prompts[stage()]);
    if (!line || !characterId) return;
    const key = `last-lantern.hint.${characterId}.${stage()}`;
    if (localStorage.getItem(key)) return;
    localStorage.setItem(key, "seen");
    $("ember-line").textContent = line;
    bubble.hidden = false;
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(() => {
      bubble.hidden = true;
    }, 8800);
  }
  function updateText() {
    const current = stage();
    $("quest-objective").textContent = localize(objectives[current]) ?? "";
    $("quest-drills").replaceChildren(
      ...(current === "training"
        ? drills.map((pair, index) => {
            const line = document.createElement("li");
            const done = Boolean(chapter.practice & (1 << index));
            line.dataset.done = String(done);
            line.textContent = `${done ? "✓" : "○"} ${localize(pair)}`;
            return line;
          })
        : []),
    );
    $("tutorial-skip").hidden =
      !chapter?.repeat || !["wake", "training"].includes(current);
    if (scene.open) caption(openingIndex);
    if (!bubble.hidden)
      $("ember-line").textContent = localize(prompts[current]) ?? "";
  }

  $("tutorial-skip").onclick = () => send("skip");
  function renderPanel() {
    if (!panel.open || !chapter || !local) return;
    const action = $("chapter-action");
    if (page === "board") {
      const day = state.questDay ?? dailyDate();
      const goal = dailyFor(day);
      const progress = chapter.daily?.day === day ? chapter.daily : undefined;
      $("chapter-title").textContent = text(
        "Daily Quest Board",
        "กระดานภารกิจรายวัน",
      );
      $("chapter-description").textContent = text(
        `Defeat ${goal.count} monsters anywhere in Whisperwood.`,
        `กำจัดมอนสเตอร์ ${goal.count} ตัวที่ใดก็ได้ในป่ากระซิบ`,
      );
      $("chapter-count").textContent =
        `${progress?.kills ?? 0}/${goal.count} · ${goal.xp} XP · ${goal.gold} ${text("gold", "ทอง")}`;
      action.textContent = progress?.claimed
        ? text("Claimed", "รับรางวัลแล้ว")
        : progress
          ? text("Claim reward", "รับรางวัล")
          : text("Accept daily quest", "รับภารกิจรายวัน");
      action.disabled =
        !!progress && (progress.claimed || progress.kills < goal.count);
      action.onclick = () => send(progress ? "daily-claim" : "daily-accept");
    } else {
      const fund = lanternTier(state.lanternOil ?? 0, HEARTHHOLD.lanternLevel);
      $("chapter-title").textContent = text("The Last Lantern", "โคมสุดท้าย");
      $("chapter-description").textContent = text(
        "Share your oil to strengthen Hearthhold’s light.",
        "แบ่งปันน้ำมันเพื่อเพิ่มพลังแสงแห่งเฮิร์ทโฮลด์",
      );
      $("chapter-count").textContent = text(
        `Lantern Lv. ${fund.level} · ${fund.current}/${fund.needed} donated · ${local.oil} carried`,
        `โคมเลเวล ${fund.level} · บริจาคแล้ว ${fund.current}/${fund.needed} · พกอยู่ ${local.oil}`,
      );
      action.textContent = text("Donate 5 oil", "บริจาคน้ำมัน 5");
      action.disabled = local.oil < CHAPTER.oilRequired;
      action.onclick = () => send("donate");
    }
  }

  return {
    character(id) {
      characterId = id;
    },
    receive(value) {
      chapter = value;
      if (chapter?.stage === "opening") openScene();
      if (activeStage !== stage() && stage() !== "opening") {
        if (["light", "trail"].includes(stage()))
          audio.cue(stage() === "light" ? "loot" : "lantern");
        if (stage() === "donate") audio.cue("lantern");
        message();
      }
      activeStage = stage();
      updateText();
      renderPanel();
    },
    update(player, snapshot) {
      const changed =
        !local ||
        local.oil !== player.oil ||
        local.zone !== player.zone ||
        lastFund !== snapshot.lanternOil ||
        lastDay !== snapshot.questDay;
      local = { zone: player.zone, oil: player.oil };
      state = snapshot;
      lastFund = state.lanternOil;
      lastDay = state.questDay;
      if (changed) renderPanel();
      const zone = local.zone;
      const step = stage();
      if (!step || ["opening", "complete"].includes(step)) return;
      function approach(point, radius = 70) {
        return { x: point.x, y: point.y, radius };
      }
      if (["oil", "light", "trail"].includes(step)) {
        if (!zone) return approach(WOOD_GATE);
        if (zone > 1) return approach(WHISPERWOOD[zone - 1].west);
        return approach(
          {
            oil: WHISPERWOOD[0].chest,
            light: WHISPERWOOD[0].post,
            trail: WHISPERWOOD[0].east,
          }[step],
        );
      }
      if (zone) return approach(WHISPERWOOD[zone - 1].west);
      const point = {
        wake: people.garrick,
        report: people.garrick,
        training: CHAPTER.practice,
        solenne: people.solenne,
        donate: CHAPTER.lantern,
      }[step];
      return approach(point, step === "training" ? 24 : 85);
    },
    present() {
      return !!chapter && stage() !== "opening" && !scene.open;
    },
    talking() {
      return !bubble.hidden;
    },
    move(point) {
      if (bubble.hidden) return;
      bubble.style.left = `${Math.min(innerWidth - 124, Math.max(124, point.x))}px`;
      bubble.style.top = `${Math.max(96, point.y - 20)}px`;
    },
    open(mode) {
      page = mode;
      if (!panel.open) panel.showModal();
      renderPanel();
    },
    locale() {
      updateText();
      renderPanel();
    },
    reset() {
      clearInterval(captionTimer);
      clearTimeout(bubbleTimer);
      if (scene.open) scene.close();
      if (panel.open) panel.close();
      bubble.hidden = true;
      opened = false;
      chapter = local = activeStage = undefined;
      updateText();
    },
    active() {
      return stage();
    },
  };
}
