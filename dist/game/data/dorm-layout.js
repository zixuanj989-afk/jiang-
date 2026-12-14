import {projection} from './dorm-projection.js';

export const dormArt = 'optimized/dorm-illustration.webp';
const {origin, xAxis, yAxis} = projection;
const xx = xAxis[0] - origin[0], xy = xAxis[1] - origin[1];
const yx = yAxis[0] - origin[0], yy = yAxis[1] - origin[1];
const determinant = xx * yy - xy * yx;

// Convert percent coordinates in the fixed orthographic view to Blender floor metres.
export function dormFloor(x, y) {
  const u = x - origin[0], v = y - origin[1];
  return {x: (u * yy - v * yx) / determinant, y: (v * xx - u * xy) / determinant};
}

export const dormPoints = projection;
export const dormReach = .67;
export const dormWalkSpeed = 17; // Room coordinates are percentages of the projected view.
export const dormTouchStep = .85;

export function dormViewSize(width, height) {
  // Match the full-screen desktop rule and the fitted image on narrower screens.
  if (width >= 760 && width * 3 >= height * 4) return {width, height};
  const fittedWidth = Math.min(width, height * 1.7768);
  return {width: fittedWidth, height: fittedWidth * 941 / 1672};
}

export function dormDistance(a, b) {
  const from = dormFloor(a.x, a.y), to = dormFloor(b.x, b.y);
  return Math.hypot(to.x - from.x, to.y - from.y);
}

export function dormBlocked(screenX, screenY) {
  const {x, y} = dormFloor(screenX, screenY);
  if (x < .15 || x > 2.78 || y < .15 || y > 8.58) return true;

  if (y >= 6.35 && y <= 6.62) return x < 1.23 || x > 1.68;
  if (y > 6.62) {
    const side = 2.93 - x;
    if (side < .53) return true;
    // Wash aisle, the two compartment doorways, and the WC itself.
    if (side >= 1.61 && side <= 1.99) {
      return !(y > 6.82 && y < 7.41 || y > 8.00 && y < 8.55);
    }
    if (side > 1.99) {
      return y < 6.80 || (y > 7.42 && y < 7.83)
        || (side > 2.01 && y > 6.76 && y < 7.31);
    }
    return false;
  }

  if (y > 1.54 && y < 5.58 && (x < 1.07 || x > 1.86)) return true;
  const atCabinets = y > .60 && y < 1.76 || y > 5.38;
  return atCabinets && (x < .59 || x > 2.34);
}
