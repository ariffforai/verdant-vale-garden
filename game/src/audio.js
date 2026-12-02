// VERDANT VALE — procedural sound effects.
// One job: every blip and chime the game makes, synthesised with WebAudio.
// No audio files, no network. Silent until the first user gesture (the
// browser only allows audio after one), and silent in staged screenshots.

// Lazily created on the first sound request after a gesture.
let ctx = null;

function audioCtx() {
  if (ctx) return ctx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  } catch {
    return null;
  }
  return ctx;
}

function tone(freq, dur, type, vol, when = 0) {
  const ac = audioCtx();
  if (!ac || ac.state === 'suspended') return;
  const t0 = ac.currentTime + when;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

// A short filtered-noise splash for watering.
function splash() {
  const ac = audioCtx();
  if (!ac || ac.state === 'suspended') return;
  const len = Math.floor(ac.sampleRate * 0.22);
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buf;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 1400;
  const gain = ac.createGain();
  gain.gain.value = 0.12;
  src.connect(filter).connect(gain).connect(ac.destination);
  src.start();
}

export const sfx = {
  plant() { tone(420, 0.09, 'triangle', 0.12); tone(640, 0.08, 'triangle', 0.08, 0.06); },
  water() { splash(); },
  harvest() { tone(660, 0.1, 'sine', 0.14); tone(880, 0.14, 'sine', 0.14, 0.08); },
  coin() { tone(988, 0.08, 'square', 0.06); tone(1319, 0.16, 'square', 0.06, 0.07); },
  pest() { tone(180, 0.16, 'sawtooth', 0.07); tone(140, 0.16, 'sawtooth', 0.07, 0.1); },
  shoo() { tone(520, 0.07, 'triangle', 0.1); tone(780, 0.09, 'triangle', 0.1, 0.06); },
  error() { tone(160, 0.14, 'square', 0.07); },
  dayEnd() { tone(523, 0.12, 'sine', 0.1); tone(659, 0.12, 'sine', 0.1, 0.1); tone(784, 0.2, 'sine', 0.1, 0.2); },
  festival() {
    [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, 0.16, 'triangle', 0.12, i * 0.11));
  },
};

// Resume the context on the first key or pointer gesture, so later sounds play.
export function unlockAudio() {
  const ac = audioCtx();
  if (ac && ac.state === 'suspended') ac.resume().catch(() => {});
}
