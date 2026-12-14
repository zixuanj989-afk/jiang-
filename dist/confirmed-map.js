// Source: archived user confirmation DOCX, 2026-09-17, images 3–13.
export const entryOverrides={
 dorm:{door:{x:529,y:285},outside:{x:529,y:294},side:'bottom-right',confirmed:true},
 canteen1:{door:{x:557,y:402},outside:{x:548,y:402},side:'left',confirmed:true},
 canteen2:{door:{x:579,y:458},outside:{x:570,y:458},side:'left',confirmed:true},
 canteen3:{door:{x:150,y:392},outside:{x:159,y:392},side:'right',confirmed:true},
 artSouth:{door:{x:716,y:1045},outside:{x:707,y:1045},side:'left',confirmed:false},
};
export const laundry={parentId:'dorm',bounds:{x:466,y:271,w:19.6,h:14},passage:{x:462,y:275,w:29,h:7},entries:[{x:462,y:278.5},{x:491,y:278.5}]};
export const bridgeDecks=[{x:501,y:964,w:12,h:140},{x:426,y:1024,w:231,h:12}];
// The crossing has no rails through its centre; only the water-facing edges.
export const bridgeRails=[[[501,978],[501,1024]],[[513,993],[513,1024]],[[501,1036],[501,1085]],[[513,1036],[513,1098]],[[437,1024],[501,1024]],[[513,1024],[646,1024]],[[437,1036],[501,1036]],[[513,1036],[646,1036]]];
export const stadiumStand={x:750,y:1120,w:27,h:134};
export const campusWall=[[948,1000],[948,1250],[951,1310]];
export const stadiumEntries=[{x:781,y:1113},{x:781,y:1267}];
export const diningCanopy={x:557,y:420,w:65,h:13};
// Book Fragrance Garden: campus map coordinates, with the south courtyard as the arrival area.
export const garden={
 bounds:{x:310,y:1093,w:120,h:113},
 pond:[[345,1121],[351,1116],[360,1113],[375,1110],[389,1111],[400,1117],[406,1123],[404,1132],[397,1137],[383,1141],[371,1139],[360,1136],[350,1131]],
 courtyard:[[345,1135],[387,1139],[393,1163],[380,1175],[349,1163]],
 terrace:{x:383,y:1117,w:29,h:10},
 bridge:[[336,1127],[347,1120],[357,1117],[369,1107]],
 bridgeWidth:7,
 paths:[
  [[342,1097],[360,1107],[376,1106],[398,1106],[414,1113],[415,1130],[400,1143],[385,1152]],
  [[336,1127],[323,1133],[324,1150],[351,1156]],
  [[379,1165],[388,1176],[395,1195],[410,1191],[424,1176]],
  [[411,1123],[415,1123]],
 ],
 pathWidth:7,
};
export const insideRect=(x,y,r)=>x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.h;
export function inPolygon(x,y,points){
 let inside=false;
 for(let i=0,j=points.length-1;i<points.length;j=i++){
  const a=points[i],b=points[j];
  if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])inside=!inside;
 }
 return inside;
}
export const onBridge=(x,y)=>bridgeDecks.some(r=>insideRect(x,y,r));
