import {detailedBuilding} from './baseline-building-art.mjs';
import {bridgeArt,stadiumArt,canopyArt,squareArt,gardenArt} from './confirmed-scenery-art.mjs';
import {stadiumStand,insideRect} from '../dist/confirmed-map.js';
import fs from 'node:fs';
import {buildings,lakes,roads,campusBoundary,buildingFootprint,inPolygon,blocked} from '../dist/world-data.js';
import {roadWidth,plazas,surfaceContains,distanceToSegment} from '../dist/map-surfaces.js';
const out=new URL('../dist/assets/',import.meta.url),pts=p=>p.map(v=>v.join(',')).join(' ');
const polygon=(p,fill,stroke='#365c70',sw=.65)=>`<polygon points="${pts(p)}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/>`;
const rect=(x,y,w,h,fill,stroke='none',sw=.5)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
const defs=`<defs><pattern id="tiles" width="2" height="3" patternUnits="userSpaceOnUse"><rect width="2" height="3" fill="#4d9caf"/><path d="M0 0V3M0 2.8H2" stroke="#acd8e3" stroke-width=".25"/></pattern><pattern id="grass" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="8" height="8" fill="#acd7db"/><path d="M2 2h1m3 3h1" stroke="#81b9c4" stroke-width=".3"/></pattern><pattern id="paving" width="8" height="6" patternUnits="userSpaceOnUse"><rect width="8" height="6" fill="#dfF0f5"/><path d="M0 0H8M0 3H8M0 0V3M4 3V6" stroke="#b6d4dc" stroke-width=".22"/></pattern><pattern id="water" width="14" height="10" patternUnits="userSpaceOnUse"><rect width="14" height="10" fill="#57b7c5"/><path d="M1 3h5m3 4h4" stroke="#a5dce2" stroke-width=".3"/></pattern><pattern id="roof" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="4" fill="#f0f8fa"/><path d="M0 0h4" stroke="#d5e8ed" stroke-width=".17"/></pattern></defs>`;
const svg=(body,box='0 0 1080 1476',w=4320,h=5904)=>`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${box}">${defs}${body}</svg>`;
// Render the WHOLE network once per stroke pass: no crossing curb seams.
const pavement=`<g fill="none" stroke-linejoin="round" stroke-linecap="round">${[[2,'#82b3c3'],[.8,'#f2f9fc'],[0,'url(#paving)']].map(([extra,color])=>roads.map((r,i)=>`<polyline points="${pts(r)}" stroke="${color}" stroke-width="${roadWidth(i)+extra}"/>`).join('')).join('')}</g>`;
let ground=rect(0,0,1080,1476,'#aad5dd')+polygon(campusBoundary,'#c6e3e8','#688fa5',.85);
ground+=pavement;
for(const p of plazas)ground+=rect(p.x,p.y,p.w,p.h,'url(#paving)','#a5cad5',.55);
ground+=squareArt()+canopyArt();
for(const l of lakes)ground+=polygon(l.points,'url(#water)','#d8f0f0',3)+polygon(l.points,'none','#558797',.7);
ground+=bridgeArt();
function court(x,y,w,h){return rect(x,y,w,h,'#75bdc9','#d6eef2',1)+`<g fill="none" stroke="#dff4f5" stroke-width=".5"><rect x="${x+3}" y="${y+3}" width="${w-6}" height="${h-6}"/><path d="M${x+3} ${y+h/2}h${w-6}"/><circle cx="${x+w/2}" cy="${y+h/2}" r="${w*.16}"/></g>`}
for(const p of [[82,473,65,55],[181,234,14,75],[398,106, seventy(),40],[570,113, fifty(),35],[816,870,74,62],[675,1170, forty(),65],[332,820,61,32]])ground+=court(...p);
function seventy(){return 70}function fifty(){return 50}function forty(){return 40}
ground+=rect(329,614,76,102,'#e1f0f3','#7daaba',1)+rect(335,620,64,88,'#60b7ca','#487b91',.6);
for(let x=340;x<398;x+=10)ground+=`<path d="M${x} 623v82" stroke="#c5eff3" stroke-width=".45"/>`;
ground+=`<rect x="781" y="1028" width="132" height="272" rx="65" fill="#72c1c9" stroke="#d9f0f3" stroke-width="1"/>`;
for(let i=0;i<6;i++)ground+=`<rect x="${784+i*3}" y="${1031+i*3}" width="${126-i*6}" height="${266-i*6}" rx="${62-i*3}" fill="none" stroke="#d0f0f2" stroke-width=".5"/>`;
ground+=rect(809,1080,76,165,'#91cbd0','#ddf4f3',.7)+`<path d="M809 1162h76M829 1080v22h36v-22M829 1245v-22h36v22" fill="none" stroke="#e0f6f4" stroke-width=".6"/><circle cx="847" cy="1162" r="18" fill="none" stroke="#e0f6f4" stroke-width=".6"/>`;
ground+=stadiumArt()+gardenArt();
for(const [x,y]of [[452,594],[836,1340]])ground+=`<ellipse cx="${x+1}" cy="${y+1}" rx="7" ry="3" fill="#67a3b3" opacity=".3"/><ellipse cx="${x}" cy="${y}" rx="6" ry="3" fill="#e2f3f6" stroke="#527d96" stroke-width=".5"/><path d="M${x-4} ${y}v-7M${x+4} ${y}v-7" stroke="#3e718d" stroke-width=".7"/><path d="M${x-7} ${y-6}Q${x-2} ${y-10} ${x} ${y-14}Q${x+2} ${y-10} ${x+7} ${y-6}L${x} ${y-4}Z" fill="#5fa5ba" stroke="#375e77" stroke-width=".65"/><path d="M${x} ${y-13}v9" stroke="#d1ecf1" stroke-width=".45"/>`;
// Contact details belong outside the pavement. No opaque scatter across roads.
for(const r of roads.slice(0,13))for(let i=1;i<r.length;i++){
 const a=r[i-1],b=r[i],len=Math.hypot(b[0]-a[0],b[1]-a[1]);
 for(let d=15;d<len;d+=24){const x=a[0]+(b[0]-a[0])*d/len+10,y=a[1]+(b[1]-a[1])*d/len;
 if(insideRect(x,y,{x:stadiumStand.x-2,y:stadiumStand.y-10,w:stadiumStand.w+4,h:stadiumStand.h+12}))continue;
 if(surfaceContains(x,y,roads)||!inPolygon(x,y,campusBoundary)||buildings.some(v=>x>v[2]-5&&x<v[2]+v[4]+5&&y>v[3]-5&&y<v[3]+v[5]+5)||lakes.some(l=>inPolygon(x,y,l.points)))continue;
 ground+=`<ellipse cx="${x+1}" cy="${y+1}" rx="3" ry="1" fill="#69a2b1" opacity=".3"/><path d="M${x} ${y}v-5h2" fill="none" stroke="#557e95" stroke-width=".4"/>`+rect(x+1,y-6,2,1,'#eff9e9','#6e9baa',.3);
 }
}
const all=[];
for(const b of buildings){const art=detailedBuilding(b),pad=16;fs.writeFileSync(new URL(`layers/${b[0]}.svg`,out),svg(art,`${b[2]-8} ${b[3]-8} ${b[4]+16} ${b[5]+16}`,(b[4]+16)*8,(b[5]+16)*8));all.push({y:b[3]+b[5],art})}
// Seeded, bounded planting; every tree stays clear of the complete road surface.
let seed=917;const rand=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296),trees=[];
// Retain the original planting exclusions for the garden so the seeded campus trees stay in place.
const treeRoads=[...roads,[[367,1140],[367,1115],[342,1097]]];
const treeClearings=[...plazas,{x:341,y:1114,w:46,h:72}];
for(let i=0;i<3400;i++){const x=50+rand()*975,y=60+rand()*1345;
 if(insideRect(x,y,{x:stadiumStand.x-8,y:stadiumStand.y-12,w:stadiumStand.w+16,h:stadiumStand.h+24})||(x>=942&&y>=980&&y<=1320))continue;
 if(!inPolygon(x,y,campusBoundary)||treeRoads.some(r=>r.some((p,j)=>j&&distanceToSegment(x,y,r[j-1],p)<17))||treeClearings.some(p=>x>p.x-9&&x<p.x+p.w+9&&y>p.y-9&&y<p.y+p.h+9)||buildings.some(b=>x>b[2]-12&&x<b[2]+b[4]+12&&y>b[3]-17&&y<b[3]+b[5]+14)||lakes.some(l=>inPolygon(x,y,l.points))||(x>315&&x<415&&y>600&&y<720)||trees.some(t=>Math.hypot(t[0]-x,t[1]-y)<16))continue;
 trees.push([Math.round(x*100)/100,Math.round(y*100)/100,13+rand()*5]);
}
// Bake shadows into the shared terrain below the depth-sorted trees and buildings.
const treeShadowArt=`<defs>
  <clipPath id="tree-shadow-campus"><polygon points="${pts(campusBoundary)}"/></clipPath>
  <linearGradient id="tree-shadow-tone" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="1.03" y2=".43">
    <stop stop-color="#365c70" stop-opacity=".36"/>
    <stop offset="1" stop-color="#365c70" stop-opacity=".17"/>
  </linearGradient>
  <g id="tree-cast-shadow">
    <path d="M-.08 -.025C.06 -.04 .19 .021 .32 .086C.36 .018 .44 .008 .52 .031C.61 -.036 .74 -.012 .81 .048C.94 .037 1.04 .107 1.008 .181C1.075 .243 .995 .321 .92 .328C.89 .415 .74 .442 .66 .397C.56 .444 .45 .383 .435 .328C.35 .338 .26 .271 .28 .195L-.075 .075Z"
      fill="url(#tree-shadow-tone)" stroke="#365c70" stroke-opacity=".065" stroke-width=".075" stroke-linejoin="round"/>
    <ellipse cx=".024" cy=".038" rx=".128" ry=".067" fill="#365c70" fill-opacity=".17"/>
  </g>
</defs>
<g id="campus-tree-shadows" clip-path="url(#tree-shadow-campus)">
  ${trees.map(([x,y,size])=>`<use href="#tree-cast-shadow" transform="translate(${x} ${y}) scale(${size})"/>`).join('')}
</g>`;
ground+=treeShadowArt;
fs.writeFileSync(new URL('layers/ground.svg',out),svg(ground));
let tree=fs.readFileSync(new URL('tree.svg',out),'utf8').replace(/<path\b[^>]*fill="#000000"[^>]*\/>/g,'');
// Preserve fine traced edges while shifting the vector fills to the blue-green range.
tree=tree.replace(/#[0-9a-f]{6}/gi,c=>{const r=parseInt(c.slice(1,3),16),g=parseInt(c.slice(3,5),16),b=parseInt(c.slice(5,7),16),v=(r+g+b)/3;return v<70?'#3d718a':v<110?'#5598b0':v<150?'#74b6c7':v<190?'#a0d0da':'#cce8eb'});
fs.writeFileSync(new URL('layers/tree-v1.svg',out),tree);
fs.writeFileSync(new URL('../trees-data.js',out),'// Generated by scripts/build-baseline.mjs\nexport const trees='+JSON.stringify(trees)+';\n');
const treeTag=tree.match(/<svg[^>]*>/)[0],tw=+(treeTag.match(/width="([\d.]+)/)||[])[1],th=+(treeTag.match(/height="([\d.]+)/)||[])[1];
const body=tree.slice(tree.indexOf('>',tree.indexOf('<svg'))+1,tree.lastIndexOf('</svg>'));
ground+='<defs><symbol id="map-tree" viewBox="0 0 '+tw+' '+th+'">'+body+'</symbol></defs>';
for(const t of trees)all.push({y:t[1],art:`<use href="#map-tree" x="${t[0]-t[2]/2}" y="${t[1]-t[2]*1.2}" width="${t[2]}" height="${t[2]*1.3}"/>`});

all.sort((a,b)=>a.y-b.y);fs.writeFileSync(new URL('world.svg',out),svg(ground+all.map(a=>a.art).join('')));
console.log(`Baseline built: ${buildings.length} buildings, ${roads.filter(r=>r.length>1).length} road/approach polylines, ${trees.length} trees.`);
