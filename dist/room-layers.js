// Foreground masks follow objects in the supplied scene images (percent coordinates).
// They reuse source pixels; they do not paint replacement furniture.
const rect=(x,y,w,h,z)=>({z,points:[[x,y],[x+w,y],[x+w,y+h],[x,y+h]]});
const desk=(x,y,w,h)=>({z:y+h,points:[[x+1,y],[x+w-1,y],[x+w,y+3],[x+w-1,y+4],[x+w-1,y+h],[x+w-2,y+h],[x+w-2,y+4],[x+2,y+4],[x+2,y+h],[x+1,y+h],[x+1,y+4],[x,y+3]]});
export const foreground={
 library:[desk(12,58,20,25),desk(76,58,20,25),rect(65,35,18,14,49)],
 canteen:[desk(7,58,22,22),desk(72,58,23,22)],
 court:[],
 pond:[{z:65,points:[[17,51],[20,51],[20,60],[36,56],[38,57],[38,63],[19,66],[17,64]]},{z:65,points:[[63,55],[78,56],[78,51],[81,51],[81,65],[64,63]]}]
};
let lastKey='';
const depthCache=new Map();
const depthSources={
 dorm:new URL('assets/optimized/dorm-illustration-depth.png',import.meta.url).href,
 class:new URL('assets/optimized/classroom-illustration-depth.png',import.meta.url).href,
 artroom:new URL('assets/optimized/artroom-illustration-depth.png',import.meta.url).href,
 football:new URL('assets/optimized/stadium-illustration-depth.png',import.meta.url).href,
 wash:new URL('assets/optimized/laundry-illustration-depth.png',import.meta.url).href,
 danxin:new URL('assets/optimized/danxin-depth.png',import.meta.url).href,
 ball:new URL('assets/optimized/ball-hall-depth.png',import.meta.url).href,
};
let maskCanvas;

function getRoomDepth(kind) {
 if (!depthCache.has(kind)) {
  depthCache.set(kind,null);
  const depthImage=new Image();
  depthImage.addEventListener('load',()=>{
   const surface=document.createElement('canvas');
   surface.width=depthImage.naturalWidth;
   surface.height=depthImage.naturalHeight;
   const ctx=surface.getContext('2d');
   ctx.drawImage(depthImage,0,0);
   depthCache.set(kind,ctx.getImageData(0,0,surface.width,surface.height));
  });
  depthImage.src=depthSources[kind];
 }
 return depthCache.get(kind);
}

function drawProjectedForeground(canvas,img,kind,position,width,height) {
 const depth=getRoomDepth(kind);
 const ctx=canvas.getContext('2d');
 if (!depth) {
  ctx.clearRect(0,0,width,height);
  lastKey='';
  return;
 }
 const {width:dw,height:dh,data}=depth;
 // Only rebuild the patch where the player's sprite can meet foreground geometry.
 const left=Math.max(0,Math.floor(dw*(position.x-3.6)/100));
 const right=Math.min(dw,Math.ceil(dw*(position.x+3.6)/100));
 const top=Math.max(0,Math.floor(dh*(position.y-12.4)/100));
 const bottom=Math.min(dh,Math.ceil(dh*(position.y+1.6)/100));
 const footDepth=Math.round((position.y+.45)*2.55);
 const key=[kind,width,height,left,right,top,bottom,footDepth].join(':');
 if (lastKey===key) return;
 lastKey=key;
 ctx.clearRect(0,0,width,height);
 if (right<=left || bottom<=top) return;
 maskCanvas??=document.createElement('canvas');
 const mw=right-left,mh=bottom-top;
 maskCanvas.width=mw;
 maskCanvas.height=mh;
 const brush=maskCanvas.getContext('2d');
 const mask=brush.createImageData(mw,mh);
 let alpha=3;
 for (let row=top;row<bottom;row++) {
  for (let col=left;col<right;col++,alpha+=4) {
   if (data[(row*dw+col)*4]>footDepth) mask.data[alpha]=255;
  }
 }
 brush.putImageData(mask,0,0);
 ctx.save();
 ctx.drawImage(maskCanvas,left*width/dw,top*height/dh,mw*width/dw,mh*height/dh);
 ctx.globalCompositeOperation='source-in';
 ctx.drawImage(img,0,0,width,height);
 ctx.restore();
}

export function drawRoomForeground(canvas,img,kind,position){
 const rect=img.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,kind==='football'||kind==='ball'?1:2),width=Math.round(rect.width*d),height=Math.round(rect.height*d);
 if(!width||!height||!img.complete||!img.naturalWidth)return;
 if(depthSources[kind]){
  if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height}
  drawProjectedForeground(canvas,img,kind,position,width,height);
  return;
 }
 const objects=(foreground[kind]||[]).filter(o=>position.y<o.z);
 const key=kind+':'+img.currentSrc+':'+width+':'+height+':'+objects.map(o=>o.z).join(',');if(lastKey===key)return;lastKey=key;
 if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height}
 const ctx=canvas.getContext('2d');ctx.clearRect(0,0,width,height);
 for(const o of objects){ctx.save();ctx.beginPath();o.points.forEach(([x,y],i)=>i?ctx.lineTo(x*width/100,y*height/100):ctx.moveTo(x*width/100,y*height/100));ctx.closePath();ctx.clip();ctx.drawImage(img,0,0,width,height);ctx.restore()}
}
