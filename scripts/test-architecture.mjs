import assert from 'node:assert/strict';
import {createGameState,resetDay,serializeGameState} from '../dist/game/core/state.js';
import {GameEvents,createRuleEngine} from '../dist/game/core/events.js';
import {createRoomInteractions} from '../dist/game/content/room-interactions.js';
import {STORY_RULES} from '../dist/game/data/game-data.js';
import {indoorBlocked,moveAlong} from '../dist/game/systems/collision.js';
import {dormPoints} from '../dist/game/data/dorm-layout.js';
import {createSaveSystem} from '../dist/game/systems/save.js';
import {createStorySystem} from '../dist/game/systems/story.js';
import {entrances,interactionPoints,locations} from '../dist/world-data.js';

const state=createGameState(['dorm','女生一区']);
const events=new GameEvents();
const applied=[];
createRuleEngine({state,events,rules:STORY_RULES,actions:{phase:step=>{state.phase=Math.max(state.phase,step.value);applied.push(step.value)}}});
events.emit('room:enter',{kind:'class',count:1});
events.emit('room:enter',{kind:'class',count:3});
assert.deepEqual(applied,[1,5]);
assert.equal(state.phase,5);

const story=createStorySystem({state,events});
story.setFlag('met-librarian');
assert(story.startQuest('return-book'));
assert(story.advanceQuest('return-book','found-book'));
assert(story.addItem('library-card'));
assert(story.matches({'flag:met-librarian':true,'quest:return-book':'found-book','item:library-card':true}));

const position={x:20,y:20};
moveAlong(position,1,0,10,(x)=>x>25);
assert(position.x<=25);
const {origin,xAxis,yAxis}=dormPoints;
const project=(x,y)=>origin.map((start,i)=>start+x*(xAxis[i]-start)+y*(yAxis[i]-start));
assert(indoorBlocked('dorm',...project(.5,3.0))); // bed frame
assert(indoorBlocked('dorm',...project(.535,7.0325))); // centered squat toilet on the swapped side
assert(indoorBlocked('dorm',...project(2.7,7.84))); // wash trough on the near wall
assert(!indoorBlocked('dorm',...project(2.2,7.85))); // walkway in front of the trough
assert(!indoorBlocked('dorm',...project(1.46,6.48))); // balcony doorway
assert(!indoorBlocked('court',50,60));

const memory=new Map();
const storage={setItem:(k,v)=>memory.set(k,v),getItem:k=>memory.get(k),removeItem:k=>memory.delete(k)};
const saves=createSaveSystem({storage});
saves.save(state);
assert.equal(saves.read().version,1);
assert.deepEqual(saves.read().inventory,['library-card']);
resetDay(state);
assert.equal(state.phase,0);

assert(locations.length>30);
assert(entrances.length>=18);
assert(interactionPoints.length>5);
assert.equal(serializeGameState(state).version,1);
const roomContent=createRoomInteractions({
  state:{...state,room:'court',building:['court','篮球场']},
  openAreas:{court:[[20,30,'篮筐','风吹过球场。']]},
  addedSource:'added',originalSource:'original',sceneAsset:()=>'',
  say:()=>{},tone:()=>{},toast:()=>{},exitRoom:()=>{},sleep:()=>{},refreshMarkers:()=>{}
});
assert.deepEqual(roomContent.roomConfig().map(point=>point.label),['篮筐','返回校园']);
console.log('PASS: modular state, events, story, collision, save, locations and entrance data.');
