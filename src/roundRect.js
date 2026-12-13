import { parseCSSBorderRadius, clampBorderRadii } from "./border.js";

/**
 * @typedef {import("./border.js").BorderRadii} BorderRadii
 */

/**
 * Add a rounded rectangle to the current path, using css border-radius syntax.
 * Like the native ctx.rect / ctx.roundRect, it does not call beginPath(), fill() or stroke().
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} x
 * @param {number} y
 * @param {number} width
 * @param {number} height
 * @param {string | number | number[]} [radius] - css border-radius string (e.g. "10px 20% / 5px") or numbers
 */
function roundRect(ctx, x, y, width, height, radius) {
  if (!radius) {
    ctx.rect(x, y, width, height);
    return;
  }

  const hasNative = typeof ctx.roundRect === "function";

  if (typeof radius !== "string") {
    if (hasNative) {
      ctx.roundRect(x, y, width, height, radius);
      return;
    }

    radius = [radius].flat().join(" ");
  }

  const absWidth = Math.abs(width);
  const absHeight = Math.abs(height);
  const radii = parseCSSBorderRadius(radius, absWidth, absHeight);

  if (hasNative) {
    const { topLeft, topRight, bottomLeft, bottomRight } = radii;
    ctx.roundRect(x, y, width, height, [
      topLeft,
      topRight,
      bottomRight,
      bottomLeft,
    ]);
    return;
  }

  const left = width < 0 ? x + width : x;
  const top = height < 0 ? y + height : y;

  traceRoundRect(
    ctx,
    left,
    top,
    absWidth,
    absHeight,
    clampBorderRadii(radii, absWidth, absHeight),
  );
}

/**
 * Trace a rounded rectangle path using ellipse arcs.
 * ellipse() adds a straight line from the current point to the arc start,
 * so the edges are drawn automatically between corners.
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} x
 * @param {number} y
 * @param {number} width - must be positive
 * @param {number} height - must be positive
 * @param {BorderRadii} radii - already clamped
 */
function traceRoundRect(ctx, x, y, width, height, radii) {
  const { topLeft: tl, topRight: tr, bottomLeft: bl, bottomRight: br } = radii;

  ctx.moveTo(x + tl.x, y);
  ctx.ellipse(x + width - tr.x, y + tr.y, tr.x, tr.y, 0, -0.5 * Math.PI, 0);
  ctx.ellipse(
    x + width - br.x,
    y + height - br.y,
    br.x,
    br.y,
    0,
    0,
    0.5 * Math.PI,
  );
  ctx.ellipse(
    x + bl.x,
    y + height - bl.y,
    bl.x,
    bl.y,
    0,
    0.5 * Math.PI,
    Math.PI,
  );
  ctx.ellipse(x + tl.x, y + tl.y, tl.x, tl.y, 0, Math.PI, 1.5 * Math.PI);
  ctx.closePath();
}

export default roundRect;
