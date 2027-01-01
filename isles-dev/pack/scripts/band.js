// How the instruments of a jam sound (jam.js), worked out here like everything else that is heard: strings are a breath of noise going round and round, bows, reeds and pipes are overtones that lean on one another, skins and bells a few sines. Nothing is a recording.
// BAND.seat() is a place in the band, with how loud it is and from which side; BAND.play(seat, instrument, note, when, how long, how loud) writes one note into it. "When" is the sound card's own time: BAND.at(secs) says which that is for a moment of performance.now(), with what the way to the loudspeaker costs already taken off, so that two screens side by side are heard together and hands move when the note does. Author: wingnut.
"use strict";
const BAND = (() => {
  const TAU = Math.PI * 2,
    MOST = 110, // (voices at once; after that whoever is softest is left out)
    clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
    rnd = (a, b) => a + Math.random() * (b - a),
    hz = m => 440 * 2 ** ((m - 69) / 12);
  let C = null,
    out = null,
    hall = null,
    vib = null,
    noise = null,
    waves = {},
    strings = new Map(),
    busy = 0,
    lag = null;
  const gain = (v, ...to) => {
    const g = C.createGain();
    g.gain.value = v;
    for (const q of to) g.connect(q);
    return g;
  };
  const filter = (type, f, q, to, db = 0) => {
    const e = C.createBiquadFilter();
    e.type = type;
    e.frequency.value = f;
    e.Q.value = q;
    e.gain.value = db;
    e.connect(to);
    return e;
  };
  // more than it can take: louder is rounder, and then it is full of overtones
  const drive = (much, to) => {
    const e = C.createWaveShaper(),
      n = 1024,
      c = new Float32Array(n);
    for (let i = 0; i < n; i++) c[i] = Math.tanh(much * ((i * 2) / (n - 1) - 1) + 0.06) - Math.tanh(0.06);
    e.curve = c;
    e.oversample = "2x";
    e.connect(to);
    return e;
  };
  const wave = (k, L) => waves[k] || (waves[k] = C.createPeriodicWave(new Float32Array(L.length + 1), new Float32Array([0, ...L]))); // prettier-ignore
  // what a string is made of: how bright it is struck, how long it rings, and where along it (that takes some overtones away)
  const GUT = {
    lute: { hard: 0.42, long: 2.4, keep: 0.5, at: 0.21 },
    banjo: { hard: 0.95, long: 1.1, keep: 0.72, at: 0.09 },
    bass: { hard: 0.16, long: 2.2, keep: 0.5, at: 0.3 },
    guitar: { hard: 0.7, long: 3.6, keep: 0.5, at: 0.12 },
    ebass: { hard: 0.5, long: 2.8, keep: 0.52, at: 0.17 },
  };
  const string = (kind, m) => {
    const at = Math.round(m / 2) * 2,
      id = kind + at;
    let q = strings.get(id);
    if (!q) {
      const K = GUT[kind],
        sr = C.sampleRate,
        f = hz(at),
        n = Math.max(3, Math.round(sr / f - (1 - K.keep))),
        long = Math.floor(sr * K.long),
        buf = C.createBuffer(1, long, sr),
        d = buf.getChannelData(0),
        lose = 10 ** (-3 / (f * K.long * 1.15)),
        a = K.keep * lose,
        b = (1 - K.keep) * lose,
        skip = Math.max(1, Math.floor(n * K.at)),
        e = new Float32Array(n);
      let v = 0,
        mid = 0,
        top = 0;
      for (let i = 0; i < n; i++) mid += e[i] = v += (Math.random() * 2 - 1 - v) * K.hard;
      for (let i = 0; i < n; i++) d[i] = e[i] - mid / n - (e[(i + skip) % n] - mid / n) * 0.8;
      for (let i = 0; i < n; i++) top = Math.max(top, Math.abs(d[i]));
      for (let i = 0; i < n; i++) d[i] /= top || 1;
      for (let i = n; i < long; i++) d[i] = a * d[i - n] + b * (i > n ? d[i - n - 1] : d[n - 1]);
      for (let i = 0, k = Math.floor(sr * 0.15); i < k; i++) d[long - 1 - i] *= i / k;
      strings.set(id, (q = { buf, hz: sr / (n + 1 - K.keep) }));
    }
    return q;
  };
  // ---- what is struck and rings: worked out whole the first time a note is wanted, every third one, and played a little faster or slower for those between.
  // Each of its overtones is a thing that swings and dies away by itself: [times the note, how loud, seconds till it is a thousandth, how long it takes to come]
  const RINGS = {
    // (a string of steel is stiff: its overtones lie a little too high, the more the higher. The hammer lands where the eighth or so has a knot; and each note dies fast at first and then goes on for a good while)
    piano: f => {
      const L = [],
        stiff = 0.00032 * (f / 260) ** 1.3,
        long = clamp(7.5 * (200 / f) ** 0.55, 0.9, 9);
      for (let n = 1; n <= 18 && f * n < 11000; n++) {
        const a = (Math.abs(Math.sin(n * Math.PI * 0.122)) + 0.12) / n ** (1.05 + f / 2600),
          k = n * Math.sqrt(1 + stiff * n * n);
        L.push([k * 0.9996, a * 0.72, (long * 0.36) / (1 + 0.16 * n), 0], [k * 1.0005, a * 0.28, long / (1 + 0.1 * n), 0]); // prettier-ignore
      }
      return { L, long: 3.4, knock: 0.16, dark: 1500 };
    },
    // (a pan is hammered so that each note has its octave and the twelfth in it, and they come a moment later than the note itself)
    steel: f => ({
      L: [[1, 0.8, 1.5, 0.002], [2.001, 0.62, 1.15, 0.02], [3.003, 0.26, 0.7, 0.012], [4.01, 0.16, 0.5, 0.01], [1.006, 0.22, 1.1, 0.004], [5.93, 0.05, 0.22, 0], [7.4, 0.03, 0.14, 0]], // prettier-ignore
      long: 1.9,
      knock: 0.1,
      dark: 900,
    }),
  };
  const ring = (kind, m) => {
    const at = Math.round(m / 3) * 3,
      id = kind + at;
    let q = strings.get(id);
    if (!q) {
      const sr = C.sampleRate,
        f = hz(at),
        R = RINGS[kind](f),
        n = Math.floor(sr * R.long),
        buf = C.createBuffer(1, n, sr),
        d = buf.getChannelData(0);
      for (const [k, a, secs, up] of R.L) {
        if (f * k > sr * 0.45) continue;
        // (two multiplications a step, and no sine)
        const r = 10 ** (-3 / (secs * sr)),
          w = (TAU * f * k) / sr,
          c = 2 * r * Math.cos(w),
          e = r * r,
          rise = up ? 1 / (up * sr) : 0;
        let y1 = 0,
          y2 = (-a * Math.sin(w)) / r;
        for (let i = 0, g = rise ? 0 : 1; i < n; i++) {
          const y = c * y1 - e * y2;
          y2 = y1;
          y1 = y;
          if (g < 1) g = Math.min(1, g + rise);
          d[i] += y * g;
          if (i > 2000 && i % 4000 === 0 && a * r ** i < 1e-4) break;
        }
      }
      // what hits it
      const b = 1 - Math.exp((-TAU * R.dark) / sr);
      let v = 0;
      for (let i = 0, k = Math.floor(sr * 0.05); i < k; i++) d[i] += (v += (Math.random() * 2 - 1 - v) * b) * R.knock * Math.exp((-i / sr) * 110) * 4; // prettier-ignore
      let top = 0;
      for (let i = 0; i < n; i++) top = Math.max(top, Math.abs(d[i]));
      for (let i = 0; i < n; i++) d[i] /= top || 1;
      for (let i = 0, k = Math.floor(sr * 0.25); i < k; i++) d[n - 1 - i] *= i / k;
      for (let i = 0, k = Math.floor(sr * 0.0015); i < k; i++) d[i] *= i / k;
      strings.set(id, (q = { buf, hz: f, long: R.long }));
    }
    return q;
  };
  // ---- a kit: each thing in it worked out once, and hit a little differently every time. Which note is which is what every keyboard and every file has agreed on (General MIDI)
  const KIT = {
    kick: { secs: 0.5, loud: 1, of: (t, n) => Math.tanh(1.9 * (Math.sin(TAU * (47 * t + 2.5 * (1 - Math.exp(-t * 42)) + 0.34 * (1 - Math.exp(-t * 240)))) * Math.exp(-t * 7.2) + n() * 0.5 * Math.exp(-t * 420))) }, // prettier-ignore
    snare: { secs: 0.34, loud: 0.74, of: (t, n, s) => (Math.sin(TAU * 188 * t) * 0.62 + Math.sin(TAU * 331 * t) * 0.34) * Math.exp(-t * 27) + s.high(n(), 0.62) * (0.62 * Math.exp(-t * 17) + 0.5 * Math.exp(-t * 90)) }, // prettier-ignore
    rim: { secs: 0.09, loud: 0.5, of: (t, n) => (Math.sin(TAU * 1720 * t) * 0.6 + Math.sin(TAU * 2480 * t) * 0.35 + Math.sin(TAU * 430 * t) * 0.5) * Math.exp(-t * 95) + n() * 0.3 * Math.exp(-t * 500) }, // prettier-ignore
    clap: { secs: 0.32, loud: 0.62, of: (t, n, s) => s.band(n(), 1250, 1.3) * 2.4 * ([0, 0.011, 0.023].reduce((a, b) => a + (t >= b ? Math.exp(-(t - b) * 260) : 0), 0) + (t > 0.03 ? 0.75 * Math.exp(-(t - 0.03) * 17) : 0)) }, // prettier-ignore
    hat: { secs: 0.09, loud: 0.3, of: (t, n, s) => s.high(0.62 * metal(t) + 0.5 * n(), 0.1) * Math.exp(-t * 62) },
    open: { secs: 0.62, loud: 0.3, of: (t, n, s) => s.high(0.66 * metal(t) + 0.45 * n(), 0.1) * Math.exp(-t * 7.5) },
    ride: { secs: 1.7, loud: 0.3, of: (t, n, s) => s.high(0.5 * metal(t * 0.86) + 0.16 * n(), 0.12) * (0.5 * Math.exp(-t * 3) + 0.9 * Math.exp(-t * 40)) + (Math.sin(TAU * 2960 * t) * 0.22 + Math.sin(TAU * 4410 * t) * 0.14) * Math.exp(-t * 4.5) }, // prettier-ignore
    bell: { secs: 1.5, loud: 0.34, of: (t, n, s) => (Math.sin(TAU * 1180 * t) * 0.4 + Math.sin(TAU * 1760 * t) * 0.34 + Math.sin(TAU * 2960 * t) * 0.3) * Math.exp(-t * 4) + s.high(metal(t), 0.1) * 0.3 * Math.exp(-t * 30) }, // prettier-ignore
    crash: { secs: 2.3, loud: 0.46, of: (t, n, s) => s.high(0.5 * metal(t * 0.79) + 0.75 * n(), 0.3) * (0.75 * Math.exp(-t * 2.3) + 0.5 * Math.exp(-t * 14)) * Math.min(1, t * 400) }, // prettier-ignore
    tom: { secs: 0.55, loud: 0.85, of: (t, n) => Math.sin(TAU * (100 * t + 1.5 * (1 - Math.exp(-t * 26)))) * Math.exp(-t * 7.5) + n() * 0.35 * Math.exp(-t * 190) }, // prettier-ignore
    conga: { secs: 0.36, loud: 0.62, of: (t, n) => Math.sin(TAU * (210 * t + 0.35 * (1 - Math.exp(-t * 60)))) * Math.exp(-t * 12) + Math.sin(TAU * 525 * t) * 0.22 * Math.exp(-t * 34) + n() * 0.3 * Math.exp(-t * 300) }, // prettier-ignore
    cowbell: { secs: 0.32, loud: 0.34, of: (t, n, s) => s.band(Math.sign(Math.sin(TAU * 562 * t)) + Math.sign(Math.sin(TAU * 845 * t)), 1500, 1) * (0.6 * Math.exp(-t * 11) + Math.exp(-t * 70)) }, // prettier-ignore
    tamb: { secs: 0.26, loud: 0.3, of: (t, n, s) => s.high(n() * 0.7 + metal(t * 1.3) * 0.5, 0.06) * [0, 0.021, 0.05].reduce((a, b, i) => a + (t >= b ? Math.exp(-(t - b) * 34) * (1 - i * 0.25) : 0), 0) }, // prettier-ignore
    shaker: {
      secs: 0.13,
      loud: 0.26,
      of: (t, n, s) => s.high(n(), 0.16) * Math.min(1, t * 42) * Math.exp(-Math.max(0, t - 0.022) * 46),
    },
    block: {
      secs: 0.13,
      loud: 0.5,
      of: t => (Math.sin(TAU * 905 * t) + 0.4 * Math.sin(TAU * 2310 * t)) * Math.exp(-t * 52),
    },
    triangle: { secs: 1.5, loud: 0.2, of: t => (Math.sin(TAU * 4130 * t) + 0.7 * Math.sin(TAU * 6540 * t) + 0.5 * Math.sin(TAU * 9120 * t)) * Math.exp(-t * 3.4) }, // prettier-ignore
  };
  // (six bells that don't agree: what a cymbal is made of)
  const metal = t =>
    [317, 462, 512, 601, 735, 1046].reduce((a, f) => a + Math.sign(Math.sin(TAU * f * 5.1 * t)), 0) / 6;
  const WHICH = { 35: ["kick", 0.93], 36: ["kick"], 37: ["rim"], 38: ["snare"], 39: ["clap"], 40: ["snare", 1.13], 41: ["tom", 0.8], 42: ["hat"], 43: ["tom", 0.92], 44: ["hat", 0.86], 45: ["tom", 1.1], 46: ["open"], 47: ["tom", 1.3], 48: ["tom", 1.52], 49: ["crash"], 50: ["tom", 1.76], 51: ["ride"], 52: ["crash", 0.82], 53: ["bell"], 54: ["tamb"], 55: ["crash", 1.34], 56: ["cowbell"], 57: ["crash", 1.12], 59: ["ride", 1.08], 60: ["conga", 1.9], 61: ["conga", 1.45], 62: ["conga", 1.3], 63: ["conga", 1.12], 64: ["conga", 0.86], 65: ["tom", 2.3], 66: ["tom", 1.8], 67: ["cowbell", 1.6], 68: ["cowbell", 1.25], 69: ["shaker", 1.2], 70: ["shaker"], 75: ["block", 2.4], 76: ["block", 1.15], 77: ["block", 0.84], 80: ["triangle", 1.02], 81: ["triangle"], 82: ["shaker", 0.9] }; // prettier-ignore
  const struck = name => {
    let b = strings.get("kit " + name);
    if (!b) {
      const q = KIT[name],
        sr = C.sampleRate,
        n = Math.floor(sr * q.secs),
        d = (b = C.createBuffer(1, n, sr)).getChannelData(0),
        // small filters that remember: what is left above a height, and what lies about one
        S = { a: 0, b: 0, l: 0, m: 0, high: (x, k) => ((S.a += (x - S.a) * (1 - k)), x - S.a), band: (x, f, w) => { const g = (2 * Math.PI * f) / sr; S.m += g * (x - S.l - S.m / w); S.l += g * S.m; return S.m; } }, // prettier-ignore
        dice = () => Math.random() * 2 - 1;
      let top = 0;
      for (let i = 0; i < n; i++) top = Math.max(top, Math.abs((d[i] = q.of(i / sr, dice, S))));
      for (let i = 0, k = Math.floor(n * 0.12); i < n; i++) d[i] *= (i > n - k ? (n - i) / k : 1) / (top || 1);
      strings.set("kit " + name, b);
    }
    return b;
  };
  // (so that the first of them isn't late: made while nobody waits for it, one after another)
  const WAITS = [];
  let warming = 0;
  const warm = (on, L) => {
    if (!C || C.startRendering) return;
    for (const m of new Set(on === "drums" ? L : L.map(m => fit(on, m)))) WAITS.push([C, on, m]);
    const next = () => {
      warming = 0;
      const t = performance.now();
      while (WAITS.length && performance.now() - t < 5) {
        const [c, on, m] = WAITS.shift();
        if (c !== C) continue;
        if (on === "drums") struck((WHICH[m] || WHICH[plain(m)])[0]);
        else if (RINGS[on]) ring(on, m);
        else if (GUT[on]) string(on, m);
      }
      if (WAITS.length) warming = setTimeout(next, 12);
    };
    warming = warming || setTimeout(next, 12);
  };
  const build = (c, to) => {
    C = c;
    waves = {};
    strings = new Map();
    busy = 0;
    lag = null;
    // (a whole band at once is more than there is room for: what stands out most is held back a little, and nothing breaks)
    const hold = c.createDynamicsCompressor();
    hold.threshold.value = -12;
    hold.knee.value = 10;
    hold.ratio.value = 5;
    hold.attack.value = 0.004;
    hold.release.value = 0.16;
    hold.connect(gain(0.86, to));
    out = gain(1, hold);
    const sr = c.sampleRate,
      n = Math.floor(sr * 1.5),
      b = c.createBuffer(2, n, sr);
    for (let k = 0; k < 2; k++) {
      const d = b.getChannelData(k);
      let v = 0;
      for (let i = 0; i < n; i++) {
        const t = i / n;
        v += (Math.random() * 2 - 1 - v) * (0.55 - 0.42 * t);
        d[i] = v * (1 - t) ** 3.4 * Math.min(1, i / 300);
      }
    }
    hall = c.createConvolver();
    hall.buffer = b;
    hall.connect(out);
    noise = c.createBuffer(1, sr * 2, sr);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // (one hand that sways for all who hold a note)
    const o = c.createOscillator();
    vib = gain(1);
    o.frequency.value = 5.6;
    o.connect(vib);
    o.start();
  };
  // what goes out of the way of the big drum, for as long as it sounds: the low end has room for one of them at a time
  const PUMPS = new Set(),
    pump = (t, v) => {
      for (const g of PUMPS) {
        g.gain.setTargetAtTime(1 - 0.62 * v, t, 0.006);
        g.gain.setTargetAtTime(1, t + 0.07, 0.055);
      }
    };
  // ---- a place in the band
  const seat = () => {
    if (!C) return null;
    const all = gain(0, out),
      wet = gain(0.24, hall),
      pan = C.createStereoPanner ? C.createStereoPanner() : gain(1);
    pan.connect(all);
    all.connect(wet);
    // each instrument has a body that the sound goes through, made when it is first played
    const B = {},
      BODY = {
        lute: () => filter("peaking", 210, 1.1, filter("peaking", 1900, 0.8, filter("lowpass", 5200, 0.3, gain(0.85, pan)), 3), 5),
        banjo: () => filter("highpass", 260, 0.6, filter("peaking", 820, 1.4, filter("peaking", 3100, 1.2, gain(0.5, pan), 6), 7)),
        bass: () => filter("peaking", 95, 0.9, filter("peaking", 720, 1.1, filter("lowpass", 2200, 0.3, gain(1.35, pan)), 4), 5),
        fiddle: () => filter("highpass", 190, 0.5, filter("peaking", 480, 1.6, filter("peaking", 1150, 1.2, filter("peaking", 2900, 1, filter("lowpass", 5200, 0.4, gain(0.2, pan)), 5), 3), 4)),
        squeezebox: () => filter("peaking", 640, 0.9, filter("lowpass", 3300, 0.4, gain(0.23, pan)), 4),
        gurdy: () => filter("highpass", 150, 0.5, filter("peaking", 900, 1.6, filter("peaking", 2300, 1.4, filter("lowpass", 4600, 0.3, gain(0.15, pan)), 7), 5)),
        whistle: () => gain(0.34, pan),
        horn: () => filter("peaking", 1200, 0.9, gain(0.3, pan), 3),
        chimes: () => gain(0.34, pan),
        drums: () => gain(0.95, pan),
        // (through an amplifier that is asked for more than it has, and a box with a loudspeaker in it, which lets nothing very high out)
        guitar: () => filter("highpass", 90, 0.5, drive(5.5, filter("peaking", 1500, 0.8, filter("peaking", 420, 1, filter("lowpass", 3900, 0.7, filter("lowpass", 5200, 0.5, gain(0.36, pan))), -3), 4))),
        ebass: () => filter("peaking", 80, 0.8, drive(2.2, filter("peaking", 850, 0.9, filter("lowpass", 3000, 0.5, gain(0.72, pan)), 4)), 4),
        keytar: () => gain(0.25, pumped(pan)),
        sax: () => filter("highpass", 110, 0.5, filter("peaking", 560, 1.3, filter("peaking", 1450, 1.5, filter("peaking", 2900, 1.2, filter("lowpass", 6200, 0.4, gain(0.24, pan)), -3), 5), 4)),
        piano: () => filter("peaking", 240, 0.7, filter("peaking", 2600, 0.8, gain(0.76, pan), 2), 2),
        steel: () => filter("peaking", 900, 0.8, gain(0.5, pan), 2),
        voice: () => gain(0.95, pan),
      }; // prettier-ignore
    const mine = [];
    function pumped(to) {
      const g = gain(1, to);
      mine.push(g);
      PUMPS.add(g);
      return g;
    }
    let gone = false;
    return {
      // (the strings of a chord one after another)
      strum: { t: -1, n: 0 },
      get gone() {
        return gone;
      },
      body: k => B[k] || (B[k] = (BODY[k] || BODY.lute)()),
      set: (v, p = 0) => {
        if (gone) return;
        all.gain.setTargetAtTime(v, C.currentTime, 0.06);
        if (pan.pan) pan.pan.setTargetAtTime(clamp(p, -1, 1), C.currentTime, 0.06);
      },
      // whatever is still written into it isn't heard any more
      cut: (secs = 0.12) => {
        if (gone) return;
        gone = true;
        for (const g of mine) PUMPS.delete(g);
        all.gain.cancelScheduledValues(C.currentTime);
        all.gain.setTargetAtTime(0, C.currentTime, secs / 3);
        // (a film's sound is worked out at the end: what was unplugged by then would never have been heard)
        if (!C.startRendering) setTimeout(() => (all.disconnect(), wet.disconnect(), pan.disconnect()), secs * 1000 + 400); // prettier-ignore
      },
    };
  };
  const count = (o, n = 1) => {
    busy += n;
    o.onended = () => (busy -= n);
  };
  // what ends a note before its time: a finger is taken off
  const off = (g, s, soft) => () => {
    const t = C.currentTime;
    g.gain.cancelScheduledValues(t);
    g.gain.setTargetAtTime(0, t, soft / 2);
    for (const o of [].concat(s)) o.stop(t + soft * 4);
  };
  // ---- the ways a note can be made
  const pluck = (to, kind, m, t, v, long, slide = 0) => {
    // (played softly it is duller as well and not only quieter: the finger leaves the string slowly)
    const q = string(kind, m),
      s = C.createBufferSource(),
      g = gain(0, v < 0.5 ? filter("lowpass", Math.min(9000, hz(m) * 2.5 + 700 + 9000 * v * v), 0.4, to) : to),
      f = (hz(m) / q.hz) * 2 ** ((Math.random() - 0.5) / 190);
    s.buffer = q.buf;
    s.playbackRate.value = f;
    if (slide) {
      s.playbackRate.setValueAtTime(f * 2 ** (slide / 12), t);
      s.playbackRate.setTargetAtTime(f, t + 0.03, 0.02);
    }
    g.gain.setValueAtTime(v, t);
    // (a hand laid on it when the note is over)
    const end = t + Math.max(long, 0.16) + ({ lute: 0.35, guitar: 0.12 }[kind] || 0.05);
    g.gain.setTargetAtTime(0, end, kind === "banjo" ? 0.09 : 0.12);
    s.connect(g);
    s.start(t);
    s.stop(end + 0.8);
    count(s);
    return off(g, s, kind === "banjo" ? 0.09 : 0.12);
  };
  const hiss = (to, t, long, v, type, f, q, up = 0.003) => {
    const s = C.createBufferSource(),
      g = gain(0, to);
    s.buffer = noise;
    s.loop = true;
    s.connect(filter(type, f, q, g));
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v, t + up);
    g.gain.exponentialRampToValueAtTime(0.0004, t + Math.max(long, up + 0.01));
    s.start(t, rnd(0, 1.5));
    s.stop(t + long + 0.05);
  };
  // wind that climbs and grows, before something comes down
  const rise = (S, t, long) => {
    if (!C || !S || S.gone || !(long > 0.2)) return;
    const s = C.createBufferSource(),
      g = gain(0, S.body("drums")),
      f = filter("bandpass", 320, 1.6, g),
      o = C.createOscillator(),
      og = gain(0, filter("lowpass", 2600, 0.7, S.body("drums")));
    s.buffer = noise;
    s.loop = true;
    s.connect(f);
    f.frequency.setValueAtTime(320, t);
    f.frequency.exponentialRampToValueAtTime(7000, t + long);
    for (const [q, v] of [[g, 0.75], [og, 0.1]]) {
      q.gain.setValueAtTime(0.0008, t);
      q.gain.exponentialRampToValueAtTime(v, t + long);
      q.gain.setTargetAtTime(0, t + long, 0.012);
    } // prettier-ignore
    o.type = "sawtooth";
    o.frequency.setValueAtTime(110, t);
    o.frequency.exponentialRampToValueAtTime(880, t + long);
    o.connect(og);
    for (const q of [s, o]) (q.start(t), q.stop(t + long + 0.1));
  };
  // of: a wave, or its overtones. two: cents between two that sing the same. bite: how far it opens as it begins
  const VOICES = {
    fiddle: { of: "sawtooth", two: 4, up: 0.045, down: 0.09, sway: 14, slow: 0.22, swell: 0.3, from: 28 },
    squeezebox: {
      of: [1, 0.55, 0.42, 0.3, 0.26, 0.14, 0.16, 0.08, 0.09, 0.05],
      two: 9,
      up: 0.022,
      down: 0.05,
      sway: 0,
      swell: 0.22,
    },
    gurdy: { of: "sawtooth", two: 6, up: 0.018, down: 0.05, sway: 7, slow: 0.3 },
    drone: { of: "sawtooth", two: 3, up: 0.12, down: 0.16, sway: 0 },
    whistle: { of: [1, 0.24, 0.13, 0.03, 0.02], up: 0.026, down: 0.06, sway: 15, slow: 0.25, swell: 0.16, from: 18 },
    horn: { of: [1, 0.9, 0.78, 0.6, 0.42, 0.28, 0.18, 0.1, 0.06, 0.03], up: 0.035, down: 0.09, sway: 6, slow: 0.35, bite: 1, swell: 0.3, from: 35 }, // prettier-ignore
    sax: { of: [1, 0.82, 0.95, 0.62, 0.5, 0.42, 0.26, 0.2, 0.13, 0.1, 0.07, 0.05], up: 0.028, down: 0.07, sway: 17, slow: 0.24, bite: 0.8, swell: 0.28, from: 48 }, // prettier-ignore
    // (high up a wide row of saws that opens and closes again; low down two that lie further apart and rub against one another)
    keytar: { of: "sawtooth", two: 11, up: 0.006, down: 0.11, sway: 7, slow: 0.3, wah: 1 },
  };
  const sing = (to, who, m, t, long, v, slide = 0) => {
    const q = VOICES[who],
      f = hz(m),
      up = Math.min(q.up, long * 0.4),
      end = t + Math.max(long, 0.05);
    let dest = to;
    if (q.bite) {
      // (brass opens its mouth as it gets louder)
      const e = filter("lowpass", f * 1.5, 0.8, to);
      e.frequency.setValueAtTime(f * 1.4, t);
      e.frequency.linearRampToValueAtTime(Math.min(9000, f * (3 + 5.5 * v)), t + 0.06);
      e.frequency.setTargetAtTime(Math.min(8000, f * (2.4 + 3.2 * v)), t + 0.07, 0.16);
      dest = e;
    }
    const low = q.wah && m < 50;
    if (q.wah) {
      const e = filter("lowpass", f * 4, low ? 5 : 2.4, to);
      if (low) {
        e.frequency.setValueAtTime(190 + 700 * v, t);
        e.frequency.linearRampToValueAtTime(320 + 260 * v, t + Math.max(0.12, long * 0.5));
        e.frequency.linearRampToValueAtTime(560 + 800 * v, t + Math.max(0.2, long));
      } else {
        e.frequency.setValueAtTime(Math.min(9500, f * (3 + 9 * v)), t);
        e.frequency.setTargetAtTime(Math.min(7000, f * (2.2 + 2.6 * v)), t + 0.01, 0.13);
      }
      dest = e;
    }
    const g = gain(0, dest);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v * (low ? 1.45 : 1), t + up);
    g.gain.setTargetAtTime((low ? 1.45 : 1) * v * (who === "fiddle" ? 0.86 : 0.8), t + up, 0.18);
    // (a long one grows till its middle and lets go again: whoever blows or bows never holds one quite even)
    if (q.swell && long > 0.55) {
      g.gain.setTargetAtTime(v * (0.84 + q.swell * 0.8), t + up + 0.16, long * 0.22);
      g.gain.setTargetAtTime(v * 0.66, t + long * 0.66, long * 0.16);
    }
    g.gain.setTargetAtTime(0, end, q.down / 2.5);
    // (and the first notes of a breath come from a little below. Not the quick ones)
    if (q.from && !slide && long > 0.2 && Math.random() < 0.55) slide = (-q.from * (0.5 + Math.random() * 0.5)) / 100;
    let bend = null;
    if (q.sway && long > q.slow) {
      bend = gain(0);
      bend.gain.setValueAtTime(0, t + q.slow * 0.7);
      bend.gain.linearRampToValueAtTime(q.sway, t + Math.min(0.7, q.slow + 0.25));
      vib.connect(bend);
    }
    const L = low ? [-22, 3, 24] : q.two ? [-q.two, q.two] : [0];
    const all = [];
    L.forEach((d, i) => {
      const o = C.createOscillator();
      if (typeof q.of === "string") o.type = q.of;
      else o.setPeriodicWave(wave(who, q.of));
      o.frequency.value = f;
      o.detune.value = d;
      if (slide) {
        o.detune.setValueAtTime(d + slide * 100, t);
        o.detune.setTargetAtTime(d, t + 0.04, 0.012);
      }
      if (bend) bend.connect(o.detune);
      o.connect(g);
      all.push(o);
      o.start(t);
      o.stop(end + q.down * 2 + 0.05);
      count(o);
      if (!i && bend) {
        const was = o.onended;
        o.onended = () => {
          was();
          try {
            vib.disconnect(bend);
          } catch (e) {} // (already let go of)
        };
      }
    });
    return off(g, all, q.down);
  };
  const sine = (to, f, t, long, v, bend = 0, type = "sine") => {
    const o = C.createOscillator(),
      g = gain(0, to);
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (bend) o.frequency.exponentialRampToValueAtTime(f * bend, t + Math.min(long, 0.14));
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v, t + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0004, t + long);
    o.connect(g);
    o.start(t);
    o.stop(t + long + 0.02);
    count(o);
  };
  // which of the drums a note is: "deep", "tom", "bright", "brass" or "crash". Files count as keyboards do, or simply from low to high
  const skin = p => {
    if (p >= 35 && p <= 59) {
      if (p < 37) return "deep";
      if (/^(37|38|39|40)$/.test(p)) return "bright";
      if (/^(42|44|46|51|53|54|56|59)$/.test(p)) return "brass";
      if (/^(49|52|55|57)$/.test(p)) return "crash";
      return "tom";
    }
    if (p >= 60 && p <= 82) return p < 67 ? "tom" : /^(67|68|75|76|77)$/.test(p) ? "bright" : "brass";
    return p < 35 ? "deep" : p < 66 ? "tom" : p < 74 ? "bright" : "brass";
  };
  // (what comes from a tune written here, or is no drum in the list, is the nearest by its sort)
  const plain = p => ({ deep: 36, tom: 45, bright: 38, brass: 42, crash: 49 })[skin(p)];
  const drum = (S, to, p, t, v) => {
    const [name, k = 1] = WHICH[p] || WHICH[plain(p)],
      s = C.createBufferSource(),
      g = gain(v * KIT[name].loud * rnd(0.93, 1.05), to);
    s.buffer = struck(name);
    s.playbackRate.value = k * rnd(0.985, 1.015);
    // (the foot closes what was open)
    if (name === "hat" || name === "open") {
      if (S.hat && S.hat[1] > t) S.hat[0].gain.setTargetAtTime(0, t, 0.012);
      S.hat = [g, t + 0.6];
    }
    // (nobody plays two soft ones quite alike: a soft one is duller as well)
    s.connect(v < 0.5 && name !== "kick" ? filter("lowpass", 4200 + 9000 * v, 0.4, g) : g);
    s.start(t);
    count(s);
  };
  const toll = (to, kind, m, t, v, long) => {
    const q = ring(kind, m),
      s = C.createBufferSource(),
      g = gain(0, to),
      piano = kind === "piano",
      end = t + Math.max(long, piano ? 0.12 : 0.5);
    s.buffer = q.buf;
    s.playbackRate.value = hz(m) / q.hz;
    g.gain.setValueAtTime(v, t);
    // (a felt comes down on the string when the key is let go; a pan rings on)
    g.gain.setTargetAtTime(0, end, piano ? 0.09 : 0.4);
    // softly struck it is darker
    s.connect(filter("lowpass", Math.min(16000, 900 + 9500 * v * v + hz(m) * 2.5), 0.3, g));
    s.start(t);
    s.stop(Math.min(end + (piano ? 0.6 : 1.6), t + q.long * (q.hz / hz(m))));
    count(s);
    return off(g, s, piano ? 0.09 : 0.5);
  };
  const chime = (to, m, t, v) => {
    const f = hz(m);
    sine(to, f, t, 1.7, 0.75 * v);
    sine(to, f * 2.76, t, 0.7, 0.24 * v);
    sine(to, f * 5.4, t, 0.22, 0.12 * v);
    hiss(to, t, 0.02, 0.12 * v, "bandpass", 3800, 1.2);
  };
  // the notes an instrument has, and by how many octaves what lies outside is moved
  const REACH = { lute: [40, 88], banjo: [48, 90], bass: [28, 55], fiddle: [55, 98], voice: [40, 84], squeezebox: [41, 91], guitar: [40, 88], ebass: [26, 60], keytar: [24, 96], piano: [24, 105], steel: [55, 91], sax: [44, 82], gurdy: [55, 88], whistle: [62, 98], horn: [46, 84], chimes: [60, 101] }; // prettier-ignore
  const fit = (on, m) => {
    const r = REACH[on];
    if (!r) return m;
    while (m < r[0]) m += 12;
    while (m > r[1]) m -= 12;
    return m;
  };
  const STRUM = { lute: 0.011, banjo: 0.009, guitar: 0.008, piano: 0.003 };
  const play = (S, on, m, t, long, v, { slide = 0, drone = false } = {}) => {
    if (document.hidden) return; // (the clock of the sound stands still then: ajar.js)
    if (!C || !S || S.gone) return;
    if (t < C.currentTime) t = C.currentTime + 0.002;
    if (busy > MOST && (v < 0.5 || busy > MOST * 1.5)) return;
    const to = S.body(on);
    let end = null; // (what stops it before its time, for whoever plays by hand)
    if (on === "drums") {
      if (v > 0.6 && (m === 35 || m === 36)) pump(t, v);
      return drum(S, to, m, t, v * (0.95 + Math.random() * 0.1));
    }
    if (drone) return sing(to, "drone", m, t, long, v);
    m = fit(on, m);
    // nobody hits everything equally hard, nor all of a chord at the same instant
    v *= 0.94 + Math.random() * 0.1;
    if (STRUM[on]) {
      const q = S.strum;
      if (Math.abs(q.t - t) < 0.002) q.n++;
      else ((q.t = t), (q.n = 0));
      t += Math.min(q.n, 6) * STRUM[on];
    }
    if (RINGS[on]) return toll(to, on, m, t, v * 0.9, long);
    if (GUT[on]) {
      end = pluck(to, on, m, t, v * (on === "bass" ? 0.95 : on === "guitar" ? 0.42 : 0.8), long, slide);
      if (on === "banjo") hiss(to, t, 0.018, 0.22 * v, "bandpass", 2600, 1.2);
      if (on === "bass") hiss(to, t, 0.03, 0.1 * v, "bandpass", 900, 1);
    } else if (on === "chimes") chime(to, m, t, v);
    else {
      end = sing(to, on, m, t, long, v * 0.9, slide);
      if (on === "sax") hiss(to, t, Math.min(long, 0.22), 0.16 * v, "bandpass", 2400, 0.7, 0.02);
      if (on === "whistle") {
        // (breath: a little all along, and a tongue at the front of it)
        hiss(to, t, 0.05, 0.13 * v, "bandpass", hz(m) * 2, 2);
        hiss(to, t, Math.max(0.1, long), 0.035 * v, "bandpass", hz(m) * 3, 3, 0.03);
      } else if (on === "fiddle") hiss(to, t, 0.07, 0.16 * v, "bandpass", 3400, 0.8, 0.015);
      else if (on === "gurdy") hiss(to, t, 0.05, 0.3 * v, "bandpass", 2400, 2.2, 0.01);
      else if (on === "squeezebox") hiss(to, t, 0.025, 0.1 * v, "bandpass", 1200, 1);
    }
    return end;
  };
  // something that is made already, such as a voice (choir.js): as it is, from a time on. What of it is past by then is left out
  const say = (S, pcm, rate, t) => {
    if (document.hidden || !C || !S || S.gone) return;
    const late = Math.max(0, C.currentTime + 0.01 - t),
      b = C.createBuffer(1, pcm.length, rate),
      o = C.createBufferSource();
    if (late > pcm.length / rate) return;
    b.getChannelData(0).set(pcm);
    o.buffer = b;
    o.connect(S.body("voice"));
    o.start(t + late, late);
  };
  // ---- time: what the sound card has to be told for something to be heard at a moment of performance.now(), in seconds
  const measure = now => {
    if (C.startRendering) return C.currentTime - now;
    try {
      const q = C.getOutputTimestamp && C.getOutputTimestamp();
      if (q && q.contextTime > 0 && q.performanceTime > 0) {
        const d = q.contextTime - q.performanceTime / 1000,
          rough = C.currentTime - performance.now() / 1000;
        // (some give nonsense: more than half a second on the way is not believed)
        if (d <= rough + 0.03 && d > rough - 0.5) return d;
      }
    } catch (e) {} // (an old one hasn't got it)
    return C.currentTime - now - clamp(C.outputLatency || C.baseLatency || 0.02, 0, 0.4);
  };
  const at = (secs, now) => {
    if (!C) return 0;
    const d = measure(now);
    if (lag === null || Math.abs(d - lag) > 0.06) lag = d;
    else lag += (d - lag) * 0.04;
    return secs + lag;
  };
  // what a scene on film goes by: the film's own time, which stands still between two shots while the game goes on (tools/film-clock.js). Anywhere else it is the time it is handed
  const filmed = () => !!(C && C.startRendering),
    time = now => (filmed() ? C.currentTime : now);
  return {
    time,
    filmed,
    build,
    seat,
    play,
    rise,
    warm,
    say,
    skin,
    fit,
    at,
    REACH,
    // is there anything to be heard with at all
    get ready() {
      return !!C && (C.state === "running" || !!C.startRendering);
    },
    get now() {
      return C ? C.currentTime : 0;
    },
    get busy() {
      return busy;
    },
  };
})();
