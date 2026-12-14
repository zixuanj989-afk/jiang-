import fs from 'node:fs/promises';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {paintDorm} from './paint-dorm.mjs';

const input = process.argv[2];
if (!input) throw new Error('Pass the output directory from render-classroom.py.');

const require = createRequire(import.meta.url);
const searchPaths = [
  process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,
  process.cwd(),
  fileURLToPath(new URL('../', import.meta.url)),
].filter(Boolean);
const sharp = require(require.resolve('sharp', {paths: searchPaths}));
const assets = new URL('../dist/assets/optimized/', import.meta.url);
await fs.mkdir(assets, {recursive: true});

const source = path.join(input, 'classroom-source.png');
const {width, height} = await sharp(source).metadata();
// Frame the narrower classroom across the screen, using the same crop for art,
// the depth map, and all gameplay positions.
const left = 280, cropWidth = width - 2*left;
const art = await paintDorm(sharp, source, {mirror: false, chroma: .73});
await art.extract({left,top:0,width:cropWidth,height}).resize(width,height,{fit:'fill'})
  .webp({quality:94}).toFile(fileURLToPath(new URL('classroom-illustration.webp', assets)));
const depth = sharp(path.join(input, 'classroom-depth.png'));
const {height: depthHeight} = await depth.metadata();
await depth.extract({left:left/2,top:0,width:cropWidth/2,height:depthHeight}).png()
  .toFile(fileURLToPath(new URL('classroom-illustration-depth.png', assets)));
const points = JSON.parse(await fs.readFile(path.join(input, 'classroom-projection.json'), 'utf8'));
const reframe = ([x,y]) => [Number(((x*width-100*left)/cropWidth).toFixed(6)),y];
for (const key of ['origin','xAxis','yAxis']) points[key] = reframe(points[key]);
for (const key of Object.keys(points.points)) points.points[key] = reframe(points.points[key]);
await fs.writeFile(new URL('../dist/game/data/classroom-projection.js', import.meta.url),
  '// Generated from render-classroom.py.\nexport const projection = '+JSON.stringify(points)+';\n');
