const audioRoot = new URL(`${import.meta.env.BASE_URL}audio/`, location.href);

export function worldAudio() {
  const audio = new Audio();
  audio.loop = true;
  const cues = new Map();
  let settings = {};
  let unlocked = false;
  let track;
  const volume = () => (settings.volume ?? 70) / 100;
  function sync() {
    audio.volume = volume() * 0.42;
    if (
      !unlocked ||
      !track ||
      settings.music === false ||
      !volume() ||
      document.hidden
    ) {
      audio.pause();
      return;
    }
    const src = new URL(`${track}.ogg`, audioRoot).href;
    if (audio.src !== src) audio.src = src;
    if (audio.paused) void audio.play().catch(() => {});
  }
  document.addEventListener("visibilitychange", sync);
  for (const event of ["pointerdown", "keydown"])
    document.addEventListener(
      event,
      () => {
        unlocked = true;
        sync();
      },
      { passive: true },
    );
  return {
    settings(value) {
      settings = value;
      sync();
    },
    scene(biome, phase = "day") {
      track =
        biome &&
        `${biome}-${["night", "dusk"].includes(phase) ? "night" : "day"}`;
      sync();
    },
    cue(name) {
      if (!unlocked || !settings.effects || !volume() || document.hidden)
        return;
      if (!cues.has(name))
        cues.set(name, new Audio(new URL(`${name}.ogg`, audioRoot)));
      const effect = cues.get(name);
      effect.volume = volume() * (name === "step" ? 0.2 : 0.65);
      effect.currentTime = 0;
      void effect.play().catch(() => {});
    },
  };
}
