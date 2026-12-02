// Tiny WebAudio synth: every sound is an oscillator blip, no audio files.
const Sound = (() => {
  let ctx = null;
  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === "suspended") ctx.resume();
    return ctx;
  }
  function blip(freqA, freqB, seconds, type, gain) {
    const c = ensure();
    if (!c) return;
    const t = c.currentTime;
    const osc = c.createOscillator();
    const amp = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqA, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqB), t + seconds);
    amp.gain.setValueAtTime(gain, t);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
    osc.connect(amp).connect(c.destination);
    osc.start(t);
    osc.stop(t + seconds);
  }
  return {
    unlock() { ensure(); },
    shoot() { blip(880, 220, 0.08, "square", 0.05); },
    boom() { blip(300, 40, 0.25, "sawtooth", 0.12); },
    graze() { blip(1320, 1760, 0.07, "sine", 0.06); },
    hurt() { blip(200, 30, 0.4, "sawtooth", 0.16); },
    wave() { blip(440, 880, 0.18, "triangle", 0.09); },
    over() { blip(392, 98, 0.7, "triangle", 0.12); },
  };
})();
