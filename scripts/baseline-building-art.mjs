// Existing project facade vocabulary, recolored against the supplied clean map.
import {entryOverrides,laundry} from '../dist/confirmed-map.js';
const rect=(x,y,w,h,fill,stroke='#405563',sw=.32)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
const path=(d,fill,stroke='#405563',sw=.5)=>`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
let seed=917;const rnd=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
function legacyBuilding(b){let[id,name,x,y,w,h,floors,style]=b;
 if(style==='round'){return `<g transform="translate(${x} ${y})">`+path(`M2 ${h*.34}Q${w/2} -8 ${w-2} ${h*.34}V${h-7}Q${w/2} ${h+8} 2 ${h-7}Z`,'#9fadb0','#293f50',1)+Array.from({length:3},(_,j)=>`<path d="M2 ${h*.42+j*10}Q${w/2} ${h*.62+j*10} ${w-2} ${h*.42+j*10}" fill="none" stroke="#354d60" stroke-width="6"/><path d="M1 ${h*.46+j*10}Q${w/2} ${h*.66+j*10} ${w-1} ${h*.46+j*10}" fill="none" stroke="#c3ccc5" stroke-width="2"/>`).join('')+path(`M2 ${h*.34}Q${w/2} -8 ${w-2} ${h*.34}Q${w/2} ${h*.65} 2 ${h*.34}Z`,'#bac6be','#2e4756',.7)+`<ellipse cx="${w/2}" cy="${h*.23}" rx="${w*.19}" ry="${h*.19}" fill="#65838c" stroke="#344f61" stroke-width=".8"/>`+rect(w/2-3,h-9,6,9,'#324d5b')+'</g>';}
 if((id==='class1'||id==='class2'||id==='staffEast')&&!b[8]){
  const traditional=style==='traditional',bw=w*.38,bh=h*.42;
  let compound=rect(x+3,y+3,w-6,h-6,'url(#paving)','#566e76',1);
  const parts=[[0,0,bw,bh],[w-bw,0,bw,bh],[0,h-bh,bw,bh],[w-bw,h-bh,bw,bh]];
  compound+=rect(x+w*.38,y+h*.35,w*.24,h*.3,'url(#grass)','#657f7a',.6);
  for(const [xx,yy,ww,hh]of parts)compound+=legacyBuilding([id,name,x+xx,y+yy,ww,hh,3,traditional?'traditional':'modern',true]);
  compound+=rect(x+w*.45,y+h*.46,w*.1,h*.06,'#91a79c','#465e66',.6);
  return compound;
 }
 let dep=Math.min(19,h*.36),roofh=h-dep,cols=Math.floor(w/5);let s=`<g transform="translate(${x} ${y})">`;
 s+=path(`M3 3H${w+5}V${h+4}H3Z`,'#344e59','none',0);s+=rect(0,roofh,w,dep,'#94a8a9');
 for(let j=0;j<Math.min(floors,4);j++){let yy=roofh+1+j*(dep-2)/Math.min(floors,4);s+=path(`M0 ${yy+2.7}H${w}`,'none','#586e77',.4);for(let i=0;i<cols;i++)s+=rect(1.5+i*(w-3)/cols,yy,2.6,2.1,'#416377','#354c5b',.25)+path(`M${2.8+i*(w-3)/cols} ${yy}v2.1`,'none','#a2b8b7',.17);}
 s+=rect(0,0,w,roofh,style==='traditional'?'url(#tiles)':'url(#roof)','#354e5b',.85);
 if(style==='traditional'){s+=path(`M-2 ${roofh}L${w*.5} ${roofh*.15}L${w+2} ${roofh}M0 1H${w}`,'none','#a8bab5',.75);s+=path(`M${w/2} 1V${roofh*.15}`,'none','#203c4b',1);}
 else {s+=rect(1.4,1.4,w-2.8,roofh-2.8,'none','#8fa2a3',.65)+rect(3,3,w-6,roofh-6,'none','#526c76',.5);let rx=w*.23,ry=roofh*.25;s+=rect(rx,ry,w*.18,roofh*.29,'#81969b','#344f5c',.7)+rect(rx+1.7,ry+1.7,w*.18-3.4,roofh*.29-3.4,'#acc0bd','#58767b',.4);for(let i=0;i<8;i++)s+=path(`M${w-8} ${5+i*1.25}h5`,'none','#6c8189',.4);}
 // Broken ink strokes, parapets, drains and facade fixtures echo the original scene detail.
 if(style!=='traditional'){
  for(let i=0;i<w*roofh*.4;i++){let xx=4+rnd()*(w-8),yy=4+rnd()*(roofh-8);if(xx>w*.21&&xx<w*.45&&yy>roofh*.2&&yy<roofh*.57)continue;s+=path(`M${xx.toFixed(2)} ${yy.toFixed(2)}h${(.15+rnd()*.85).toFixed(2)}`,'none',i%4===0?'#344c5b':'#889b9f',.18+rnd()*.14);}
  s+=path(`M.4 .6H${w-.4}V${roofh}H.4Z`,'none','#263d4c',.9)+path(`M1.9 2H${w-2}V${roofh-1.5}H1.9Z`,'none','#d9ddd2',.8);
  for(let i=0;i<Math.max(1,Math.floor(w/28));i++){let xx=4+i*25;s+=rect(xx,roofh+dep*.5,2.2,1.5,'#bec8c5','#465f6a',.3)+path(`M${xx+.6} ${roofh+dep*.5+.3}v.8m.6-.8v.8`,'none','#586c75',.2);}
 }
 if(style==='dorm')for(let j=0;j<3;j++){let yy=roofh+3+j*(dep-3)/3;s+=path(`M1 ${yy}H${w-1}M1 ${yy+.6}H${w-1}`,'none','#d0d7cb',.25);for(let i=2;i<w;i+=3)s+=path(`M${i} ${yy-.6}v1.4`,'none','#324c5d',.22);}
 for(let i=0;i<w/15;i++)s+=path(`M${2+i*15} ${roofh+.5}V${h-1}`,'none','#c5cfc9',.5);
 if(!entryOverrides[id]){s+=rect(w/2-3,h-5,6,5,'#334b57','#273f4c',.5)+path(`M${w/2} ${h-5}v5`,'none','#a2b3b5',.25);for(let i=0;i<3;i++)s+=rect(w/2-5-i*.4,h+i*.7,10+i*.8,.8,'#bbc4bf','#6a8388',.2);}s+='</g>';return s;}

function artsHallArt(x,y,w,h){
 const roof='M5 3C9 -1 15 0 19 5C26 13 31 28 30 36C29 43 24 46 19 44C11 42 5 33 2 24C-1 16 0 7 5 3Z';
 return `<g id="arts-hall" transform="translate(${x} ${y}) scale(${w/42} ${h/58})" stroke-linejoin="round">
 <path d="M0 24L19 14 39 25 43 51 38 57 21 58 5 49-2 37Z" fill="#d7edf2" stroke="#42778f" stroke-width=".65"/>
 <path d="M23 31L33 36 42 31V48L34 55 23 49Z" fill="#a4cfdc" stroke="#31576b" stroke-width=".65"/>
 <path d="M33 36L42 31V48L34 55Z" fill="#4f92ab"/>
 <path d="M20 27L30 20 41 25 42 31 33 37 22 31Z" fill="#e7f5fa" stroke="#355e74" stroke-width=".75"/>
 <path d="M24 27L30 23 39 27 33 32Z" fill="#a4cfdc" stroke="#d7edf2" stroke-width=".55"/>
 <path d="M31 40v9m3-7v9m3-12v8m3-10v7" stroke="#3a7896" stroke-width="1.2"/>
 <path d="M1 14C0 27 5 43 13 50C19 55 27 55 30 49L30 33C26 44 20 43 13 37C7 31 3 23 1 14Z"
       fill="#a4cfdc" stroke="#31576b" stroke-width=".75"/>
 <path d="M2 27C5 39 13 49 22 50Q28 51 30 46M2 30C6 42 14 52 22 53Q28 54 30 49"
       fill="none" stroke="#4f92ab" stroke-width=".55"/>
 <path d="M4 28v8m4-1v9m5-4v9m5-6v9m5-8v8m4-9v7" stroke="#3a7896" stroke-width="1.35"/>
 <path d="M3 28h2m2 7h2m3 5h2m3 3h2m3 1h2m2-1h2" stroke="#e7f5fa" stroke-width=".55"/>
 <path d="${roof}" fill="#e7f5fa" stroke="#355e74" stroke-width="1.1"/>
 <path d="M6 4C11 0 16 3 20 9C25 16 30 30 28 37C26 43 21 44 16 41C8 37 4 28 2 20C1 13 2 7 6 4Z"
       fill="none" stroke="#d7edf2" stroke-width="1"/>
 <path d="M4 26Q8 40 18 44Q26 49 30 40M4 28Q8 42 18 46Q26 51 30 42"
       fill="none" stroke="#d7edf2" stroke-width=".85"/>
 <path d="M1 33L12 38 15 48 4 45Z" fill="#d7edf2" stroke="#42778f" stroke-width=".65"/>
 <path d="M3 37L13 42M4 41l10 5M7 37l2 9" stroke="#a4cfdc" stroke-width=".45"/>
 <path d="M21 51L30 47 37 48 28 53Z" fill="#d7edf2" stroke="#42778f" stroke-width=".6"/>
 <path d="M26 52v4m7-6v4" stroke="#e7f5fa" stroke-width="1.1"/>
 </g>`;
}

export function detailedBuilding(b){
 const [id,name,x,y,w,h,floors,style]=b;
 if(id==='artsHall')return artsHallArt(x,y,w,h);
 const parts=['science3','arts3'].includes(id)?[[0,0,1,.28],[.68,.28,.32,.45],[0,.73,1,.27]]:id==='dorm'?[[0,0,1,.38],[0,.38,.28,.62],[.72,.38,.28,.62]]:null;
 let art=parts?parts.map(([a,c,d,e])=>legacyBuilding([id,name,x+a*w,y+c*h,w*d,h*e,floors,style,true])).join(''):legacyBuilding(b);
 const entry=entryOverrides[id];
 if(entry){const d=entry.door;art+=rect(d.x-2,d.y-4,4,4,'#334b57','#273f4c',.45)+path(`M${d.x} ${d.y-4}v4`,'none','#d0d7cb',.25);}
 if(id==='dorm'){
  // Ground-floor passage sits INSIDE the left wing, with two visible side openings.
  art+=rect(laundry.bounds.x,laundry.passage.y,laundry.bounds.w,laundry.passage.h,'#486f85','#305d75',.5);
  for(const xx of [laundry.bounds.x,laundry.bounds.x+laundry.bounds.w-2])art+=rect(xx,laundry.passage.y,2,laundry.passage.h,'#c5e6ed');
  art+=`<text x="${laundry.bounds.x+laundry.bounds.w/2}" y="${laundry.passage.y-1}" text-anchor="middle" fill="#315a70" font-size="2.5">洗衣房</text>`;
 }
 if(id==='canteen1')art+=`<text x="${x+w/2}" y="${y+h-1}" text-anchor="middle" fill="#eff9fb" font-size="3">一饭 · 两层</text>`;
 const palette={"#9fadb0":"#a4cfdc","#293f50":"#31576b","#354d60":"#4f92ab","#c3ccc5":"#d7edf2","#bac6be":"#e7f5fa","#2e4756":"#355e74","#65838c":"#60afc0","#344f61":"#42778f","#324d5b":"#3a7896","#566e76":"#759aaa","#657f7a":"#80bac6","#91a79c":"#a6d6d9","#465e66":"#52839b","#344e59":"#6ba4b366","#94a8a9":"#8fcad7","#586e77":"#5895aa","#416377":"#3b88a3","#354c5b":"#3c6b81","#a2b8b7":"#c4e8ed","#354e5b":"#41667b","#a8bab5":"#c6e9ed","#203c4b":"#3d728b","#8fa2a3":"#b3d6e1","#526c76":"#6b98af","#81969b":"#a0cdd8","#344f5c":"#527a90","#acc0bd":"#d5eaf0","#58767b":"#7ca8ba","#6c8189":"#8eafc0","#344c5b":"#6890a9","#889b9f":"#a4c3cf","#263d4c":"#315a70","#d9ddd2":"#eff9fb","#bec8c5":"#e3f3f6","#465f6a":"#6592a6","#586c75":"#73a2b7","#d0d7cb":"#d8f1f3","#324c5d":"#477e95","#c5cfc9":"#c5e6ed","#334b57":"#386c86","#273f4c":"#33576e","#a2b3b5":"#b4d8e2","#bbc4bf":"#d7edf2","#6a8388":"#82aebf"};return art.replace(/#[0-9a-f]{6}/g,c=>palette[c]||c);
}
