import {exitFor} from '../../world-data.js';
export const SAVE_SCHEMA_VERSION = 1;

export function createGameState(startBuilding) {
  return {
    started: false,
    phase: 0,
    room: null,
    building: startBuilding,
    p: {...exitFor(startBuilding || ["dorm","",466,230,70,55]), dir: 'front'},
    rp: {x: 50, y: 70},
    cam: {...exitFor(startBuilding || ["dorm","",466,230,70,55]), follow: true},
    zoom: 1,
    visits: {canteen: 0, class: 0},
    visited: new Set(),
    washed: false,
    checked: false,
    sleeping: false,
    muted: false,
    story: {},
    quests: {},
    inventory: [],
  };
}

export function resetDay(state) {
  state.phase = 0;
  state.visits = {canteen: 0, class: 0};
  state.washed = false;
  state.checked = false;
  state.sleeping = false;
}

export function serializeGameState(state) {
  return {
    version: SAVE_SCHEMA_VERSION,
    phase: state.phase,
    room: state.room,
    buildingId: state.building?.[0] ?? null,
    p: {...state.p},
    rp: {...state.rp},
    cam: {...state.cam},
    zoom: state.zoom,
    visits: {...state.visits},
    visited: [...state.visited],
    washed: state.washed,
    checked: state.checked,
    muted: state.muted,
    story: {...state.story},
    quests: {...state.quests},
    inventory: [...state.inventory],
  };
}
