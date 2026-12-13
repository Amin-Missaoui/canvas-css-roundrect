import { describe, it, expect } from "vitest";
import roundRect from "../src/index.js";

/**
 * Fake canvas context that records every call instead of drawing.
 * @param {{ native?: boolean }} [options] - native: false simulates a browser without ctx.roundRect
 */
function createMockContext({ native = true } = {}) {
  /** @type {{ method: string, args: any[] }[]} */
  const calls = [];
  const record =
    (method) =>
    (...args) =>
      calls.push({ method, args });

  const ctx = {
    calls,
    rect: record("rect"),
    moveTo: record("moveTo"),
    ellipse: record("ellipse"),
    closePath: record("closePath"),
    beginPath: record("beginPath"),
  };
  if (native) ctx.roundRect = record("roundRect");
  return ctx;
}

const methods = (ctx) => ctx.calls.map((c) => c.method);

describe("roundRect with native ctx.roundRect", () => {
  it("draws a plain rect when there is no radius", () => {
    const ctx = createMockContext();
    roundRect(ctx, 1, 2, 100, 50);
    expect(ctx.calls).toEqual([{ method: "rect", args: [1, 2, 100, 50] }]);
  });

  it("passes numbers straight to the native method", () => {
    const ctx = createMockContext();
    roundRect(ctx, 0, 0, 100, 50, [5, 10]);
    expect(ctx.calls).toEqual([
      { method: "roundRect", args: [0, 0, 100, 50, [5, 10]] },
    ]);
  });

  it("passes parsed corners in clockwise order", () => {
    const ctx = createMockContext();
    roundRect(ctx, 0, 0, 100, 100, "1px 2px 3px 4px");
    const radii = ctx.calls[0].args[4];
    expect(radii.map((c) => c.x)).toEqual([1, 2, 3, 4]); // TL, TR, BR, BL
  });

  it("resolves percentages against the absolute size", () => {
    const ctx = createMockContext();
    roundRect(ctx, 0, 0, -200, 100, "10%");
    expect(ctx.calls[0].args[4][0]).toEqual({ x: 20, y: 10 });
  });

  it("never calls beginPath", () => {
    const ctx = createMockContext();
    roundRect(ctx, 0, 0, 100, 100, "10px");
    expect(methods(ctx)).not.toContain("beginPath");
  });
});

describe("roundRect fallback (no native ctx.roundRect)", () => {
  it("traces the path with moveTo, 4 ellipses and closePath", () => {
    const ctx = createMockContext({ native: false });
    roundRect(ctx, 0, 0, 100, 50, "10px");
    expect(methods(ctx)).toEqual([
      "moveTo",
      "ellipse",
      "ellipse",
      "ellipse",
      "ellipse",
      "closePath",
    ]);
  });

  it("starts after the top-left corner", () => {
    const ctx = createMockContext({ native: false });
    roundRect(ctx, 5, 5, 100, 50, "10px");
    expect(ctx.calls[0].args).toEqual([15, 5]);
  });

  it("clamps oversized radii", () => {
    const ctx = createMockContext({ native: false });
    roundRect(ctx, 0, 0, 100, 50, "200px");
    const ellipses = ctx.calls.filter((c) => c.method === "ellipse");
    for (const { args } of ellipses) {
      expect(args[2]).toBe(25); // radiusX
      expect(args[3]).toBe(25); // radiusY
    }
  });

  it("converts number radii to css values", () => {
    const ctx = createMockContext({ native: false });
    roundRect(ctx, 0, 0, 100, 100, [10, 20]);
    const topRight = ctx.calls[1].args;
    expect(topRight[2]).toBe(20);
  });

  it("moves the start point for negative width and height", () => {
    const ctx = createMockContext({ native: false });
    roundRect(ctx, 100, 100, -100, -50, "10px");
    expect(ctx.calls[0].args).toEqual([10, 50]); // left = 0, top = 50
  });
});
