import fs from 'node:fs/promises';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {paintDorm} from './paint-dorm.mjs';

const [input,detailRenders]=process.argv.slice(2);
if(!input||!detailRenders)throw new Error('Pass the bake output and the material preview directories.');
const require=createRequire(import.meta.url);
const root=fileURLToPath(new URL('../',import.meta.url));
const sharp=require(require.resolve('sharp',{paths:[root,process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,
  process.cwd()].filter(Boolean)}));
const assets=path.join(root,'dist/assets/optimized');
await fs.mkdir(assets,{recursive:true});

const inputPlate=path.join(input,'laundry-source.png');
const {data,info:{width,height}}=await sharp(inputPlate).ensureAlpha().raw().toBuffer({resolveWithObject:true});
let lo=width,hi=0;
for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  if(data[(y*width+x)*4+3]<32)continue;
  lo=Math.min(lo,x);
  hi=Math.max(hi,x);
}
const left=Math.max(0,2*Math.floor((lo-27)/2));
const right=Math.min(width,2*Math.ceil((hi+28)/2));
const cropWidth=right-left;
const depth=sharp(path.join(input,'laundry-depth.png'));
const {height:depthHeight}=await depth.metadata();
const plate=await paintDorm(sharp,inputPlate,{mirror:false,chroma:.53});
await Promise.all([
  plate.extract({left,top:0,width:cropWidth,height}).resize(width,height,{fit:'fill'})
    .webp({quality:91}).toFile(path.join(assets,'laundry-illustration.webp')),
  depth.extract({left:left/2,top:0,width:cropWidth/2,height:depthHeight}).png()
    .toFile(path.join(assets,'laundry-illustration-depth.png')),
]);

const projection=JSON.parse(await fs.readFile(path.join(input,'laundry-projection.json'),'utf8'));
const reframe=([x,y])=>[Number(((x*width-100*left)/cropWidth).toFixed(6)),y];
for(const key of ['origin','basisX','basisY'])projection[key]=reframe(projection[key]);
for(const point of Object.keys(projection.points))projection.points[point]=reframe(projection.points[point]);
await fs.writeFile(path.join(root,'dist/game/data/laundry-projection.js'),
  '// Generated from render-laundry-game.py.\nexport const laundryProjection='+JSON.stringify(projection)+';\n');

for(const [name,file] of [['inside','01_室内参考视角.png'],['shelves','06_右墙格柜及衣袋.png'],['counter','07_工作台和L形柜台.png']]){
  const preview=await paintDorm(sharp,path.join(detailRenders,file),{mirror:false,chroma:.53});
  await preview.resize({width:1240,withoutEnlargement:true}).webp({quality:88})
    .toFile(path.join(assets,`laundry-${name}.webp`));
}
