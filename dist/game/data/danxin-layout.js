import {placeSpots} from '../../world-data.js';
import {projection} from './danxin-projection.js';

export const danxinArt = 'optimized/danxin-walk.webp';
const [, , mapX, mapY] = placeSpots.find(([id]) => id === 'danxin');
// The confirmed front is below the map symbol.
export const danxinCampus = {x: mapX, y: mapY + 2};
export const danxinEntry = {x: 0, y: -4.84};
export const danxinReach = .76;

const origin = projection.origin;
const dx = projection.xAxis[0] - origin[0];
const dy = projection.yAxis[1] - origin[1];
const dz = projection.zAxis[1] - origin[1];
const stairBottom = -4.49;
const deckEdge = -3.33;
const deckHeight = .426;
const rise = deckHeight / (deckEdge - stairBottom);
const heightAt = y => Math.min(deckHeight, Math.max(0, (y - stairBottom) * rise));
const screenY = y => origin[1] + y * dy + heightAt(y) * dz;
const bottomOnScreen = screenY(stairBottom);
const deckOnScreen = screenY(deckEdge);

export const danxinProject = ({x, y}) => ({x: origin[0] + x * dx, y: screenY(y)});
export function danxinFloor({x, y}) {
  const groundY = y >= bottomOnScreen ? (y-origin[1])/dy
    : y <= deckOnScreen ? (y-origin[1]-deckHeight*dz)/dy
      : stairBottom + (y-bottomOnScreen)/(dy+dz*rise);
  return {x: (x-origin[0])/dx, y:groundY};
}
export function danxinDistance(a,b) {
  const p=danxinFloor(a), q=danxinFloor(b);
  return Math.hypot(p.x-q.x,p.y-q.y);
}

// The column radius and bench dimensions come from the V1.02 geometry.
const posts = Array.from({length:8}, (_,i) => {
  const angle = -5*Math.PI/8+i*Math.PI/4;
  return [3.18*Math.cos(angle),3.18*Math.sin(angle)];
});
const benchBays = [1,2,3,5,6,7].map(i => {
  const [ax,ay] = posts[i], [bx,by] = posts[(i+1)%8];
  const width = Math.hypot(bx-ax, by-ay);
  const tx=(bx-ax)/width, ty=(by-ay)/width;
  return {x:(ax+bx)*.5-ty*.065, y:(ay+by)*.5+tx*.065, tx, ty, halfLength:(width-.47)/2};
});
export function danxinFloorBlocked(x,y) {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return true;
  const stairs = y>=-5.00 && y<=-3.02 && Math.abs(x)<=.85;
  const deck = Math.max(Math.abs(x),Math.abs(y))<=3.15 && Math.abs(x)+Math.abs(y)<=4.44;
  if (!stairs && !deck) return true;
  if (posts.some(([px,py])=>Math.hypot(x-px,y-py)<.41)) return true;
  return benchBays.some(b=>{
    const vx=x-b.x,vy=y-b.y;
    return Math.abs(vx*b.tx+vy*b.ty)<b.halfLength+.13 && Math.abs(vx*b.ty-vy*b.tx)<.29;
  });
}
export function danxinBlocked(x,y) {
  const p=danxinFloor({x,y});
  return danxinFloorBlocked(p.x,p.y);
}
