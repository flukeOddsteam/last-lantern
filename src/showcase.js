import './showcase.css';

const copy = {
  section: ['Art direction', 'ทิศทางงานภาพ'], phase: ['PHASE 0 · VISUAL REVIEW', 'เฟส 0 · ตรวจงานภาพ'],
  title: ['The Lantern Plaza', 'ลานโคมสุดท้าย'],
  summary: ['Hearthhold steel, Whisperwood shadows, and a flame that outlasted the sun.', 'เหล็กแห่งป้อมเตาผิง เงาแห่งป่ากระซิบ และเปลวไฟที่อยู่ยืนกว่าดวงอาทิตย์'],
  light: ['LIGHTING', 'แสง'], day: ['☼ Day', '☼ กลางวัน'], night: ['☾ Night', '☾ กลางคืน'],
  location: ['Hearthhold · Whisperwood border', 'ป้อมเตาผิง · ชายป่ากระซิบ'],
  inspector: ['Inspect sprites', 'ตรวจสไปรต์'], body: ['Body', 'รูปร่าง'], typeA: ['Type A', 'แบบ A'],
  typeB: ['Type B', 'แบบ B'], stonekin: ['Stonekin', 'ชาวศิลา'], direction: ['Direction', 'ทิศทาง'],
  down: ['Front', 'หน้า'], up: ['Back', 'หลัง'], right: ['Right', 'ขวา'], left: ['Left', 'ซ้าย'],
  animation: ['Animation', 'แอนิเมชัน'], fx: ['Shared FX', 'เอฟเฟกต์'], outfit: ['Lanternguard outfit', 'ชุดผู้พิทักษ์โคม'],
  dracari: ['Dracari layers', 'ชิ้นส่วนดราคาริ'], hair: ['Sample hair', 'ตัวอย่างทรงผม'],
  helmet: ['Helmet', 'หมวกเกราะ'], crowd: ['40-character stress scene', 'ฉากทดสอบ 40 ตัวละคร'],
  pause: ['Pause', 'หยุด'], resume: ['Play', 'เล่น'], step: ['Next frame', 'เฟรมถัดไป'], none: ['None', 'ไม่มี'],
  lanternStage: ['Lantern stage', 'ระดับโคม'],
  error: ['Could not load sprite assets.', 'โหลดสไปรต์ไม่สำเร็จ'],
};
const $ = (id) => document.getElementById(id);
const canvas = $('world');
const ctx = canvas.getContext('2d', { alpha: false });
const { width, height } = canvas;
const art = new URL(`${import.meta.env.BASE_URL}art/`, window.location.href);
const board = document.createElement('canvas');
board.width = width;
board.height = height;
const ground = board.getContext('2d');
const lightMap = document.createElement('canvas');
lightMap.width = width;
lightMap.height = height;
const light = lightMap.getContext('2d');
ctx.imageSmoothingEnabled = false;

let language = 1;
let night = false;
let running = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let clock = 0;
let previous = 0;
let data;
let pages;

function localize() {
  document.documentElement.lang = language ? 'th' : 'en';
  $('locale').textContent = language ? 'EN' : 'ไทย';
  $('locale').lang = language ? 'en' : 'th';
  $('play').dataset.copy = running ? 'pause' : 'resume';
  for (const item of document.querySelectorAll('[data-copy]')) {
    item.textContent = copy[item.dataset.copy][language];
  }
}
$('locale').onclick = () => { language ^= 1; localize(); };
$('day').onclick = () => setNight(false);
$('night').onclick = () => setNight(true);
$('play').onclick = () => { running = !running; localize(); };
$('step').onclick = () => {
  running = false;
  clock += 1000 / (data?.clips[$('clip').value]?.fps ?? 10);
  localize();
};
$('clip').onchange = () => { clock = 0; };

function setNight(value) {
  night = value;
  $('day').setAttribute('aria-pressed', String(!night));
  $('night').setAttribute('aria-pressed', String(night));
}

function image(name) {
  return new Promise((resolve, reject) => {
    const sprite = new Image();
    sprite.onload = () => resolve(sprite);
    sprite.onerror = reject;
    sprite.src = new URL(name, art);
  });
}

function draw(rect, x, y, target = ctx) {
  const [page, sx, sy, w, h, ox, oy, group] = rect;
  const family = group === 'characters' || group === 'fx' ? group : 'environment';
  target.drawImage(pages[family][page], sx, sy, w, h, x + ox, y + oy, w, h);
}

function scenery() {
  for (let y = 0; y < 10; y++) {
    for (let x = 0; x < 14; x++) {
      const stone = (x <= 7 && y >= 2 && y <= 7) || (y >= 7 && x >= 3 && x <= 5);
      const variant = (x * 7 + y * 19 + x * y) % 4;
      const tile = x < 9 ? `hearthhold_${stone ? variant : 4 + variant % 2}` : `whisperwood_${variant}`;
      draw(data.resources[tile], x * 32, y * 32, ground);
    }
  }
  ground.strokeStyle = '#ab7f5e';
  ground.strokeRect(19.5, 67.5, 235, 169);
  ground.strokeStyle = '#534047';
  ground.strokeRect(23.5, 71.5, 227, 161);
}

function actor(body, direction, clip, x, y, toggles, offset = 0) {
  const { frames, fps } = data.clips[clip];
  const index = (Math.floor(clock * fps / 1000 + .00001) + offset) % frames;
  const current = data.characters[body][direction][clip][index];
  const visible = new Set(['body', 'head', 'arm_l', 'arm_r']);
  if (toggles.outfit) for (const part of ['legs','shoes','torso','glove_l','glove_r','cape_front','sword','shield',
    toggles.dracari ? 'cape_split' : 'cape_back']) visible.add(part);
  if (toggles.dracari) for (const part of ['horns','tail','wing_far','wing_near']) visible.add(part);
  if (toggles.hair) for (const part of ['hair_front','hair_back']) visible.add(part);
  if (toggles.helmet) visible.add('helmet');
  ctx.fillStyle = '#211b2d66';
  ctx.beginPath();
  ctx.ellipse(x, y, 14, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  for (const [part, rect] of Object.entries(current.parts)) {
    if (visible.has(part)) draw(rect, x - 64, y - 112);
  }
  return index;
}

const props = [
  ['tree', 300, 85], ['tree', 385, 103], ['tree', 433, 69], ['tree', 438, 218],
  ['tree', 322, 309], ['tree', 420, 313], ['glowcap', 369, 141], ['glowcap', 383, 220],
  ['glowcap', 305, 233], ['lantern', 101, 155], ['campfire', 203, 188],
];
const crowd = Array.from({ length: 39 }, (_, i) => ({
  x: 35 + (i % 8) * 52 + (i % 3) * 3,
  y: 77 + Math.floor(i / 8) * 51 + (i % 3) * 5,
  body: ['A','B','Stonekin'][i % 3],
  direction: ['down','right','up','left'][i % 4],
  clip: ['walk','cast_up','slash_heavy','guard_hold','idle','emote_dance'][i % 6],
}));

function glow(x, y, radius, color) {
  const fill = light.createRadialGradient(x, y, 1, x, y, radius);
  fill.addColorStop(0, color);
  fill.addColorStop(1, 'transparent');
  light.fillStyle = fill;
  light.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

function render(now) {
  if (running && previous) clock += Math.min(now - previous, 80);
  previous = now;
  const frame = Math.floor(clock / 110) % 6;
  const clip = $('clip').value;
  const lanternStage = Number($('lantern-stage').value) - 1;
  const toggles = Object.fromEntries(['outfit','dracari','hair','helmet'].map((id) => [id, $(id).checked]));
  const objects = props.map(([name, x, y]) => {
    const key = `${name}_${name === 'lantern' ? lanternStage : 0}_${name === 'tree' ? 0 : frame}`;
    return { y, x, key, draw: () => draw(data.resources[key], x - 64, y - 111) };
  });
  if ($('crowd').checked) {
    for (const [i, other] of crowd.entries()) {
      objects.push({ y: other.y, draw: () => actor(other.body, other.direction, other.clip, other.x, other.y,
        { outfit: true, dracari: i % 3 === 0, hair: true, helmet: i % 5 === 0 }, i) });
    }
  }
  let currentFrame = 0;
  objects.push({ y: 220, draw: () => {
    currentFrame = actor($('body').value, $('direction').value, clip, 139, 220, toggles);
  } });
  ctx.drawImage(board, 0, 0);
  objects.sort((a, b) => a.y - b.y);
  for (const object of objects) object.draw();

  light.globalCompositeOperation = 'source-over';
  light.clearRect(0, 0, width, height);
  if (night) {
    light.fillStyle = '#100c32b5';
    light.fillRect(0, 0, width, height);
    light.globalCompositeOperation = 'destination-out';
    glow(101, 120, 86 + 8 * lanternStage, '#ffffffef');
    glow(203, 171, 73, '#ffffffda');
    glow(139, 202, 35, '#ffffff70');
    for (const [name, x, y] of props) if (name === 'glowcap') glow(x, y - 12, 34, '#ffffff76');
    for (const [name, x, y] of props) {
      if (name !== 'tree') continue;
      light.globalCompositeOperation = 'source-over';
      const d = x > 101 ? 1 : -1;
      light.fillStyle = '#15103235';
      light.beginPath();
      light.moveTo(x - 10, y);
      light.lineTo(x + 11, y);
      light.lineTo(x + d * 53 + 13, y + 25);
      light.lineTo(x + d * 53 - 13, y + 25);
      light.closePath();
      light.fill();
    }
  }
  light.globalCompositeOperation = 'source-over';
  glow(101, 112, night ? 67 + 8 * lanternStage + frame : 43, night ? '#f298405c' : '#ffc87630');
  glow(203, 172, night ? 63 + frame : 33, night ? '#ff803852' : '#ffc87626');
  for (const [name, x, y] of props) {
    if (name === 'glowcap' && night) glow(x, y - 16, 26, '#5be0cc55');
  }
  ctx.drawImage(lightMap, 0, 0);

  for (const { key, x, y } of objects) {
    if (key && !key.startsWith('tree')) draw(data.resources[`${key}_glow`], x - 64, y - 111);
  }
  const fx = $('fx').value;
  if (fx) {
    const y = fx.startsWith('dust') || fx.endsWith('_ground') ? 218 : 182;
    draw(data.resources[`${fx}_${Math.floor(clock / 90) % 6}`], 156 - 48, y - 48);
  }
  const message = `${currentFrame + 1} / ${data.clips[clip].frames}`;
  if ($('status').textContent !== message) $('status').textContent = message;
  requestAnimationFrame(render);
}

function option(select, value, label, translation) {
  const item = new Option(label, value);
  if (translation) item.dataset.copy = translation;
  $(select).add(item);
}

async function start() {
  const response = await fetch(new URL('phase0.json', art));
  if (!response.ok) throw new Error(`Art metadata HTTP ${response.status}`);
  data = await response.json();
  pages = Object.fromEntries(await Promise.all(Object.entries(data.pages).map(async ([group, names]) =>
    [group, await Promise.all(names.map(image))])));
  for (const clip of Object.keys(data.clips)) option('clip', clip, clip.replaceAll('_', ' '));
  option('fx', '', 'None', 'none');
  for (const key of Object.keys(data.resources)) {
    if (/^(hit|slash|circle|dust)_.+_0$/.test(key)) {
      const name = key.slice(0, -2);
      option('fx', name, name.replaceAll('_', ' '));
    }
  }
  localize();
  scenery();
  requestAnimationFrame(render);
}
start().catch((error) => {
  $('status').textContent = copy.error[language];
  console.error(error);
});
