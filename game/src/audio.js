// 潮线守灯人 —— 程序合成音：拾取、命中、建造、受伤四种短音，首次输入后启用。
export function createAudio() {
  return { ctx: null, enabled: false };
}

export function enableAudio(audio) {
  if (audio.enabled) return;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    audio.ctx = new Ctx();
    audio.enabled = true;
  } catch {
    audio.enabled = false;
  }
}

function blip(audio, freq, dur, type, gain) {
  if (!audio.enabled || !audio.ctx) return;
  try {
    const osc = audio.ctx.createOscillator();
    const amp = audio.ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.value = freq;
    amp.gain.setValueAtTime(gain || 0.08, audio.ctx.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.001, audio.ctx.currentTime + dur);
    osc.connect(amp);
    amp.connect(audio.ctx.destination);
    osc.start();
    osc.stop(audio.ctx.currentTime + dur);
  } catch {
    // 静音失败也不影响玩法。
  }
}

export function playPickup(audio) {
  blip(audio, 660, 0.12, 'sine', 0.07);
  setTimeout(() => blip(audio, 880, 0.12, 'sine', 0.06), 70);
}

export function playHit(audio) {
  blip(audio, 180, 0.1, 'square', 0.06);
}

export function playBuild(audio) {
  blip(audio, 320, 0.09, 'triangle', 0.08);
  setTimeout(() => blip(audio, 240, 0.12, 'triangle', 0.07), 80);
}

export function playHurt(audio) {
  blip(audio, 120, 0.18, 'sawtooth', 0.06);
}
