import {
  stadiumFloor, stadiumFloorBlocked, stadiumProject, stadiumPortals, stadiumStart, stadiumFinish,
  stadiumLookout, stadiumViews,
} from '../data/stadium-layout.js';
import {moveAlong} from '../systems/collision.js';
import {stadiumRoute} from '../systems/stadium-route.js';

const titles={stand:'看台正面',rear:'看台背面',passage:'架空层通道',map:'田径场俯视'};
const descriptions={
  stand:'米黄、蓝色和砖粉色的座席沿着直道排开。抬头能看见五段错落的屋檐。',
  rear:'从看台背后的路走过去，两端都能绕回跑道。',
  passage:'架空层的柱子沿窄跑道排开。脚步声到了屋檐下，听起来近了一点。',
  map:'两条直道夹着草场，西侧看台的两端都可以出入。',
};

export function createStadiumPlay({state,toast,say,source,clock,room,destination,direction}) {
  let route=[], elapsed=null, best=null, camera=null;

  function clearRoute(){
    route=[];
    destination.hidden=true;
  }

  function reset(){
    clearRoute();
    elapsed=camera=null;
    clock.hidden=true;
    room.style.transform='';
  }

  function startRun(){
    clearRoute();
    state.rp=stadiumProject(stadiumStart);
    elapsed=0;
    clock.hidden=false;
    clock.textContent='直道计时  0.0 秒';
  }

  function explainRun(){
    say('直道计时','从这里沿看台前的直道向右跑。到终点自动记时，离开直道就中止。',[
      ['开始计时',startRun],['先走走',()=>{}],
    ],source);
  }

  function showView(key){
    clearRoute();
    say(titles[key],descriptions[key],[
      ...Object.entries(titles).filter(([view])=>view!==key).map(([view,title])=>[title,()=>showView(view)]),
      ['回到跑道',()=>{}],
    ],source,stadiumViews[key]);
  }

  function markers(exit){
    return [
      ...stadiumPortals.map(portal=>({...stadiumProject(portal.field),label:portal.label,fn:()=>exit(portal)})),
      {...stadiumProject(stadiumStart),label:'直道计时',fn:explainRun},
      {...stadiumProject(stadiumFinish),label:'直道终点',fn:()=>toast(best===null?'从直道左端开始计时。':`本次漫游最快 ${best.toFixed(1)} 秒。`)},
      {...stadiumProject(stadiumLookout),label:'看看看台',fn:()=>showView('stand')},
    ];
  }

  function click(clientX,clientY){
    const rect=room.getBoundingClientRect();
    const target={x:(clientX-rect.left)/rect.width*100,y:(clientY-rect.top)/rect.height*100};
    route=stadiumRoute(stadiumFloor(state.rp),stadiumFloor(target));
    destination.hidden=!route.length;
    if(!route.length){toast('那里走不过去，点一下跑道或通道。');return}
    destination.style.left=target.x+'%';
    destination.style.top=target.y+'%';
  }

  function move(dx,dy,dt){
    const point=stadiumFloor(state.rp), before={...point};
    const speed=elapsed===null?10:13;
    let distance=speed*dt;
    if(dx||dy){
      clearRoute();
      dy=-dy;
    }else if(route.length){
      dx=route[0].x-point.x;
      dy=route[0].y-point.y;
      distance=Math.min(distance,Math.hypot(dx,dy));
    }
    const length=Math.hypot(dx,dy);
    if(length){
      state.p.dir=direction(dx,-dy);
      if(route.length){
        const steps=Math.max(1,Math.ceil(distance/.09));
        const fraction=distance/length/steps;
        for(let i=0;i<steps;i++){
          const nextX=point.x+dx*fraction,nextY=point.y+dy*fraction;
          if(stadiumFloorBlocked(nextX,nextY))break;
          Object.assign(point,{x:nextX,y:nextY});
        }
      }else moveAlong(point,dx/length,dy/length,distance,stadiumFloorBlocked);
      state.rp=stadiumProject(point);
    }
    const traveled=Math.hypot(point.x-before.x,point.y-before.y);
    if(route.length&&Math.hypot(route[0].x-point.x,route[0].y-point.y)<.12){
      route.shift();
      if(!route.length)clearRoute();
    }else if(route.length&&distance>.02&&traveled<.001){
      clearRoute();
      toast('前面被挡住了，换一段路走。');
    }
    if(elapsed!==null){
      elapsed+=dt;
      if(point.y<35||point.y>44||point.x<stadiumStart.x-5){
        elapsed=null;
        clock.hidden=true;
        toast('已离开直道，计时中止。回起点可以再跑。');
      }else if(point.x>=stadiumFinish.x){
        const result=elapsed;
        best=best===null?result:Math.min(result,best);
        elapsed=null;
        clock.hidden=true;
        toast(`到终点了 · ${result.toFixed(1)} 秒 · 最快 ${best.toFixed(1)} 秒`);
      }else clock.textContent=`直道计时  ${elapsed.toFixed(1)} 秒`;
    }
    return traveled;
  }

  function follow(width,height,dt){
    const w=room.clientWidth,h=room.clientHeight;
    const x=Math.max(width-w,Math.min(0,width*.5-state.rp.x*w/100));
    const y=Math.max(height-h,Math.min(0,height*.53-state.rp.y*h/100));
    camera??={x,y};
    const blend=1-Math.exp(-10*dt);
    camera.x=Math.max(width-w,Math.min(0,camera.x+(x-camera.x)*blend));
    camera.y=Math.max(height-h,Math.min(0,camera.y+(y-camera.y)*blend));
    room.style.transform=`translate(${camera.x.toFixed(2)}px,${camera.y.toFixed(2)}px)`;
  }

  return {reset,markers,click,move,follow,clearRoute,showView};
}
