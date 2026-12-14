import {ballHallProjection} from './ball-hall-projection.js';

const {origin,basisX,basisY,bases}=ballHallProjection;
const [ax,ay]=basisX.map((value,i)=>value-origin[i]);
const [bx,by]=basisY.map((value,i)=>value-origin[i]);
const determinant=ax*by-ay*bx;

export const hallProject=({x,y})=>({x:origin[0]+ax*x+bx*y,y:origin[1]+ay*x+by*y});
export function hallFloor({x,y}){
  const u=x-origin[0],v=y-origin[1];
  return {x:(by*u-bx*v)/determinant,y:(ax*v-ay*u)/determinant};
}
export function hallDistance(a,b){
  const from=hallFloor(a),to=hallFloor(b);
  return Math.hypot(from.x-to.x,from.y-to.y);
}

export const hallArt='assets/optimized/ball-hall-walk.webp';
export const hallReach=1.60;
export const hallEntry={x:21.0,y:6.0};
export const hallSpots={
  entrance:{x:21.1,y:4.82},
  exit:{x:18.0,y:48.75},
  serve:{x:18.3,y:12.3},
  window:{x:1.02,y:18.45},
  climbing:{x:9.65,y:48.49},
  equipment:{x:7.83,y:44.85},
};
export const hallViews={
  courts:{title:'从场边看过去',copy:'黄底座支起羽毛球网，抬头就是吊灯和交错的钢杆。',image:'assets/optimized/ball-hall-courts.webp'},
  climb:{title:'远端攀岩墙',copy:'彩色岩点分布在深色墙面上，墙下铺着长垫，上方是带栏杆的走廊。',image:'assets/optimized/ball-hall-climb.webp'},
  equipment:{title:'器材和移出的球网',copy:'器材散放在左边那片场里，白线还在。挪开的球网立在右边两片场之间。',image:'assets/optimized/ball-hall-equipment.webp'},
};
const rails=[
  ...[16.6,31.3].flatMap(y=>[1.25,8.05,15.25].map(x=>[x,x+6.1,y-.18,y+.18])),
  ...[5.475,14.725].map(x=>[x-.18,x+.18,1.4,7.5]),
  [14.52,14.88,41.0,47.1],
];
const fixed=[
  [19.55,22.5,0,4.46],
  [18.07,22.5,49.11,52],
  [1.02,18.05,49.59,52],
  [1.02,7.6,39.1,48.94],
  ...[0,21.69].flatMap(x=>[[5.61,7.63],[8.89,15.83],[17.09,23.73],[24.99,31.63],
    [32.89,39.43],[40.69,46.93]].map(([a,b])=>[x,x+.81,a-.18,b+.18])),
];
const obstacles=[...rails,...bases,...fixed];
export function hallFloorBlocked(x,y){
  return !Number.isFinite(x+y)||x<.48||x>22.02||y<.52||y>51.52||
    obstacles.some(([a,b,c,d])=>a<=x&&x<=b&&c<=y&&y<=d);
}
