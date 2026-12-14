// One source of truth for the drawn pavement and legal player-foot positions.
import {bridgeDecks,garden,laundry,inPolygon,insideRect} from './confirmed-map.js';
export const ROAD_WIDTH=15;
export const roadWidth=index=>index<2?16:index<20?12:8;
export const plazas=[
 {id:'zhesheng',x:397,y:373,w:86,h:67},
 {id:'qingling',x:447,y:749,w:73,h:65},
 {id:'court',x:82,y:473,w:65,h:55},
 {id:'stadium',x:781,y:1028,w:132,h:272},
];
export function distanceToSegment(x,y,a,b){const dx=b[0]-a[0],dy=b[1]-a[1],d=dx*dx+dy*dy,t=d?Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/d)):0;return Math.hypot(x-a[0]-dx*t,y-a[1]-dy*t)}
const onPath=(x,y,path,width)=>path.some((p,i)=>i&&distanceToSegment(x,y,path[i-1],p)<=width/2);
const onGardenDeck=(x,y)=>insideRect(x,y,garden.terrace)||onPath(x,y,garden.bridge,garden.bridgeWidth);
export const gardenWaterBlocked=(x,y)=>insideRect(x,y,garden.bounds)&&inPolygon(x,y,garden.pond)&&!onGardenDeck(x,y);
export function surfaceContains(x,y,roads){
 return (insideRect(x,y,garden.bounds)&&(inPolygon(x,y,garden.courtyard)||onGardenDeck(x,y)||garden.paths.some(path=>onPath(x,y,path,garden.pathWidth))))
  ||[...plazas,...bridgeDecks,laundry.passage].some(p=>insideRect(x,y,p))
  ||roads.some((road,index)=>onPath(x,y,road,roadWidth(index)));
}
