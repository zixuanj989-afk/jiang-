import {artroomProjection} from './artroom-projection.js';

const {origin, basisX, basisY, size, obstacles, points} = artroomProjection;
const [ax, ay] = basisX.map((n, i) => n - origin[i]);
const [bx, by] = basisY.map((n, i) => n - origin[i]);
const determinant = ax * by - ay * bx;

function floorPoint(x, y) {
  const u = x - origin[0], v = y - origin[1];
  return [(by*u - bx*v)/determinant, (ax*v - ay*u)/determinant];
}

export const artroomPoints = points;
export const artroomReach = 1.02;
export const artroomTitle = '美术楼 · 四楼画室';

export function artroomBlocked(x, y) {
  const [u, v] = floorPoint(x, y);
  if (u < .22 || v < .23 || u > size[0] - .22 || v > size[1] - .23) return true;
  return obstacles.some(([left, right, near, far]) => u >= left && u <= right && v >= near && v <= far);
}

export function artroomDistance(a, b) {
  const [ax, ay] = floorPoint(a.x,a.y), [bx, by] = floorPoint(b.x,b.y);
  return Math.hypot(ax-bx,ay-by);
}
