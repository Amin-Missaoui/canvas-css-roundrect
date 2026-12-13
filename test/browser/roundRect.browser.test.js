import { describe, it, expect, afterEach } from "vitest";
import { page } from "vitest/browser";
import roundRect from "../../src/index.js";

/** Rectangle sizes: landscape, portrait, very wide, square */
const SIZES = [
  { width: 120, height: 80 },
  { width: 80, height: 120 },
  { width: 240, height: 40 },
  { width: 100, height: 100 },
];

const CASES = [
  // basics
  "0",
  "20px",
  "10px 30px",
  "5px 15px 25px",
  "0 0 40px 0",
  "50%",
  "20px / 50%",

  // mixed units, decimals and extra whitespace
  "12.5px 7.25px",
  "30px 50% 10px 20%",
  "  20px   10px  /  5px  ",

  // full elliptical syntax: different horizontal and vertical radii per corner
  "10px 20px 30px 40px / 40px 30px 20px 10px",
  "60px 10px / 10px 60px",
  "10% 30% 50% 70% / 70% 50% 30% 10%",
  "30px 50% 10px 20% / 15% 40px 25% 5px",
  "50% 0 / 100% 0",

  // shapes: leaf, drop, pill, half pill, ticket
  "0 100%",
  "100% 0 0 0",
  "50% 50% 50% 0",
  "9999px",
  "100% 100% 0 0 / 100% 100% 0 0",
  "100% 0 100% 0 / 50% 0 50% 0",

  // oversized values: must be scaled down like CSS does
  "200px",
  "120px 0 0 0",
  "1000% 10px",
  "80px 40px / 200px 10px",
  "150% 50% / 50% 150%",
];

afterEach(() => {
  document.body.innerHTML = "";
});

/**
 * Draw a black rounded rect on a white canvas and return its pixels.
 * @param {string} radius
 * @param {number} width
 * @param {number} height
 * @param {{ native: boolean }} options - native: false hides ctx.roundRect to force the fallback
 */
function drawCanvas(radius, width, height, { native }) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = /** @type {CanvasRenderingContext2D} */ (canvas.getContext("2d"));
  if (!native) /** @type {any} */ (ctx).roundRect = undefined;

  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = "black";
  ctx.beginPath();
  roundRect(ctx, 0, 0, width, height, radius);
  ctx.fill();

  return ctx.getImageData(0, 0, width, height).data;
}

/**
 * Render a black div with the same border-radius, screenshot it, and return its pixels.
 * @param {string} radius
 * @param {number} width
 * @param {number} height
 */
async function drawCSS(radius, width, height) {
  const wrapper = document.createElement("div");
  Object.assign(wrapper.style, {
    width: `${width}px`,
    height: `${height}px`,
    background: "white",
  });
  const box = document.createElement("div");
  Object.assign(box.style, {
    width: "100%",
    height: "100%",
    borderRadius: radius,
    background: "black",
  });
  wrapper.append(box);
  document.body.append(wrapper);

  const base64 = await page.screenshot({
    element: wrapper,
    base64: true,
    save: false,
  });
  const img = new Image();
  img.src = `data:image/png;base64,${base64}`;
  await img.decode();

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = /** @type {CanvasRenderingContext2D} */ (canvas.getContext("2d"));
  ctx.drawImage(img, 0, 0, width, height);
  return ctx.getImageData(0, 0, width, height).data;
}

/**
 * Count pixels whose brightness differs by more than the threshold.
 * Small differences come from anti-aliasing and are ignored.
 * @param {Uint8ClampedArray} a
 * @param {Uint8ClampedArray} b
 */
function countDifferentPixels(a, b, threshold = 96) {
  let count = 0;
  for (let i = 0; i < a.length; i += 4) {
    if (Math.abs(a[i] - b[i]) > threshold) count++; // red channel is enough for black/white
  }
  return count;
}

describe.each(SIZES)("$width x $height", ({ width, height }) => {
  describe.each(CASES)("border-radius: %s", (radius) => {
    it("fallback draws the same shape as the native roundRect", () => {
      const native = drawCanvas(radius, width, height, { native: true });
      const fallback = drawCanvas(radius, width, height, { native: false });
      expect(countDifferentPixels(native, fallback)).toBe(0);
    });

    it("matches a CSS element with the same border-radius", async () => {
      const css = await drawCSS(radius, width, height);
      const canvas = drawCanvas(radius, width, height, { native: true });
      expect(countDifferentPixels(css, canvas)).toBe(0);
    });
  });
});
