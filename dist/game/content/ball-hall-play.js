import {hallProject,hallFloor,hallFloorBlocked,hallEntry,hallSpots,hallViews} from '../data/ball-hall-layout.js';
import {createFloorRoute} from '../systems/stadium-route.js';

export const findHallRoute=createFloorRoute({blocked:hallFloorBlocked,minX:0,minY:0,width:91,height:209,cell:.25});
const {hypot}=Math;
const between=(v,min,max)=>Math.max(min,Math.min(max,v));
const successFrom=.56, successTo=.75, attempts=3;

export function createHallPlay({state,room,destination,toast,say,open,source,direction,tone,practice}){
  let route=[], camera=null;
  let practiceStart=0,count=0,success=0,frame=0,active=false;
  const meter=practice.querySelector('.hall-timing');
  const needle=practice.querySelector('.hall-needle');
  const feedback=practice.querySelector('[role=status]');
  const hit=practice.querySelector('[data-hall-hit]');
  const retry=practice.querySelector('[data-hall-retry]');
  const now=()=>performance.now();

  function clearRoute(){
    route=[];
    destination.hidden=true;
  }
  function reset(){
    clearRoute();
    camera=null;
    room.style.transform='';
  }
  function showView(key='courts'){
    clearRoute();
    const view=hallViews[key];
    say(view.title,view.copy,[
      ...Object.entries(hallViews).filter(([name])=>name!==key)
        .map(([name,item])=>[item.title,()=>showView(name)]),
      ['回到馆内',()=>{}],
    ],source,view.image);
  }
  function phase(time){
    const cycle=((time-practiceStart)/1700)%2;
    return cycle<=1?cycle:2-cycle;
  }
  function paint(time){
    if(!active||!practice.open)return;
    needle.style.left=phase(time)*100+'%';
    frame=requestAnimationFrame(paint);
  }
  function begin(){
    clearRoute();
    cancelAnimationFrame(frame);
    practiceStart=now();
    count=success=0;
    active=true;
    meter.hidden=false;
    hit.hidden=false;
    retry.hidden=true;
    feedback.textContent='第 1 球，共 3 球。';
    if(!practice.open)open(practice);
    hit.focus();
    frame=requestAnimationFrame(paint);
  }
  function serve(){
    if(!active)return;
    const position=phase(now());
    const good=position>=successFrom&&position<=successTo;
    success+=Number(good);
    tone(good?620:245,.12,.075);
    const result=good?'发进去了。':position<successFrom?'早了一点。':'晚了一点。';
    count++;
    if(count===attempts){
      active=false;
      cancelAnimationFrame(frame);
      meter.hidden=hit.hidden=true;
      retry.hidden=false;
      feedback.textContent=`${result} 这轮发进 ${success} / ${attempts} 球。`;
      retry.focus();
    }else{
      practiceStart=now();
      feedback.textContent=`${result} 第 ${count+1} 球，等指针进入浅色区。`;
    }
  }
  hit.addEventListener('click',serve);
  retry.addEventListener('click',begin);
  practice.addEventListener('keydown',e=>{
    if(e.key.toLowerCase()==='e'&&active){e.preventDefault();if(!e.repeat)serve()}
  });
  practice.addEventListener('close',()=>{if(!practice.open){active=false;cancelAnimationFrame(frame)}});

  function markers(exit){
    const at=(key,label,fn)=>({...hallProject(hallSpots[key]),label,fn});
    return [
      at('entrance','从近端入口回校园',exit),
      at('exit','从远端出口回校园',exit),
      at('serve','练三次发球',begin),
      at('window','坐到靠窗长椅',()=>{
        clearRoute();
        say('靠窗长椅','你把球拍搁在腿上。隔着几片场，刚落地的球还在轻轻滚动。',[
          ['抬头看看球馆',()=>showView('courts')],['起身继续走',()=>{}],
        ],source);
      }),
      at('climbing','看看攀岩墙',()=>showView('climb')),
      at('equipment','看看场边器材',()=>showView('equipment')),
    ];
  }
  function click(clientX,clientY){
    const rect=room.getBoundingClientRect();
    if(!rect.width||!rect.height)return;
    walkTo({x:(clientX-rect.left)/rect.width*100,y:(clientY-rect.top)/rect.height*100});
  }
  function walkTo(target){
    route=findHallRoute(hallFloor(state.rp),hallFloor(target));
    destination.hidden=!route.length;
    if(!route.length){toast('这里走不过去，点一下通道或空场地。');return}
    destination.style.left=target.x+'%';
    destination.style.top=target.y+'%';
  }
  function move(dx,dy,dt){
    const from=hallFloor(state.rp);
    const next=route[0];
    if(dx||dy){
      clearRoute();
      // Keyboard and touch directions follow the screen, even on a diagonal plate.
      const offset=hallFloor({x:state.rp.x+dx,y:state.rp.y+dy*room.clientWidth/Math.max(1,room.clientHeight)});
      dx=offset.x-from.x;
      dy=offset.y-from.y;
    }else if(next){
      dx=next.x-from.x;
      dy=next.y-from.y;
    }
    const length=hypot(dx,dy);
    if(!length){
      if(route.length){route.shift();if(!route.length)clearRoute()}
      return 0;
    }
    const distance=route.length?Math.min(length,dt*4.2):dt*4.2;
    const steps=Math.max(1,Math.ceil(distance/.08));
    const del=distance/steps/length;
    const position={...from};
    for(let i=0;i<steps;i++){
      const x=position.x+dx*del,y=position.y+dy*del;
      if(!hallFloorBlocked(x,y))Object.assign(position,{x,y});
      else if(!route.length){
        if(!hallFloorBlocked(x,position.y))position.x=x;
        if(!hallFloorBlocked(position.x,y))position.y=y;
      }else break;
    }
    const p=hallProject(position),traveled=hypot(position.x-from.x,position.y-from.y);
    if(traveled){
      state.p.dir=direction(p.x-state.rp.x,(p.y-state.rp.y)*room.clientHeight/Math.max(1,room.clientWidth));
      state.rp=p;
    }
    if(route.length&&hypot(position.x-next.x,position.y-next.y)<.035){
      route.shift();
      if(!route.length)clearRoute();
    }else if(route.length&&distance>.025&&traveled<.001)clearRoute();
    return traveled;
  }
  function follow(width,height,dt){
    const w=room.clientWidth,h=room.clientHeight;
    const clamp=(n,view,art)=>between(n,Math.min(0,view-art),Math.max(0,view-art));
    const tx=w<=width?(width-w)/2:clamp(width*.5-state.rp.x*w/100,width,w);
    const ty=h<=height?(height-h)/2:clamp(height*.56-state.rp.y*h/100,height,h);
    camera??={x:tx,y:ty};
    const blend=1-Math.exp(-11*dt);
    camera.x=clamp(camera.x+(tx-camera.x)*blend,width,w);
    camera.y=clamp(camera.y+(ty-camera.y)*blend,height,h);
    room.style.transform=`translate(${camera.x.toFixed(2)}px,${camera.y.toFixed(2)}px)`;
  }
  function enter(){
    reset();
    return hallProject(hallEntry);
  }
  return {enter,reset,showView,markers,click,walkTo,move,follow};
}
