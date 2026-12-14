import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import * as world from '../dist/world-data.js';
import {direction,directions} from '../dist/renderer.js';
import '../dist/room-layers.js';
import {findPath,prepareNavigation} from '../dist/navigation.js';
import {createGameState,resetDay} from '../dist/game/core/state.js';
import {GameEvents,createRuleEngine} from '../dist/game/core/events.js';
import {createRoomInteractions} from '../dist/game/content/room-interactions.js';
import {LANDMARK_SOURCE_IDS,OPEN_AREA_INTERACTIONS,PHASE_TONES,STORY_RULES,TEXT_SOURCES,sceneAsset} from '../dist/game/data/game-data.js';
import {createAudioSystem} from '../dist/game/systems/audio.js';
import {indoorBlocked as roomBlocked,moveAlong} from '../dist/game/systems/collision.js';
import {dormDistance,dormPoints,dormReach,dormWalkSpeed,dormTouchStep,dormViewSize} from '../dist/game/data/dorm-layout.js';
import {classroomDistance,classroomPoints,classroomReach} from '../dist/game/data/classroom-layout.js';
import {projection as classroomProjection} from '../dist/game/data/classroom-projection.js';
import {stadiumDistance,stadiumFloorBlocked,stadiumPortals,stadiumProject,stadiumReach,stadiumLookout} from '../dist/game/data/stadium-layout.js';
import {stadiumRoute} from '../dist/game/systems/stadium-route.js';
import {createStadiumPlay} from '../dist/game/content/stadium-play.js';
import {laundryDistance,laundryPortals,laundryReach,nearbyLaundryPortal} from '../dist/game/data/laundry-layout.js';
import {createLaundryPlay} from '../dist/game/content/laundry-play.js';
import {danxinCampus,danxinDistance,danxinEntry,danxinFloor,danxinFloorBlocked,danxinProject,danxinReach} from '../dist/game/data/danxin-layout.js';
import {createDanxinPlay,danxinRoute} from '../dist/game/content/danxin-play.js';
import {createHallPlay,findHallRoute} from '../dist/game/content/ball-hall-play.js';
import {hallDistance,hallEntry,hallFloorBlocked,hallProject,hallReach,hallSpots} from '../dist/game/data/ball-hall-layout.js';
import {createInputSystem} from '../dist/game/systems/input.js';
import {createResourceSystem} from '../dist/game/systems/resources.js';
import {createSaveSystem} from '../dist/game/systems/save.js';
import {createStorySystem} from '../dist/game/systems/story.js';
import {createTimeSystem} from '../dist/game/systems/time.js';
import {createGameUI} from '../dist/game/ui/game-ui.js';
import {createMapUI} from '../dist/game/world/map-ui.js';
const require=createRequire(import.meta.url);
const {JSDOM}=require(process.env.JZ_TEST_DEPS||'jsdom');
const root=new URL('../dist/',import.meta.url);
const html=fs.readFileSync(new URL('index.html',root),'utf8');
const dom=new JSDOM(html,{url:'https://example.test/',runScripts:'outside-only',pretendToBeVisual:true});
const w=dom.window,timers=[];
let viewport={width:1187,height:881};
const game=w.document.getElementById('game');
Object.defineProperties(game,{
 clientWidth:{get:()=>viewport.width},
 clientHeight:{get:()=>viewport.height},
});
w.setTimeout=(fn,ms)=>{timers.push({fn,ms});return timers.length};w.clearTimeout=()=>{};
w.requestAnimationFrame=()=>{};w.matchMedia=()=>({matches:false});
w.HTMLDialogElement.prototype.showModal=function(){this.open=true};
w.HTMLDialogElement.prototype.close=function(){this.open=false};
w.HTMLMediaElement.prototype.pause=()=>{};
w.HTMLCanvasElement.prototype.getContext=()=>({setTransform(){},clearRect(){},fillRect(){}});
w.Image=class{set src(v){this.onload?.()}};
const imageSrc=Object.getOwnPropertyDescriptor(w.HTMLImageElement.prototype,'src');
Object.defineProperty(w.HTMLImageElement.prototype,'src',{get:imageSrc.get,set(value){imageSrc.set.call(this,value);this.dispatchEvent(new w.Event('load'))}});
w.fetch=async path=>({ok:true,text:async()=>fs.readFileSync(new URL(path,root),'utf8')});
Object.assign(w,world);
Object.assign(w,{direction,directions,findPath,prepareNavigation,loadArt:async()=>true,drawWorld:()=>{},drawRoomForeground:()=>{},recordFrame:()=>{}});
Object.assign(w,{createGameState,resetDay,GameEvents,createRuleEngine,createRoomInteractions,LANDMARK_SOURCE_IDS,OPEN_AREA_INTERACTIONS,PHASE_TONES,STORY_RULES,TEXT_SOURCES,sceneAsset,createAudioSystem,roomBlocked,moveAlong,dormDistance,dormPoints,dormReach,dormWalkSpeed,dormTouchStep,dormViewSize,createInputSystem,createResourceSystem,createSaveSystem,createStorySystem,createTimeSystem,createGameUI,createMapUI});
Object.assign(w,{classroomDistance,classroomPoints,classroomReach});
Object.assign(w,{stadiumDistance,stadiumPortals,stadiumProject,stadiumReach,createStadiumPlay});
Object.assign(w,{laundryDistance,laundryPortals,laundryReach,nearbyLaundryPortal,createLaundryPlay});
Object.assign(w,{danxinCampus,danxinDistance,danxinEntry,danxinProject,danxinReach,createDanxinPlay});
Object.assign(w,{hallDistance,hallReach,createHallPlay});
const js=fs.readFileSync(new URL('app.js',root),'utf8').replace(/^import .*?;\r?\n/gm,'');
w.eval(js+'\nwindow.testAPI={s,enter,enterPlace,exitRoom,phase,wake,sleep,roomConfig,indoorBlocked,follow,frame,keys,setRoute:(path)=>{route=path;tapTarget=route.shift()},getTarget:()=>tapTarget,resetWalk:()=>{walkDistance=0},getWalkFrame:()=>walkFrame};');
const a=w.testAPI,find=id=>world.buildings.find(b=>b[0]===id);
assert.equal(direction(1,0),'right');assert.equal(direction(-1,-1),'backLeft');assert.equal(direction(1,1),'frontRight');
a.wake();assert.equal(a.s.room,'dorm');assert.equal(a.s.inBed,true);
assert.deepEqual([a.s.rp.x,a.s.rp.y],dormPoints.spawn);
assert(!a.indoorBlocked(a.s.rp.x,a.s.rp.y));
assert(a.roomConfig().every(({x,y})=>!a.indoorBlocked(x,y)));
w.document.getElementById('getUp').click();assert.equal(a.s.inBed,false);
a.exitRoom();assert.equal(a.s.room,null);assert.equal(world.blocked(a.s.p.x,a.s.p.y),false);
const ball=find('ball');
assert.equal(world.kindFor(ball),'ball');
assert(!world.blocked(world.exitFor(ball).x,world.exitFor(ball).y));
assert(!world.blocked(world.entranceFor(ball).x,world.entranceFor(ball).y));
for(const [name,mark] of Object.entries(hallSpots)){
  assert(!hallFloorBlocked(mark.x,mark.y),name+' hall marker sits on the walkable floor');
  const path=findHallRoute(hallEntry,mark);
  assert(path.length,name+' hall marker is reachable');
  let start=hallEntry;
  for(const end of path){
    const steps=Math.max(1,Math.ceil(Math.hypot(end.x-start.x,end.y-start.y)/.06));
    for(let step=1;step<=steps;step++){
      const fraction=step/steps;
      assert(!hallFloorBlocked(start.x+(end.x-start.x)*fraction,start.y+(end.y-start.y)*fraction));
    }
    start=end;
  }
}
a.enter(ball);
assert.equal(a.s.room,'ball');
assert.deepEqual(a.s.rp,hallProject(hallEntry));
assert(!w.document.getElementById('hallOverview').hidden);
a.exitRoom();
assert(w.document.getElementById('hallOverview').hidden);
const route=[['canteen2',0,0],['class1',1,1],['canteen2',2,2],['class1',3,3],['canteen2',3,4],['class1',5,5]];
for(const [id,inside,outside]of route){a.enter(find(id));assert.equal(a.s.phase,inside,id+' entering');a.exitRoom();assert.equal(a.s.phase,outside,id+' leaving')}
// Walkable markers are checked in the same projected coordinates the game uses.
const {origin, xAxis, yAxis, obstacles}=classroomProjection;
const projectClass=(x,y)=>origin.map((v,i)=>v+(xAxis[i]-v)*x+(yAxis[i]-v)*y);
assert.equal(obstacles.length,84,'40 desks, 40 chairs, and 4 fixed obstacles');
for(const [left,top,right,bottom] of obstacles)
  assert(roomBlocked('class',...projectClass((left+right)/2,(top+bottom)/2)));
const stride=.075, colsClass=121, rowsClass=108;
const indexClass=(x,y)=>Math.round(y/stride)*colsClass+Math.round(x/stride);
const classSeen=new Set([indexClass(.62,7.38)]), classQueue=[...classSeen];
for(let i=0;i<classQueue.length;i++){
  const id=classQueue[i], x=id%colsClass, y=Math.floor(id/colsClass);
  for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
    const nx=x+dx, ny=y+dy, next=ny*colsClass+nx;
    if(nx<0||nx>=colsClass||ny<0||ny>=rowsClass||classSeen.has(next))continue;
    if(roomBlocked('class',...projectClass(nx*stride,ny*stride)))continue;
    classSeen.add(next);classQueue.push(next);
  }
}
for(const [name, [x,y]] of Object.entries(classroomPoints)){
  assert(!roomBlocked('class',x,y),name+' marker intersects geometry');
  assert(classQueue.some(id=>{
    const [px,py]=projectClass(id%colsClass*stride,Math.floor(id/colsClass)*stride);
    return classroomDistance({x,y},{x:px,y:py})<classroomReach;
  }),name+' reachable from the classroom entrance');
}
console.log('PASS: all classroom markers reachable and 40 independent desk and chair footprints blocked.');
assert.equal(a.s.visits.canteen,3);assert.equal(a.s.visits.class,3);
a.phase(2);assert.equal(a.s.phase,5,'day never regresses');
a.enter(find('library'));assert.equal(a.s.room,'library');assert.equal(a.s.phase,5);assert.equal(a.roomConfig().length,4);a.exitRoom();
assert(a.indoorBlocked(5,50));
for(const id of ['court','pond']){const p=world.placeSpots.find(p=>p[0]===id);a.enterPlace(p);assert.equal(a.s.room,id);assert.equal(a.roomConfig().length,4);a.exitRoom();assert(!world.blocked(a.s.p.x,a.s.p.y),id+' return point');}
for(const portal of stadiumPortals){
 assert(!world.blocked(portal.campus.x,portal.campus.y),'campus approach is walkable');
 assert(findPath({x:529,y:294},portal.campus).length,'campus approach is reachable from the dorm');
 for(const dest of [stadiumLookout,{x:0,y:0},...stadiumPortals.map(p=>p.field)]){
  const path=stadiumRoute(portal.field,dest);
  assert(path.length,'stadium destination is reachable');
  let start=portal.field;
  for(const end of path){
   const steps=Math.max(1,Math.ceil(Math.hypot(end.x-start.x,end.y-start.y)*4));
   for(let i=1;i<=steps;i++)assert(!stadiumFloorBlocked(start.x+(end.x-start.x)*i/steps,start.y+(end.y-start.y)*i/steps));
   start=end;
  }
 }
}
assert(stadiumFloorBlocked(0,31),'the pitch fence blocks walking through it');
assert(!stadiumFloorBlocked(-37.5,31),'the pitch gate remains open');
a.enterPlace(world.placeSpots.find(p=>p[0]==='football'));
assert.equal(a.s.room,'football');
assert.deepEqual(a.s.rp,stadiumProject(stadiumPortals[0].field));
assert.match(w.document.getElementById('roomArt').src,/stadium-illustration/);
a.exitRoom(stadiumPortals[1]);
assert.deepEqual({x:a.s.p.x,y:a.s.p.y},stadiumPortals[1].campus,'exit uses its matching approach');
assert(!world.blocked(danxinCampus.x,danxinCampus.y));
assert(findPath({x:529,y:294},danxinCampus).length,'pavilion front is reachable from the dorm');
for(const dest of [danxinEntry,{x:0,y:-3.59},{x:0,y:.22},{x:2.20,y:0}]){
 const marker=danxinProject(dest), worldPoint=danxinFloor(marker);
 assert(marker.x>0&&marker.x<100&&marker.y>0&&marker.y<100,'marker fits the rendered frame');
 assert(Math.hypot(dest.x-worldPoint.x,dest.y-worldPoint.y)<1e-5,'project and pick match');
 assert(danxinRoute(danxinEntry,dest).length,'marker has a walkable route');
}
assert(danxinFloorBlocked(2.88,0),'stone bench blocks walking');
assert(danxinFloorBlocked(1.215,-2.94),'front column blocks walking');
assert(!danxinRoute(danxinEntry,{x:2.88,y:0}).length,'blocked click does not start movement');
a.enterPlace(world.placeSpots.find(p=>p[0]==='danxin'));
assert.equal(a.s.room,'danxin');
assert(a.s.visited.has('danxin'));
assert.deepEqual(a.s.rp,danxinProject(danxinEntry));
assert.match(w.document.getElementById('roomArt').src,/danxin-walk/);
a.exitRoom();
assert.deepEqual({x:a.s.p.x,y:a.s.p.y},danxinCampus);
a.enter(find('dorm'));a.s.washed=true;a.s.checked=true;a.sleep();
assert.equal(a.s.sleeping,true);assert(timers.some(t=>t.ms===32200),'30 seconds after 2.2-second eyelid close');
timers.findLast(t=>t.ms===32200).fn();
assert.equal(a.s.phase,0);assert.equal(a.s.inBed,true);assert.equal(a.s.visits.class,0);assert.equal(a.s.visits.canteen,0);assert.equal(a.s.sleeping,false);
a.s.washed=true;a.phase(5);assert.equal(a.s.washed,false,'night requires a new wash');
a.s.cam.follow=false;a.follow();assert.equal(a.s.cam.follow,true);
// Collision grid checks: every interactive door must be reachable from the starting dorm.
const step=3,cols=361,rows=493,seen=new Uint8Array(cols*rows),pass=new Uint8Array(cols*rows);
for(let y=0;y<rows;y++)for(let x=0;x<cols;x++)pass[y*cols+x]=!world.blocked(x*step,y*step);
let start=Math.round(294/step)*cols+Math.round(529/step),queue=[start];seen[start]=1;
for(let i=0;i<queue.length;i++){let n=queue[i],x=n%cols,y=Math.floor(n/cols);for(const [dx,dy]of [[1,0],[-1,0],[0,1],[0,-1]]){let xx=x+dx,yy=y+dy,k=yy*cols+xx;if(xx>=0&&xx<cols&&yy>=0&&yy<rows&&pass[k]&&!seen[k]){seen[k]=1;queue.push(k)}}}
for(const b of world.buildings.filter(world.kindFor)){const {x,y}=world.exitFor(b);assert(!world.blocked(x,y),b[1]+' exit blocked');assert(seen[Math.round(y/step)*cols+Math.round(x/step)],b[1]+' unreachable')}
for(const file of ['app.js','style.css','refinements.css','world-data.js','assets/front.svg','assets/back.svg','assets/side.svg','assets/world.svg','assets/dorm.svg','assets/canteen.svg','assets/class.svg','assets/morning.svg','assets/desk.svg','assets/opening.mp4'])assert(fs.existsSync(new URL(file,root)),file+' exists');
for(const name of fs.readdirSync(new URL('assets/',root)).filter(n=>n.endsWith('.svg'))){const svg=fs.readFileSync(new URL('assets/'+name,root),'utf8');assert(/viewBox=/.test(svg),name+' scalable viewport');assert(!/<image\b/.test(svg),name+' has no embedded raster');assert(!/NaN|undefined/.test(svg),name+' valid coordinates')}
// Exercise actual input handlers without a browser or a running web server.
w.document.getElementById('getUp').click();a.exitRoom();
let initialX=a.s.p.x;a.keys.add('d');a.frame(w.performance.now()+40);a.keys.clear();assert(a.s.p.x>initialX,'keyboard moves original actor');
let playerX=a.s.p.x,playerY=a.s.p.y,camX=a.s.cam.x;
game.setPointerCapture=()=>{};
game.dispatchEvent(new w.MouseEvent('pointerdown',{clientX:600,clientY:400,bubbles:true}));
game.dispatchEvent(new w.MouseEvent('pointermove',{clientX:750,clientY:400,bubbles:true}));
game.dispatchEvent(new w.MouseEvent('pointerup',{bubbles:true}));
assert.equal(a.s.p.x,playerX);assert.equal(a.s.p.y,playerY);assert.notEqual(a.s.cam.x,camX);assert.equal(a.s.cam.follow,false);
await new Promise(setImmediate);
// Advance the real frame loop across a complete automatic route.
a.s.p.x=529;a.s.p.y=294;a.s.room=null;a.s.inBed=false;a.s.sleeping=false;
const dest=find('canteen2'),target=world.exitFor(dest);a.setRoute(findPath(a.s.p,target));let now=w.performance.now()+100;
for(let i=0;i<15000&&a.getTarget();i++){now+=16;a.frame(now)}
assert(Math.hypot(a.s.p.x-target.x,a.s.p.y-target.y)<5,'automatic walk reaches canteen without stuck waypoint '+JSON.stringify({position:a.s.p,target,next:a.getTarget()}));
assert.equal(w.document.getElementById('startButton').disabled,false,'preload completes');
// Compare the visible travel for the same input in the dorm and on campus.
function openSquare(isBlocked,width,height,margin){
 for(let y=margin;y<height-margin;y+=margin)for(let x=margin;x<width-margin;x+=margin){
  let clear=true;
  for(let dy=-margin;dy<=margin&&clear;dy++)for(let dx=-margin;dx<=margin;dx++){
   if(isBlocked(x+dx,y+dy)){clear=false;break}
  }
  if(clear)return {x,y};
 }
}
const campusStart=openSquare(world.blocked,1080,1476,20);
const dormStart=openSquare((x,y)=>roomBlocked('dorm',x,y),100,100,4);
assert(campusStart&&dormStart,'open walking area in each scene');
a.s.started=true;a.s.inBed=false;a.s.sleeping=false;

function measureWalk(room,hz,keys,target){
 a.s.room=room;
 const position=room?a.s.rp:a.s.p,origin=room?dormStart:campusStart;
 Object.assign(position,origin);
 a.keys.clear();a.setRoute([]);a.resetWalk();now+=1000;a.frame(now);
 if(target){
  a.setRoute([target]);
  a.frame(now);
  assert(a.getTarget(),'zero-time frame keeps a valid route');
 }
 for(const key of keys)w.dispatchEvent(new w.KeyboardEvent('keydown',{key}));
 for(let i=0;i<hz/5;i++){now+=1000/hz;a.frame(now)}
 const result={dx:position.x-origin.x,dy:position.y-origin.y,heading:a.s.p.dir,frame:a.getWalkFrame()};
 for(const key of keys)w.dispatchEvent(new w.KeyboardEvent('keyup',{key}));
 if(keys.length){
  const stopped={x:position.x,y:position.y};now+=100;a.frame(now);
  assert.equal(position.x,stopped.x,'keyup stops horizontal travel');
  assert.equal(position.y,stopped.y,'keyup stops vertical travel');
 }
 return result;
}
for(const screen of [
 {width:1187,height:881,dormWidth:1187,dormHeight:881},
 {width:390,height:844,dormWidth:390,dormHeight:390*941/1672},
 {width:1700,height:600,dormWidth:1700,dormHeight:600},
]){
 viewport=screen;w.dispatchEvent(new w.Event('resize'));
 for(const hz of [60,30,10,5])for(const [keys,heading,dirX,dirY]of [
  [['d'],'right',1,0],[['a'],'left',-1,0],[['w'],'back',0,-1],[['s','d'],'frontRight',1,1],
 ]){
  const indoor=measureWalk('dorm',hz,keys);
  const distance=17*.2/Math.hypot(dirX,dirY);
  assert(Math.abs(indoor.dx-dirX*distance)<.001&&Math.abs(indoor.dy-dirY*distance)<.001,'dorm pace is preserved');
  for(const zoom of [.4,1,1.6]){
   a.s.zoom=zoom;
   const outdoor=measureWalk(null,hz,keys);
   assert(Math.abs(outdoor.dx*8*zoom-indoor.dx*screen.dormWidth/100)<.001,`${hz} fps, zoom ${zoom}: horizontal screen pace matches`);
   assert(Math.abs(outdoor.dy*8*zoom-indoor.dy*screen.dormHeight/100)<.001,`${hz} fps, zoom ${zoom}: vertical screen pace matches`);
   assert.equal(outdoor.heading,heading,'body heading follows movement');
   assert.equal(outdoor.frame,indoor.frame,'walking sprite cadence matches');
  }
 }
 for(const zoom of [.4,1,1.6]){
  a.s.zoom=zoom;
  const indoor=measureWalk('dorm',30,['d']);
  const auto=measureWalk(null,30,[],{x:campusStart.x+19,y:campusStart.y});
  assert(Math.abs(auto.dx*8*zoom-indoor.dx*screen.dormWidth/100)<.001,'automatic walking matches the dorm pace');
  assert.equal(auto.frame,indoor.frame,'automatic walking matches the dorm sprite cadence');
  assert.equal(auto.heading,'right');
  a.setRoute([]);
  a.s.room='dorm';Object.assign(a.s.rp,dormStart);
  const touch=w.document.querySelector('[data-key="ArrowRight"]');
  touch.click();
  const touchIndoor=a.s.rp.x-dormStart.x;
  a.s.room=null;Object.assign(a.s.p,campusStart);touch.click();
  assert(Math.abs((a.s.p.x-campusStart.x)*8*zoom-touchIndoor*screen.dormWidth/100)<.001,'touch step matches the dorm pace');
 }
}
w.dispatchEvent(new w.KeyboardEvent('keydown',{key:'d'}));w.dispatchEvent(new w.Event('blur'));
assert.equal(a.keys.size,0,'losing focus clears held keys');
console.log('PASS: dorm and campus match visible walking speed and sprite cadence for keyboard, auto-walk and touch across viewport sizes and zooms; key release and focus-loss stop.');
console.log('PASS: startup from bed; six visits; monotonic time; night routine reset; 30-second sleep; keyboard movement; stationary-player camera drag; recenter; '+world.buildings.filter(world.kindFor).length+' reachable entrances; complete local assets; true SVG paths.');
dom.window.close();
