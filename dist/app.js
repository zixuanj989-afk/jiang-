import {buildings,placeSpots,phases,kindFor,blocked,entranceFor,exitFor} from './world-data.js';
import {loadArt,drawWorld,direction,directions} from './renderer.js';
import {recordFrame} from './diagnostics.js';
import {drawRoomForeground} from './room-layers.js';
import {findPath,prepareNavigation} from './navigation.js';
import {createGameState,resetDay} from './game/core/state.js';
import {GameEvents,createRuleEngine} from './game/core/events.js';
import {createRoomInteractions} from './game/content/room-interactions.js';
import {LANDMARK_SOURCE_IDS,OPEN_AREA_INTERACTIONS,PHASE_TONES,STORY_RULES,TEXT_SOURCES,sceneAsset} from './game/data/game-data.js';
import {createAudioSystem} from './game/systems/audio.js';
import {indoorBlocked as roomBlocked,moveAlong} from './game/systems/collision.js';
import {dormDistance,dormPoints,dormReach,dormWalkSpeed,dormTouchStep,dormViewSize} from './game/data/dorm-layout.js';
import {classroomDistance,classroomPoints,classroomReach} from './game/data/classroom-layout.js';
import {artroomDistance,artroomPoints,artroomReach,artroomTitle} from './game/data/artroom-layout.js';
import {stadiumDistance,stadiumPortals,stadiumProject,stadiumReach} from './game/data/stadium-layout.js';
import {createStadiumPlay} from './game/content/stadium-play.js';
import {laundryDistance,laundryPortals,laundryReach,nearbyLaundryPortal} from './game/data/laundry-layout.js';
import {createLaundryPlay} from './game/content/laundry-play.js';
import {danxinCampus,danxinDistance,danxinEntry,danxinProject,danxinReach} from './game/data/danxin-layout.js';
import {createDanxinPlay} from './game/content/danxin-play.js';
import {hallDistance,hallReach} from './game/data/ball-hall-layout.js';
import {createHallPlay} from './game/content/ball-hall-play.js';
import {createInputSystem} from './game/systems/input.js';
import {createResourceSystem} from './game/systems/resources.js';
import {createSaveSystem} from './game/systems/save.js';
import {createStorySystem} from './game/systems/story.js';
import {createTimeSystem} from './game/systems/time.js';
import {createGameUI} from './game/ui/game-ui.js';
import {createMapUI} from './game/world/map-ui.js';
const $=s=>document.getElementById(s),el=(t,c)=>{let e=document.createElement(t);if(c)e.className=c;return e};
const dorm=buildings.find(b=>b[0]==='dorm');
const mobileMode=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0||innerWidth<760;
if(mobileMode)document.querySelectorAll('#startScreen>img,#bedView>img').forEach(i=>i.src=sceneAsset('morning'));
const s=createGameState(dorm),source=TEXT_SOURCES.original,added=TEXT_SOURCES.added;
const events=new GameEvents();
const saves=createSaveSystem({storage:localStorage});
const story=createStorySystem({state:s,events});
let input;
const audio=createAudioSystem({window,isMuted:()=>s.muted});
const ui=createGameUI({document,state:s,phases,directions,clearInput:()=>input?.clear()});
const {toast,open,say}=ui;
const stadium=createStadiumPlay({
 state:s,toast,say,source:added,clock:$('stadiumClock'),room:$('room'),
 destination:$('stadiumDestination'),direction,
});
const laundryRoom=createLaundryPlay({say,source:added,toast,refreshMarkers:roomMarkers});
const danxin=createDanxinPlay({state:s,toast,say,source:added,room:$('room'),destination:$('danxinDestination'),direction});
const hall=createHallPlay({
 state:s,room:$('room'),destination:$('hallDestination'),toast,say,open,source:added,direction,
 tone:(...args)=>audio.tone(...args),practice:$('hallPractice'),
});
const time=createTimeSystem({state:s,phases,ui,audio});
const phase=time.setPhase;
createRuleEngine({state:s,events,actions:{phase:step=>phase(step.value)},rules:STORY_RULES});
input=createInputSystem({window,document,state:s,isModal:modal,onInteract:interact,onMap:openMap,onFollow:follow,onGetUp:()=>$('getUp').click(),onVisibility:hidden=>audio.handleVisibility(hidden,s.started,s.muted)});
const keys=input.keys;
let sceneReady=true;
$('roomArt').addEventListener('load',()=>{sceneReady=true;$('sceneLoading').hidden=true});
$('roomArt').addEventListener('error',()=>{sceneReady=true;$('sceneLoading').hidden=true;toast('场景载入失败，已返回校园，请再进入一次。');if(s.room)exitRoom()});
let route=[],walkDistance=0,walkFrame=0;
let near=null,drag=null,tapTarget=null,last=performance.now(),tick=0,toastTimer,stepTime=0,roomSpots=[];
let lastLight=-1;
function syncWorldLight(){const root=$('worldArt').querySelector('svg');if(!root){lastLight=s.phase;return}root.classList.toggle('night',s.phase===5);root.classList.toggle('dusk',s.phase===4);lastLight=s.phase}
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close());
document.querySelectorAll('dialog').forEach(d=>d.addEventListener('close',()=>{keys.clear();$('game').focus({preventScroll:true})}));
const tone=(...args)=>audio.tone(...args);
const actor=(element,dir)=>ui.renderActor(element,dir,walkFrame);

for(const b of buildings.filter(kindFor)){let e=el('button','marker');e.style.left=entranceFor(b).x+'px';e.style.top=entranceFor(b).y+'px';e.title=b[1]+'入口';e.setAttribute('aria-label',e.title);e.onclick=ev=>{ev.stopPropagation();if(Math.hypot(s.p.x-entranceFor(b).x,s.p.y-entranceFor(b).y)<14)requestBuildingEntry(b);else toast('走近门口，再按 E 进入。')};$('worldMarkers').append(e)}
const outdoorLandmarks=placeSpots.filter(p=>!['football','wash','washRight'].includes(p[0]));
for(const p of outdoorLandmarks){let e=el('button','marker');e.style.left=p[2]+'px';e.style.top=p[3]+'px';e.title=p[1];e.setAttribute('aria-label',p[1]);e.onclick=ev=>{ev.stopPropagation();spot(p)};$('worldMarkers').append(e)}
function spot(p){
 if(['court','pond','danxin'].includes(p[0])){enterPlace(p);return}
 say(p[1],p[4],[['继续走走',()=>{}]],LANDMARK_SOURCE_IDS.has(p[0])?source:added);
}
let mapArrival=null;
const mapUI=createMapUI({document,state:s,directions,onTravel:travelFromMap});
const mapUpdate=mapUI.update;
mapUpdate();
function openMap(){
 if(!s.started||s.sleeping||modal())return;
 mapUI.showStatus();
 mapUpdate();
 open($('mapDialog'));
}
$('miniButton').onclick=openMap;
function travelFromMap({id,name,building,scene,position}){
 const dialog=$('mapDialog');
 if(!dialog.open||s.sleeping||s.inBed||!sceneReady)return;
 const roomBuilding=building&&kindFor(building)?building:scene?placeBuilding(scene):null;
 const arrival=roomBuilding?exitFor(roomBuilding):position;
 if(!arrival)return name+'暂未开放传送。';
 if(blocked(arrival.x,arrival.y))return name+'暂时没有可通行的落点。';
 dialog.close();
 if(s.room&&s.building[0]===id){toast('你已在'+name+'。');return}
 if(s.room)exitRoom();
 keys.clear();
 route=[];
 tapTarget=drag=near=null;
 $('walkTarget').hidden=true;
 Object.assign(s.p,arrival,{dir:'front'});
 Object.assign(s.cam,arrival,{follow:true});
 mapArrival=roomBuilding?null:{...arrival,name};
 if(id==='wash'){
  enterLaundry(nearbyLaundryPortal(arrival)??laundryPortals[0]);
 }else if(roomBuilding){
  enter(roomBuilding);
 }else{
  $('location').textContent=name;
  mapUpdate();
  toast('已前往'+name+'。');
 }
}
function follow(){s.cam.follow=true;keys.clear()}
$('followButton').onclick=follow;$('returnCamera').onclick=follow;
$('soundButton').onclick=()=>{audio.start();s.muted=!s.muted;audio.setMuted(s.muted);$('soundButton').textContent=s.muted?'♪':'♫';$('soundButton').setAttribute('aria-pressed',String(!s.muted));$('soundButton').setAttribute('aria-label',s.muted?'开启环境音':'关闭环境音')};
$('helpButton').onclick=()=>open($('helpDialog'));
function placeBuilding(p,portal=stadiumPortals[0]){
 const {x,y}=p[0]==='football'?portal.campus:p[0]==='danxin'?danxinCampus:{x:p[2],y:p[3]};
 return [p[0],p[1],x-1,y-10,2,1,1,'place'];
}
const stadiumPlace=placeSpots.find(p=>p[0]==='football');
let laundryEntry=null;
function enterLaundry(portal){
 const {x,y}=portal.campus;
 enter(placeBuilding(['wash','洗衣房',x,y]),false,portal);
}
const danxinPlace=placeSpots.find(p=>p[0]==='danxin');
function nearbyStadiumPortal(position){
 return stadiumPortals.find(({campus})=>Math.hypot(position.x-campus.x,position.y-campus.y)<11);
}
function enterPlace(p){enter(placeBuilding(p))}
const {roomConfig}=createRoomInteractions({state:s,openAreas:OPEN_AREA_INTERACTIONS,addedSource:added,originalSource:source,sceneAsset,say,tone,toast,exitRoom,sleep,refreshMarkers:roomMarkers});
const inStadium=()=>s.room==='football';
const inLaundry=()=>s.room==='wash';
const inDanxin=()=>s.room==='danxin';
const inHall=()=>s.room==='ball';
const walkScene=()=>inStadium()?stadium:inDanxin()?danxin:inHall()?hall:null;
const projectedRoom=()=>s.room==='dorm'||s.room==='class'||s.room==='artroom'||inLaundry()||!!walkScene();
const roomDistance=(a,b)=>s.room==='dorm'?dormDistance(a,b):s.room==='class'?classroomDistance(a,b):s.room==='artroom'?artroomDistance(a,b):inStadium()?stadiumDistance(a,b):inDanxin()?danxinDistance(a,b):inHall()?hallDistance(a,b):inLaundry()?laundryDistance(a,b):Math.hypot(a.x-b.x,a.y-b.y);
const roomReach=()=>s.room==='dorm'?dormReach:s.room==='class'?classroomReach:s.room==='artroom'?artroomReach:inStadium()?stadiumReach:inDanxin()?danxinReach:inHall()?hallReach:inLaundry()?laundryReach:19;
function roomMarkers(){
 roomSpots=walkScene()?.markers(exitRoom)??(inLaundry()?laundryRoom.markers(exitRoom):roomConfig());
 $('roomMarkers').replaceChildren();
 for(const p of roomSpots){
  const b=el('button','room-marker');
  b.style.left=p.x+'%';b.style.top=p.y+'%';
  b.textContent='·';b.title=p.label;b.setAttribute('aria-label',p.label);
  b.onclick=()=>{
   if(modal()||s.sleeping)return;
   if(roomDistance(s.rp,p)>(projectedRoom()?roomReach():20)){
    if(inDanxin())danxin.goTo(p);
    else if(inHall())hall.walkTo(p);
    else toast('先走近'+p.label+'，再互动。');
    return;
   }
   tone(460,.08,.04);p.fn();
  };
  $('roomMarkers').append(b);
 }
}
function requestBuildingEntry(b){
 if(s.sleeping||s.room||modal())return;
 if(kindFor(b)==='artroom'){
  say('美术楼','画室在四楼。',[
   ['前往四楼画室',()=>enter(b)],
   ['留在校园',()=>{}]
  ]);
 }else enter(b);
}
function enter(b,initial=false,portal=null){
 if(s.sleeping)return;
 mapArrival=null;
 keys.clear();tapTarget=near=null;route=[];$('walkTarget').hidden=true;
 s.room=kindFor(b)||(b[7]==='place'?b[0]:'dorm');s.building=b;s.visited.add(b[0]);s.cam.follow=true;
 if(!initial&&(s.room==='canteen'||s.room==='class')){
  const count=++s.visits[s.room];events.emit('room:enter',{kind:s.room,count,building:b});
 }
 $('outdoor').hidden=true;$('indoor').hidden=false;sceneReady=false;$('sceneLoading').hidden=false;
 $('room').classList.toggle('dorm-layout',s.room==='dorm');
 $('room').classList.toggle('classroom-layout',s.room==='class');
 $('room').classList.toggle('artroom-layout',s.room==='artroom');
 $('room').classList.toggle('stadium-layout',inStadium());
 $('room').classList.toggle('laundry-layout',inLaundry());
 $('room').classList.toggle('danxin-layout',inDanxin());
 $('room').classList.toggle('hall-layout',inHall());
 $('hallOverview').hidden=!inHall();
 $('danxinViews').hidden=!inDanxin();
 $('stadiumOverview').hidden=!inStadium();
 $('laundryOverview').hidden=!inLaundry();
 laundryEntry=inLaundry()?(portal??laundryPortals[0]):null;
 const point=laundryEntry?.entry??(s.room==='dorm'?(initial?dormPoints.spawn:dormPoints.entry):s.room==='class'?classroomPoints.entry:s.room==='artroom'?artroomPoints.entry:[50,initial?70:85]);
 s.rp={x:point[0],y:point[1]};
 if(inStadium()){
  stadium.reset();
  const portal=nearbyStadiumPortal(exitFor(b))??stadiumPortals[0];
  s.rp=stadiumProject(portal.field);
 }
 if(inDanxin()){
  danxin.reset();
  s.rp=danxinProject(danxinEntry);
  s.p.dir='back';
 }
 if(inHall())s.rp=hall.enter();
 $('roomArt').src=sceneAsset(s.room);s.inBed=initial;$('bedView').hidden=!initial;
 const title=s.room==='artroom'?artroomTitle:b[1];
 $('roomArt').alt=title+'场景';
 $('location').textContent=title;roomMarkers();mapUpdate();
 if(!initial)toast(inStadium()?'田径场 · 看台前可参观，直道左端可计时。':inLaundry()?'洗衣房 · 可以先到登记台核对便签。':inDanxin()?'沿石阶进亭。靠近匾额、石凳或亭心，可按 E 互动。':inHall()?'小球馆 · 走到场边可以练发球。':title);
}
$('getUp').onclick=()=>{s.inBed=false;$('bedView').hidden=true;keys.clear();toast('带上作业，记得锁好铁皮柜。');$('game').focus()};
function exitRoom(portal){
 keys.clear();near=null;
 const prev=s.room,b=s.building;
 events.emit('room:exit',{kind:prev,count:s.visits[prev]||0,building:b});
 if(prev==='football'){
  stadium.reset();
  $('stadiumOverview').hidden=true;
 }
 $('laundryOverview').hidden=true;
 if(prev==='ball'){hall.reset();$('hallOverview').hidden=true}
 if(prev==='danxin'){
  danxin.reset();
  $('danxinViews').hidden=true;
 }
 s.room=null;$('outdoor').hidden=false;$('indoor').hidden=true;
 const arrival=prev==='wash'?(portal??laundryEntry??laundryPortals[0]).campus:prev==='football'&&portal?portal.campus:exitFor(b);
 laundryEntry=null;
 Object.assign(s.p,arrival,{dir:'front'});
 Object.assign(s.cam,arrival,{follow:true});
 if(prev==='class'&&s.phase===5)toast('下晚修了。可以去吃宵夜，再慢慢回宿舍。');
 else if(prev==='dorm'&&s.phase===0)toast(mobileMode?'轻点前方道路，小人会自动走过去。下一站是饭堂。':'带好作业。先去吃一顿早饭吧。');
 $('game').focus();
}
function sleep(){if(s.sleeping)return;s.sleeping=true;keys.clear();$('sleepText').textContent='有人还在小声说话。你渐渐合上了眼睛。';$('eyelids').classList.add('closed');setTimeout(()=>$('sleepText').textContent='好痛的梦。也好甜的梦。',11000);setTimeout(()=>$('sleepText').textContent='因为到早上了。',25000);setTimeout(()=>{resetDay(s);time.reset();enter(dorm,true);$('eyelids').classList.remove('closed');$('sleepText').textContent='';toast('05:50 · 你醒了。')},32200)}
function wake(){if($('film').hidden&&s.started)return;$('video').pause();$('film').hidden=true;s.started=true;document.body.classList.add('playing');$('startScreen').hidden=true;$('eyelids').classList.add('closed');$('hud').hidden=false;$('hint').hidden=mobileMode;$('touchControls').hidden=!mobileMode;$('mobileGuide').hidden=!mobileMode;enter(dorm,true);$('dayTint').style.background=PHASE_TONES[0];loadWorld();setTimeout(()=>{$('eyelids').classList.remove('closed');toast('05:50 · 起床铃要 6:25 才响。')},700);$('game').focus()}
$('startButton').onclick=async()=>{try{audio.start()}catch{}$('startScreen').hidden=true;$('film').hidden=false;document.body.classList.add('playing');$('eyelids').classList.remove('closed');setTimeout(loadWorld,80);try{await $('video').play()}catch{wake()}};
$('video').onended=wake;$('video').onerror=()=>{if(!$('film').hidden)wake()};
$('skipFilm').onclick=e=>{e.preventDefault();wake()};
function modal(){return !sceneReady||s.inBed||document.querySelector('dialog[open]')}
function interact(){if(s.started&&!s.sleeping&&!modal()&&near)near.fn()}
$('action').onclick=interact;$('touchAction').onclick=interact;
$('stadiumOverview').onclick=()=>{if(inStadium()&&!modal())stadium.showView('map')};
$('laundryOverview').onclick=()=>{if(inLaundry()&&!modal())laundryRoom.showView()};
$('danxinViews').onclick=()=>{if(inDanxin()&&!modal())danxin.showView()};
$('hallOverview').onclick=()=>{if(inHall()&&!modal())hall.showView()};
$('room').addEventListener('click',e=>{
 if(!modal()&&!e.target.closest('button'))walkScene()?.click(e.clientX,e.clientY);
});
const indoorBlocked=(x,y)=>roomBlocked(s.room,x,y);
function campusWalkScale(){
 const view=dormViewSize(vw,vh),pixelsPerUnit=8*s.zoom;
 return {x:view.width/(100*pixelsPerUnit),y:view.height/(100*pixelsPerUnit)};
}
function nudge(key){
 const dx=key==='arrowright'?1:key==='arrowleft'?-1:0,dy=key==='arrowdown'?1:key==='arrowup'?-1:0;
 if(!s.started||s.sleeping||modal())return;
 s.p.dir=direction(dx,dy);tapTarget=null;route=[];
 const walk=walkScene();
 if(walk){
  walk.move(dx,dy,.10);
 }else if(s.room){
  const p=s.rp,step=projectedRoom()?dormTouchStep:1.6;
  if(!indoorBlocked(p.x+dx*step,p.y))p.x+=dx*step;
  if(!indoorBlocked(p.x,p.y+dy*step))p.y+=dy*step;
 }else{
  const scale=campusWalkScale();
  moveAlong(s.p,dx,dy,dormTouchStep*(dx?scale.x:scale.y),blocked);
 }
}
input.bindTouch(document.querySelectorAll('[data-key]'),key=>{tapTarget=null;nudge(key)},key=>{
 if(s.room==='class'||s.room==='artroom'||inLaundry()||walkScene())nudge(key);
});
$('touchAction').addEventListener('touchstart',e=>{e.preventDefault();e.stopPropagation();interact()},{passive:false});
$('game').addEventListener('pointerdown',e=>{if(e.target.closest('button,dialog')||!s.started||s.room||s.sleeping||modal())return;drag={x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,moved:false};if(!mobileMode)$('game').setPointerCapture(e.pointerId)});
$('game').addEventListener('pointermove',e=>{if(!drag)return;let dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)>5){s.cam.follow=false;s.cam.x=Math.max(0,Math.min(1080,s.cam.x-dx/(8*s.zoom)));s.cam.y=Math.max(0,Math.min(1476,s.cam.y-dy/(8*s.zoom)))}drag.x=e.clientX;drag.y=e.clientY});
$('game').addEventListener('pointermove',e=>{if(drag&&Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)>12)drag.moved=true});
$('game').addEventListener('pointerup',e=>{if(drag&&!drag.moved&&!s.room){let z=8*s.zoom,x=s.cam.x+(e.clientX-vw/2)/z,y=s.cam.y+(e.clientY-vh/2)/z;if(!blocked(x,y)){route=findPath(s.p,{x,y});if(!route.length){toast('暂时找不到可通行的路线，请点道路重试。');drag=null;return}tapTarget=route.shift();s.cam.follow=true;$('walkTarget').hidden=false;$('walkTarget').style.left=x+'px';$('walkTarget').style.top=y+'px'}else toast('那里走不过去，点一下道路试试。')}drag=null});$('game').addEventListener('pointercancel',()=>drag=null);
$('game').addEventListener('wheel',e=>{if(!s.started||s.room||modal())return;e.preventDefault();s.zoom=Math.max(.4,Math.min(1.6,s.zoom*(e.deltaY>0?.92:1.08)))},{passive:false});

const canvas=$('atmosphere'),ctx=canvas.getContext('2d');let vw=innerWidth,vh=innerHeight;
function resize(){vw=$('game').clientWidth;vh=$('game').clientHeight;let d=Math.min(devicePixelRatio||1,2);canvas.width=vw*d;canvas.height=vh*d;ctx.setTransform(d,0,0,d,0,0)}resize();window.addEventListener('resize',resize);
function moveCampus(dx,dy,dt,remaining){
 const p=s.p,{x:ox,y:oy}=p,scale=campusWalkScale();
 let distance;
 if(remaining===null){
  dx*=scale.x;dy*=scale.y;
  const length=Math.hypot(dx,dy);
  distance=dt*dormWalkSpeed*length;
  dx/=length;dy/=length;
 }else{
  // Keep the route heading while converting its travel to dorm-view units.
  distance=Math.min(remaining,dt*dormWalkSpeed/Math.hypot(dx/scale.x,dy/scale.y));
 }
 moveAlong(p,dx,dy,distance,blocked);
 if(remaining!==null){
  if(distance>=.02&&Math.hypot(p.x-ox,p.y-oy)<.02){
   tapTarget=null;$('walkTarget').hidden=true;
   toast('前面被挡住了，点道路的另一段继续走。');
  }else if(Math.hypot(tapTarget.x-p.x,tapTarget.y-p.y)<.05){
   p.x=tapTarget.x;p.y=tapTarget.y;
   tapTarget=route.shift()||null;$('walkTarget').hidden=true;
  }
 }
 return Math.hypot((p.x-ox)/scale.x,(p.y-oy)/scale.y);
}

function updateMovement(dt,now,playing){
 if(!playing){walkFrame=0;return}
 let {dx,dy}=input.vector(),remaining=null;
 const walk=walkScene();
 if(walk){
  const magnitude=Math.hypot(dx,dy)||1;
  return animateSteps(walk.move(dx/magnitude,dy/magnitude,dt),now,inDanxin() ? .19 : inHall() ? .36 : .62);
 }
 if(dx||dy){
  tapTarget=null;route=[];
 }else if(!s.room&&tapTarget){
  dx=tapTarget.x-s.p.x;dy=tapTarget.y-s.p.y;
  remaining=Math.hypot(dx,dy);
  if(remaining<.05){
   s.p.x=tapTarget.x;s.p.y=tapTarget.y;
   tapTarget=route.shift()||null;$('walkTarget').hidden=true;
   walkFrame=0;
   return;
  }
 }
 const length=Math.hypot(dx,dy);
 if(!length){walkFrame=0;return}
 dx/=length;dy/=length;
 s.p.dir=direction(dx,dy);
 if(s.room){
  const p=s.rp,{x,y}=p;
  moveAlong(p,dx,dy,dt*(projectedRoom()?dormWalkSpeed:48),indoorBlocked);
  walkDistance+=Math.hypot(p.x-x,p.y-y);
 }else{
  walkDistance+=moveCampus(dx,dy,dt,remaining);
 }
 walkFrame=Math.floor(walkDistance/1.8)%8;
 if(now-stepTime>380){tone(100+Math.random()*30,.06,.045);stepTime=now}
}

function animateSteps(travel,now,stride){
 if(travel<.001){walkFrame=0;return}
 walkDistance+=travel;
 walkFrame=Math.floor(walkDistance/stride)%8;
 if(now-stepTime>380){tone(100+Math.random()*30,.06,.045);stepTime=now}
}

function frame(now){const frameStart=performance.now();requestAnimationFrame(frame);let dt=Math.min(.2,Math.max(0,(now-last)/1000));last=now;if(document.hidden)return;tick+=dt;const playing=s.started&&!s.sleeping&&!modal();
 updateMovement(dt,now,playing);
 if(lastLight!==s.phase)syncWorldLight();
 if(s.cam.follow){let a=1-Math.exp(-dt*9);s.cam.x+=(s.p.x-s.cam.x)*a;s.cam.y+=(s.p.y-s.cam.y)*a}
 if(!s.room){let z=8*s.zoom;$('camera').style.transform=`translate(${vw/2-s.cam.x*z}px,${vh/2-s.cam.y*z}px) scale(${z})`;$('player').style.left=s.p.x+'px';$('player').style.top=s.p.y+'px';actor($('player'),s.p.dir)}else{if(sceneReady)walkScene()?.follow?.(vw,vh,dt);$('roomPlayer').style.left=s.rp.x+'%';$('roomPlayer').style.top=s.rp.y+'%';actor($('roomPlayer'),s.p.dir);drawRoomForeground($('roomForeground'),$('roomArt'),s.room,s.rp)}
 $('cameraHint').hidden=s.cam.follow||!!s.room||!s.started;
 near=null;
 if(playing){
  if(s.room){
   const closest=roomSpots.map(p=>({...p,d:roomDistance(s.rp,p)})).sort((a,b)=>a.d-b.d)[0];
   if(closest&&closest.d<roomReach())near=closest;
  }else{
   const p=s.p,portal=nearbyStadiumPortal(p),laundryPortal=nearbyLaundryPortal(p);
   const entrance=buildings.filter(kindFor).map(b=>({b,d:Math.hypot(p.x-entranceFor(b).x,p.y-entranceFor(b).y)})).sort((a,b)=>a.d-b.d)[0];
   if(laundryPortal)near={label:'进入洗衣房',fn:()=>enterLaundry(laundryPortal)};
   else if(portal)near={label:'进入田径场',fn:()=>enter(placeBuilding(stadiumPlace,portal))};
   else if(entrance&&entrance.d<13)near={label:'进入'+entrance.b[1],fn:()=>requestBuildingEntry(entrance.b)};
   else if(Math.hypot(p.x-danxinCampus.x,p.y-danxinCampus.y)<9)near={label:'进入丹心亭',fn:()=>enterPlace(danxinPlace)};
   else{
    const landmark=outdoorLandmarks.find(v=>v[0]!=='danxin'&&Math.hypot(p.x-v[2],p.y-v[3])<9);
    if(landmark)near={label:landmark[1],fn:()=>spot(landmark)};
   }
   const nearby=buildings.map(b=>({b,d:Math.hypot(p.x-b[2]-b[4]/2,p.y-b[3]-b[5]/2)})).sort((a,b)=>a.d-b.d)[0];
   if(mapArrival&&Math.hypot(p.x-mapArrival.x,p.y-mapArrival.y)>=9)mapArrival=null;
   $('location').textContent=mapArrival?.name??(laundryPortal?'洗衣房入口':portal?'田径场入口':nearby?.d<80?nearby.b[1]+'附近':'校园里');
  }
 }
 $('action').hidden=!near;if(near)$('action').querySelector('span').textContent=near.label;
 if(s.started)mapUI.updatePlayers();
 if(mobileMode&&s.started){let desired=s.phase===5?'dorm':s.phase===0&&s.visits.canteen>0?'class':s.phase===1||s.phase===3?'canteen':s.phase===2||s.phase===4?'class':'canteen',candidates=buildings.filter(b=>desired==='dorm'?b[0]==='dorm':kindFor(b)===desired),g=candidates.map(b=>({b,d:Math.hypot(s.p.x-exitFor(b).x,s.p.y-exitFor(b).y)})).sort((a,b)=>a.d-b.d)[0];$('mobileGuide').hidden=!!s.room||s.inBed;if(g&&!s.room){let a=Math.atan2(exitFor(g.b).y-s.p.y,exitFor(g.b).x-s.p.x),arrows=['→','↘','↓','↙','←','↖','↑','↗'];$('guideArrow').textContent=arrows[(Math.round(a/(Math.PI/4))+8)%8];$('guideText').textContent=desired==='canteen'?'去饭堂':desired==='class'?'去教学楼':'回宿舍';$('guideDistance').textContent=Math.round(g.d)+' 步'}}
 ctx.clearRect(0,0,vw,vh);if(s.started&&!s.room)drawWorld(ctx,s,vw,vh,walkFrame,tapTarget);if(s.started&&!s.room&&!s.sleeping){for(let i=0;i<24;i++){let x=((i*.317%1)*vw+tick*(4+Math.sin(i)*2))%vw,y=((i*.173%1)*vh+Math.sin(tick*.2+i)*23+tick*2)%vh;ctx.fillStyle=s.phase>=4?'#efd5a877':'#e0e6c755';ctx.fillRect(x,y,2,1)}if(Math.floor(tick)%24===0&&now-stepTime>1200&&!s.muted){tone(s.phase===5?1500:1900,.12,.02);stepTime=now}}
 recordFrame(now,performance.now()-frameStart);
}
requestAnimationFrame(frame);
const resources=createResourceSystem({loadArt,prepareNavigation,ui});
const loadWorld=resources.load;
$('startButton').disabled=true;$('retryLoad').onclick=()=>{$('retryLoad').hidden=true;loadWorld()};loadWorld();
