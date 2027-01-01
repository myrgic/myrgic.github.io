// A voice like somebody's own: listens to them talk about anything for a while, and finds the ten numbers of mouth.js that come nearest. A likeness, as a drawing is one: nobody would take it for a recording, and it can't be made into one.
//   const L = LIKENESS.listen(rate)    L.hear(samples) as they come; L.secs: how long they have really been talking; L.now(): what is measured so far, or null
//   LIKENESS.match(now, from, done)    the voice for that (mouth.js, `clean`). The accent stays as it was: what somebody says tells it, and not how they sound
// The same ruler is laid on the mouth: it says something in the voice that was guessed, that is measured too, and the guess is put right by the difference, a few times over. So it holds when mouth.js is changed.
// Nothing of what was heard is kept: what comes in is measured and let go of. It knows nothing of the page. Author: rivet.
"use strict";
const LIKENESS = (() => {
  const RATE = 12000,
    LONG = 480, // 40 thousandths of a second at a time
    HOP = 180, // and 15 on
    clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
    mid = (L, p = 0.5) => {
      const s = Float64Array.from(L).sort();
      return s.length ? s[Math.min(s.length - 1, Math.floor(s.length * p))] : 0;
    },
    HANN = Float64Array.from({ length: LONG }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / LONG)),
    // (a window repeats itself less the further off: that is taken out again)
    FADE = Float64Array.from({ length: LONG }, (_, l) => {
      let s = 0,
        t = 0;
      for (let i = 0; i < LONG; i++) {
        t += HANN[i] ** 2;
        if (i + l < LONG) s += HANN[i] * HANN[i + l];
      }
      return s / t;
    });
  const listen = rate => {
    let buf = new Float32Array(0), // what isn't measured yet
      left = new Float32Array(0), // and what isn't down at 12000 yet
      at = 0;
    const loud = [], // of every moment: how loud
      P = []; // and of those with a voice in them: {t, e, hz, r, f: [resonances], low, high}
    let n = 0;
    const down = x => {
      const a = new Float32Array(left.length + x.length);
      a.set(left);
      a.set(x, left.length);
      const k = rate / RATE,
        w = Math.max(1, Math.round(k)),
        o = [];
      while (at + w + 1 < a.length) {
        const i = Math.floor(at);
        let s = 0;
        for (let j = 0; j < w; j++) s += a[i + j];
        o.push(s / w);
        at += k;
      }
      const i = Math.floor(at);
      left = a.slice(i);
      at -= i;
      return o;
    };
    const moment = x => {
      let e = 0,
        m = 0;
      for (const v of x) m += v;
      m /= LONG;
      const y = new Float64Array(LONG);
      for (let i = 0; i < LONG; i++) {
        y[i] = (x[i] - m) * HANN[i];
        e += y[i] * y[i];
      }
      loud.push(Math.sqrt(e / LONG));
      n++;
      if (e < 1e-7) return;
      // how high: where it is most like itself a little later
      const ac = l => {
        let s = 0;
        for (let i = 0; i + l < LONG; i++) s += y[i] * y[i + l];
        return s / e / FADE[l];
      };
      let best = 0,
        lag = 0;
      const R = new Float64Array(222);
      for (let l = 26; l < 220; l++) R[l] = ac(l);
      for (let l = 27; l < 219; l++)
        if (R[l] > R[l - 1] && R[l] >= R[l + 1]) {
          // (twice as long is as like: the shorter one is meant)
          const s = R[l] - 0.0006 * l;
          if (s > best) ((best = s), (lag = l));
        }
      if (!lag || R[lag] < 0.55) return;
      const d = (R[lag - 1] - R[lag + 1]) / (2 * (R[lag - 1] - 2 * R[lag] + R[lag + 1]) || 1),
        hz = RATE / (lag + clamp(d, -0.5, 0.5));
      // where the mouth rings: the smoothest curve over the spectrum (linear prediction), and its tops
      const z = new Float64Array(LONG);
      for (let i = 1; i < LONG; i++) z[i] = (x[i] - 0.94 * x[i - 1]) * HANN[i];
      const O = 13,
        A = new Float64Array(O + 1),
        r = Float64Array.from({ length: O + 1 }, (_, l) => {
          let s = 0;
          for (let i = 0; i + l < LONG; i++) s += z[i] * z[i + l];
          return s;
        });
      r[0] *= 1.0002;
      A[0] = 1;
      let er = r[0];
      for (let i = 1; i <= O; i++) {
        let k = r[i];
        for (let j = 1; j < i; j++) k += A[j] * r[i - j];
        k = -k / er;
        const B = A.slice();
        for (let j = 1; j < i; j++) A[j] = B[j] + k * B[i - j];
        A[i] = k;
        er *= 1 - k * k;
      }
      const S = [],
        // (is it as regular far up? there a breath is heard, and the cords hardly)
        high = (() => {
          const h = new Float64Array(LONG);
          for (let i = 4; i < LONG; i++)
            h[i] = (x[i] - 4 * x[i - 1] + 6 * x[i - 2] - 4 * x[i - 3] + x[i - 4]) * HANN[i];
          let a = 0,
            b = 0;
          const l = Math.round(RATE / hz);
          for (let i = 0; i < LONG; i++) {
            a += h[i] * h[i];
            if (i + l < LONG) b += h[i] * h[i + l];
          }
          return b / (a || 1) / FADE[l];
        })();
      for (let q = 0; q < 180; q++) {
        const w = (Math.PI * q) / 180;
        let a = 0,
          b = 0;
        for (let j = 0; j <= O; j++) ((a += A[j] * Math.cos(w * j)), (b -= A[j] * Math.sin(w * j)));
        S.push(-Math.log(a * a + b * b));
      }
      const part = (a, b) => {
        let s = 0;
        for (let q = Math.round((a * 360) / RATE); q < (b * 360) / RATE; q++) s += Math.exp(S[q]);
        return s;
      };
      P.push({ t: n, e: loud.at(-1), hz, r: high, S, low: part(80, 320), high: part(320, 3000) });
    };
    // (what counts: louder than the room, and not the faint ends of words)
    const spoken = () => {
      const floor = mid(loud, 0.12),
        top = mid(loud, 0.95),
        line = Math.max(floor * 2.5, top * 0.12, 0.0015);
      return { line, V: P.filter(p => p.e > line) };
    };
    return {
      hear: x => {
        const o = down(x),
          a = new Float32Array(buf.length + o.length);
        a.set(buf);
        a.set(o, buf.length);
        let i = 0;
        for (; i + LONG <= a.length; i += HOP) moment(a.subarray(i, i + LONG));
        buf = a.slice(i);
      },
      get loud() {
        return loud.at(-1) || 0;
      },
      get secs() {
        return (spoken().V.length * HOP) / RATE;
      },
      now: () => {
        const { V, line } = spoken();
        if (V.length < 120) return null;
        const c = mid(V.map(p => p.hz)),
          // (an octave up or down is the ruler's mistake, more often than theirs)
          H = V.filter(p => Math.abs(Math.log2(p.hz / c)) < 0.72),
          st = H.map(p => 12 * Math.log2(p.hz / c));
        // how it trembles from one moment to the next, beside its own tune
        const J = [];
        for (let i = 2; i < H.length; i++)
          if (H[i].t - H[i - 2].t === 2) J.push(Math.abs(12 * Math.log2((H[i - 1].hz * H[i - 1].hz) / (H[i].hz * H[i - 2].hz)))); // prettier-ignore
        // syllables: the tops of how loud it is, with a dip between them
        const E = loud.map(
          (_, i) =>
            (loud[i] +
              0.7 * ((loud[i - 1] || 0) + (loud[i + 1] || 0)) +
              0.3 * ((loud[i - 2] || 0) + (loud[i + 2] || 0))) /
            3,
        );
        let tops = 0,
          talk = 0,
          low = 0,
          high = 0,
          up = true;
        for (const v of E) {
          if (v > line) talk++;
          if (up) {
            high = Math.max(high, v);
            if (v < high * 0.72) {
              if (high > line * 1.3) tops++;
              up = false;
              low = v;
            }
          } else {
            low = Math.min(low, v);
            if (v > low * 1.35 && v > line * 0.7) ((up = true), (high = v));
          }
        }
        // the pattern of the throat: how loud each height is on the whole, whatever was said
        const M = new Float64Array(180);
        for (const { S } of V) for (let q = 0; q < 180; q++) M[q] += S[q] / V.length;
        return {
          hz: 2 ** (st.reduce((a, b) => a + b, 0) / st.length / 12) * c,
          tune: mid(st, 0.9) - mid(st, 0.1),
          pace: tops / ((talk * HOP) / RATE || 1),
          ring: M,
          air: 1 - mid(V.map(p => p.r)),
          shake: mid(J, 0.6),
          chest: mid(V.map(p => Math.log(p.low / p.high))),
          secs: (V.length * HOP) / RATE,
        };
      },
    };
  };
  // how many times as far up the pattern of a lies as that of b: a small head is a tape played faster. Slopes don't count, for they are the microphone's as much as anybody's
  const slide = (a, b, from = 0.7, to = 1.43) => {
    const at = (M, f) => {
        const q = clamp(f / (RATE / 360), 0, 178.99),
          i = q | 0;
        return M[i] + (M[i + 1] - M[i]) * (q - i);
      },
      N = 90,
      flat = (M, k) => {
        const L = Array.from({ length: N }, (_, i) => at(M, 420 * (4700 / 420) ** (i / (N - 1)) * k)),
          w = 24;
        return L.map((v, i) => {
          let s = 0,
            n = 0;
          for (let j = Math.max(0, i - w); j <= Math.min(N - 1, i + w); j++) ((s += L[j]), n++);
          return v - s / n;
        });
      },
      B = flat(b, 1);
    let best = -1,
      by = 1;
    for (let k = from; k < to; k *= 1.01) {
      const A = flat(a, k);
      let x = 0,
        y = 0,
        z = 0;
      for (let i = 0; i < N; i++) ((x += A[i] * B[i]), (y += A[i] * A[i]), (z += B[i] * B[i]));
      const c = x / Math.sqrt(y * z || 1);
      if (c > best) ((best = c), (by = k));
    }
    return { by, sure: best };
  };
  // What the mouth says to be measured by: every sound there is, and a question
  const SAYS = ["Good morning. Did you bring the big rope? I left it by the boat, where the water is shallow.", "We could build a bridge over there, if you like. Nobody asked me to, but I had some time.", "Thank you for the flowers. They look very good on the table with the blue cup and the old lamp."]; // prettier-ignore
  const measured = (pcm, rate) => {
    const L = listen(rate);
    for (const x of pcm) for (let i = 0; i < x.length; i += 4096) L.hear(x.subarray(i, i + 4096));
    return L.now();
  };
  // What is usual among people, by how high they talk: sixty of them were measured (2027-01-01), beside the mouth at its plainest. Whoever has as much air in their voice as others of their kind gets as much as the mouth usually has, and not all that people have and it hasn't
  const USUAL = hz => ({ air: 0.24 + 0.0016 * (hz - 115), chest: 0.44 + 0.0115 * (hz - 115), shake: 0.05, pace: 4.84, size: 1.02 * (hz / 118) ** 0.27 }); // prettier-ignore
  // now: what was measured of them. from: the accent. say(text, voice) -> what the mouth makes of that, or a promise of it. rate: of those
  const match = async (now, from, say, rate) => {
    const U = USUAL(clamp(now.hz, 80, 260));
    let v = { from, f0: clamp(now.hz, 55, 380), size: U.size, range: clamp(now.tune / 4.9, 0.4, 1.9), speed: 1, breath: 0.03, rough: 0.01, flat: 0, chest: 0.25, tin: 0 }, // prettier-ignore
      rest = null;
    for (let n = 0; n < 3; n++) {
      const pcm = [];
      for (const t of SAYS) pcm.push(await say(t, v));
      const m = measured(pcm, rate);
      if (!m) break;
      // how large the head is: by the pattern as far as that is clear, and else as is usual for that height
      // (only as far from that as people are: further off the pattern fits once more, and means nothing)
      const { by, sure } = slide(now.ring, m.ring, (U.size * 0.85) / v.size, (U.size * 1.19) / v.size),
        w = clamp((sure - 0.5) / 0.3, 0, 0.85),
        size = clamp(v.size * by, 0.74, 1.45) ** w * U.size ** (1 - w);
      rest = rest || {
        rough: clamp(0.01 + 0.13 * (now.shake - m.shake - U.shake), 0, 0.08),
        chest: clamp(0.3 + 0.24 * (now.chest - m.chest - U.chest), 0, 0.85),
        breath: clamp(0.035 + 0.28 * (now.air - m.air - U.air), 0.01, 0.13),
        // (how fast and how lively changes with what one talks about: half of it is them)
        speed: clamp(1.04 * (now.pace / U.pace) ** 0.8, 0.8, 1.25),
      };
      v = {
        ...v,
        f0: clamp(v.f0 * (now.hz / m.hz), 55, 380),
        range: clamp(v.range * (now.tune / (m.tune || 1)) ** 0.8, 0.35, 1.9),
        size,
      };
    }
    return { ...v, ...rest, range: clamp(1.25 * (v.range / 1.35) ** 0.75, 0.35, 1.8) };
  };
  return { listen, slide, match };
})();
