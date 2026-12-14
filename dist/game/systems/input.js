const MOVEMENT_KEYS = new Set(['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright']);
const HANDLED_KEYS = new Set([...MOVEMENT_KEYS, ' ', 'e', 'm']);

export function createInputSystem({window, document, state, isModal, onInteract, onMap, onFollow, onGetUp, onVisibility}) {
  const keys = new Set();
  const clear = () => keys.clear();

  window.addEventListener('keydown', event => {
    const key = event.key.toLowerCase();
    if (state.inBed && state.started && !state.sleeping && key === 'e' && !document.querySelector('dialog[open]')) {
      event.preventDefault();
      onGetUp();
      return;
    }
    if (isModal() || !state.started || state.sleeping) return;
    if (HANDLED_KEYS.has(key)) event.preventDefault();
    if (key === 'e' && !event.repeat) onInteract();
    else if (key === 'm' && !event.repeat) onMap();
    else if (key === ' ') onFollow();
    else if (MOVEMENT_KEYS.has(key)) keys.add(key);
  });
  window.addEventListener('keyup', event => keys.delete(event.key.toLowerCase()));
  window.addEventListener('blur', clear);
  document.addEventListener('visibilitychange', () => {
    clear();
    onVisibility(document.hidden);
  });

  function vector() {
    return {
      dx: (keys.has('d') || keys.has('arrowright') ? 1 : 0) - (keys.has('a') || keys.has('arrowleft') ? 1 : 0),
      dy: (keys.has('s') || keys.has('arrowdown') ? 1 : 0) - (keys.has('w') || keys.has('arrowup') ? 1 : 0),
    };
  }

  function bindTouch(buttons, onNudge, onTouchPress) {
    for (const button of buttons) {
      const key = button.dataset.key.toLowerCase();
      const press = event => {
        event.preventDefault();
        event.stopPropagation();
        const firstPress = !keys.has(key);
        keys.add(key);
        if (firstPress && (event.pointerType === 'touch' || event.type === 'touchstart')) onTouchPress?.(key);
        button.classList.add('pressed');
        if (event.pointerId !== undefined && button.setPointerCapture) try { button.setPointerCapture(event.pointerId); } catch {}
      };
      const release = event => {
        event?.preventDefault();
        keys.delete(key);
        button.classList.remove('pressed');
      };
      for (const type of ['pointerdown', 'touchstart']) button.addEventListener(type, press, type === 'touchstart' ? {passive: false} : undefined);
      for (const type of ['pointerup', 'pointercancel', 'lostpointercapture', 'touchend', 'touchcancel']) button.addEventListener(type, release, type.startsWith('touch') ? {passive: false} : undefined);
      button.onclick = event => { event.preventDefault(); onNudge(key); };
    }
  }

  return {keys, clear, vector, bindTouch};
}
