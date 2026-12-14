import assert from 'node:assert/strict';
import {buildings,facilities,blocked,exitFor,entranceFor,placeSpots} from '../dist/world-data.js';
import {bridgeDecks,bridgeRails,laundry,stadiumStand,stadiumEntries,insideRect} from '../dist/confirmed-map.js';
import {moveAlong} from '../dist/game/systems/collision.js';
const byId=id=>buildings.find(b=>b[0]===id);
assert(!byId('wash'),'laundry is not a detached building');
assert.equal(facilities.find(f=>f.id==='wash').locationId,'dorm');
assert.equal(facilities.find(f=>f.id==='canteen1').floors,2);
assert.equal(byId('canteen1')[7],'dorm');
assert.deepEqual(exitFor(byId('dorm')),{x:529,y:294});
for(const id of ['canteen1','canteen2'])assert(entranceFor(byId(id)).x===byId(id)[2],'canteen entrance on left');
assert(entranceFor(byId('canteen3')).x===byId('canteen3')[2]+byId('canteen3')[4]);
assert(placeSpots.some(p=>p[1]==='哲生广场'));
const traversals=[[[462,278.5],[491,278.5]],[[507,968],[507,1100]],[[426,1030],[657,1030]],[[760,1113],[795,1113]],[[750,1267],[795,1267]]];
for(const [a,b]of traversals){const p={x:a[0],y:a[1]},d=Math.hypot(b[0]-a[0],b[1]-a[1]);moveAlong(p,(b[0]-a[0])/d,(b[1]-a[1])/d,d,blocked);assert(Math.hypot(p.x-b[0],p.y-b[1])<.1,JSON.stringify([a,b,p]));}
for(const [a,b]of bridgeRails){assert(blocked((a[0]+b[0])/2,(a[1]+b[1])/2),'rail blocks crossing into water')}
for(const p of [[550,1018],[550,1042],[495,1050],[519,1050],[949,1160],[760,1180]])assert(blocked(...p),'water/wall/stand blocked '+p);
assert(byId('artSouth')[2]>byId('artsHall')[2],'art building is alongside stadium, east of Arts Hall');
console.log('PASS: integrated dual-entry laundry; confirmed dorm/canteen entrances; four-arm bridge and railings; two stadium approaches; stand and outside wall blocked.');
