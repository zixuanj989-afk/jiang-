import {readFile,writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {paintDorm} from './paint-dorm.mjs';

const from=path.resolve(process.argv[2]);
const game=fileURLToPath(new URL('..',import.meta.url));
const require=createRequire(import.meta.url);
const sharp=require(require.resolve('sharp',{paths:[
  process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,
  process.cwd(),
].filter(Boolean)}));
const target=name=>path.join(game,'dist','assets','optimized',name);

for(const name of ['walk','courts','climb','equipment']){
  const input=path.join(from,`ball-hall-${name}.png`);
  const {width,height,hasAlpha}=await sharp(input).metadata();
  if(!hasAlpha||!width||!height)throw new Error(`Invalid hall source ${input}`);
  const plate=await sharp(input).modulate({brightness:name==='walk'?1.31:1.24}).png().toBuffer();
  const painted=await paintDorm(sharp,plate,{mirror:false,chroma:.48,inkStrength:.70});
  if(name==='walk'){
    const {data,info}=await sharp(path.join(from,'ball-hall-court-mask.png')).ensureAlpha().raw()
      .toBuffer({resolveWithObject:true});
    if(info.width!==width||info.height!==height)throw new Error('Court mask does not match the walk camera.');
    for(let i=0;i<data.length;i+=4){
      data[i+3]=Math.round(data[i]*data[i+3]/255*.79);
      data[i]=177;data[i+1]=193;data[i+2]=193;
    }
    painted.composite([{input:data,raw:{width,height,channels:4}}]);
  }
  await painted.webp({quality:92}).toFile(target(`ball-hall-${name}.webp`));
}
await sharp(path.join(from,'ball-hall-depth.png')).png().toFile(target('ball-hall-depth.png'));
const projection=JSON.parse(await readFile(path.join(from,'ball-hall-projection.json'),'utf8'));
await writeFile(path.join(game,'dist','game','data','ball-hall-projection.js'),
  '// Baked with the same orthographic camera as the background and foreground.\n'+
  'export const ballHallProjection = '+JSON.stringify(projection)+';\n');
