export function createGameUI({document, state, phases, directions, clearInput}) {
  const $ = id => document.getElementById(id);
  const timerHost = document.defaultView ?? globalThis;
  const element = (tag, className) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    return node;
  };
  let toastTimer;

  function toast(text) {
    if (!text) return;
    timerHost.clearTimeout(toastTimer);
    $('toast').textContent = text;
    $('toast').classList.add('visible');
    toastTimer = timerHost.setTimeout(() => $('toast')?.classList.remove('visible'), 4200);
  }

  function open(dialog) { clearInput(); dialog.showModal(); }
  function say(title, text, choices = [['再看看', () => {}]], source = '', detail = null) {
    $('dialogTitle').textContent = title;
    $('dialogText').textContent = text;
    $('dialogSource').textContent = source;
    $('dialogTag').textContent = state.room ? `${state.building[1]} · ${phases[state.phase]}` : '路过这里';
    $('choices').replaceChildren();
    $('detailArt').hidden = !detail;
    if (detail) $('detailArt').src = detail;
    for (const [label, action] of choices) {
      const button = element('button');
      button.textContent = label;
      button.onclick = () => { $('dialog').close(); action(); };
      $('choices').append(button);
    }
    if (!$('dialog').open) open($('dialog'));
  }

  function renderPhase(label, phase, tone) {
    $('phase').textContent = label;
    $('phaseIcon').textContent = phase === 5 ? '☾' : phase >= 3 ? '◐' : '☀';
    $('dayTint').style.background = tone;
  }

  function renderActor(node, direction, frame) {
    node.classList.remove('walking', 'left');
    node.classList.add('sprite-actor');
    node.style.backgroundPosition = `${frame * 100 / 7}% ${Math.max(0, directions.indexOf(direction)) * 100 / 7}%`;
  }

  function renderLoading(percent) { $('loadProgress').value = percent; $('loadingText').textContent = `正在准备校园 · ${percent}%`; }
  function renderReady() { $('startButton').disabled = false; $('retryLoad').hidden = true; $('loadingText').textContent = '准备好了 · WASD 行走 · 点击道路自动寻路'; }
  function renderLoadError() { $('loadingText').textContent = '有素材未载入，点击重试。'; $('retryLoad').hidden = false; }

  return { $, element, toast, open, say, renderPhase, renderActor, renderLoading, renderReady, renderLoadError, schedule: timerHost.setTimeout.bind(timerHost) };
}
