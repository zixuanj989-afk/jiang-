import {projection} from './classroom-projection.js';

export const classroomArt = 'optimized/classroom-illustration.webp';
export const classroomPoints = projection.points;
export const classroomReach = .72;

const {origin, xAxis, yAxis, floorSize, obstacles} = projection;
const xx = xAxis[0] - origin[0], xy = xAxis[1] - origin[1];
const yx = yAxis[0] - origin[0], yy = yAxis[1] - origin[1];
const determinant = xx * yy - xy * yx;
const clearance = .13;

export function classroomFloor(x, y) {
  const u = x - origin[0], v = y - origin[1];
  return {x: (u * yy - v * yx) / determinant, y: (v * xx - u * xy) / determinant};
}

export function classroomDistance(a, b) {
  const from = classroomFloor(a.x, a.y), to = classroomFloor(b.x, b.y);
  return Math.hypot(to.x - from.x, to.y - from.y);
}

export function classroomBlocked(screenX, screenY) {
  const {x, y} = classroomFloor(screenX, screenY);
  if (x < clearance || y < clearance || x > floorSize[0] - clearance || y > floorSize[1] - clearance) return true;
  return obstacles.some(([left, top, right, bottom]) => {
    const dx = Math.max(left - x, x - right, 0);
    const dy = Math.max(top - y, y - bottom, 0);
    return dx * dx + dy * dy < clearance * clearance;
  });
}
