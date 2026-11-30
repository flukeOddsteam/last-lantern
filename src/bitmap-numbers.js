const digits = {
  0: ["01110", "11011", "11011", "11011", "11011", "11011", "01110"],
  1: ["00110", "01110", "00110", "00110", "00110", "00110", "01111"],
  2: ["01110", "11011", "00011", "00110", "01100", "11000", "11111"],
  3: ["11110", "00011", "00011", "01110", "00011", "00011", "11110"],
  4: ["00011", "00111", "01111", "11011", "11111", "00011", "00011"],
  5: ["11111", "11000", "11000", "11110", "00011", "00011", "11110"],
  6: ["01110", "11000", "11000", "11110", "11011", "11011", "01110"],
  7: ["11111", "00011", "00110", "00110", "01100", "01100", "01100"],
  8: ["01110", "11011", "11011", "01110", "11011", "11011", "01110"],
  9: ["01110", "11011", "11011", "01111", "00011", "00011", "01110"],
  "+": ["00000", "00100", "00100", "11111", "00100", "00100", "00000"],
  "!": ["00110", "00110", "00110", "00110", "00000", "00110", "00110"],
};

export function bitmapAmount(ctx, event, x, y) {
  const heal = event.kind === "heal";
  const crit = event.critical;
  const color = heal
    ? "#aeff9f"
    : event.kind === "burn"
      ? "#e7a5ff"
      : crit
        ? "#ffce69"
        : "#fff4db";
  const label = `${heal ? "+" : ""}${event.amount}${crit ? "!" : ""}`;
  const step = crit ? 5 : 4;
  const left = Math.round(x - ((label.length * 6 - 1) * step) / 2);
  const top = Math.round(y - 7 * step);
  const pixels = [];
  for (const [index, character] of [...label].entries())
    digits[character]?.forEach((row, j) =>
      [...row].forEach((pixel, i) => {
        if (pixel === "1")
          pixels.push([left + (index * 6 + i) * step, top + j * step]);
      }),
    );
  ctx.fillStyle = "#261728";
  for (const [px, py] of pixels)
    ctx.fillRect(px - 2, py - 2, step + 4, step + 5);
  ctx.fillStyle = color;
  for (const [px, py] of pixels) ctx.fillRect(px, py, step, step);
}
