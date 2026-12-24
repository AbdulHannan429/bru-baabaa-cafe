/**
 * Optional, zero-dependency Web Audio synthesizer for ultra-subtle café UI feedback.
 * Disabled by default — never autoplays and only creates an AudioContext after
 * the user explicitly enables sound.
 */

const STORAGE_KEY = 'bb-ui-sound-enabled';

type SoundListener = (enabled: boolean) => void;

let audioCtx: AudioContext | null = null;
let enabledState = false;
const listeners = new Set<SoundListener>();

if (typeof window !== 'undefined') {
  try {
    enabledState = window.localStorage.getItem(STORAGE_KEY) === 'true';
  } catch {
    enabledState = false;
  }
}

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtor) return null;
    try {
      audioCtx = new AudioCtor();
    } catch {
      return null;
    }
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function isSoundEnabled(): boolean {
  return enabledState;
}

export function setSoundEnabled(next: boolean): void {
  enabledState = next;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, next ? 'true' : 'false');
    } catch {
      // ignore storage errors in restricted iframes
    }
  }
  if (next) {
    const ctx = getContext();
    if (ctx) {
      playSoftTone(ctx, 520, 620, 0.055, 0.032, 'sine');
    }
  }
  listeners.forEach((fn) => fn(next));
}

export function toggleSound(): boolean {
  const next = !enabledState;
  setSoundEnabled(next);
  return next;
}

export function subscribeSound(listener: SoundListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function playSoftTone(
  ctx: AudioContext,
  startFreq: number,
  endFreq: number,
  durationSec: number,
  peakGain: number,
  type: OscillatorType
): void {
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(startFreq, now);
  osc.frequency.exponentialRampToValueAtTime(endFreq, now + durationSec);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(peakGain, now + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + durationSec + 0.01);
}

/** Gentle ceramic tick for tab switches, category pills, and carousel stepping. */
export function playUiTick(): void {
  if (!enabledState) return;
  const ctx = getContext();
  if (!ctx) return;
  playSoftTone(ctx, 360, 220, 0.04, 0.022, 'triangle');
}

/** Subtle tap chime for selecting a plate or primary menu action. */
export function playUiSelect(): void {
  if (!enabledState) return;
  const ctx = getContext();
  if (!ctx) return;
  playSoftTone(ctx, 440, 520, 0.05, 0.024, 'sine');
}

/** Soft warm harmonic swell for opening a dish detail view or print menu sheet. */
export function playUiOpen(): void {
  if (!enabledState) return;
  const ctx = getContext();
  if (!ctx) return;
  playSoftTone(ctx, 320, 480, 0.095, 0.026, 'sine');
}
