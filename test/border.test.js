import { describe, it, expect } from "vitest";
import { parseCSSBorderRadius, clampBorderRadii } from "../src/border.js";

/** Same radius on both axes, for shorter expectations */
const r = (x, y = x) => ({ x, y });

describe("parseCSSBorderRadius", () => {
  it("applies one value to all corners", () => {
    expect(parseCSSBorderRadius("10px", 100, 100)).toEqual({
      topLeft: r(10),
      topRight: r(10),
      bottomRight: r(10),
      bottomLeft: r(10),
    });
  });

  it("expands 2 values (top-left/bottom-right, top-right/bottom-left)", () => {
    expect(parseCSSBorderRadius("10px 20px", 100, 100)).toEqual({
      topLeft: r(10),
      topRight: r(20),
      bottomRight: r(10),
      bottomLeft: r(20),
    });
  });

  it("expands 3 values (bottom-left copies top-right)", () => {
    expect(parseCSSBorderRadius("10px 20px 30px", 100, 100)).toEqual({
      topLeft: r(10),
      topRight: r(20),
      bottomRight: r(30),
      bottomLeft: r(20),
    });
  });

  it("reads 4 values clockwise from top-left", () => {
    expect(parseCSSBorderRadius("10px 20px 30px 40px", 100, 100)).toEqual({
      topLeft: r(10),
      topRight: r(20),
      bottomRight: r(30),
      bottomLeft: r(40),
    });
  });

  it("uses values after '/' as vertical radii", () => {
    expect(parseCSSBorderRadius("10px / 5px", 100, 100).topLeft).toEqual(
      r(10, 5),
    );
  });

  it("resolves percentages against width (x) and height (y)", () => {
    expect(parseCSSBorderRadius("50%", 200, 100).topLeft).toEqual(r(100, 50));
  });

  it("accepts unitless numbers and extra whitespace", () => {
    expect(parseCSSBorderRadius("  10   20 ", 100, 100).topRight).toEqual(
      r(20),
    );
  });

  it("turns negative and invalid values into 0", () => {
    const radii = parseCSSBorderRadius("-5px abc", 100, 100);
    expect(radii.topLeft).toEqual(r(0));
    expect(radii.topRight).toEqual(r(0));
  });

  it("returns 0 for every corner with more than 4 values", () => {
    expect(
      parseCSSBorderRadius("1px 2px 3px 4px 5px", 100, 100).topLeft,
    ).toEqual(r(0));
  });
});

describe("clampBorderRadii", () => {
  it("returns the same object when corners fit", () => {
    const radii = parseCSSBorderRadius("10px", 100, 50);
    expect(clampBorderRadii(radii, 100, 50)).toBe(radii);
  });

  it("scales all corners by the same factor when they overlap", () => {
    // 50px corners on a 100x50 rect: the vertical sides need 100px but only have 50 → factor 2
    const radii = parseCSSBorderRadius("50px", 100, 50);
    expect(clampBorderRadii(radii, 100, 50)).toEqual({
      topLeft: r(25),
      topRight: r(25),
      bottomRight: r(25),
      bottomLeft: r(25),
    });
  });

  it("keeps the corner ratio when scaling", () => {
    const radii = parseCSSBorderRadius("80px 20px", 100, 100);
    const clamped = clampBorderRadii(radii, 100, 100);
    expect(clamped.topLeft.x / clamped.topRight.x).toBeCloseTo(4);
  });

  it("does not throw for a zero-size rect", () => {
    const radii = parseCSSBorderRadius("10px", 0, 0);
    expect(() => clampBorderRadii(radii, 0, 0)).not.toThrow();
  });
});
