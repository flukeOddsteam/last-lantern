const toRgb = (hex) =>
  [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16));
const variants = {
  hair: [
    [50, 24, 0],
    [-12, 4, 29],
    [20, 32, 23],
  ],
  skin: [
    [0, 0, 0],
    [-35, -43, -42],
    [-61, -73, -65],
  ],
  eyes: [
    [0, 0, 0],
    [-65, 4, 42],
    [-28, -31, 34],
  ],
  outfit: [
    [0, 0, 0],
    [-44, 29, 46],
    [-27, -16, 55],
  ],
};
const pack = (r, g, b) => (r << 16) | (g << 8) | b;
const clamp = (value) => Math.min(255, Math.max(0, value));

export function recolor(source, target, colors, ramps) {
  target.drawImage(source, 0, 0);
  const mapping = new Map();
  for (const [role, swatches] of Object.entries(ramps)) {
    const picked = Number(colors[role]);
    if (!picked) continue;
    for (const [from, to] of Object.entries(swatches)) {
      const dest =
        picked === 1
          ? toRgb(to)
          : toRgb(from).map((v, i) => clamp(v + variants[role][picked - 1][i]));
      mapping.set(pack(...toRgb(from)), dest);
    }
  }
  if (!mapping.size) return;
  const image = target.getImageData(0, 0, source.width, source.height);
  const pixels = image.data;
  for (let i = 0; i < pixels.length; i += 4) {
    if (!pixels[i + 3]) continue;
    const replacement = mapping.get(
      pack(pixels[i], pixels[i + 1], pixels[i + 2]),
    );
    if (replacement) pixels.set(replacement, i);
  }
  target.putImageData(image, 0, 0);
}
