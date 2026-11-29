// Synthesized sound effects with the Web Audio API: no audio files, no
// network, every sound built from oscillators and filtered noise in code.
// The context is created lazily on the first user gesture, so the page never
// asks for audio before the player has pressed a key.

export function createAudio() {
  let context = null;
  let master = null;
  let muted = false;
  let noiseBuffer = null;

  function ensure() {
    if (context) {
      if (context.state === 'suspended') context.resume();
      return true;
    }
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return false;
    context = new AudioContextClass();
    master = context.createGain();
    master.gain.value = 0.5;
    master.connect(context.destination);
    noiseBuffer = context.createBuffer(1, context.sampleRate * 0.25, context.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let index = 0; index < data.length; index += 1) {
      data[index] = Math.random() * 2 - 1;
    }
    return true;
  }

  function tone({ type, from, to, duration, volume, delay = 0 }) {
    if (muted || !ensure()) return;
    const start = context.currentTime + delay;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(from, start);
    if (to !== from) oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, to), start + duration);
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    oscillator.connect(gain);
    gain.connect(master);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.02);
  }

  function noise({ duration, volume, frequency, delay = 0 }) {
    if (muted || !ensure()) return;
    const start = context.currentTime + delay;
    const source = context.createBufferSource();
    source.buffer = noiseBuffer;
    const filter = context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = frequency;
    filter.Q.value = 0.8;
    const gain = context.createGain();
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(start);
    source.stop(start + duration + 0.02);
  }

  return {
    get muted() {
      return muted;
    },
    setMuted(value) {
      muted = value;
    },
    /** Call on any key or click so the context exists before the first effect. */
    unlock() {
      ensure();
    },
    playHit(strength) {
      const heavy = strength >= 10;
      tone({ type: 'sine', from: heavy ? 170 : 220, to: 55, duration: 0.14, volume: heavy ? 0.9 : 0.6 });
      noise({ duration: 0.09, volume: heavy ? 0.7 : 0.45, frequency: heavy ? 900 : 1400 });
    },
    playBlock() {
      tone({ type: 'square', from: 1250, to: 900, duration: 0.06, volume: 0.28 });
      noise({ duration: 0.05, volume: 0.25, frequency: 3200 });
    },
    playJump() {
      tone({ type: 'sine', from: 300, to: 620, duration: 0.12, volume: 0.25 });
    },
    playFireball() {
      tone({ type: 'sawtooth', from: 900, to: 180, duration: 0.28, volume: 0.32 });
      noise({ duration: 0.22, volume: 0.3, frequency: 700 });
    },
    playClash() {
      tone({ type: 'square', from: 520, to: 130, duration: 0.2, volume: 0.5 });
      noise({ duration: 0.18, volume: 0.5, frequency: 1800 });
    },
    playKo() {
      tone({ type: 'sine', from: 120, to: 34, duration: 0.7, volume: 0.95 });
      noise({ duration: 0.5, volume: 0.6, frequency: 300 });
      tone({ type: 'square', from: 90, to: 40, duration: 0.5, volume: 0.4, delay: 0.05 });
    },
    playBell() {
      tone({ type: 'sine', from: 1240, to: 1230, duration: 0.5, volume: 0.5 });
      tone({ type: 'sine', from: 1860, to: 1850, duration: 0.4, volume: 0.25, delay: 0.02 });
    },
    playSelect() {
      tone({ type: 'square', from: 660, to: 660, duration: 0.07, volume: 0.3 });
      tone({ type: 'square', from: 990, to: 990, duration: 0.09, volume: 0.3, delay: 0.07 });
    },
    playDenied() {
      tone({ type: 'square', from: 220, to: 180, duration: 0.08, volume: 0.25 });
    },
    playLand() {
      noise({ duration: 0.06, volume: 0.25, frequency: 500 });
    },
  };
}
