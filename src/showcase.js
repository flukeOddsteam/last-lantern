import './showcase.css';

const thai = {
  section:'ทิศทางงานภาพ', phase:'เฟส 0 · ตรวจงานภาพ', title:'ลานโคมสุดท้าย',
  summary:'เหล็กแห่งป้อมเตาผิง เงาแห่งป่ากระซิบ และเปลวไฟที่อยู่ยืนกว่าดวงอาทิตย์',
  light:'แสง', day:'☼ กลางวัน', night:'☾ กลางคืน', location:'ป้อมเตาผิง · ชายป่ากระซิบ',
  actor:'ผู้พิทักษ์โคมดราคาริ', facing:'ทิศทาง', down:'หน้า', up:'หลัง', right:'ขวา',
  left:'ซ้าย (กลับด้าน)', animation:'แอนิเมชัน', palette:'สลับสี', hair:'ผม',
  skin:'ผิว', eyes:'ตา', outfit:'ชุด', step:'เฟรมถัดไป',
};

const $ = (id) => document.getElementById(id);
const canvas = $('world');
const ctx = canvas.getContext('2d', { alpha: false });
const base = new URL(`${import.meta.env.BASE_URL}art/`,window.location.href);
const character = new URL('dracari-lanternguard/',base);
const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
let running = !motionQuery.matches;
let night = false;
let frame = 0;
let last = 0;
let sprite;
let environment;
let scenery;
let current;
let request = 0;

const loadImage = (url) => new Promise((resolve,reject) => {
  const image = new Image();
  image.onload = () => resolve(image);
  image.onerror = () => reject(new Error(`Unable to load ${url.pathname}`));
  image.src = url;
});

async function data(url) {
  const result = await fetch(url);
  if (!result.ok) throw new Error(`${url.pathname}: HTTP ${result.status}`);
  return result.json();
}

const canvasFor = (width,height) => Object.assign(document.createElement('canvas'),{width,height});

function paintGround() {
  scenery = canvasFor(canvas.width,canvas.height);
  const c = scenery.getContext('2d');
  c.imageSmoothingEnabled = false;
  const names = ['hearthhold','whisperwood'];
  for (let y=0; y<canvas.height/sprite.tileSize; y++) {
    for (let x=0; x<canvas.width/sprite.tileSize; x++) {
      const biome = names[Number(x>=8)];
      const variant = (x*7+y*13+x*y)%4;
      const rect = environment.data.resources[`${biome}_${variant}`];
      c.drawImage(environment.image,...rect.slice(1,5),x*sprite.tileSize,y*sprite.tileSize,sprite.tileSize,sprite.tileSize);
    }
  }
  prop(c,'tree_0_0',590,138);
  prop(c,'tree_0_0',640,316);
  prop(c,'glowcap_0_0',580,252);
  prop(c,'lantern_3_0',181,241);
}

function prop(target,name,x,y) {
  const rect = environment.data.resources[name];
  const [,,,,,ox,oy] = rect;
  target.drawImage(environment.image,...rect.slice(1,5),x-64+ox,y-111+oy,rect[3],rect[4]);
}

function glow(x,y,radius,color) {
  const grad = ctx.createRadialGradient(x,y,0,x,y,radius);
  grad.addColorStop(0,color);
  grad.addColorStop(1,'transparent');
  ctx.fillStyle = grad;
  ctx.fillRect(x-radius,y-radius,radius*2,radius*2);
}

function render(time) {
  if (current) {
    if (running && time-last >= 1000/current.fps) {
      frame = (frame+1)%current.frames;
      last=time;
    }
    const cycle = Math.floor(time/120)%6;
    ctx.drawImage(scenery,0,0);
    const { frameWidth:w, frameHeight:h, centerX, baseline } = sprite;
    ctx.fillStyle = '#211b2d55';
    ctx.beginPath();
    ctx.ellipse(360,321,38,8,0,0,2*Math.PI);
    ctx.fill();
    ctx.drawImage(current.image,frame*w,0,w,h,360-centerX,320-baseline,w,h);
    if (night) {
      ctx.fillStyle='#130c32a0';
      ctx.fillRect(0,0,canvas.width,canvas.height);
    }
    glow(181,190,night?146:54,night?'#fda24297':'#fda24249');
    if (night) glow(360,245,116,'#ffae6549');
    prop(ctx,`lantern_3_${cycle}_glow`,181,241);
    prop(ctx,`glowcap_0_${cycle}_glow`,580,252);
    const status = `${frame+1} / ${current.frames}`;
    if ($('status').textContent !== status) $('status').textContent=status;
  }
  requestAnimationFrame(render);
}

async function select() {
  const id = ++request;
  const clip = sprite.clips[$('clip').value];
  const direction = $('direction').value;
  const file = clip.directions[direction];
  if (!file) {
    current = null;
    ctx.drawImage(scenery,0,0);
    $('status').textContent = 'Facing pending';
    return;
  }
  const source = await loadImage(new URL(file,character));
  if (id !== request) return;
  current = {...clip,frames:clip.directionFrames[direction],image:recolor(source)};
  frame = 0;
  last = performance.now();
}

function recolor(source) {
  const roles = [...document.querySelectorAll('[data-swap]:checked')].map(box => box.dataset.swap);
  if (!roles.length) return source;
  const swaps = new Map(roles.flatMap(role => Object.entries(sprite.paletteSwaps[role]))
    .map(([from,to]) => [Number.parseInt(from.slice(1),16),Number.parseInt(to.slice(1),16)]));
  const sheet = canvasFor(source.width,source.height);
  const target = sheet.getContext('2d');
  target.drawImage(source,0,0);
  const pixels = target.getImageData(0,0,sheet.width,sheet.height);
  const bytes = pixels.data;
  for (let i=0; i<bytes.length; i+=4) {
    if (!bytes[i+3]) continue;
    const replacement = swaps.get((bytes[i]<<16)|(bytes[i+1]<<8)|bytes[i+2]);
    if (replacement === undefined) continue;
    bytes[i] = replacement>>16;
    bytes[i+1] = (replacement>>8)&255;
    bytes[i+2] = replacement&255;
  }
  target.putImageData(pixels,0,0);
  return sheet;
}

function setNight(value) {
  night=value;
  $('day').setAttribute('aria-pressed',String(!value));
  $('night').setAttribute('aria-pressed',String(value));
}

const labels = [...document.querySelectorAll('[data-copy]')].map(node => [node,node.textContent]);
let inThai = true;

function localize() {
  document.documentElement.lang = inThai ? 'th' : 'en';
  $('locale').textContent = inThai ? 'EN' : 'ไทย';
  $('locale').lang = inThai ? 'en' : 'th';
  for (const [node,original] of labels) node.textContent = inThai ? thai[node.dataset.copy] : original;
  playback(running);
}

function playback(value) {
  running=value;
  $('play').textContent = inThai ? (value ? 'หยุด' : 'เล่น') : (value ? 'Pause' : 'Play');
  last=performance.now();
}

function fail(error) {
  $('status').textContent=error.message;
  console.error(error);
}
$('locale').onclick=()=>{inThai=!inThai;localize();};
$('day').onclick=()=>setNight(false);
$('night').onclick=()=>setNight(true);
$('play').onclick=()=>playback(!running);
$('step').onclick=()=>{if(current){playback(false);frame=(frame+1)%current.frames;}};
$('clip').onchange=$('direction').onchange=$('palette').onchange=()=>select().catch(fail);

async function start() {
  const [manifest,scene] = await Promise.all([
    data(new URL('sprite.json',character)),
    data(new URL('plaza-64.json',base)),
  ]);
  sprite=manifest;
  environment={data:scene,image:await loadImage(new URL('plaza-64.png',base))};
  for (const name of Object.keys(sprite.clips)) $('clip').add(new Option(name.replaceAll('_',' '),name));
  ctx.imageSmoothingEnabled=false;
  paintGround();
  localize();
  await select();
  requestAnimationFrame(render);
}
start().catch(fail);
