// Small synthesized cabinet: mechanical clicks, brass dings and a low room tone.
// Audio is optional — if the browser refuses a context the game plays on silently.

export function createAudio() {
  let ctx = null;
  let master = null;
  let muted = false;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.22;
      master.connect(ctx.destination);
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function tone(freq, dur, type = 'sine', gain = 0.5, slide = 0, delay = 0) {
    if (muted) return;
    const c = ensure();
    if (!c || c.state === 'suspended') {
      if (c && c.state === 'suspended') c.resume().catch(() => {});
      if (!c) return;
    }
    const t0 = c.currentTime + delay;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(30, freq), t0);
    if (slide !== 0) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.001, gain), t0 + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noise(dur, gain = 0.2, freq = 1200) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    const len = Math.max(1, Math.floor(c.sampleRate * dur));
    const buffer = c.createBuffer(1, len, c.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buffer;
    const filter = c.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq;
    filter.Q.value = 0.8;
    const g = c.createGain();
    g.gain.value = gain;
    src.connect(filter);
    filter.connect(g);
    g.connect(master);
    src.start();
  }

  return {
    unlock: () => {
      const c = ensure();
      if (c && c.state === 'suspended') c.resume().catch(() => {});
    },
    toggleMute: () => (muted = !muted),
    isMuted: () => muted,
    flipper: () => {
      noise(0.035, 0.1, 900);
      tone(150, 0.05, 'square', 0.15, -40);
    },
    launch: () => {
      tone(120, 0.32, 'sawtooth', 0.18, 700);
      noise(0.18, 0.12, 1800);
    },
    bumper: () => {
      tone(220, 0.09, 'square', 0.2, -70);
      tone(660, 0.14, 'triangle', 0.24, 120);
    },
    sling: () => tone(300, 0.05, 'square', 0.12, -80),
    case: () => {
      tone(880, 0.09, 'triangle', 0.3);
      tone(1320, 0.12, 'sine', 0.18, 60, 0.02);
    },
    lot: () => {
      tone(523, 0.1, 'triangle', 0.3);
      tone(659, 0.1, 'triangle', 0.3, 0, 0.08);
      tone(784, 0.16, 'triangle', 0.3, 0, 0.16);
    },
    grand: () => {
      [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.22, 'sine', 0.35, 0, i * 0.09));
    },
    ramp: () => tone(330, 0.22, 'sine', 0.22, 440),
    drain: () => tone(220, 0.4, 'sine', 0.28, -120),
    cash: () => {
      tone(1568, 0.07, 'square', 0.16);
      tone(2093, 0.12, 'square', 0.12, 0, 0.06);
    },
    tilt: () => tone(70, 0.5, 'sawtooth', 0.3, -20),
    select: () => tone(520, 0.04, 'square', 0.1),
    nudge: () => noise(0.06, 0.14, 500),
    close: () => {
      tone(196, 0.3, 'sine', 0.3);
      tone(147, 0.5, 'sine', 0.3, 0, 0.14);
    },
  };
}
