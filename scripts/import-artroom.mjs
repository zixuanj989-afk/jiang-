import {writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {fileURLToPath,pathToFileURL} from 'node:url';
import path from 'node:path';
import {paintDorm} from './paint-dorm.mjs';

const input=path.resolve(process.argv[2]);
const game=path.resolve(process.argv[3]||fileURLToPath(new URL('../',import.meta.url)));
const {artroomProjection}=await import(pathToFileURL(path.join(input,'artroom-projection.js')));
const require=createRequire(import.meta.url);
const sharp=require(require.resolve('sharp',{paths:[
  process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,
  process.cwd(),
].filter(Boolean)}));
const file=relative=>path.join(game,relative);
const source=path.join(input,'artroom-source.png');
const {width,height}=await sharp(source).metadata();
const left=224, cropWidth=width-2*left;
const art=await paintDorm(sharp,source,{mirror:false,chroma:.59});
await art.extract({left,top:0,width:cropWidth,height})
  .resize(width,height,{fit:'fill'}).webp({quality:93})
  .toFile(file('./dist/assets/optimized/artroom-illustration.webp'));
const depth=sharp(path.join(input,'artroom-depth.png'));
const {height:depthHeight}=await depth.metadata();
await depth.extract({left:left/2,top:0,width:cropWidth/2,height:depthHeight})
  .png().toFile(file('./dist/assets/optimized/artroom-illustration-depth.png'));

const reframe=([x,y])=>[+((x*width-100*left)/cropWidth).toFixed(6),y];
const project=structuredClone(artroomProjection);
for(const key of ['origin','basisX','basisY']) project[key]=reframe(project[key]);
for(const key of Object.keys(project.points)) project.points[key]=reframe(project.points[key]);
await writeFile(file('./dist/game/data/artroom-projection.js'),
  '// Generated from the same camera and crop as the art and foreground mask.\n'+
  'export const artroomProjection = '+JSON.stringify(project)+';\n');
