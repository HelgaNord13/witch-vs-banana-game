let ctx: AudioContext | null = null;
let muted = false;
let noiseBuf: AudioBuffer | null = null;

export function initAudio() {
  try {
    if (!ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
    }
    if (ctx.state === "suspended") void ctx.resume();
  } catch {
    /* ignore */
  }
}

export function setMuted(m: boolean) {
  muted = m;
}
export function isMuted() {
  return muted;
}

function tone(
  freq: number,
  dur: number,
  type: OscillatorType = "square",
  vol = 0.08,
  slideTo?: number,
  delay = 0
) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noise(dur: number, vol = 0.1, lowpass = 1200) {
  if (!ctx || muted) return;
  if (!noiseBuf) {
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const t0 = ctx.currentTime;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  const f = ctx.createBiquadFilter();
  f.type = "lowpass";
  f.frequency.value = lowpass;
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(f).connect(g).connect(ctx.destination);
  src.start(t0);
  src.stop(t0 + dur + 0.02);
}

export const sfx = {
  shootWitch() {
    tone(720, 0.14, "triangle", 0.07, 1300);
  },
  shootGirl() {
    tone(900, 0.16, "sine", 0.08, 420);
  },
  swing() {
    noise(0.14, 0.09, 2500);
    tone(300, 0.12, "sawtooth", 0.04, 120);
  },
  hitBanana() {
    tone(200, 0.09, "square", 0.08, 90);
    noise(0.06, 0.05, 1800);
  },
  crit() {
    tone(520, 0.1, "square", 0.08, 900);
    tone(780, 0.14, "square", 0.07, 1200, 0.07);
  },
  hurt() {
    tone(280, 0.28, "sawtooth", 0.1, 70);
    noise(0.12, 0.08, 800);
  },
  dash() {
    noise(0.16, 0.07, 3500);
  },
  slip() {
    tone(900, 0.4, "sine", 0.08, 200);
    tone(300, 0.3, "triangle", 0.06, 900, 0.1);
  },
  bananaSlip() {
    tone(200, 0.35, "sine", 0.1, 800);
    tone(700, 0.2, "square", 0.06, 300, 0.25);
  },
  charge() {
    tone(110, 0.55, "sawtooth", 0.07, 320);
  },
  roar() {
    tone(90, 0.6, "sawtooth", 0.12, 40);
    noise(0.5, 0.1, 600);
  },
  throwPeel() {
    tone(500, 0.18, "triangle", 0.06, 800);
  },
  spray() {
    tone(660, 0.1, "square", 0.04, 440);
  },
  slam() {
    noise(0.45, 0.2, 400);
    tone(80, 0.4, "sine", 0.18, 35);
  },
  special() {
    tone(300, 0.6, "triangle", 0.1, 1200);
    tone(450, 0.6, "sine", 0.08, 1800, 0.05);
    noise(0.4, 0.06, 3000);
  },
  wail() {
    tone(700, 0.8, "sawtooth", 0.06, 500);
    tone(710, 0.8, "sine", 0.1, 520);
    noise(0.5, 0.06, 1500);
  },
  heal() {
    tone(520, 0.12, "triangle", 0.08);
    tone(780, 0.18, "triangle", 0.08, undefined, 0.1);
  },
  ready() {
    tone(660, 0.1, "square", 0.05);
    tone(990, 0.16, "square", 0.05, undefined, 0.09);
  },
  win() {
    [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.22, "square", 0.07, undefined, i * 0.13));
  },
  lose() {
    [392, 330, 262, 196].forEach((f, i) => tone(f, 0.3, "triangle", 0.09, undefined, i * 0.18));
  },
  start() {
    tone(440, 0.1, "square", 0.06);
    tone(660, 0.18, "square", 0.06, undefined, 0.1);
  },
  tick() {
    tone(900, 0.05, "square", 0.04);
  },
  factShoot() {
    tone(880, 0.1, "triangle", 0.07, 1320);
    tone(1320, 0.08, "sine", 0.05, 1760, 0.06);
  },
  factHit() {
    tone(720, 0.2, "sine", 0.08, 300);
    tone(420, 0.16, "triangle", 0.06, 620, 0.1);
  },
  pop() {
    noise(0.1, 0.06, 2600);
    tone(260, 0.16, "sine", 0.1, 760);
  },
  splash() {
    noise(0.16, 0.07, 1400);
    tone(520, 0.1, "sine", 0.04, 260);
  },
  giggle() {
    tone(1100, 0.07, "triangle", 0.06, 1500);
    tone(1400, 0.07, "triangle", 0.06, 1800, 0.09);
    tone(1250, 0.08, "triangle", 0.05, 1650, 0.18);
  },
  shootDog() {
    tone(160, 0.14, "sine", 0.09, 330);
    noise(0.07, 0.04, 900);
  },
  poopHit() {
    noise(0.14, 0.09, 520);
    tone(150, 0.14, "sine", 0.09, 60);
  },
  bark() {
    tone(420, 0.09, "square", 0.08, 240);
    tone(330, 0.13, "sawtooth", 0.06, 160, 0.11);
  },
  lick() {
    tone(1000, 0.06, "sine", 0.05, 1500);
    tone(1300, 0.05, "sine", 0.04, 900, 0.07);
  },
  avoShoot() {
    tone(220, 0.18, "sine", 0.09, 90);
    noise(0.12, 0.05, 700);
  },
  whip() {
    noise(0.18, 0.1, 3200);
    tone(520, 0.14, "sawtooth", 0.05, 160);
  },
  pitCharge() {
    tone(70, 1.4, "sawtooth", 0.07, 190);
    tone(140, 1.4, "sine", 0.06, 380, 0.1);
  },
  pitSlam() {
    noise(0.7, 0.28, 300);
    tone(60, 0.6, "sine", 0.22, 28);
    tone(110, 0.3, "square", 0.08, 40);
  },
  sigh() {
    tone(260, 0.7, "triangle", 0.09, 90);
    noise(0.4, 0.05, 500);
  },
  skin() {
    tone(600, 0.08, "triangle", 0.07, 900);
  },
};
