// TIDE CLAW — audio. One file, one job: synthesized sound effects.
// WebAudio only, no assets. Every call is guarded: in a headless shot
// there is no AudioContext and the game must still run silently.

let ctx = null;
let muted = false;

export function setMuted(m) {
  muted = m;
}

export function isMuted() {
  return muted;
}

function ac() {
  if (muted) return null;
  if (typeof window === 'undefined' || !window.AudioContext) return null;
  if (!ctx) {
    try {
      ctx = new window.AudioContext();
    } catch {
      return null;
    }
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

function tone(freq, dur, type = 'sine', vol = 0.12, slide = 0) {
  const c = ac();
  if (!c) return;
  const t = c.currentTime;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq + slide), t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g);
  g.connect(c.destination);
  o.start(t);
  o.stop(t + dur);
}

function noise(dur, vol = 0.1, freq = 1200) {
  const c = ac();
  if (!c) return;
  const t = c.currentTime;
  const len = Math.floor(c.sampleRate * dur);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = c.createBufferSource();
  src.buffer = buf;
  const f = c.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.value = freq;
  const g = c.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  src.connect(f);
  f.connect(g);
  g.connect(c.destination);
  src.start(t);
}

export const sfx = {
  snap() {
    tone(180, 0.09, 'square', 0.14, 320);
    noise(0.06, 0.12, 2400);
  },
  shoot() {
    tone(520, 0.12, 'sine', 0.1, -260);
    noise(0.08, 0.06, 1800);
  },
  hit() {
    tone(240, 0.08, 'triangle', 0.12, 120);
  },
  hurt() {
    tone(140, 0.3, 'sawtooth', 0.16, -80);
    noise(0.2, 0.1, 500);
  },
  pearl() {
    tone(880, 0.12, 'sine', 0.1, 440);
  },
  wave() {
    tone(392, 0.14, 'sine', 0.1);
    setTimeout(() => tone(523, 0.16, 'sine', 0.1), 130);
  },
  over() {
    tone(330, 0.4, 'triangle', 0.14, -180);
    setTimeout(() => tone(220, 0.5, 'triangle', 0.12, -110), 300);
  },
};
