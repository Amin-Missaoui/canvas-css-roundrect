/**
 * One corner: horizontal (x) and vertical (y) radius
 * @typedef {Object} CornerRadius
 * @prop {number} x
 * @prop {number} y
 */

/**
 * All four corners
 * @typedef {Object} BorderRadii
 * @prop {CornerRadius} topLeft
 * @prop {CornerRadius} topRight
 * @prop {CornerRadius} bottomRight
 * @prop {CornerRadius} bottomLeft
 */

/**
 * Four raw css values, one per corner, before parsing
 * @typedef {Object} ShorthandValues
 * @prop {string} topLeft
 * @prop {string} topRight
 * @prop {string} bottomRight
 * @prop {string} bottomLeft
 */

/**
 * Parse a single css corner radius value into a number.
 * Percentages are converted to pixels based on a reference value (width or height).
 * Only px (or unitless) and % values are supported.
 * @param {string} value - css value like "10px" or "20%"
 * @param {number} ref - width or height depending on the axis. Used for percentage values
 * @returns {number}
 */
function parseRadius(value, ref) {
  const n = parseFloat(value);
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, value.endsWith("%") ? (n / 100) * ref : n);
}

/**
 * Expand a css border-radius shorthand (1 to 4 values) into one value per corner
 * @param {string} cssValue - css shorthand like "10px 20px 30px 40px"
 * @returns {ShorthandValues}
 */
function expandShorthand(cssValue) {
  const values = cssValue.trim().split(/\s+/);
  switch (values.length) {
    case 1:
      return {
        topLeft: values[0],
        topRight: values[0],
        bottomRight: values[0],
        bottomLeft: values[0],
      };
    case 2:
      return {
        topLeft: values[0],
        topRight: values[1],
        bottomRight: values[0],
        bottomLeft: values[1],
      };
    case 3:
      return {
        topLeft: values[0],
        topRight: values[1],
        bottomRight: values[2],
        bottomLeft: values[1],
      };
    case 4:
      return {
        topLeft: values[0],
        topRight: values[1],
        bottomRight: values[2],
        bottomLeft: values[3],
      };
    default:
      return {
        topLeft: "0",
        topRight: "0",
        bottomRight: "0",
        bottomLeft: "0",
      };
  }
}

/**
 * Parse a css border-radius value into the horizontal (x) and vertical (y) radius of each corner
 * @param {string} cssValue - css border-radius value, e.g. "10px 20% / 5px"
 * @param {number} width - width of the rect with the given border-radius
 * @param {number} height - height of the rect with the given border-radius
 * @returns {BorderRadii}
 */
function parseCSSBorderRadius(cssValue, width, height) {
  const [horizontal, vertical] = cssValue.split("/");
  const hValues = expandShorthand(horizontal);
  const vValues = vertical ? expandShorthand(vertical) : hValues;

  return {
    topLeft: {
      x: parseRadius(hValues.topLeft, width),
      y: parseRadius(vValues.topLeft, height),
    },
    topRight: {
      x: parseRadius(hValues.topRight, width),
      y: parseRadius(vValues.topRight, height),
    },
    bottomRight: {
      x: parseRadius(hValues.bottomRight, width),
      y: parseRadius(vValues.bottomRight, height),
    },
    bottomLeft: {
      x: parseRadius(hValues.bottomLeft, width),
      y: parseRadius(vValues.bottomLeft, height),
    },
  };
}

/**
 * Scale all corner radii down proportionally so adjacent corners don't overlap,
 * following the CSS spec. Based on html2canvas:
 * https://github.com/niklasvh/html2canvas/blob/8788a9f458f538c004a626c5ce7ee24b53e48c1c/src/Bounds.js#L200
 * @param {BorderRadii} radii
 * @param {number} width
 * @param {number} height
 * @returns {BorderRadii}
 */
function clampBorderRadii(radii, width, height) {
  const factor = Math.max(
    (radii.topLeft.x + radii.topRight.x) / width,
    (radii.bottomLeft.x + radii.bottomRight.x) / width,
    (radii.topLeft.y + radii.bottomLeft.y) / height,
    (radii.topRight.y + radii.bottomRight.y) / height,
  );

  if (!(factor > 1)) return radii;

  /**
   * @param {CornerRadius} c
   * @returns {CornerRadius}
   */
  const scale = (c) => ({ x: c.x / factor, y: c.y / factor });

  return {
    topLeft: scale(radii.topLeft),
    topRight: scale(radii.topRight),
    bottomLeft: scale(radii.bottomLeft),
    bottomRight: scale(radii.bottomRight),
  };
}

export { parseCSSBorderRadius, clampBorderRadii };
