import {buildings,placeSpots} from './world-data.js';
import {trees} from './trees-data.js';
import {laundry,insideRect,stadiumEntries} from './confirmed-map.js';
import {dormArt} from './game/data/dorm-layout.js';
const art=new Map();
const roomEntrances=[...stadiumEntries.map(point=>[point,'田径场入口 · E']),...laundry.entries.map(point=>[point,'洗衣房 · E'])];
const groundTilePath=(x,y)=>`optimized/ground-${x}-${y}.webp?v=tree-shadows`;
const buildingArtPath=id=>`optimized/${id}.webp${id==='artsHall'?'?v=arts-hall-blue':''}`;
export const directions=['front','frontLeft','left','backLeft','back','backRight','right','frontRight'];
export function direction(dx,dy){return directions[(Math.round(Math.atan2(-dx,dy)/(Math.PI/4))+8)%8]}
const pending=new Map(),failedAt=new Map();let revision=0;
function requestArt(path){
 if(art.has(path))return Promise.resolve(art.get(path));if(pending.has(path))return pending.get(path);
 const promise=new Promise((resolve,reject)=>{const i=new Image(),timer=setTimeout(()=>reject(new Error('素材加载超时：'+path)),45000);i.onload=()=>{clearTimeout(timer);art.set(path,i);revision++;resolve(i)};i.onerror=()=>{clearTimeout(timer);reject(new Error(path))};i.src='assets/'+path});
 pending.set(path,promise);promise.then(()=>pending.delete(path),()=>{pending.delete(path);failedAt.set(path,Date.now())});return promise;
}
function lazyArt(path){if(!art.has(path)&&!pending.has(path)&&Date.now()-(failedAt.get(path)||0)>5000)requestArt(path).catch(error=>console.error('场景素材加载失败',error));return art.get(path)}
export async function loadArt(progress=()=>{}){
 const paths=['walk.png',dormArt];let done=0;
 await Promise.all(paths.map(path=>requestArt(path).then(()=>progress(++done,paths.length))));if(typeof window!=='undefined')setTimeout(warmDormSurroundings,700);return true;
}
function warmDormSurroundings(){
 for(let y=1;y<=3;y++)for(let x=3;x<=5;x++)lazyArt(groundTilePath(x,y));
 lazyArt('optimized/tree.webp');
 for(const b of buildings)if(b[2]+b[4]>=390&&b[2]<=680&&b[3]+b[5]>=190&&b[3]<=410)lazyArt(buildingArtPath(b[0]));
}
export function drawStudent(ctx,x,y,height,dir,frame){const sheet=art.get('walk.png');ctx.fillStyle='#263e4b38';ctx.beginPath();ctx.ellipse(x,y,height*.19,height*.065,0,0,Math.PI*2);ctx.fill();if(!sheet)return;const cellW=sheet.width/8,cellH=sheet.height/8,row=Math.max(0,directions.indexOf(dir));ctx.drawImage(sheet,(frame%8)*cellW,row*cellH,cellW,cellH,x-height*.5,y-height*.93,height,height)}

let backgroundCache=null;
function staticWorld(ctx,left,top,right,bottom){
 ctx.fillStyle='#aad5dd';ctx.fillRect(left,top,right-left,bottom-top);
 // Tiles use the exact four-pixels-per-world-unit ground source.
 for(let ty=Math.max(0,Math.floor(top/128));ty<=Math.min(11,Math.floor(bottom/128));ty++)for(let tx=Math.max(0,Math.floor(left/128));tx<=Math.min(8,Math.floor(right/128));tx++){const tile=lazyArt(groundTilePath(tx,ty));if(tile)ctx.drawImage(tile,tx*128,ty*128,Math.min(128,1080-tx*128),Math.min(128,1476-ty*128))}

 const items=visibleObjects(left,top,right,bottom);for(const item of items)item.draw(ctx);return items;
}
function visibleObjects(left,top,right,bottom){
 const items=[];
 for(const b of buildings){const x=b[2]-8,y=b[3]-8,w=b[4]+16,h=b[5]+16;if(x+w<left||x>right||y+h<top||y>bottom)continue;items.push({id:b[0],x,y,w,h,depth:b[3]+b[5],draw(ctx){const im=lazyArt(buildingArtPath(b[0]));if(im)ctx.drawImage(im,x,y,w,h)}})}
 const tree=lazyArt('optimized/tree.webp');for(const t of trees){const size=t[2],x=t[0]-size/2,y=t[1]-size*1.2,w=size,h=size*1.3;if(x+w<left||x>right||y+h<top||y>bottom)continue;items.push({x,y,w,h,depth:t[1],draw(ctx){if(tree)ctx.drawImage(tree,x,y,w,h)}})}
 return items.sort((a,b)=>a.depth-b.depth);
}
export function drawWorld(ctx,s,w,h,frame,target){
 const z=8*s.zoom,left=s.cam.x-w/2/z,top=s.cam.y-h/2/z,right=left+w/z,bottom=top+h/z;
 let visible;
 if(typeof document!=='undefined'){
  // Cache a padded static view. It only rebuilds after camera travel or zoom,
  // while the student and local occluders remain depth-correct every frame.
  const d=Math.min(devicePixelRatio||1,2),pad=240/z;
  let c=backgroundCache;
  if(!c||c.revision!==revision||c.z!==z||c.d!==d||c.w!==w||c.h!==h||left<c.left||top<c.top||right>c.right||bottom>c.bottom){
   const surface=document.createElement('canvas');surface.width=Math.ceil((w+480)*d);surface.height=Math.ceil((h+480)*d);
   c={surface,z,d,w,h,revision,left:left-pad,top:top-pad,right:right+pad,bottom:bottom+pad};
   const painter=surface.getContext('2d');painter.scale(z*d,z*d);painter.translate(-c.left,-c.top);
   c.objects=staticWorld(painter,c.left,c.top,c.right,c.bottom);backgroundCache=c;
  }
  ctx.drawImage(c.surface,(c.left-left)*z,(c.top-top)*z,c.surface.width/d,c.surface.height/d);
  visible=c.objects;
 }else{
  ctx.save();ctx.translate(-left*z,-top*z);ctx.scale(z,z);visible=staticWorld(ctx,left,top,right,bottom);ctx.restore();
 }
 ctx.save();ctx.translate(-left*z,-top*z);ctx.scale(z,z);
 drawStudent(ctx,s.p.x,s.p.y,11.5,s.p.dir,frame);
 for(const item of visible){if(item.id==='dorm'&&insideRect(s.p.x,s.p.y,laundry.passage))continue;if(item.depth>s.p.y&&item.x<s.p.x+6&&item.x+item.w>s.p.x-6&&item.y<s.p.y+1&&item.y+item.h>s.p.y-11)item.draw(ctx)}
 if(target){ctx.strokeStyle='#f7e7af';ctx.lineWidth=.3;ctx.beginPath();ctx.ellipse(target.x,target.y,2,1,0,0,7);ctx.stroke()}
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.font=`${14/z}px "Microsoft YaHei", sans-serif`;
 for(const b of buildings){const x=b[2]+b[4]/2;let y=b[3]+b[5]+5;if(x<left-20||x>right+20||y<top||y>bottom)continue;const tw=ctx.measureText(b[1]).width;if(Math.abs(x-s.p.x)<tw/2+7&&y>s.p.y-12&&y<s.p.y+4)y=s.p.y+6;ctx.fillStyle='#213b4dde';ctx.fillRect(x-tw/2-5/z,y-10/z,tw+10/z,20/z);ctx.fillStyle='#edf1e7';ctx.fillText(b[1],x,y)}
 for(const p of placeSpots.filter(p=>['court','pond','huanxi','danxin','bridge','garden','football'].includes(p[0]))){if(p[2]<left||p[2]>right||p[3]<top||p[3]>bottom)continue;ctx.fillStyle='#213b4ddd';const label=p[1]+(['court','pond'].includes(p[0])?' · E':''),tw=ctx.measureText(label).width;ctx.fillRect(p[2]-tw/2-5/z,p[3]-10/z,tw+10/z,20/z);ctx.fillStyle='#f8edbd';ctx.fillText(label,p[2],p[3])}
 for(const [{x,y},label] of roomEntrances){
  if(x<left||x>right||y<top||y>bottom)continue;
  const labelY=y+5, tw=ctx.measureText(label).width;
  ctx.fillStyle='#213b4ddd';ctx.fillRect(x-tw/2-5/z,labelY-10/z,tw+10/z,20/z);
  ctx.fillStyle='#f8edbd';ctx.fillText(label,x,labelY);
 }
 ctx.restore();
}
