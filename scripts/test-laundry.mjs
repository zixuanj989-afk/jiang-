import assert from 'node:assert/strict';
import fs from 'node:fs';
import {laundryBlocked,laundryPoints,laundryPortals,laundryArt,laundryViews} from '../dist/game/data/laundry-layout.js';
import {laundryProjection} from '../dist/game/data/laundry-projection.js';
import {createLaundryPlay} from '../dist/game/content/laundry-play.js';
import {blocked,facilities} from '../dist/world-data.js';

const {origin,basisX,basisY,obstacles,size}=laundryProjection;
const project=(x,y)=>origin.map((n,i)=>n+x*(basisX[i]-n)+y*(basisY[i]-n));
const isBlocked=(x,y)=>laundryBlocked(...project(x,y));
for(const [,point] of Object.entries(laundryPoints))assert(!laundryBlocked(...point));
for(const [x,y,right,bottom] of obstacles)assert(isBlocked((x+right)/2,(y+bottom)/2));
assert.deepEqual(laundryPortals.map(p=>p.campus),facilities.find(f=>f.id==='wash').entries);
for(const p of laundryPortals)assert(!blocked(p.campus.x,p.campus.y));
for(const file of [laundryArt,...Object.values(laundryViews),'assets/optimized/laundry-illustration-depth.png']){
  assert(fs.statSync(new URL(`../dist/${file}`,import.meta.url)).size>1000);
}

// All hotspots are in the same connected component of the furniture-aware floor.
const step=.075,cols=Math.ceil(size[0]/step),rows=Math.ceil(size[1]/step);
const first=[Math.round(1.4/step),Math.round(.70/step)];
const seen=new Set([first.join(',')]),queue=[first];
for(let i=0;i<queue.length;i++){
  const [x,y]=queue[i];
  for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
    const nx=x+dx,ny=y+dy,key=`${nx},${ny}`;
    if(nx<0||ny<0||nx>=cols||ny>=rows||seen.has(key)||isBlocked(nx*step,ny*step))continue;
    seen.add(key);
    queue.push([nx,ny]);
  }
}
for(const [name,[x,y]] of Object.entries(laundryPoints)){
  assert(queue.some(([u,v])=>{const [px,py]=project(u*step,v*step);return Math.hypot(px-x,py-y)<1;}),`${name} is unreachable`);
}

let dialog,toast,exited;
const play=createLaundryPlay({source:'test',say:(...args)=>{dialog=args;},toast:text=>{toast=text;},refreshMarkers:()=>{}});
const open=label=>play.markers(portal=>{exited=portal;}).find(p=>p.label.includes(label)).fn();
const choose=label=>dialog[2].find(([name])=>name===label)[1]();
open('找衣袋');
assert.match(dialog[1],/便签/);
open('核对便签');
choose('记下蓝签、两件');
open('找衣袋');
choose('灰签，三件');
assert.match(toast,/对不上/);
choose('蓝签，两件');
assert.match(toast,/都对上了/);
open('已核对');
assert.match(dialog[1],/已经核对/);
play.showView();
assert.equal(dialog[4],laundryViews.inside);
choose('格柜近景');
assert.equal(dialog[4],laundryViews.shelves);
choose('柜台近景');
assert.equal(dialog[4],laundryViews.counter);
open('左侧入口');
assert.equal(exited,laundryPortals[0]);
open('右侧入口');
assert.equal(exited,laundryPortals[1]);
console.log('Laundry: portals, floor connectivity, furniture collision, inspection views and bag interaction passed.');
