// Tiny WebAudio synth for Skyward Squadron: engine hum, gunfire, explosions,
// pickups. Lazily created on first user gesture; absent where unsupported.

let ctx = null;
let muted = false;
let engine = null;

function ensure() {
  if (ctx || muted) return ctx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  } catch { ctx = null; }
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, when = 0, slideTo = null) {
  const ac = ensure();
  if (!ac) return;
  const t0 = ac.currentTime + when;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noiseBurst(dur, gain = 0.16) {
  const ac = ensure();
  if (!ac) return;
  const len = Math.floor(ac.sampleRate * dur);
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buf;
  const g = ac.createGain();
  g.gain.value = gain;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 900;
  src.connect(filter).connect(g).connect(ac.destination);
  src.start();
}

export const sfx = {
  startEngine() {
    const ac = ensure();
    if (!ac || engine) return;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = 'sawtooth';
    osc.frequency.value = 82;
    g.gain.value = 0.016;
    osc.connect(g).connect(ac.destination);
    osc.start();
    engine = { osc, g };
  },
  setEngine(speedFrac) {
    if (engine) engine.osc.frequency.value = 76 + speedFrac * 46;
  },
  stopEngine() {
    if (engine) { try { engine.osc.stop(); } catch { /* already stopped */ } engine = null; }
  },
  shoot() { tone(880, 0.06, 'square', 0.025, 0, 440); },
  spark() { tone(1400, 0.05, 'triangle', 0.04, 0, 900); },
  kill() { noiseBurst(0.32, 0.15); tone(196, 0.24, 'sawtooth', 0.07, 0, 65); },
  ring() { tone(1047, 0.16, 'sine', 0.09); tone(1568, 0.2, 'sine', 0.07, 0.06); },
  pickup() { [784, 1047, 1319].forEach((f, i) => tone(f, 0.13, 'triangle', 0.08, i * 0.055)); },
  hit() { noiseBurst(0.22, 0.13); tone(110, 0.28, 'square', 0.1, 0, 55); },
  shieldHit() { tone(620, 0.14, 'sine', 0.08, 0, 380); },
  wave() { [440, 554, 659].forEach((f, i) => tone(f, 0.2, 'triangle', 0.09, i * 0.11)); },
  bossDown() { noiseBurst(0.8, 0.22); tone(98, 0.7, 'sawtooth', 0.12, 0, 40); },
  win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.26, 'triangle', 0.11, i * 0.14)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.3, 'triangle', 0.1, i * 0.16)); },
  toggleMute() {
    muted = !muted;
    if (muted) sfx.stopEngine();
    return muted;
  },
  get muted() { return muted; },
};
