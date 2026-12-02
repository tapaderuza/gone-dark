// Sonar sounds, synthesised with Web Audio: no files to download, so nothing slows the load.
// Sound only ever follows a tap, and the speaker button mutes it for good on this device.
import type { Band } from '../shared/engine';

const MUTE_KEY = 'gd:muted';

let ctx: AudioContext | null = null;
let master: GainNode | null = null;

export const isMuted = (): boolean => {
  try {
    return window.localStorage.getItem(MUTE_KEY) === '1';
  } catch {
    return false;
  }
};

export const setMuted = (muted: boolean): void => {
  try {
    window.localStorage.setItem(MUTE_KEY, muted ? '1' : '0');
  } catch {
    // storage blocked: the choice lasts for this visit only
  }
  if (master) master.gain.value = muted ? 0 : 1;
};

/** Must run inside a tap handler the first time: browsers only start audio after a gesture. */
const audio = (): { ac: AudioContext; out: GainNode } | null => {
  if (typeof window === 'undefined' || !('AudioContext' in window)) return null;
  try {
    if (!ctx) {
      ctx = new AudioContext();
      master = ctx.createGain();
      master.gain.value = isMuted() ? 0 : 1;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return master ? { ac: ctx, out: master } : null;
  } catch {
    return null;
  }
};

const tone = (
  a: { ac: AudioContext; out: GainNode },
  {
    freq,
    at = 0,
    length = 1,
    volume = 0.2,
    glideTo,
    type = 'sine',
  }: {
    freq: number;
    at?: number;
    length?: number;
    volume?: number;
    glideTo?: number;
    type?: OscillatorType;
  }
): void => {
  const t = a.ac.currentTime + at;
  const osc = a.ac.createOscillator();
  const gain = a.ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (glideTo)
    osc.frequency.exponentialRampToValueAtTime(glideTo, t + length * 0.9);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(volume, t + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
  osc.connect(gain).connect(a.out);
  osc.start(t);
  osc.stop(t + length + 0.05);
};

/** Wakes the audio on the first tap, so the first ping is not lost. */
export const primeAudio = (): void => {
  if (!isMuted()) audio();
};

/** The buoy goes in the water. */
export const playSplash = (): void => {
  if (isMuted()) return;
  const a = audio();
  if (!a) return;
  tone(a, { freq: 240, glideTo: 90, length: 0.18, volume: 0.12 });
};

/** Echo delay (s) and loudness for each reading: nearer engines answer sooner and louder. */
const ECHO: Record<Exclude<Band, 0 | 4>, { delay: number; volume: number }> = {
  1: { delay: 0.14, volume: 0.16 },
  2: { delay: 0.32, volume: 0.09 },
  3: { delay: 0.55, volume: 0.045 },
};

/** The buoy pings and hears (or does not hear) the engine. */
export const playReading = (band: Band): void => {
  if (isMuted()) return;
  const a = audio();
  if (!a) return;
  if (band === 0) {
    playContact();
    return;
  }
  tone(a, { freq: 1180, length: 1.1, volume: 0.18 });
  if (band === 4) {
    // Nothing comes back: just the ping fading into the dark.
    tone(a, {
      freq: 1180,
      at: 0.02,
      length: 1.6,
      volume: 0.025,
      glideTo: 1100,
    });
    return;
  }
  const e = ECHO[band];
  tone(a, { freq: 1180, at: e.delay, length: 0.9, volume: e.volume });
  tone(a, {
    freq: 70,
    at: e.delay,
    length: 0.5,
    volume: e.volume * 0.8,
    type: 'triangle',
  });
};

/** Found the boat. */
export const playContact = (): void => {
  if (isMuted()) return;
  const a = audio();
  if (!a) return;
  tone(a, { freq: 1180, length: 0.8, volume: 0.18 });
  [784, 988, 1175, 1568].forEach((freq, i) =>
    tone(a, {
      freq,
      at: 0.18 + i * 0.11,
      length: 0.9,
      volume: 0.11,
      type: 'triangle',
    })
  );
};

/** Six buoys and no contact. */
export const playLost = (): void => {
  if (isMuted()) return;
  const a = audio();
  if (!a) return;
  tone(a, {
    freq: 392,
    glideTo: 196,
    length: 1.2,
    volume: 0.1,
    type: 'triangle',
  });
};

/** A short buzz on phones that support it. */
export const buzz = (pattern: number | number[]): void => {
  try {
    if (!isMuted()) navigator.vibrate?.(pattern);
  } catch {
    // not supported
  }
};
