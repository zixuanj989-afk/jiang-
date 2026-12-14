import {bridgeDecks,bridgeRails,stadiumStand,campusWall,diningCanopy,garden} from '../dist/confirmed-map.js';
const rect=(x,y,w,h,fill,stroke='none',sw=.4)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
export function bridgeArt(){
 let s='<g id="zhuangyuan-cross-bridge">';
 for(const r of bridgeDecks){s+=rect(r.x,r.y,r.w,r.h,'#90b9bf','#497c91',.6);
  if(r.h>r.w)for(let y=r.y+1;y<r.y+r.h;y+=1.8)s+=`<path d="M${r.x} ${y}h${r.w}" stroke="#5f939f" stroke-width=".25"/>`;
  else for(let x=r.x+1;x<r.x+r.w;x+=1.8)s+=`<path d="M${x} ${r.y}v${r.h}" stroke="#5f939f" stroke-width=".25"/>`;
 }
 s+=rect(501,1024,12,12,'#aac9cc','#578b98',.4);
 for(const [a,b]of bridgeRails){s+=`<path d="M${a[0]} ${a[1]-1.8}L${b[0]} ${b[1]-1.8}M${a[0]} ${a[1]-.8}L${b[0]} ${b[1]-.8}" stroke="#3f7187" stroke-width=".45"/>`;const n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/3);for(let i=0;i<=n;i++){const x=a[0]+(b[0]-a[0])*i/n,y=a[1]+(b[1]-a[1])*i/n;s+=`<path d="M${x} ${y}v-2.5" stroke="#497e92" stroke-width=".4"/>`}}
 return s+'</g>';
}
export function stadiumArt(){
 const {x,y,w,h}=stadiumStand;let s='<g id="stadium-covered-stand">';
 s+=rect(x+2,y+2,w,h,'#5f94a755');
 // Tiered bleachers, access aisles and structural bays from user photos 9–12.
 for(let i=0;i<8;i++)s+=rect(x+i*2.5,y,w-i*2.5,h,i%2?'#74b1c9':'#8fc6d8','#528aab',.35);
 for(let yy=y+17;yy<y+h;yy+=28){s+=rect(x+2,yy,w-2,3.5,'#deedf0','#75a4b8',.4);for(let i=0;i<8;i++)s+=`<path d="M${x+i*3} ${yy}v3.5" stroke="#8daebd" stroke-width=".3"/>`}
 for(let yy=y;yy<=y+h;yy+=h/5){s+=rect(x,yy-1,2.5,2,'#3e738f');s+=`<path d="M${x+1} ${yy}v-8l${w-4} 5" fill="none" stroke="#507f9b" stroke-width=".8"/>`}
 s+=`<path d="M${x-1} ${y-8}H${x+w-3}V${y+h-8}H${x-1}Z" fill="#a8d1db" fill-opacity=".85" stroke="#416d85" stroke-width=".7"/>`;
 for(let yy=y-6;yy<y+h-8;yy+=2)s+=`<path d="M${x} ${yy}h${w-4}" stroke="#6d9db4" stroke-width=".24"/>`;
 s+='</g><g id="campus-east-wall">';
 for(let i=1;i<campusWall.length;i++){const a=campusWall[i-1],b=campusWall[i];s+=`<path d="M${a[0]} ${a[1]}L${b[0]} ${b[1]}" stroke="#5b90a3" stroke-width="2.5"/><path d="M${a[0]-1} ${a[1]}L${b[0]-1} ${b[1]}" stroke="#e1f0f1" stroke-width=".8"/>`}
 return s+'</g>';
}
export function canopyArt(){const {x,y,w,h}=diningCanopy;let s=rect(x,y,w,h,'#c0dfe7','#628ea6',.5);for(let xx=x+2;xx<x+w;xx+=4)s+=`<path d="M${xx} ${y}v${h}" stroke="#86b2c3" stroke-width=".3"/>`;return '<g id="dining-canopy">'+s+'</g>'}
export function squareArt(){
 let s='<g id="zhesheng-square">';
 for(let i=0;i<5;i++)s+=`<path d="M${397+i*2} ${434-i*2}V${387+i*2}L${412+i*2} ${373+i*2}H${480-i*2}" fill="none" stroke="#88afc1" stroke-width=".45"/>`;
 for(let i=0;i<9;i++){const a=Math.PI+i*Math.PI/16;s+=`<path d="M474 429L${474+20*Math.cos(a)} ${429+20*Math.sin(a)}" stroke="#abc7d0" stroke-width=".5"/>`}
 return s+'</g>';
}

// Shared by the playable terrain tiles and the two campus maps.
export function gardenArt(){
 const points=vertices=>vertices.map(point=>point.join(',')).join(' ');
 const {x,y,w,h}=garden.terrace;
 return `<g id="shuxiangyuan" stroke-linecap="round" stroke-linejoin="round">
 <path d="M328 1114Q334 1105 347 1104L400 1103Q414 1107 417 1120L415 1163Q411 1180 404 1196L370 1198Q350 1192 330 1172L319 1142Q318 1126 328 1114Z"
       fill="#a2cbd0" stroke="#72a6b1" stroke-width="1.1"/>
 <g fill="none" stroke="url(#paving)" stroke-width="${garden.pathWidth}">
  ${garden.paths.map(path=>`<polyline points="${points(path)}"/>`).join('')}
 </g>
 <polygon points="${points(garden.courtyard)}" fill="url(#paving)" stroke="#91b8c4" stroke-width=".9"/>
 <polygon points="${points(garden.pond)}" fill="url(#water)" stroke="#d0edf0" stroke-width="2.3"/>
 <polygon points="${points(garden.pond)}" fill="none" stroke="#548d9f" stroke-width=".9"/>
 <path d="M355 1125h7m10-7h12m-16 12h22m-12 6h11" fill="none" stroke="#aee1e6" stroke-width="1"/>
 <polyline points="${points(garden.bridge)}" fill="none" stroke="#648c9a" stroke-width="${garden.bridgeWidth+1}"/>
 <polyline points="${points(garden.bridge)}" fill="none" stroke="#e4f2f4" stroke-width="${garden.bridgeWidth}"/>
 <path d="M335 1129Q343 1125 348 1121Q354 1117 359 1118L371 1109M340 1126l-1-2m7-2-1-2m7-1-1-2m7 2-1-2m7-2-1-2"
       fill="none" stroke="#86a8ae" stroke-width="1.1"/>
 ${rect(x,y,w,h,'#d1e9ed','#527d93',1)}
 <path d="M386 1125v4m7-4v4m9-4v4m7-4v4" stroke="#305a72" stroke-width="1.4"/>
 <path d="M380 1118Q387 1114 390 1107H404Q409 1116 415 1118L411 1122H384Z"
       fill="#4e869b" stroke="#315d75" stroke-width="1"/>
 <path d="M380 1118q14 3 35 0M390 1107h14m-12 2-4 8m9-8-2 8m5-8 3 8" fill="none" stroke="#9bc3cc" stroke-width=".8"/>
 <path d="M341 1159v7m11-7v7m27 14v6m14-6v6" stroke="#456c82" stroke-width="1.1"/>
 <path d="M337 1159Q343 1156 346 1151Q351 1156 356 1159L353 1162H340ZM375 1180Q382 1177 386 1171Q390 1177 397 1180L393 1183H379Z"
       fill="#578ea0" stroke="#396c82" stroke-width=".9"/>
 <path d="M388 1197V1188H401V1197M389 1189Q394 1182 400 1189" fill="none" stroke="#597f91" stroke-width="1.5"/>
 </g>`;
}
