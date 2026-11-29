const FACINGS = ["down", "up", "right", "left"];
const WIDTH = 256;
const PIECE = 48;

function canvas(width, height) {
  return Object.assign(document.createElement("canvas"), { width, height });
}

export function hairTextures(atlas) {
  const cache = new Map();

  return function style(source, id, direction, hairRamp, pose = "idle") {
    if (!id) return source;
    const facing = FACINGS.indexOf(direction);
    const ramp = Object.keys(hairRamp)
      .sort()
      .reverse()
      .map((hex) =>
        [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16)),
      )
      .sort((a, b) => a[0] + a[1] + a[2] - b[0] - b[1] - b[2]);
    if (!ramp.length || facing < 0) return source;
    const key = JSON.stringify([id, facing, ramp]);
    let hair = cache.get(key);
    if (!hair) {
      hair = canvas(PIECE, PIECE);
      const ctx = hair.getContext("2d", { willReadFrequently: true });
      ctx.drawImage(
        atlas,
        facing * PIECE,
        (id - 1) * PIECE,
        PIECE,
        PIECE,
        0,
        0,
        PIECE,
        PIECE,
      );
      const image = ctx.getImageData(0, 0, PIECE, PIECE);
      const pixels = image.data;
      for (let i = 0; i < pixels.length; i += 4) {
        if (!pixels[i + 3]) continue;
        const intensity = pixels[i] + pixels[i + 1] + pixels[i + 2];
        const shade = Math.min(
          ramp.length - 1,
          Math.floor((intensity / 430) * ramp.length),
        );
        pixels.set(ramp[shade], i);
      }
      ctx.putImageData(image, 0, 0);
      cache.set(key, hair);
    }

    // Flatten the style into the whole-body texture once, before palette swaps.
    const result = canvas(source.width, source.height);
    const target = result.getContext("2d");
    target.imageSmoothingEnabled = false;
    const side = direction === "right" ? -1 : 1;
    const offsets = [0, 24, 23, 0, 21, 0];
    const x = 108 + side * offsets[id];
    const y = (pose === "sit" ? 105 : 70) + ([0, 5, 41, -14, 36, 33][id] ?? 0);
    for (let start = 0; start < source.width; start += WIDTH) {
      target.drawImage(hair, 0, 0, PIECE, PIECE, start + x, y, 40, 40);
    }
    target.drawImage(source, 0, 0);
    return result;
  };
}
