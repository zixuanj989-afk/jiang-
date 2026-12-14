import {laundry} from '../../confirmed-map.js';
import {laundryProjection} from './laundry-projection.js';

const {origin,basisX,basisY,size,points,obstacles}=laundryProjection;
const [ax,ay]=basisX.map((coordinate,i)=>coordinate-origin[i]);
const [bx,by]=basisY.map((coordinate,i)=>coordinate-origin[i]);
const determinant=ax*by-ay*bx;

function floorPoint(x,y){
  const u=x-origin[0],v=y-origin[1];
  return [(by*u-bx*v)/determinant,(ax*v-ay*u)/determinant];
}

export const laundryArt='assets/optimized/laundry-illustration.webp';
export const laundryViews={
  inside:'assets/optimized/laundry-inside.webp',
  shelves:'assets/optimized/laundry-shelves.webp',
  counter:'assets/optimized/laundry-counter.webp',
};
export const laundryPoints=points;
export const laundryReach=.36;
export const laundryPortals=laundry.entries.map((campus,index)=>({
  campus,
  entry:points[index===0?'entryA':'entryB'],
  exit:points[index===0?'exitA':'exitB'],
  label:index===0?'从左侧入口出去':'从右侧入口出去',
}));

export function laundryDistance(a,b){
  const [x,y]=floorPoint(a.x,a.y),[u,v]=floorPoint(b.x,b.y);
  return Math.hypot(x-u,y-v);
}

export function laundryBlocked(px,py){
  const [x,y]=floorPoint(px,py),margin=.085;
  if(x<margin||x>size[0]-margin||y<margin||y>size[1]-margin)return true;
  return obstacles.some(([left,top,right,bottom])=>
    x>=left-margin&&x<=right+margin&&y>=top-margin&&y<=bottom+margin);
}

export function nearbyLaundryPortal(position,radius=8){
  return laundryPortals.find(({campus})=>Math.hypot(position.x-campus.x,position.y-campus.y)<radius);
}
