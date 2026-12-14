import {stadiumEntries} from '../../confirmed-map.js';

export const stadiumArt = 'optimized/stadium-illustration.webp';
export const stadiumViews = {
  stand: 'assets/optimized/stadium-stand-view.webp',
  rear: 'assets/optimized/stadium-rear-view.webp',
  passage: 'assets/optimized/stadium-passage-view.webp',
  map: 'assets/optimized/stadium-map-view.webp',
};

// Match view 01 of the V1_05 Blender projection, in image percentages.
const origin = [42.92605, 60.16808];
const perMetre = [.32154, -.5084];
export const stadiumProject = ({x, y}) => ({
  x: origin[0] + x * perMetre[0], y: origin[1] + y * perMetre[1],
});
export const stadiumFloor = ({x, y}) => ({
  x: (x - origin[0]) / perMetre[0], y: (y - origin[1]) / perMetre[1],
});
export function stadiumDistance(a, b) {
  const from = stadiumFloor(a), to = stadiumFloor(b);
  return Math.hypot(from.x - to.x, from.y - to.y);
}

export const stadiumPortals = stadiumEntries.map((campus, index) => ({
  campus,
  field: {x: index ? -48 : 46, y: 64},
  label: index ? '南侧出口' : '北侧出口',
}));

export const stadiumStart = {x: -46, y: 38.6};
export const stadiumFinish = {x: 46, y: 38.6};
export const stadiumLookout = {x: 0, y: 42.6};
export const stadiumReach = 4;

export function stadiumFloorBlocked(x, y) {
  const track = x >= -92.5 && x <= 96 && y >= -44 && y <= 44.7;
  const approaches = y >= 43 && y <= 67 && ((x >= -53.3 && x <= -43.2) || (x >= 42.8 && x <= 50));
  const rearWalk = y >= 63.8 && y <= 67 && x >= -51 && x <= 50;
  if (!track && !approaches && !rearWalk) return true;
  if (x > 91.4 && y > 20.3 && y < 35.7) return true; // Low adjacent building.
  if (x > 50.9 && x < 55.9 && y > -3.4 && y < 3.1) return true; // Blue shelter.
  const fieldEnd = Math.abs(Math.abs(x) - 50) < .67 && Math.abs(y) < 31.5;
  const fieldSide = Math.abs(Math.abs(y) - 31) < .67 && Math.abs(x) < 50.5;
  const fieldGate = y > 0 && ((x > -38.7 && x < -36.3) || (x > 38.8 && x < 41.3));
  return fieldEnd || (fieldSide && !fieldGate);
}

export function stadiumBlocked(x, y) {
  const point = stadiumFloor({x, y});
  return stadiumFloorBlocked(point.x, point.y);
}
