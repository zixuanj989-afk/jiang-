import {serializeGameState} from '../core/state.js';

export function createSaveSystem({storage, key = 'jizhong-rpg-save-v1'}) {
  function save(state) {
    storage?.setItem(key, JSON.stringify(serializeGameState(state)));
  }
  function read() {
    try { return JSON.parse(storage?.getItem(key) ?? 'null'); } catch { return null; }
  }
  function clear() { storage?.removeItem(key); }
  return {save, read, clear};
}
