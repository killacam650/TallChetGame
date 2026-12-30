// Every sound is made here from scratch: no audio files.
// instruments() makes the noises, MUSIC holds the tune, and createSound()
// connects both to the page.
import { strideOver } from "./chet.js";
import { CONFIG } from "./config.js";

const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);
const VOWELS = { a: [760, 1250], o: [480, 880], u: [330, 760], e: [540, 1850], i: [300, 2250] };

export function instruments(ac, out) {
  const hiss = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
  const data = hiss.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

  // hold: how much of the sound stays at full level before it fades.
  const shape = (t, d, level, attack = 0.005, hold = 0) => {
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(level, t + Math.min(attack, d * 0.5));
    if (hold) g.gain.setValueAtTime(level, t + Math.max(d * hold, Math.min(attack, d * 0.5) + 0.001));
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    return g;
  };
  const filter = (type, f, q = 1) => {
    const n = ac.createBiquadFilter();
    n.type = type;
    n.frequency.value = f;
    n.Q.value = q;
    return n;
  };
  const chain = (...nodes) => nodes.reduce((a, b) => (a.connect(b), b));

  /** pitch: one frequency, or [[seconds, frequency], ...] to slide between. */
  function tone(type, pitch, t, d, level, { attack, hold, cut, vibrato, to = out } = {}) {
    const o = ac.createOscillator();
    o.type = type;
    if (Array.isArray(pitch)) {
      o.frequency.setValueAtTime(pitch[0][1], t);
      for (const [at, f] of pitch.slice(1)) o.frequency.exponentialRampToValueAtTime(f, t + at);
    } else o.frequency.setValueAtTime(pitch, t);
    if (vibrato) {
      const [rate, depth, delay = 0] = vibrato;
      const wob = ac.createOscillator(), amount = ac.createGain();
      wob.frequency.value = rate;
      amount.gain.setValueAtTime(0, t);
      amount.gain.linearRampToValueAtTime(depth, t + delay + 0.03);
      chain(wob, amount, o.frequency);
      wob.start(t);
      wob.stop(t + d);
    }
    const g = shape(t, d, level, attack, hold);
    if (cut) chain(o, filter(...cut), g, to);
    else chain(o, g, to);
    o.start(t);
    o.stop(t + d + 0.02);
  }
  function noise(t, d, level, type, f, q = 1, f2 = f, attack, hold) {
    const n = ac.createBufferSource();
    n.buffer = hiss;
    n.loop = true;
    const band = filter(type, f, q);
    band.frequency.setValueAtTime(f, t);
    band.frequency.exponentialRampToValueAtTime(f2, t + d);
    chain(n, band, shape(t, d, level, attack, hold), out);
    n.start(t, Math.random() * 0.5);
    n.stop(t + d + 0.02);
  }
  /** A cartoon voice. parts: [start pitch, end pitch, vowel, seconds]. */
  function voice(t, parts, level = 0.5) {
    for (const [f1, f2, vowel, d] of parts) {
      const o = ac.createOscillator();
      o.type = "sawtooth";
      o.frequency.setValueAtTime(f1, t);
      o.frequency.exponentialRampToValueAtTime(f2, t + d);
      const g = shape(t, d, level, 0.025, 0.6);
      for (const [i, f] of VOWELS[vowel].entries()) {
        const mouth = filter("bandpass", f, 6), loud = ac.createGain();
        loud.gain.value = i ? 1.2 : 2.4;
        chain(o, mouth, loud, g);
      }
      g.connect(out);
      o.start(t);
      o.stop(t + d + 0.02);
      t += d * 0.92;
    }
  }
  const crack = (t) => {
    for (const [dt, l] of [[0, 0.8], [0.035, 0.5], [0.06, 0.7]]) noise(t + dt, 0.03, l, "bandpass", 2400, 2);
  };
  const whistleUp = (t, d = 0.3, from = 420, to = 1500) => tone("sine", [[0, from], [d, to]], t, d + 0.05, 0.16, { hold: 0.8, vibrato: [9, 18] });
  const spring = (t, level = 0.4, base = 150) => tone("triangle", [[0, base], [0.08, base * 2.6], [0.6, base * 1.3]], t, 0.75, level, { vibrato: [17, 70] });
  const tweet = (t, f = 2700) => {
    for (let i = 0; i < 3; i++) tone("sine", [[0, f], [0.03, f * 1.35], [0.07, f * 0.95]], t + i * 0.1, 0.08, 0.1);
  };

  const zap = (t, i) => { // electricity, then his opinion of it
    tone("sawtooth", 110 + i * 25, t, 0.36, 0.45, { hold: 0.8, cut: ["highpass", 900, 2], vibrato: [47, 60] });
    noise(t, 0.34, 0.3, "bandpass", 3600, 2);
    whistleUp(t + 0.06, 0.3, 400 + i * 130, 1200 + i * 300);
    voice(t + 0.1, [[300 + i * 60, 620 + i * 70, "a", 0.34]], 0.38);
  };

  const effects = {
    coin: (t, { streak = 0 } = {}) => {
      const up = 2 ** (Math.min(streak, 7) / 12);
      tone("square", 988 * up, t, 0.07, 0.1);
      tone("square", 1319 * up, t + 0.06, 0.2, 0.1);
    },
    shave: (t, { combo = 1 } = {}) => {
      noise(t, 0.2, 0.35, "bandpass", 900, 2, 4200, 0.05);
      for (let i = 0; i <= combo; i++) tone("triangle", hz(77 + [0, 4, 7, 12, 16, 19][i]), t + 0.07 + i * 0.06, 0.18, 0.2);
    },
    bonk: (t, { kind = "door" } = {}) => {
      if (kind === "door") {
        tone("sine", [[0, 330], [0.12, 120]], t, 0.22, 0.9);
        noise(t, 0.05, 0.6, "bandpass", 800, 1.5);
      } else if (kind === "roof") {
        tone("sine", [[0, 210], [0.2, 80]], t, 0.35, 0.9);
        tone("square", [[0, 260], [0.3, 236]], t, 0.4, 0.12, { cut: ["bandpass", 700, 3] });
      } else if (kind === "bouquet") {
        noise(t, 0.16, 0.7, "bandpass", 1500, 0.8, 500);
        tone("sine", [[0, 260], [0.1, 110]], t, 0.16, 0.6);
      } else if (kind === "drape") {
        noise(t, 0.2, 0.9, "lowpass", 700, 1, 180);
        tone("sine", [[0, 190], [0.16, 75]], t, 0.28, 0.8);
      } else if (kind === "lights") {
        for (let i = 0; i < 6; i++) tone("sine", 1700 + ((i * 733) % 1900), t + i * 0.035, 0.3, 0.13);
        tone("sine", [[0, 330], [0.1, 140]], t, 0.16, 0.6);
      } else if (kind === "bridge") {
        for (const [f, l] of [[98, 0.5], [233, 0.35], [391, 0.25], [932, 0.12]]) tone("sine", [[0, f], [0.9, f * 0.97]], t, 1.1, l);
        noise(t, 0.06, 0.6, "bandpass", 1200, 1.5);
      } else if (kind === "crane") {
        tone("sine", [[0, 240], [0.1, 95]], t, 0.2, 0.9);
        for (let i = 0; i < 4; i++) tone("sine", [[0, 210 + i * 60], [0.1, 420 + i * 40]], t + 0.16 + i * 0.11, 0.12, 0.25); // slosh
      } else if (kind === "blimp") {
        tone("triangle", [[0, 130], [0.06, 300], [0.45, 170]], t, 0.5, 0.6, { vibrato: [15, 40] });
        tone("sawtooth", [[0, 900], [0.12, 1500], [0.3, 1100]], t + 0.05, 0.3, 0.12, { cut: ["bandpass", 1700, 5] });
      } else if (kind === "meteor") {
        noise(t, 0.5, 1, "lowpass", 900, 1, 90);
        tone("sine", [[0, 160], [0.3, 38]], t, 0.45, 1);
      } else if (kind === "astronaut") {
        tone("sine", [[0, 300], [0.1, 130]], t, 0.18, 0.7);
        voice(t + 0.03, [[520, 700, "e", 0.12]], 0.3);
      } else {
        for (const [f, l] of [[523, 0.3], [1410, 0.2], [2260, 0.12]]) tone("sine", f, t, 0.6, l);
        tone("sine", [[0, 330], [0.1, 140]], t, 0.18, 0.7);
      }
      voice(t + 0.07, [[330, 480, "a", 0.13], [470, 190, "u", 0.28]], 0.42);
      tweet(t + 0.6);
      tweet(t + 0.95, 2350);
    },
    backOut: (t) => {
      crack(t);
      spring(t + 0.03, 0.3, 190);
      voice(t + 0.08, [[260, 560, "a", 0.22], [560, 230, "a", 0.35]], 0.42);
    },
    creak: (t, { strain = 0 } = {}) => tone("sawtooth", [[0, 95 + strain * 60], [0.07, 150 + strain * 130]], t, 0.09, 0.5, { hold: 0.6, cut: ["bandpass", 900, 3] }),
    lose: (t) => { // sad trombone
      [[58, 0.34], [57, 0.34], [56, 0.34], [55, 1.1]].forEach(([n, d], i) => {
        const at = t + i * 0.36, f = hz(n);
        tone("sawtooth", [[0, f * 0.94], [0.06, f], [d, i === 3 ? f * 0.86 : f * 0.98]], at, d, 0.26, { attack: 0.04, hold: 0.75, cut: ["lowpass", 1150, 3], vibrato: i === 3 ? [5.5, 9, 0.2] : undefined });
      });
    },
    win: (t) => {
      [[65, 0, 0.13], [69, 0.13, 0.13], [72, 0.26, 0.13], [77, 0.39, 0.26], [74, 0.65, 0.13], [77, 0.78, 0.7]].forEach(([n, at, d]) => {
        for (const [shift, l] of [[0, 0.16], [-5, 0.09], [-12, 0.12]]) tone("sawtooth", hz(n + shift), t + at, d + 0.06, l * 0.8, { attack: 0.02, hold: 0.7, cut: ["lowpass", 2400, 1] });
      });
      whistleUp(t + 0.85, 0.35, 500, 2000);
    },
    // Opening
    doorCreak: (t) => tone("sawtooth", [[0, 190], [0.25, 330], [0.6, 210]], t, 0.65, 0.4, { hold: 0.7, cut: ["bandpass", 1300, 4], vibrato: [23, 22] }),
    glug: (t) => { for (let i = 0; i < 3; i++) tone("sine", [[0, 190 + i * 45], [0.11, 390 + i * 70]], t + i * 0.23, 0.14, 0.5); },
    burp: (t) => tone("sawtooth", [[0, 92], [0.16, 120], [0.5, 62]], t, 0.52, 0.34, { attack: 0.03, hold: 0.65, cut: ["lowpass", 620, 5], vibrato: [31, 24] }),
    homeTime: (t) => voice(t, [[170, 150, "o", 0.2], [190, 130, "a", 0.3]], 0.42),
    clink: (t) => { for (const f of [2093, 3170, 4430]) tone("sine", f, t, 0.35, 0.12); },
    // Growth spurt
    rumble: (t) => { for (let i = 0; i < 12; i++) noise(t + i * 0.07, 0.06, 1.6, "bandpass", 420 + (i % 2) * 190, 5); },
    uhOh: (t) => voice(t, [[230, 220, "u", 0.17], [165, 140, "o", 0.32]], 0.5),
    crick: (t) => { crack(t); whistleUp(t + 0.02, 0.28, 380, 1150); voice(t + 0.12, [[290, 520, "a", 0.3]], 0.36); },
    crack: (t) => { crack(t); whistleUp(t + 0.02, 0.28, 520, 1550); voice(t + 0.12, [[340, 640, "a", 0.3]], 0.36); },
    sproing: (t) => { crack(t); spring(t, 0.5); tone("sine", [[0, 330], [0.12, 120]], t + 0.08, 0.22, 0.8); voice(t + 0.12, [[420, 760, "a", 0.2], [740, 240, "o", 0.36]], 0.38); },
    pop: (t) => { tone("sine", [[0, 260], [0.05, 1300]], t, 0.09, 0.7); tone("sine", [[0, 320], [0.05, 1500]], t + 0.09, 0.09, 0.6); voice(t + 0.12, [[420, 300, "e", 0.25]], 0.3); },
    cheese: (t) => { for (const f of [225, 285, 340]) voice(t, [[f, f * 1.08, "i", 0.62]], 0.2); },
    flash: (t) => { noise(t, 0.03, 0.7, "bandpass", 3200, 2); noise(t + 0.05, 0.03, 0.5, "bandpass", 2100, 2); tone("sine", [[0, 1900], [0.7, 6500]], t + 0.1, 0.75, 0.025); },
    creeeak: (t) => { crack(t); tone("sawtooth", [[0, 150], [0.45, 620]], t, 0.5, 0.42, { hold: 0.7, cut: ["bandpass", 1300, 3], vibrato: [19, 26] }); voice(t + 0.14, [[300, 720, "a", 0.42]], 0.3); },
    dong: (t) => { for (const [f, l, d] of [[262, 0.5, 1.7], [527, 0.28, 1.2], [785, 0.2, 0.9], [1310, 0.1, 0.5]]) tone("sine", f, t, d, l); tweet(t + 0.55); },
    snap: (t) => { crack(t); tone("sine", [[0, 1500], [0.16, 260]], t, 0.2, 0.3); spring(t + 0.1, 0.42, 130); voice(t + 0.16, [[640, 240, "o", 0.4]], 0.38); },
    fwoomp: (t) => { tone("sawtooth", [[0, 70], [0.2, 190]], t, 0.28, 0.4, { hold: 0.6, cut: ["lowpass", 700, 3] }); noise(t, 0.2, 0.4, "lowpass", 900, 1, 250); tone("sine", [[0, 700], [0.09, 1250], [0.18, 820]], t + 0.22, 0.2, 0.16); },
    photo: (t) => { noise(t, 0.35, 0.3, "bandpass", 900, 2, 2600, 0.05, 0.6); tone("triangle", hz(84), t + 0.36, 0.3, 0.2); tone("triangle", hz(89), t + 0.46, 0.4, 0.2); },
    powerCut: (t) => { noise(t, 0.12, 0.6, "bandpass", 3000, 1, 700); tone("sawtooth", [[0, 420], [0.9, 38]], t + 0.05, 0.95, 0.3, { hold: 0.6, cut: ["lowpass", 1300, 2] }); for (const f of [230, 290, 350]) voice(t + 0.7, [[f, f * 1.25, "u", 0.5]], 0.13); },
    powerUp: (t) => { tone("sawtooth", [[0, 60], [0.45, 720]], t, 0.5, 0.24, { hold: 0.7, cut: ["lowpass", 1800, 2] }); for (const f of [260, 330, 392]) voice(t + 0.35, [[f, f * 1.4, "e", 0.45]], 0.15); },
    aww: (t) => { tone("sine", [[0, 300], [0.08, 150]], t, 0.12, 0.5); for (const f of [330, 415, 494]) voice(t + 0.1, [[f * 0.9, f * 1.1, "a", 0.3], [f * 1.1, f * 0.8, "o", 0.55]], 0.16); },
    // San Francisco
    skate: (t) => { for (let i = 0; i < 22; i++) noise(t + i * 0.1, 0.05, 0.35 - i * 0.01, "bandpass", 520 - i * 12, 3); tone("sine", [[0, 620], [2.3, 210]], t, 2.35, 0.05, { hold: 0.8 }); },
    roomy: (t) => voice(t, [[190, 230, "o", 0.2], [240, 200, "u", 0.24], [200, 160, "i", 0.24]], 0.36),
    chime: (t) => { tone("sine", hz(88), t, 0.3, 0.2); tone("sine", hz(81), t + 0.16, 0.5, 0.2); },
    plug: (t) => { noise(t, 0.04, 0.7, "bandpass", 1500, 2); tone("sawtooth", [[0, 60], [0.35, 120]], t + 0.05, 0.4, 0.2, { hold: 0.8, cut: ["lowpass", 500, 2] }); },
    bzzt: (t) => zap(t, 0),
    zap: (t) => zap(t, 1),
    kazap: (t) => { zap(t, 2); spring(t + 0.1, 0.4); },
    crunch: (t) => { for (let i = 0; i < 6; i++) noise(t + i * 0.035, 0.05, 0.9 - i * 0.1, "bandpass", 1700 - i * 210, 1.4); tone("sine", [[0, 170], [0.2, 45]], t, 0.35, 0.9); tone("sine", [[0, 1300], [0.9, 420]], t + 0.35, 0.95, 0.07, { hold: 0.7, vibrato: [7, 40] }); },
    quake: (t) => { noise(t, 2.6, 1.1, "lowpass", 150, 1, 70, 0.2, 0.7); for (let i = 0; i < 18; i++) tone("sine", 1500 + ((i * 617) % 1500), t + 0.15 + i * 0.12, 0.09, 0.05); voice(t + 0.25, [[260, 420, "o", 0.16], [330, 480, "o", 0.16], [420, 240, "o", 0.4]], 0.34); },
    phew: (t) => { noise(t, 0.6, 0.22, "bandpass", 1700, 1.5, 600, 0.05, 0.4); tone("triangle", hz(77), t + 0.4, 0.2, 0.2); tone("triangle", hz(84), t + 0.52, 0.35, 0.2); },
    ticket: (t) => { for (let i = 0; i < 4; i++) noise(t + i * 0.05, 0.03, 0.4, "highpass", 3000); voice(t + 0.22, [[250, 270, "o", 0.18], [265, 120, "a", 0.7]], 0.42); },
    // The Moon
    creakDown: (t) => tone("sawtooth", [[0, 260], [0.4, 110]], t, 0.45, 0.4, { hold: 0.7, cut: ["bandpass", 1000, 3], vibrato: [19, 20] }),
    beep: (t) => tone("square", 880, t, 0.16, 0.12),
    launch: (t) => { noise(t, 3.2, 1, "lowpass", 260, 1, 900, 0.1, 0.8); tone("sawtooth", [[0, 45], [3, 190]], t, 3.2, 0.18, { hold: 0.8, cut: ["lowpass", 600, 2] }); voice(t + 0.2, [[300, 700, "a", 0.5], [700, 640, "a", 0.8], [640, 300, "a", 0.5]], 0.3); },
    kaboom: (t) => { noise(t, 0.6, 1, "lowpass", 1300, 1, 90); tone("sine", [[0, 150], [0.35, 34]], t, 0.5, 1); whistleUp(t + 0.1, 0.32, 420, 1600); voice(t + 0.16, [[380, 720, "a", 0.3]], 0.34); },
    thud: (t) => { tone("sine", [[0, 130], [0.2, 40]], t, 0.35, 1); noise(t, 0.3, 0.5, "lowpass", 500, 1, 100); spring(t + 0.05, 0.3, 110); },
    incoming: (t) => { for (const at of [0, 0.11]) tone("square", 1480, t + at, 0.07, 0.08); tone("sine", [[0, 2400], [1, 320]], t + 0.2, 1.05, 0.08, { hold: 0.8 }); },
    storm: (t) => { for (let i = 0; i < 4; i++) tone("sawtooth", [[0, 430], [0.24, 880], [0.48, 430]], t + i * 0.5, 0.5, 0.11, { hold: 0.9, cut: ["lowpass", 1900, 1] }); noise(t, 1.4, 0.6, "lowpass", 300, 1, 90); },
    heckle: (t) => { // several little voices, all laughing at him
      const base = 420 + Math.random() * 240;
      for (let v = 0; v < 3; v++) for (let i = 0; i < 5; i++) voice(t + v * 0.05 + i * 0.13, [[(base + v * 130) * (1 - i * 0.035), (base + v * 130) * (0.86 - i * 0.035), v % 2 ? "e" : "a", 0.1]], 0.12);
    },
    relief: (t) => { voice(t, [[300, 330, "a", 0.3], [330, 150, "a", 1.1]], 0.4); noise(t + 0.4, 1, 0.12, "bandpass", 1300, 1.5, 500, 0.1, 0.4); },
    ping: (t) => tone("sine", [[0, 2600], [0.5, 3300]], t, 0.55, 0.14),
    tweet: (t) => tweet(t),
    sigh: (t) => voice(t, [[210, 170, "o", 0.24], [180, 160, "i", 0.18], [170, 105, "e", 0.45]], 0.4),
    busHorn: (t) => { for (const at of [0, 0.24]) for (const f of [349, 440]) tone("sawtooth", f, t + at, at ? 0.42 : 0.16, 0.13, { attack: 0.02, hold: 0.85, cut: ["lowpass", 1700, 1] }); },
    brakes: (t) => { noise(t, 0.7, 0.09, "highpass", 3400, 1, 2200, 0.05, 0.5); tone("sine", [[0, 2300], [0.6, 1850]], t, 0.6, 0.04); },
  };

  // The band.
  const band = {
    tuba: (t, n, d) => { tone("triangle", [[0, hz(n) * 0.9], [0.05, hz(n)]], t, d, 0.42, { attack: 0.02, hold: 0.35 }); tone("sawtooth", hz(n), t, d, 0.17, { attack: 0.02, hold: 0.35, cut: ["lowpass", 800, 2] }); },
    pah: (t, notes) => notes.forEach((n) => tone("square", hz(n), t, 0.13, 0.05, { cut: ["lowpass", 1900, 1] })),
    kazoo: (t, n, d) => {
      const f = hz(n);
      for (const [band, l] of [[1050, 0.24], [2500, 0.17]]) tone("sawtooth", [[0, f * 0.93], [0.05, f]], t, d, l, { attack: 0.02, hold: 0.75, cut: ["bandpass", band, 1.6], vibrato: [6.5, f * 0.014, 0.12] });
    },
    whistle: (t, n, d) => tone("sine", [[0, hz(n) * 0.96], [0.06, hz(n)]], t, d, 0.15, { attack: 0.03, hold: 0.75, vibrato: [6, hz(n) * 0.012, 0.1] }),
    accordion: (t, n, d) => { for (const cents of [-9, 9]) for (const [up, l] of [[0, 0.075], [12, 0.03]]) tone("sawtooth", hz(n + up + cents / 100), t, d, l, { attack: 0.03, hold: 0.8, cut: ["lowpass", 2600, 1] }); },
    surf: (t, n, d) => { for (let at = 0; at < d - 0.03; at += 0.085) tone("sawtooth", hz(n), t + at, 0.1, 0.17, { cut: ["lowpass", 2100, 5] }); },
    theremin: (t, n, d) => tone("sine", [[0, hz(n) * 0.88], [0.09, hz(n)]], t, d * 1.08, 0.17, { attack: 0.04, hold: 0.85, vibrato: [7.5, hz(n) * 0.032, 0.03] }),
    clap: (t) => { for (const dt of [0, 0.012, 0.026]) noise(t + dt, 0.07, 0.24, "bandpass", 1500, 1.2); },
    block: (t, f = 1100) => tone("sine", [[0, f], [0.03, f * 0.8]], t, 0.05, 0.22),
    hat: (t, l = 0.09) => noise(t, 0.04, l, "highpass", 7000),
    snare: (t) => noise(t, 0.1, 0.2, "bandpass", 1900, 0.8),
    bell: (t) => { tone("square", 562, t, 0.12, 0.06); tone("square", 845, t, 0.1, 0.05); },
  };
  return { effects, band, tone };
}

// ---- The theme: "Mind Your Head" -------------------------------------------
// One line per bar. Notes are [midi, beats], and 0 is a rest.
const TUNE = [
  ["F", [72, 1], [77, 0.5], [77, 0.5], [81, 1], [77, 1]],
  ["F", [72, 0.5], [74, 0.5], [72, 0.5], [69, 0.5], [72, 2]],
  ["C", [76, 1], [79, 0.5], [79, 0.5], [82, 1], [79, 1]],
  ["F", [81, 0.5], [79, 0.5], [77, 0.5], [76, 0.5], [77, 1], [0, 1]],
  ["F", [72, 1], [77, 0.5], [77, 0.5], [81, 1], [84, 1]],
  ["D", [84, 0.5], [81, 0.5], [78, 0.5], [81, 0.5], [78, 2]],
  ["GC", [79, 0.5], [81, 0.5], [83, 1], [82, 0.5], [79, 0.5], [76, 1]],
  ["F", [77, 1], [72, 0.5], [74, 0.5], [77, 1], [0, 1]],
  ["B", [74, 1.5], [74, 0.5], [77, 1], [82, 1]],
  ["B", [81, 0.5], [79, 0.5], [77, 0.5], [79, 0.5], [74, 2]],
  ["F", [72, 1.5], [72, 0.5], [77, 1], [81, 1]],
  ["F", [79, 0.5], [77, 0.5], [76, 0.5], [77, 0.5], [72, 2]],
  ["G", [71, 0.5], [74, 0.5], [79, 1], [71, 0.5], [74, 0.5], [79, 1]],
  ["G", [81, 0.5], [83, 0.5], [81, 0.5], [77, 0.5], [79, 2]],
  ["C", [72, 0.5], [76, 0.5], [79, 0.5], [82, 0.5], [84, 1], [82, 1]],
  ["C", [79, 1], [0, 1], [72, 0.5], [74, 0.5], [76, 1]],
];
// Tuba notes, then the chord for the off-beats. "B" is B flat.
const CHORDS = {
  F: [41, 48, [65, 69, 72]], C: [36, 43, [64, 67, 70]], D: [38, 45, [66, 69, 72]],
  G: [43, 38, [65, 67, 71]], B: [46, 41, [65, 70, 74]],
};
export const BARS = TUNE.length;

// Beats per minute that land on his footsteps at a given walking speed.
const stepsPerMinute = (speed) => (strideOver(speed) / Math.PI) * 60;
export const SONGS = {
  bar: { bpm: 126, key: -5, lead: ["whistle", "whistle"], extra: "" },
  ...Object.fromEntries(CONFIG.levels.map((l, i) => [l.id, { bpm: stepsPerMinute(l.speed), key: i * 2, lead: i % 2 ? ["whistle", "kazoo"] : ["kazoo", "whistle"], extra: i ? "bell" : "" }])),
};
Object.assign(SONGS.wedding, { lead: ["accordion", "whistle"], extra: "clap" }); // the wedding band
Object.assign(SONGS.sf, { lead: ["surf", "whistle"] }); // surf guitar and a cable car bell
Object.assign(SONGS.moon, { lead: ["theremin", "kazoo"] });

/** Plays one bar and returns how long it lasts. */
export function playBar(band, song, bar, t, wild = false) {
  if (wild) song = { ...song, key: song.key + 2, extra: bar % 2 ? "clap" : "bell" };
  const beat = 60 / song.bpm;
  const swing = (b) => (b % 1 ? Math.floor(b) + 0.64 : b) * beat;
  const [name, ...notes] = TUNE[bar % BARS];
  for (const half of [0, 1]) {
    const chord = CHORDS[name.length > 1 ? name[half] : name];
    const low = chord[name.length > 1 ? 0 : half];
    band.tuba(t + half * 2 * beat, low + song.key, beat * 0.85);
    band.pah(t + (half * 2 + 1) * beat, chord[2].map((n) => n + song.key));
    band.snare(t + (half * 2 + 1) * beat);
  }
  for (let i = 0; i < 8; i++) band.hat(t + swing(i / 2), i % 2 ? 0.05 : 0.09);
  if (wild) for (let i = 0; i < 8; i++) if (i % 4 !== 2) band.snare(t + (i / 2) * beat);
  if (bar % 4 === 3) [2.5, 3, 3.5].forEach((b, i) => band.block(t + swing(b), 900 + i * 260));
  if (song.extra) for (const b of [0, 1.5, 3]) band[song.extra](t + swing(b));
  const lead = song.lead[bar % BARS < 8 ? 0 : 1];
  let at = 0;
  for (const [n, d] of notes) {
    if (n) band[lead](t + swing(at), n + song.key, (swing(at + d) - swing(at)) * 0.92);
    at += d;
  }
  return beat * 4;
}

// ---- The page's sound desk --------------------------------------------------
export function createSound() {
  const KEY = "tall-chet-muted";
  let muted = false;
  try { muted = localStorage.getItem(KEY) === "1"; } catch { /* storage is off */ }
  let ac, master, tunes, muffle, kit, band, slide, slideGain;
  let song = "", wild = false, bar = 0, nextBar = 0, tuneOut, held = false, creakAt = 0, lastDuck = 0;

  function open() {
    const Context = window.AudioContext ?? window.webkitAudioContext;
    if (!Context) return;
    ac = new Context();
    master = ac.createGain();
    master.gain.value = muted ? 0 : 0.8;
    const limit = ac.createDynamicsCompressor();
    limit.threshold.value = -14;
    limit.ratio.value = 6;
    master.connect(limit).connect(ac.destination);
    kit = instruments(ac, master);
    muffle = ac.createBiquadFilter();
    muffle.type = "lowpass";
    muffle.frequency.value = 18000;
    tunes = ac.createGain();
    tunes.gain.value = 0.42;
    muffle.connect(tunes).connect(master);
    // A slide whistle that follows how far down he is.
    slide = ac.createOscillator();
    slide.type = "sine";
    slide.frequency.value = 900;
    slideGain = ac.createGain();
    slideGain.gain.value = 0;
    slide.connect(slideGain).connect(master);
    slide.start();
    setInterval(schedule, 60);
  }
  function schedule() {
    if (!song || ac.state !== "running") return;
    if (nextBar < ac.currentTime - 0.05) nextBar = ac.currentTime + 0.05; // after a stall
    while (nextBar < ac.currentTime + 0.25) nextBar += playBar(band, SONGS[song], bar++, nextBar, wild);
  }
  /** Browsers only allow sound after a tap or key press. */
  function unlock() {
    if (!ac) open();
    if (ac && !held && ac.state !== "running") ac.resume().catch(() => {});
  }
  return {
    unlock,
    get muted() { return muted; },
    get state() { return ac ? { state: ac.state, song, bar, level: master.gain.value } : null; },
    toggle() {
      muted = !muted;
      try { localStorage.setItem(KEY, muted ? "1" : "0"); } catch { /* this visit only */ }
      unlock();
      master?.gain.setTargetAtTime(muted ? 0 : 0.8, ac.currentTime, 0.02);
      return muted;
    },
    play(name, options) {
      if (ac?.state === "running") kit.effects[name](ac.currentTime + 0.01, options);
    },
    /** Start a song from the top, or "" to stop. */
    music(name, muffled = false) {
      if (!ac) return;
      song = name;
      wild = false;
      bar = 0;
      nextBar = ac.currentTime + 0.08;
      // Each song gets its own tap, so stopping it silences notes already queued.
      tuneOut?.gain.setTargetAtTime(0, ac.currentTime, 0.03);
      const old = tuneOut;
      setTimeout(() => old?.disconnect(), 400);
      if (!name) return;
      tuneOut = ac.createGain();
      tuneOut.connect(muffle);
      band = instruments(ac, tuneOut).band;
      muffle.frequency.cancelScheduledValues(ac.currentTime);
      muffle.frequency.setValueAtTime(muffled ? 380 : 18000, ac.currentTime);
    },
    /** Up a tone, and twice the drums. */
    wild(on) {
      wild = on;
    },
    /** Music through a wall, or clear again. */
    muffle(on) {
      muffle?.frequency.setTargetAtTime(on ? 330 : 18000, ac.currentTime, on ? 0.12 : 0.05);
    },
    /** He steps out of the bar and the music clears. */
    clear() {
      if (!ac) return;
      muffle.frequency.setValueAtTime(380, ac.currentTime);
      muffle.frequency.exponentialRampToValueAtTime(9000, ac.currentTime + 1.2);
    },
    /** Call every frame while playing, with null when not. */
    follow(run) {
      if (!ac || ac.state !== "running") return;
      const now = ac.currentTime, duck = run?.duck ?? 0;
      const moving = run && Math.abs(duck - lastDuck) > 0.0005 && run.lock === 0;
      lastDuck = duck;
      slide.frequency.setTargetAtTime(980 * 0.36 ** duck, now, 0.012);
      slideGain.gain.setTargetAtTime(moving ? 0.07 : 0, now, moving ? 0.015 : 0.03);
      if (run && run.lock === 0 && duck > 0.2 && run.meter > 0.5 && now > creakAt) {
        const strain = (run.meter - 0.5) * 2;
        kit.effects.creak(now, { strain });
        creakAt = now + 0.34 - strain * 0.22;
      }
    },
    hold(on) {
      held = on;
      if (!ac) return;
      (on ? ac.suspend() : ac.resume()).catch(() => {});
    },
  };
}
