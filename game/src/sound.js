// Gobble sounds: tiny WebAudio bleeps, synthesized at play time — no audio files.
// Every cue is one short oscillator burst so the game stays silent until the
// player first interacts (browsers require a gesture before audio starts).
export function createGobbleSounds() {
  let context = null;
  let muted = false;

  function ensureContext() {
    if (context) return context;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
    } catch {
      context = null;
    }
    return context;
  }

  function blip(frequency, seconds, type, volume, slideTo) {
    if (muted) return;
    const ctx = ensureContext();
    if (!ctx || ctx.state === 'suspended') return;
    try {
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();
      oscillator.type = type;
      oscillator.frequency.setValueAtTime(frequency, ctx.currentTime);
      if (slideTo) oscillator.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + seconds);
      gain.gain.setValueAtTime(volume, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + seconds);
      oscillator.connect(gain);
      gain.connect(ctx.destination);
      oscillator.start();
      oscillator.stop(ctx.currentTime + seconds);
    } catch {
      // Audio is decoration; a failure here must never break the game.
    }
  }

  return {
    unlock() {
      const ctx = ensureContext();
      if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    },
    gobble() {
      blip(320, 0.09, 'square', 0.08, 520);
      setTimeout(() => blip(280, 0.08, 'square', 0.06, 420), 70);
    },
    jump() { blip(300, 0.14, 'sine', 0.09, 640); },
    dash() { blip(520, 0.12, 'sawtooth', 0.05, 980); },
    corn() { blip(880, 0.1, 'sine', 0.09, 1320); },
    thud() { blip(140, 0.18, 'triangle', 0.12, 70); },
    spotted() {
      blip(660, 0.12, 'square', 0.09, 660);
      setTimeout(() => blip(880, 0.14, 'square', 0.09, 880), 120);
    },
    caught() {
      blip(392, 0.16, 'sawtooth', 0.1, 300);
      setTimeout(() => blip(311, 0.2, 'sawtooth', 0.1, 220), 150);
      setTimeout(() => blip(233, 0.34, 'sawtooth', 0.1, 150), 320);
    },
    escaped() {
      [523, 659, 784, 1047].forEach((note, i) => setTimeout(() => blip(note, 0.22, 'sine', 0.1), i * 130));
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
  };
}
