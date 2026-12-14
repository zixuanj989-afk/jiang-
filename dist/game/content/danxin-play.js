import {
  danxinFloor, danxinFloorBlocked, danxinProject,
} from '../data/danxin-layout.js';
import {moveAlong} from '../systems/collision.js';

const views = {
  front: ['亭前正面', '「丹心亭」的金字从右向左读。进亭的石阶就在匾额下方。'],
  roof: ['双层飞檐', '青灰瓦沿着两重檐口铺开，翘角从一片片滴水瓦上方挑出去。'],
  ceiling: ['亭内仰看', '八角天井上方的放射梁汇在顶心，吊灯垂在正中。'],
};

function clearLine(a,b) {
  const steps = Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/.065));
  for(let i=1;i<=steps;i++) {
    if(danxinFloorBlocked(a.x+(b.x-a.x)*i/steps,a.y+(b.y-a.y)*i/steps))return false;
  }
  return true;
}

export function danxinRoute(from,to) {
  if (danxinFloorBlocked(to.x,to.y)) return [];
  if (clearLine(from,to)) return [to];
  // Keep detours in the clear centre and use the stair throat to connect the landing.
  const centre={x:0,y:0}, throat={x:0,y:-3.06};
  for(const route of [[centre,to],[throat,to],[throat,centre,to],[centre,throat,to]]) {
    if(route.every((point,i)=>clearLine(i?route[i-1]:from,point)))return route;
  }
  return [];
}

export function createDanxinPlay({state,toast,say,source,room,destination,direction}) {
  let route=[];
  function reset(){
    route=[];
    destination.hidden=true;
  }
  function showView(key='front'){
    reset();
    const [title,text]=views[key];
    say(title,text,[
      ...Object.entries(views).filter(([view])=>view!==key).map(([view,[label]])=>[label,()=>showView(view)]),
      ['回到亭里',()=>{}],
    ],source,`assets/optimized/danxin-${key}.webp`);
  }
  function markers(exit) {
    return [
      {...danxinProject({x:0,y:-4.86}),label:'返回校园',fn:exit},
      {...danxinProject({x:0,y:-3.59}),label:'读丹心亭匾额',fn:()=>showView('front')},
      {...danxinProject({x:0,y:.22}),label:'抬头看吊灯',fn:()=>showView('ceiling')},
      {...danxinProject({x:2.20,y:0}),label:'在石凳边歇脚',fn:()=>{
        reset();
        say('在石凳边歇脚','石凳摸起来有一点凉。坐一会儿，等远处的脚步声散去。',[
          ['抬头看看',()=>showView('ceiling')],['继续走走',()=>{}],
        ],source);
      }},
    ];
  }
  function click(clientX,clientY){
    const rect=room.getBoundingClientRect();
    goTo({x:(clientX-rect.left)*100/rect.width,y:(clientY-rect.top)*100/rect.height});
  }
  function goTo(screen){
    const target=danxinFloor(screen);
    route=danxinRoute(danxinFloor(state.rp),target);
    destination.hidden=!route.length;
    if(!route.length){toast('点一下石阶或亭内空地。');return}
    destination.style.left=screen.x+'%';
    destination.style.top=screen.y+'%';
  }
  function move(dx,dy,dt){
    const point=danxinFloor(state.rp);
    const before={...point};
    let distance=1.95*dt;
    if(dx||dy){
      reset();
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
        const next={x:point.x+dx/length*distance,y:point.y+dy/length*distance};
        if(clearLine(point,next))Object.assign(point,next);
        else reset();
      }else moveAlong(point,dx/length,dy/length,distance,danxinFloorBlocked);
      state.rp=danxinProject(point);
    }
    if(route.length&&Math.hypot(route[0].x-point.x,route[0].y-point.y)<.015){
      route.shift();
      if(!route.length)reset();
    }
    return Math.hypot(point.x-before.x,point.y-before.y);
  }
  return {reset,showView,markers,click,goTo,move};
}
