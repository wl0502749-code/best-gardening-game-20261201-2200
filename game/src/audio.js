// Tiny synthesised sound effects (WebAudio, no audio files). Created lazily on
// the first user gesture so browsers allow it; silent when unavailable.

let ctx = null;

function audio() {
  if (ctx) return ctx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  } catch {
    return null;
  }
  return ctx;
}

export function unlockAudio() {
  const ac = audio();
  if (ac && ac.state === 'suspended') ac.resume().catch(() => {});
}

/** A short tone: frequency slides from `from` to `to` over `dur` seconds. */
function blip(from, to, dur, type = 'sine', gain = 0.12) {
  const ac = audio();
  if (!ac) return;
  try {
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, ac.currentTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), ac.currentTime + dur);
    g.gain.setValueAtTime(gain, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
    osc.connect(g).connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + dur);
  } catch {
    // Sound is garnish; a failure must never break the game.
  }
}

export const sfx = {
  plant() { blip(320, 180, 0.12, 'triangle'); },
  water() { blip(900, 300, 0.25, 'sine', 0.08); },
  harvest() { blip(520, 880, 0.16, 'triangle'); blip(780, 1180, 0.2, 'sine', 0.08); },
  coin() { blip(990, 1320, 0.12, 'sine', 0.1); },
  weed() { blip(240, 120, 0.14, 'square', 0.06); },
  error() { blip(180, 120, 0.15, 'square', 0.07); },
  season() { blip(440, 660, 0.3, 'triangle', 0.09); blip(660, 880, 0.3, 'sine', 0.07); },
  over() { blip(392, 196, 0.6, 'triangle', 0.1); },
};
