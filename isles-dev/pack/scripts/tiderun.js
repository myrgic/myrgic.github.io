// The Tide Run: a course for whoever rides on the mainland. The sea has gone and its channel is still marked, by buoys that stand in the grass: between them one rides, red to the left and green to the right, over what has drifted in between, and back to where one began. The best time is kept, and with it the way one took: it comes along the next time, as pale as water.
//   TIDERUN.start(h), .begin(), .tick(dt, b), .scene(s, out, b), .offer(b)   called by horses.js. b: the horse I sit on, or null
//   TIDERUN.bars(x, z, u, v, y)    is there a fence between these two places, for somebody that high up?
//   TIDERUN.GATES                  [x, z, a fence in it]: which way one goes through is worked out from those before and after
// Kept in S.mainland.run: {best: seconds, way: [x, y, z, yaw, ...] four times a second}. Author: wingnut
"use strict";
const TIDERUN = (() => {
  const GATES = [
    [628, 620, 0],
    [628, 480, 0],
    [520, 250, 1],
    [400, 130, 0],
    [290, 10, 0],
    [120, -200, 1],
    [84, -390, 0],
    [66, -560, 0],
    [250, -575, 1],
    [480, -560, 0],
    [720, -535, 1],
    [860, -420, 0],
    [780, -250, 1],
    [690, -110, 0],
    [680, 70, 0],
    [800, 240, 1],
    [770, 430, 0],
    [690, 580, 1],
  ];
  const WIDE = 19, // (half a gate)
    TALL = 6.4,
    EVERY = 0.25;
  let H = null,
    A = null,
    P = null, // the gates as they stand: [x, y, z, yaw, fence]
    mesh = null,
    run = null, // {t, n, way, next}
    ghost = null,
    el = null,
    T = 0;
  const mine = () => MAINLAND.mine().run || {},
    say = t => Math.floor(t / 60) + ":" + (t % 60).toFixed(1).padStart(4, "0");
  const gates = () =>
    P ||
    (P = GATES.map(([x, z, f], i) => {
      const a = GATES[(i + GATES.length - 1) % GATES.length],
        b = GATES[(i + 1) % GATES.length];
      return [x, MAINLAND.h(x, z), z, Math.atan2(b[0] - a[0], b[1] - a[1]), f];
    }));
  // across it, and along the way through it, from its middle
  const from = (g, x, z) => {
    const s = Math.sin(g[3]),
      c = Math.cos(g[3]);
    return [(x - g[0]) * c - (z - g[2]) * s, (x - g[0]) * s + (z - g[2]) * c];
  };
  const bars = (x, z, u, v, y) => {
    for (const g of gates()) {
      if (!g[4] || Math.abs(x - g[0]) > 40 || Math.abs(z - g[2]) > 40) continue;
      const a = from(g, x, z),
        b = from(g, u, v);
      // (its chest is before its middle)
      const o = b[1] > a[1] ? 4 : -4;
      if ((a[1] + o) * (b[1] + o) <= 0 && Math.abs(b[0]) < WIDE - 2 && y < MAINLAND.h(u, v) + TALL * 0.8) return true;
    }
    return false;
  };
  const shape = () => {
    if (mesh) return mesh;
    const M = new B3Mesh(),
      HX = b3.hex,
      h = MAINLAND.h,
      face = (P, c) => {
        for (let k = 1; k < P.length - 1; k++) M.tri(P[0], P[k], P[k + 1], c);
      };
    for (const [i, g] of gates().entries()) {
      const c = Math.cos(g[3]),
        s = Math.sin(g[3]);
      for (const q of [1, -1]) {
        const x = g[0] + c * q * WIDE,
          z = g[2] - s * q * WIDE,
          y = h(x, z) - 0.6,
          C = HX(q > 0 ? 0xc8402f : 0x2f9a62),
          dark = b3.mul(C, 0.7),
          lean = 0.5 * Math.sin(i * 2.7 + q),
          w = (v, r, n = 8) => Array.from({ length: n }, (_, k) => [x + lean * v * 0.12 + Math.cos((k / n) * 6.2832) * r, y + v, z + Math.sin((k / n) * 6.2832) * r]); // prettier-ignore
        // a float, the cage on it, and on top a can to the one side and a cone to the other, as at sea
        const rings = q > 0 ? [[0, 3.4], [2.6, 3.6], [3.4, 2.4], [9.5, 1.1], [9.6, 1.9], [12.6, 1.9]] : [[0, 3.4], [2.6, 3.6], [3.4, 2.4], [9.5, 1.1], [9.6, 2.3], [13.2, 0.1]]; // prettier-ignore
        for (let k = 0; k < rings.length - 1; k++) {
          const a = w(...rings[k]),
            b = w(...rings[k + 1]);
          for (let n = 0; n < 8; n++) face([a[n], b[n], b[(n + 1) % 8], a[(n + 1) % 8]], k === 2 ? dark : k === 1 ? HX(0xe8e0cc) : C); // prettier-ignore
        }
        if (q > 0) face(w(12.6, 1.9).reverse(), C);
      }
      if (!g[4]) continue;
      // what the sea left: two long trunks on posts, grey and smooth
      const W = HX(0xb8aa94),
        at = (u, v, w) => {
          const x = g[0] + c * u + s * w,
            z = g[2] - s * u + c * w;
          return [x, h(g[0] + c * u, g[2] - s * u) + v, z];
        };
      for (const [v, r, k] of [
        [TALL - 0.9, 0.95, 1],
        [2.6, 1.15, 0.86],
      ])
        for (let u = -5; u < 5; u++) {
          const X = (u / 5) * (WIDE - 4),
            Y = ((u + 1) / 5) * (WIDE - 4),
            sag = t => v + 0.35 * Math.sin(t * 0.3 + i * 2 + v);
          for (let n = 0; n < 6; n++) {
            const a = (n / 6) * 6.2832,
              b = ((n + 1) / 6) * 6.2832,
              p = (t, e) => at(t, sag(t) + Math.sin(e) * r, Math.cos(e) * r);
            face([p(X, a), p(X, b), p(Y, b), p(Y, a)], b3.mul(W, k * (0.86 + 0.14 * Math.sin(a))));
          }
        }
      for (const u of [-WIDE + 4, 0, WIDE - 4])
        for (const e of [0, 1, 2, 3]) {
          const a = e * 1.5708 + 0.785,
            b = a + 1.5708,
            p = (v, e) => at(u + Math.cos(e) * 1.1, v, Math.sin(e) * 1.1);
          face([p(-1, a), p(TALL + 0.9, a), p(TALL + 0.9, b), p(-1, b)], b3.mul(W, 0.62));
        }
    }
    return (mesh = A.R.mesh(M.data()));
  };
  const line = () => {
    if (!el) {
      el = document.createElement("div");
      el.id = "tiderun";
      el.setAttribute("aria-live", "off");
      document.body.append(el);
    }
    el.hidden = !run;
    if (!run) return;
    const t = run.t < 0 ? String(Math.ceil(-run.t)) : say(run.t) + "   " + run.n + "/" + GATES.length;
    if (el.textContent !== t) el.textContent = t;
  };
  const stop = () => {
    run = ghost = null;
    if (el) line();
  };
  const go = b => {
    const w = mine().way,
      g = gates()[0];
    run = { t: -3, n: 0, way: [], next: 0, from: [b.x, b.z], was: 4 };
    // (nobody has to be shown where it begins: one is turned to it)
    b.yaw = b.want = Math.atan2(g[0] - b.x, g[2] - b.z);
    A.st.yaw = b.yaw + Math.PI;
    ghost = w && w.length > 8 ? HORSES.loose("tide", w[0], w[2], w[3] / 100) : null;
    if (!mine().best) H.toast("Between the buoys, all the way round. Jump what has drifted in.", "The Tide Run");
  };
  const done = b => {
    const t = Math.round(run.t * 10) / 10,
      old = mine().best,
      better = !old || t < old;
    if (better) {
      MAINLAND.mine().run = { best: t, way: run.way };
      H.keep();
    }
    SOUND.chime();
    H.log("Rode the Tide Run in " + say(t) + ".");
    H.toast(!old ? "Once round. That's the time to beat now." : better ? "Faster than the last time, by " + (old - t).toFixed(1) + " seconds." : "The best is still " + say(old) + ".", say(t)); // prettier-ignore
    const q = HORSES.own.find(q => q.c === b.h.c);
    if (q) q.b = Math.min(1, q.b + (better ? 0.06 : 0.03));
    stop();
  };
  const near = b => {
    const g = gates()[0];
    return Math.hypot(b.x - g[0], b.z - g[2] - 50) < 70;
  };
  const tick = (dt, b) => {
    T += dt;
    if (!run) return;
    if (!b) return stop();
    const t0 = run.t;
    run.t += dt;
    if (run.t < 0) {
      // (held till the last of the three)
      b.h.v = 0;
      [b.x, b.z] = run.from;
      if (Math.ceil(-run.t) !== run.was) ((run.was = Math.ceil(-run.t)), SOUND.hoof("wood", 1, 1.2));
      return line();
    }
    if (t0 < 0) SOUND.chime();
    while (run.next <= run.t) {
      run.way.push(Math.round(b.x), Math.round(b.y), Math.round(b.z), Math.round(b.yaw * 100));
      run.next += EVERY;
    }
    const g = gates()[run.n],
      [u, v] = from(g, b.x, b.z);
    if (run.v !== undefined && run.v < 0 && v >= 0 && v < 30 && Math.abs(u) < WIDE) {
      run.n++;
      run.v = undefined;
      SOUND.hoof("rock", 1, 1);
      if (run.n === GATES.length) return done(b);
    } else run.v = v;
    // (who has given up rides on, and nobody says a word)
    if (run.t > 400 || Math.hypot(u, v) > 900) return stop();
    line();
  };
  const scene = (s, out, b) => {
    const m = A.st.me;
    if (Math.hypot(m.x - 560, m.z - 20) > 2200) return;
    s.world.push({ m: shape(), M: b3.trs([0, 0, 0], 0, 1) });
    if (!run) {
      // (the first two are lit for whoever comes by on a horse)
      if (b && near(b)) for (const q of [1, -1]) lit(out, gates()[0], q, 0.6);
      return;
    }
    for (let i = run.n; i < Math.min(run.n + 2, GATES.length); i++)
      for (const q of [1, -1]) lit(out, gates()[i], q, i === run.n ? 1 : 0.35);
    // the next one, from afar
    const g = gates()[run.n];
    for (let k = 0; k < 7; k++) out.dot([g[0], g[1] + 20 + k * 9 + 3 * Math.sin(T * 3 + k), g[2]], 3.4 - k * 0.35, [1.2, 1.05, 0.6], 0.5 * (1 - k / 8), { s: 0, add: 1 }); // prettier-ignore
    if (!ghost || run.t < 0) return;
    const w = mine().way || [],
      f = run.t / EVERY,
      i = Math.floor(f) * 4,
      k = f % 1;
    if (i + 7 >= w.length) return;
    const h = ghost.h,
      at = a => w[i + a] + (w[i + 4 + a] - w[i + a]) * k,
      yaw = w[i + 3] / 100 + A.turn((w[i + 7] - w[i + 3]) / 100) * k;
    ghost.x = at(0);
    ghost.z = at(2);
    h.v = Math.hypot(w[i + 4] - w[i], w[i + 6] - w[i + 2]) / EVERY;
    const gr = MAINLAND.h(ghost.x, ghost.z);
    h.air = at(1) - gr > 3 ? 0.5 : 0;
    h.vy = h.air ? (w[i + 5] - w[i + 1]) / EVERY : 0;
    h.y = ghost.y = h.air ? at(1) : gr;
    ghost.yaw = ghost.want = yaw;
    HORSES.step(ghost, { to: yaw, v: h.v }, Math.min(0.05, Math.max(0.001, T - (ghost.T ?? T - 0.016))));
    ghost.T = T;
    ghost.x = at(0);
    ghost.z = at(2);
    const r = A.bodyOf(ghost);
    // (never in one's way)
    if (!b || Math.hypot(ghost.x - b.x, ghost.z - b.z) > 9) s.mons.push(r);
  };
  const lit = (out, g, q, k) => {
    const p = [g[0] + Math.cos(g[3]) * q * WIDE, g[1] + 14, g[2] - Math.sin(g[3]) * q * WIDE],
      c = q > 0 ? [1.5, 0.45, 0.35] : [0.4, 1.4, 0.7];
    out.dot(p, 2.6, c, k, { s: 1, add: 1 });
    out.dot(p, 11, c, 0.5 * k, { s: 0, add: 1 });
  };
  return {
    GATES,
    bars,
    tick,
    scene,
    gates,
    begin: stop,
    offer: b => (run ? ["Give it up", stop] : near(b) && b.h.v < 30 ? ["Ride the Tide Run", () => go(b)] : null),
    start: h => {
      H = h;
      A = h.api;
    },
    get on() {
      return run;
    },
  };
})();
