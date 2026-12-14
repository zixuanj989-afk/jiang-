import fs from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {blocked} from '../dist/world-data.js';
import {gridBits} from '../dist/navigation-grid.js';
import {prepareNavigation} from '../dist/navigation.js';
const bits=Buffer.from(gridBits,'base64');
for(let y=0;y<493;y++)for(let x=0;x<361;x++){const i=y*361+x;assert.equal((bits[i>>3]>>(i&7))&1,Number(!blocked(x*3,y*3)),`stale navigation at ${x},${y}`)}
const t=performance.now();prepareNavigation();console.log(`PASS: all 177973 navigation cells match current collision; initialization ${(performance.now()-t).toFixed(2)}ms`);
// The source archive stays private. Check it whenever it is available locally.
if (fs.existsSync('references/docs')) {
  const original=fs.readFileSync('references/docs/2026-09-17_用户确认与地图补充资料.docx');
  const expected=JSON.parse(fs.readFileSync('references/docs/2026-09-17_原件校验.json','utf8').replace(/^\uFEFF/,''));assert.equal(createHash('sha256').update(original).digest('hex').toUpperCase(),expected.Hash);
  console.log('PASS: archived document original SHA-256 preserved.');
} else {
  console.log('SKIP: private reference archive is not included in this checkout.');
}
