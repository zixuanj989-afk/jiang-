import assert from 'node:assert/strict';
import fs from 'node:fs';
import {roads,buildings,lakes,blocked,kindFor,placeSpots,exitFor} from '../dist/world-data.js';
import {surfaceContains} from '../dist/map-surfaces.js';
import {moveAlong} from '../dist/game/systems/collision.js';
import {garden, inPolygon} from '../dist/confirmed-map.js';
const failures=[];let samples=0;
for(const [ri,r]of roads.entries())for(let i=1;i<r.length;i++){
 const a=r[i-1],b=r[i],len=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.ceil(len);
 const p={x:a[0],y:a[1]};
 for(let j=0;j<=n;j++){const x=a[0]+(b[0]-a[0])*j/n,y=a[1]+(b[1]-a[1])*j/n;samples++;if(blocked(x,y)){failures.push(`road ${ri}/${i} blocked at ${x.toFixed(1)},${y.toFixed(1)}`);break}}
 moveAlong(p,(b[0]-a[0])/len,(b[1]-a[1])/len,len,blocked);
 if(Math.hypot(p.x-b[0],p.y-b[1])>1)failures.push(`movement stalls on ${ri}/${i}`);
}
assert.deepEqual(failures,[]);
// Independent flood fill: no reliance on the existing automatic navigation module.
const step=2,cols=541,rows=739,seen=new Uint8Array(cols*rows),q=[];
const start=147*cols+265;seen[start]=1;q.push(start);
for(let i=0;i<q.length;i++){const p=q[i],x=p%cols,y=Math.floor(p/cols);for(const [dx,dy]of [[1,0],[-1,0],[0,1],[0,-1]]){const xx=x+dx,yy=y+dy,k=yy*cols+xx;if(xx<0||yy<0||xx>=cols||yy>=rows||seen[k]||blocked(xx*step,yy*step))continue;seen[k]=1;q.push(k)}}
const targets=[...buildings.filter(kindFor).map(b=>[b[1],exitFor(b).x,exitFor(b).y]),...placeSpots.filter(p=>['garden','huanxi','danxin','bridge','football','wash','pond','court'].includes(p[0])).map(p=>[p[1],p[2],p[3]])];
for(const [name,x,y]of targets)assert(seen[Math.round(y/step)*cols+Math.round(x/step)],name+' disconnected');
for(const path of [...garden.paths,garden.bridge]){
 for(let i=1;i<path.length;i++){
  const [ax,ay]=path[i-1],[bx,by]=path[i];
  for(let t=0;t<=1;t+=1/32)assert(!blocked(ax+(bx-ax)*t,ay+(by-ay)*t),'garden path or bridge blocked');
 }
}
const [, ,gardenX,gardenY]=placeSpots.find(([id])=>id==='garden');
const walker={x:gardenX,y:gardenY};
assert(inPolygon(gardenX,gardenY-10,garden.pond)&&blocked(gardenX,gardenY-10),'garden pond blocks movement');
moveAlong(walker,0,-1,16,blocked);
assert(walker.y<gardenY&&!inPolygon(walker.x,walker.y,garden.pond),'can approach the garden bank without walking into the pond');
for(const [x,y]of [[480,650],[550,180],[570,1040],[640,1170],[100,1000],[800,1050]])if(!surfaceContains(x,y,roads))assert(blocked(x,y),'off pavement blocked');
for(const b of buildings)assert(blocked(b[2]+2,b[3]+2),b[1]+' solid corner');
// High-speed motion cannot tunnel through a facade or water.
for(const [p,dx,dy,d]of [[{x:529,y:294},0,-1,100],[{x:419,y:650},1,0,100]]){moveAlong(p,dx,dy,d,blocked);assert(!blocked(p.x,p.y));assert((dy<0?p.y>250:p.x<432),'obstacle crossed')}
const render=fs.readFileSync(new URL('../dist/renderer.js',import.meta.url),'utf8');assert(!render.includes('for(const r of roads)'),'roads not overdrawn in renderer');
console.log(`PASS: ${samples} road center samples, swept movement on every segment, ${targets.length} destinations connected, buildings/water/closed ground blocked.`);
