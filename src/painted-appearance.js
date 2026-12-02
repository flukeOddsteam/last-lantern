export const colors = {
  hair: ["#a2442e", "#d4a467", "#402c52", "#426157"],
  skin: ["#f0ba92", "#cd9061", "#a86747", "#7d5042"],
  eyes: ["#b47124", "#387d91", "#477b4b", "#756498"],
  outfit: ["#25717b", "#8a405a", "#35599d", "#715085"],
};

export function tint(ctx, appearance) {
  const {
    hair = 0,
    skin = 0,
    outfit = 0,
    eyes = 0,
    face = 0,
    body,
  } = appearance;
  if (!(hair || skin || outfit || eyes || face || body === "B")) return;
  const image = ctx.getImageData(0, 0, 512, 470);
  const pixels = image.data;
  for (let i = 0; i < pixels.length; i += 4) {
    if (pixels[i + 3] < 180) continue;
    const row = Math.floor(i / 2048);
    const [r, g, b] = [pixels[i], pixels[i + 1], pixels[i + 2]];
    let color;
    if (row < 225 && hair && r > 65 && r > g * 1.34 && g > b * 1.22)
      color = colors.hair[hair];
    else if (
      row < 250 &&
      skin &&
      r > 146 &&
      g > r * 0.61 &&
      b > g * 0.55 &&
      b < g * 0.85
    )
      color = colors.skin[skin];
    else if (
      eyes &&
      row > 143 &&
      row < 190 &&
      r > g * 1.65 &&
      g > b * 1.75 &&
      r > 137
    )
      color = colors.eyes[eyes];
    else if (
      face &&
      !skin &&
      row > 120 &&
      row < 219 &&
      r > 147 &&
      g > r * 0.64 &&
      b > g * 0.6 &&
      b < g * 0.87
    ) {
      pixels[i] += face === 1 ? -8 : 8;
      pixels[i + 1] += face === 1 ? -2 : 6;
      pixels[i + 2] += face === 1 ? 4 : -3;
      continue;
    } else if (outfit && row >= 222 && g > r * 1.12 && b > r * 1.08)
      color = colors.outfit[outfit];
    if (!color) continue;
    const target = parseInt(color.slice(1), 16);
    const value = (r + g + b) / 3;
    for (let channel = 0; channel < 3; channel++) {
      const shade =
        ((target >> (16 - channel * 8)) & 255) + (value - 112) * 0.55;
      pixels[i + channel] = pixels[i + channel] * 0.18 + shade * 0.82;
    }
  }
  ctx.putImageData(image, 0, 0);
}
