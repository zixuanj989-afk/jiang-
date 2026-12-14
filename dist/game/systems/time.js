import {PHASE_CHIME, PHASE_MESSAGES, PHASE_TONES} from '../data/game-data.js';

export function createTimeSystem({state, phases, ui, audio}) {
  function setPhase(next) {
    if (next === null || next <= state.phase) return false;
    state.phase = next;
    if (next === 5) {
      state.washed = false;
      state.checked = false;
    }
    ui.renderPhase(phases[next], next, PHASE_TONES[next]);
    ui.toast(PHASE_MESSAGES[next]);
    PHASE_CHIME.forEach((frequency, index) => ui.schedule(() => audio.tone(frequency, .65, .06), index * 230));
    return true;
  }

  function reset() {
    state.phase = 0;
    ui.renderPhase(phases[0], 0, PHASE_TONES[0]);
  }

  return {setPhase, reset};
}
