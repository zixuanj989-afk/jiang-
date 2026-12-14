import fs from 'node:fs';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {blocked,buildings} from '../dist/world-data.js';
const require=createRequire(import.meta.url);
const sharp=require(require.resolve('sharp',{paths:[process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,process.cwd()].filter(Boolean)}));
const root=new URL('../dist/assets/',import.meta.url),out=new URL('optimized/',root);fs.mkdirSync(out,{recursive:true});
for(const b of buildings)await sharp(fileURLToPath(new URL('layers/'+b[0]+'.svg',root))).webp({quality:95,alphaQuality:100}).toFile(fileURLToPath(new URL(b[0]+'.webp',out)));
await sharp(fileURLToPath(new URL('layers/tree-v1.svg',root))).resize({width:240}).webp({quality:95}).toFile(fileURLToPath(new URL('tree.webp',out)));
await sharp(fileURLToPath(new URL('dorm-v3.svg',root))).webp({quality:95}).toFile(fileURLToPath(new URL('dorm-room.webp',out)));
await sharp(fileURLToPath(new URL('world.svg',root))).resize({width:1080}).webp({quality:90}).toFile(fileURLToPath(new URL('map.webp',out)));
const ground=await sharp(fileURLToPath(new URL('layers/ground.svg',root))).ensureAlpha().raw().toBuffer({resolveWithObject:true});
for(let y=0;y<ground.info.height;y+=512)for(let x=0;x<ground.info.width;x+=512)await sharp(ground.data,{raw:ground.info}).extract({left:x,top:y,width:Math.min(512,ground.info.width-x),height:Math.min(512,ground.info.height-y)}).webp({quality:95}).toFile(fileURLToPath(new URL(`ground-${x/512}-${y/512}.webp`,out)));
const bits=Buffer.alloc(Math.ceil(361*493/8));for(let y=0;y<493;y++)for(let x=0;x<361;x++){const i=y*361+x;if(!blocked(x*3,y*3))bits[i>>3]|=1<<(i&7)}
fs.writeFileSync(new URL('../dist/navigation-grid.js',import.meta.url),`// Generated from current blocked(); rebuild after any geometry change.\nexport const gridBits='${bits.toString('base64')}';\n`);
console.log('Built exact navigation bitset, 108 ground tiles, 39 buildings, tree, room and overview.');

