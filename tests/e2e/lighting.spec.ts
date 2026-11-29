import { expect, test } from "@playwright/test";

test("night leaves the plaza dome and the moving personal lantern brighter", async ({
  page,
}) => {
  await page.goto("/play.html");
  const result = await page.evaluate(async () => {
    const { lightingLayer } = await import("/src/lighting.js");
    const parent = document.createElement("div");
    const layer = lightingLayer(parent);
    const camera = { width: 1500, height: 1000, scrollX: 0, scrollY: 0 };
    const ctx = parent.querySelector("canvas")!.getContext("2d")!;
    const alpha = (x: number, y: number) =>
      ctx.getImageData(x, y, 1, 1).data[3];
    const night = layer.draw(camera, 800, { x: 345, y: 355 }, "full");
    const first = {
      dark: alpha(12, 12),
      dome: alpha(832, 565),
      personal: alpha(345, 312),
    };
    layer.draw(camera, 800, { x: 1310, y: 350 }, "full");
    const ember = document.createElement("canvas");
    ember.width = ember.height = 1;
    const brush = ember.getContext("2d")!;
    brush.fillStyle = "#ff9900";
    brush.fillRect(0, 0, 1, 1);
    layer.draw(camera, 800, { x: 1310, y: 350 }, "full", [
      { atlas: ember, rect: [0, 0, 0, 1, 1], x: 55, y: 60, scale: 2 },
    ]);
    const glow = [...ctx.getImageData(55, 60, 1, 1).data];
    const second = { former: alpha(345, 312), personal: alpha(1310, 307) };
    const day = layer.draw(camera, 100, null, "full");
    const daylight = alpha(12, 12);
    layer.destroy();
    return { night, day, daylight, first, second, glow };
  });
  expect(result.night).toBe("night");
  expect(result.day).toBe("day");
  expect(result.daylight).toBe(0);
  expect(result.first.dark).toBeGreaterThan(230);
  expect(result.glow).toEqual([255, 153, 0, 255]);
  expect(result.first.dome).toBeLessThan(result.first.dark);
  expect(result.first.personal).toBeLessThan(result.first.dark);
  expect(result.second.former).toBe(result.first.dark);
  expect(result.second.personal).toBeLessThan(result.second.former);
});
