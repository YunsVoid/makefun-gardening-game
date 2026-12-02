// Verdant Vale — sound effects, synthesized live with the Web Audio API.
// No audio files are loaded, so the game stays fully offline.

let audioContext = null;

function ensureAudioContext() {
  if (!audioContext) {
    const AudioContextClass = window.AudioContext ?? window.webkitAudioContext;
    if (!AudioContextClass) return null;
    audioContext = new AudioContextClass();
  }
  if (audioContext.state === 'suspended') void audioContext.resume();
  return audioContext;
}

function playTone(muted, frequency, duration, type = 'sine', volume = 0.12, delay = 0) {
  if (muted) return;
  const ctx = ensureAudioContext();
  if (!ctx) return;
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillator.type = type;
  oscillator.frequency.value = frequency;
  gain.gain.setValueAtTime(volume, ctx.currentTime + delay);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + delay + duration);
  oscillator.connect(gain);
  gain.connect(ctx.destination);
  oscillator.start(ctx.currentTime + delay);
  oscillator.stop(ctx.currentTime + delay + duration);
}

export function playPlantSound(muted) {
  playTone(muted, 320, 0.12, 'triangle', 0.1);
  playTone(muted, 480, 0.14, 'triangle', 0.08, 0.07);
}

export function playWaterSound(muted) {
  playTone(muted, 900, 0.1, 'sine', 0.06);
  playTone(muted, 700, 0.1, 'sine', 0.05, 0.09);
  playTone(muted, 1100, 0.12, 'sine', 0.05, 0.18);
}

export function playHarvestSound(muted) {
  playTone(muted, 523, 0.12, 'sine', 0.12);
  playTone(muted, 659, 0.12, 'sine', 0.12, 0.09);
  playTone(muted, 784, 0.2, 'sine', 0.12, 0.18);
}

export function playCoinSound(muted) {
  playTone(muted, 988, 0.09, 'square', 0.05);
  playTone(muted, 1319, 0.16, 'square', 0.05, 0.08);
}

export function playDayEndSound(muted) {
  playTone(muted, 392, 0.16, 'triangle', 0.1);
  playTone(muted, 523, 0.16, 'triangle', 0.1, 0.14);
  playTone(muted, 659, 0.28, 'triangle', 0.1, 0.28);
}

export function playErrorSound(muted) {
  playTone(muted, 180, 0.15, 'sawtooth', 0.05);
}
