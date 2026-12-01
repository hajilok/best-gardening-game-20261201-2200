// Mossbell Garden — tiny synthesised sound effects.
// One clear job: every sound the game makes, built from WebAudio oscillators
// so the game ships zero sound files and stays fully offline.

let ctx = null;
let muted = false;

function ac() {
  if (!ctx) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
    } catch {
      ctx = null;
    }
  }
  if (ctx && ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

// One short oscillator blip, fading out so it never clicks.
function tone(freq, dur, type = 'sine', vol = 0.12, when = 0) {
  const a = ac();
  if (!a || muted) return;
  const t0 = a.currentTime + when;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(a.destination);
  o.start(t0);
  o.stop(t0 + dur + 0.05);
}

// Filtered noise burst — the splash of the watering can.
function splash() {
  const a = ac();
  if (!a || muted) return;
  const len = Math.floor(a.sampleRate * 0.28);
  const buf = a.createBuffer(1, len, a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) * 0.25;
  const src = a.createBufferSource();
  const f = a.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.value = 1400;
  src.buffer = buf;
  src.connect(f).connect(a.destination);
  src.start();
}

export const sfx = {
  plant() { tone(520, 0.09, 'triangle', 0.1); tone(780, 0.1, 'triangle', 0.08, 0.06); },
  water() { splash(); },
  harvest() { tone(660, 0.1, 'sine', 0.12); tone(880, 0.12, 'sine', 0.12, 0.07); tone(1320, 0.16, 'sine', 0.1, 0.14); },
  weed() { tone(300, 0.08, 'square', 0.05); },
  coin() { tone(990, 0.08, 'sine', 0.1); tone(1320, 0.14, 'sine', 0.1, 0.06); },
  day() { tone(392, 0.12, 'triangle', 0.09); tone(523, 0.12, 'triangle', 0.09, 0.1); tone(659, 0.2, 'triangle', 0.09, 0.2); },
  error() { tone(180, 0.12, 'square', 0.05); },
};

export function toggleMute() {
  muted = !muted;
  return muted;
}
