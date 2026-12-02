// Sound, synthesised in code (WebAudio oscillators, no files): a click for picking a
// tile, a bright arpeggio for a forged word, a low buzz for a wrong forge, and a little
// fanfare for the end of a game. The context is created on the first user gesture, so a
// page opened only for a screenshot stays silent; M mutes and unmutes.

export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context !== null) return context;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
    } catch {
      context = null;
    }
    return context;
  }

  function note(frequency, at, length, type, gain) {
    const ctx = ensure();
    if (ctx === null || muted) return;
    try {
      const oscillator = ctx.createOscillator();
      const amp = ctx.createGain();
      oscillator.type = type;
      oscillator.frequency.value = frequency;
      amp.gain.setValueAtTime(0, ctx.currentTime + at);
      amp.gain.linearRampToValueAtTime(gain, ctx.currentTime + at + 0.01);
      amp.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + at + length);
      oscillator.connect(amp);
      amp.connect(ctx.destination);
      oscillator.start(ctx.currentTime + at);
      oscillator.stop(ctx.currentTime + at + length + 0.05);
    } catch {
      // Sound is garnish: a failed note never stops the game.
    }
  }

  return {
    /** Call on any user gesture, so the context is allowed to start. */
    unlock() {
      const ctx = ensure();
      if (ctx !== null && ctx.state === 'suspended') ctx.resume().catch(() => {});
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    get muted() {
      return muted;
    },
    pick() {
      note(660, 0, 0.08, 'triangle', 0.08);
    },
    forge() {
      note(523, 0, 0.12, 'triangle', 0.1);
      note(659, 0.09, 0.12, 'triangle', 0.1);
      note(784, 0.18, 0.22, 'triangle', 0.12);
    },
    wrong() {
      note(180, 0, 0.18, 'sawtooth', 0.05);
      note(140, 0.1, 0.2, 'sawtooth', 0.05);
    },
    win() {
      note(523, 0, 0.14, 'triangle', 0.1);
      note(659, 0.12, 0.14, 'triangle', 0.1);
      note(784, 0.24, 0.14, 'triangle', 0.1);
      note(1047, 0.36, 0.3, 'triangle', 0.12);
    },
  };
}
