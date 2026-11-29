// Ember Clash — synthesised sound. One clear job: every effect is generated
// with WebAudio at run time; the game ships no audio files and no network.

let ctx = null;
let muted = false;
let noiseBuf = null;

export function ensureAudio() {
  if (!ctx) {
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      const len = ctx.sampleRate * 0.5;
      noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    } catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function toggleMute() { muted = !muted; return muted; }
export function isMuted() { return muted; }

function tone(freq, dur, type, vol, slideTo) {
  if (!ctx || muted) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function noise(dur, vol, filterFreq, type = 'bandpass') {
  if (!ctx || muted) return;
  const t = ctx.currentTime;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  const filter = ctx.createBiquadFilter();
  filter.type = type;
  filter.frequency.value = filterFreq;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
  src.connect(filter).connect(gain).connect(ctx.destination);
  src.start(t);
  src.stop(t + dur + 0.02);
}

export const sfx = {
  hit(power = 1) { noise(0.09, 0.5 * power, 900); tone(160, 0.1, 'sine', 0.5 * power, 60); },
  heavyHit() { noise(0.16, 0.7, 500); tone(110, 0.18, 'sine', 0.7, 40); tone(55, 0.22, 'triangle', 0.4, 30); },
  block() { tone(1250, 0.06, 'square', 0.16, 900); noise(0.05, 0.2, 3200, 'highpass'); },
  whoosh() { noise(0.12, 0.25, 1400); },
  fireball() { noise(0.35, 0.35, 700); tone(320, 0.3, 'sawtooth', 0.12, 90); },
  jump() { tone(280, 0.12, 'sine', 0.12, 520); },
  bell() { tone(880, 0.5, 'sine', 0.35); tone(1320, 0.4, 'sine', 0.2); tone(660, 0.6, 'sine', 0.18); },
  ko() { noise(0.5, 0.8, 300); tone(90, 0.5, 'sine', 0.8, 28); tone(45, 0.7, 'triangle', 0.5, 24); },
  select() { tone(520, 0.07, 'square', 0.15); tone(780, 0.09, 'square', 0.15); },
  roundWin() { tone(523, 0.15, 'triangle', 0.3); tone(659, 0.15, 'triangle', 0.3); tone(784, 0.3, 'triangle', 0.35); },
};
