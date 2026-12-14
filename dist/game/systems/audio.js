export function createAudioSystem({window, isMuted}) {
  let context;
  let master;

  function start() {
    if (!context) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = .18;
      master.connect(context.destination);
      const buffer = context.createBuffer(1, context.sampleRate * 4, context.sampleRate);
      const samples = buffer.getChannelData(0);
      let value = 0;
      for (let i = 0; i < samples.length; i++) {
        value = .985 * value + .015 * (Math.random() * 2 - 1);
        samples[i] = value;
      }
      const noise = context.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;
      const gain = context.createGain();
      gain.gain.value = .5;
      noise.connect(gain).connect(master);
      noise.start();
    }
    context.resume().catch(() => {});
  }

  function tone(frequency, duration = .12, gainValue = .07) {
    if (!context || isMuted()) return;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    const now = context.currentTime;
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(gainValue, now + .015);
    gain.gain.exponentialRampToValueAtTime(.0001, now + duration);
    oscillator.connect(gain).connect(master);
    oscillator.start();
    oscillator.stop(now + duration + .02);
  }

  function setMuted(muted) {
    if (!context) start();
    if (context && master) master.gain.setTargetAtTime(muted ? 0 : .18, context.currentTime, .15);
  }

  function handleVisibility(hidden, started, muted) {
    if (!context) return;
    if (hidden) context.suspend();
    else if (started && !muted) context.resume().catch(() => {});
  }

  return {start, tone, setMuted, handleVisibility};
}
