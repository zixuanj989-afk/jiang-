export function createStorySystem({state, events}) {
  function setFlag(id, value = true) {
    state.story[id] = value;
    events.emit('story:flag', {id, value});
  }

  function startQuest(id, step = 'started') {
    if (state.quests[id]) return false;
    state.quests[id] = {step, completed: false};
    events.emit('quest:started', {id, step});
    return true;
  }

  function advanceQuest(id, step) {
    if (!state.quests[id] || state.quests[id].completed) return false;
    state.quests[id].step = step;
    events.emit('quest:advanced', {id, step});
    return true;
  }

  function completeQuest(id) {
    if (!state.quests[id]) return false;
    state.quests[id].completed = true;
    events.emit('quest:completed', {id});
    return true;
  }

  function addItem(id) {
    if (state.inventory.includes(id)) return false;
    state.inventory.push(id);
    events.emit('inventory:added', {id});
    return true;
  }

  function matches(condition = {}) {
    return Object.entries(condition).every(([key, value]) => {
      if (key === 'phase') return state.phase === value;
      if (key.startsWith('flag:')) return state.story[key.slice(5)] === value;
      if (key.startsWith('quest:')) return state.quests[key.slice(6)]?.step === value;
      if (key.startsWith('item:')) return state.inventory.includes(key.slice(5)) === value;
      return state[key] === value;
    });
  }

  return {setFlag, startQuest, advanceQuest, completeQuest, addItem, matches};
}
