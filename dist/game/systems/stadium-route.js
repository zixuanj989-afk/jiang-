import {stadiumFloorBlocked} from '../data/stadium-layout.js';

const offsets=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];

export function createFloorRoute({blocked,minX,minY,width,height,cell=1}) {
  const key=(x,y)=>(y-minY)*width+x-minX;
  const point=index=>({x:index%width+minX,y:Math.floor(index/width)+minY});
  const world=({x,y})=>({x:x*cell,y:y*cell});

  function clearLine(from, to) {
    const dx=to.x-from.x, dy=to.y-from.y;
    const steps=Math.max(1,Math.ceil(Math.hypot(dx,dy)/.09));
    for(let i=1;i<=steps;i++){
      const x=from.x+dx*i/steps, y=from.y+dy*i/steps;
      if(blocked(x,y))return false;
      if(i<steps&&(
        blocked(x-.07,y)||blocked(x+.07,y)||blocked(x,y-.07)||blocked(x,y+.07)
      ))return false;
    }
    return true;
  }

  function gridPoint(position) {
    const x=Math.round(position.x/cell), y=Math.round(position.y/cell);
    for(const [dx,dy] of [[0,0],...offsets]){
      const candidate={x:x+dx,y:y+dy};
      const floor=world(candidate);
      if(!blocked(floor.x,floor.y)&&clearLine(position,floor))return candidate;
    }
    return null;
  }

  return function route(from,to) {
    if(blocked(to.x,to.y))return [];
    if(clearLine(from,to))return [to];
    const start=gridPoint(from), end=gridPoint(to);
    if(!start||!end)return [];
    const first=key(start.x,start.y), last=key(end.x,end.y);
    const parent=new Int32Array(width*height).fill(-1), queue=[first];
    parent[first]=first;
    for(let i=0;i<queue.length&&parent[last]===-1;i++){
      const current=queue[i], {x,y}=point(current);
      for(const [dx,dy] of offsets){
        const nx=x+dx,ny=y+dy,index=key(nx,ny);
        if(nx<minX||nx>=minX+width||ny<minY||ny>=minY+height||parent[index]!==-1)continue;
        if(blocked(nx*cell,ny*cell))continue;
        if(dx&&dy&&(blocked(nx*cell,y*cell)||blocked(x*cell,ny*cell)))continue;
        if(!clearLine(world({x,y}),world({x:nx,y:ny})))continue;
        parent[index]=current;
        queue.push(index);
      }
    }
    if(parent[last]===-1)return [];
    const path=[to];
    for(let i=last;i!==first;i=parent[i])path.push(world(point(i)));
    path.push(world(start));
    path.reverse();
    const turns=[];
    let origin=from;
    for(let i=0;i<path.length;i++){
      if(i+1<path.length&&clearLine(origin,path[i+1]))continue;
      origin=path[i];
      turns.push(origin);
    }
    return turns;
  };
}

export const stadiumRoute=createFloorRoute({blocked:stadiumFloorBlocked,minX:-93,minY:-44,width:190,height:112});
