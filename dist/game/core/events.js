export class GameEvents {
  #listeners = new Map();

  on(type, listener) {
    const listeners = this.#listeners.get(type) ?? new Set();
    listeners.add(listener);
    this.#listeners.set(type, listeners);
    return () => listeners.delete(listener);
  }

  emit(type, payload = {}) {
    for (const listener of this.#listeners.get(type) ?? []) listener(payload);
  }
}

export function createRuleEngine({state, events, actions, rules}) {
  const matches = (condition = {}, payload) => Object.entries(condition).every(([key, value]) => {
    if (key.startsWith('state.')) return state[key.slice(6)] === value;
    return payload[key] === value;
  });
  for (const rule of rules) events.on(rule.event, payload => {
    if (!matches(rule.when, payload)) return;
    for (const step of rule.actions) actions[step.type]?.(step, payload);
  });
}
