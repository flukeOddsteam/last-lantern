import Phaser from "phaser";

export { WORLD_ACTOR_SCALE as ACTOR_SCALE } from "@last-lantern/shared";
export const PLAYER_ART_SCALE = 1.12;

export function screenPoint(camera, x, y) {
  const { width, height, zoom = 1, scrollX, scrollY } = camera;
  return {
    x: (x - scrollX - width / 2) * zoom + width / 2,
    y: (y - scrollY - height / 2) * zoom + height / 2,
  };
}

export function worldTransform(ctx, camera) {
  const { x, y } = screenPoint(camera, 0, 0);
  const zoom = camera.zoom ?? 1;
  ctx.setTransform(zoom, 0, 0, zoom, x, y);
}

export function worldCamera(camera, surface) {
  const fingers = new Map();
  const limit = (value) => Phaser.Math.Clamp(value, 0.75, 1.25);
  const fit = () =>
    matchMedia("(pointer: coarse)").matches ? limit(camera.height / 720) : 1;
  let wanted = fit();
  let manual = false;
  let separation = 0;
  let center;
  const setZoom = (value) => {
    wanted = limit(value);
    manual = true;
  };
  const wheel = (event) => {
    event.preventDefault();
    setZoom(wanted * Math.exp(-event.deltaY * 0.0018));
  };
  const distance = () => {
    const [a, b] = fingers.values();
    return b ? Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) : 0;
  };
  const down = (event) => {
    if (event.pointerType !== "touch") return;
    fingers.set(event.pointerId, event);
    event.target.setPointerCapture(event.pointerId);
    separation = distance();
  };
  const move = (event) => {
    if (!fingers.has(event.pointerId)) return;
    fingers.set(event.pointerId, event);
    const next = distance();
    if (next && separation) setZoom((wanted * next) / separation);
    separation = next;
  };
  const up = (event) => {
    fingers.delete(event.pointerId);
    separation = distance();
  };
  surface.addEventListener("wheel", wheel, { passive: false });
  surface.addEventListener("pointerdown", down);
  surface.addEventListener("pointermove", move);
  surface.addEventListener("pointerup", up);
  surface.addEventListener("pointercancel", up);
  surface.addEventListener("lostpointercapture", up);
  camera.setZoom(wanted);

  return {
    resetZoom() {
      manual = false;
      wanted = fit();
    },
    reset() {
      center = undefined;
    },
    update(player, dx, dy, dt, arena) {
      if (!player) return;
      if (!manual) wanted = fit();
      const zoom = Phaser.Math.Linear(
        camera.zoom,
        wanted,
        1 - Math.exp(-dt / 105),
      );
      camera.setZoom(zoom);
      const ahead = Math.hypot(dx, dy) || 1;
      const pitch = arena
        ? Math.max(
            0,
            1 - Math.hypot(player.x - arena.x, player.y - arena.y) / 630,
          ) * 92
        : 0;
      const x = player.x + (dx / ahead) * 94;
      const y = player.y + (dy / ahead) * 78 - 30 - pitch;
      if (!center) center = { x, y };
      const blend = 1 - Math.exp(-dt / 140);
      center.x = Phaser.Math.Linear(center.x, x, blend);
      center.y = Phaser.Math.Linear(center.y, y, blend);
      camera.centerOn(center.x, center.y);
      camera.preRender();
      surface.dataset.zoom = zoom.toFixed(2);
    },
    destroy() {
      surface.removeEventListener("wheel", wheel);
      surface.removeEventListener("pointerdown", down);
      surface.removeEventListener("pointermove", move);
      surface.removeEventListener("pointerup", up);
      surface.removeEventListener("pointercancel", up);
      surface.removeEventListener("lostpointercapture", up);
    },
  };
}
