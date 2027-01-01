// What hands do when they meet, for whoever has a headset on and whoever stands before them: a high five and a fist bump with a friend or with somebody who lives here, two mugs that clink, a sip, and a wave that is understood as one. Nobody presses anything. Each page sees it for itself, out of where the hands are (HEADSET.hand, HEADSET.hands), and whoever sees it first says so to the others.
//   PALMS.tick(dt), PALMS.scene(s, out), PALMS.lifted()   who of those who live here holds a hand up to mine just now
// Whoever lives here holds a hand up when one holds an open one up to them, high and not far off, for a moment. isles.js calls tick, picture.js scene. Author: rivet.
"use strict";
const PALMS = (() => {
  const { add, sub, mul, mix, len, norm } = b3,
    clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
    ease = t => t * t * (3 - 2 * t);
  let H = null,
    A = null,
    T = 0,
    bits = [],
    up = null, // {b: who, side: my hand, at: where theirs is, k, t, hit}
    asked = { left: 0, right: 0 };
  const was = new Map(), // each hand a moment ago, for how fast it goes
    since = new Map(), // two that met: when
    waves = { left: null, right: null },
    sips = new Map();
  // every hand there is: {id, p, v, open, side, i}
  const hands = dt => {
    const L = [],
      // (r: where their own hand is, which may be further off than that of the body they are in goes)
      put = (id, p, fist, i, side, v, r = p) => {
        const o = was.get(id);
        L.push({
          id,
          p,
          r,
          i,
          side,
          fist: fist > 0.6,
          open: fist < 0.35,
          v: v || (o && dt > 0 ? mul(sub(p, o), 1 / dt) : [0, 0, 0]),
        });
        was.set(id, p);
      };
    if (HEADSET.on)
      for (const side of ["left", "right"]) {
        const h = HEADSET.hand(side);
        if (h)
          put(
            "me" + side,
            h.at,
            h.turn.fist,
            TOGETHER.id || 0,
            side,
            mul(h.v, HEADSET.unit),
            sub(h.at, HEADSET.short(side)),
          );
      }
    for (const [i, p] of TOGETHER.people) {
      if (!p.b || !TOGETHER.here(p)) continue;
      const q = HEADSET.hands(p.b),
        r = HEADSET.hands(p.b, true);
      for (const s of [1, -1])
        if (q[s]) put(i + ":" + s, q[s].p, q[s].fist, i, s > 0 ? "left" : "right", undefined, r[s].p);
    }
    return L;
  };
  const once = (k, secs = 0.45) => {
    if (T - (since.get(k) ?? -9) < secs) return false;
    since.set(k, T);
    return true;
  };
  const burst = (p, c, n, r = 0.6) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.283 + T,
        u = Math.sin(i * 2.4);
      bits.push({ p: p.slice(), v: [Math.cos(a) * 9, 3 + u * 6, Math.sin(a) * 9], c, t: 0, l: 0.45, r });
    }
  };
  const feel = (L, k, ms) => {
    for (const q of L) if (q.id.startsWith("me")) HEADSET.buzz(q.side, k, ms);
  };
  // What is heard and seen of it. The one page that sees two hands meet tells the others, for each sees a friend's hand a moment late and might miss it; and whoever has seen it already hears nothing twice
  let lately = -9;
  const does = (what, p, v = 1, told) => {
    if (told && T - lately < 0.6) return;
    lately = T;
    if (what === "five") (SOUND.clap(), SOUND.thump(0.35 * v), burst(p, [1, 0.85, 0.35], 9));
    else if (what === "fist") (SOUND.thump(0.9), burst(p, [1, 1, 1], 6, 0.45));
    else (SOUND.clink(1), burst(p, [0.5, 0.3, 0.18], 7, 0.32));
    if (!told && TOGETHER.on()) TOGETHER.send({ t: "held", L: [], q: [what, ...p.map(x => Math.round(x * 10) / 10)] });
  };
  const heard = (i, q) => {
    // (what hands do in another place is neither seen nor heard here)
    const who = TOGETHER.people.get(i),
      b = who && TOGETHER.here(who) ? who.b : null,
      m = A.st.me;
    if (!b || !Array.isArray(q) || !/^(five|fist|mugs)$/.test(q[0]) || ![1, 2, 3].every(k => Number.isFinite(q[k]))) return; // prettier-ignore
    if (Math.hypot(q[1] - b.x, q[3] - b.z) > 40 || Math.abs(q[2] - b.y) > 60) return;
    const p = q.slice(1, 4),
      new1 = T - lately >= 0.6;
    does(q[0], p, 0.7, true);
    // (and felt, if it was one of mine)
    if (new1 && HEADSET.on && Math.hypot(p[0] - m.x, p[2] - m.z) < 14)
      for (const s of ["left", "right"]) if (HEADSET.hand(s) && len(sub(HEADSET.hand(s).at, p)) < 5) HEADSET.buzz(s, 0.9, 45); // prettier-ignore
  };
  // two hands that come together fast enough: flat against flat, or fist against fist
  const meet = L => {
    for (let i = 0; i < L.length; i++)
      for (let j = i + 1; j < L.length; j++) {
        const a = L[i],
          b = L[j];
        // (one's own two hands clap as well)
        const near = (u, v) => (len(u) < len(v) ? u : v),
          d = near(sub(b.p, a.p), sub(b.r, a.r)),
          l = len(d),
          in1 = l > 0.01 ? b3.dot(sub(a.v, b.v), mul(d, 1 / l)) : 0;
        if (l > 2.3 || in1 < 5 || a.open !== b.open || a.fist !== b.fist || (!a.open && !a.fist)) continue;
        if (holding(a) || holding(b) || !once([a.id, b.id].sort().join())) continue;
        const p = mix(a.p, b.p, 0.5);
        if (a.i === b.i) {
          if (a.open) (SOUND.clap(), feel([a, b], 0.4, 20));
          continue;
        }
        does(a.open ? "five" : "fist", p, clamp(in1 / 20, 0.3, 1));
        feel([a, b], 1, a.open ? 45 : 60);
      }
  };
  const holding = h => [...HELD.state.values()].some(q => q.st === "held" && q.i === h.i && q.side === (h.side === "left" ? 1 : -1)); // prettier-ignore
  // mugs: against each other, and at one's mouth
  const mugs = dt => {
    const L = HELD.all("mug").filter(q => q.st === "held" && q.p);
    for (let i = 0; i < L.length; i++)
      for (let j = i + 1; j < L.length; j++) {
        const d = len(sub(L[i].p, L[j].p)),
          v = L[i].go && L[j].go ? len(sub(L[i].go, L[j].go)) : 0;
        if (d > 3 || v < 1.2 || !once("mug" + [L[i].id, L[j].id].sort().join(), 0.7)) continue;
        does("mugs", mix(L[i].p, L[j].p, 0.5));
        for (const q of [L[i], L[j]]) if (q.i === (TOGETHER.id || 0) && HEADSET.on) HEADSET.buzz(q.side > 0 ? "left" : "right", 0.9, 35); // prettier-ignore
      }
    if (!HEADSET.on) return;
    for (const q of L) {
      if (q.i !== (TOGETHER.id || 0)) continue;
      // (its rim at one's mouth, and tipped: as long as that lasts one drinks)
      const e = HEADSET.eyes(),
        mouth = [e[0], e[1] - HEADSET.unit * 0.09, e[2]],
        rim = add(q.p, mul(q.R.slice(3, 6), 0.95)),
        on = len(sub(rim, mouth)) < HEADSET.unit * 0.17 && q.R[4] < 0.8,
        t = on ? (sips.get(q.id) || 0) + dt : 0;
      if (t && Math.floor(t / 0.55) > Math.floor((t - dt) / 0.55)) (SOUND.tone(150 + 30 * (Math.floor(t / 0.55) % 3), "drum", 0.22), HEADSET.buzz(q.side > 0 ? "left" : "right", 0.25, 25)); // prettier-ignore
      sips.set(q.id, t);
    }
  };
  // whoever lives here and stands before me
  const before = (p, far) => {
    const m = A.st.me,
      y = HEADSET.yaw;
    return H.folk()
      .filter(b => b !== m && !b.guest && b.K && b.K.acts && b.act !== "sleep" && !b.inn && !b.deck === !m.deck)
      .map(b => ({ b, d: Math.hypot(b.x - m.x, b.z - m.z), a: Math.abs(A.turn(Math.atan2(b.x - m.x, b.z - m.z) - y)) }))
      .filter(q => q.d < far && q.a < 0.8)
      .sort((a, b) => a.d - b.d)[0];
  };
  const five = (dt, L) => {
    const mine = L.filter(h => h.id.startsWith("me")),
      e = HEADSET.eyes();
    if (up) {
      const h = mine.find(h => h.side === up.side),
        b = up.b;
      up.t += dt;
      const on = !up.hit && h && h.open && h.p[1] > e[1] - HEADSET.unit * 0.45 && Math.hypot(b.x - e[0], b.z - e[2]) < 30 && up.t < 6; // prettier-ignore
      up.k = clamp(up.k + (on || (up.hit && T - up.hit < 0.3) ? dt * 4 : -dt * 3.5));
      const a = Math.atan2(e[0] - b.x, e[2] - b.z);
      b.look = a;
      b.rest = Math.max(b.rest || 0, 1);
      // (their hand comes up to where mine is, opposite it, as far as their arm goes with its elbow bent)
      const I = b3Limbs(b.name),
        s = up.side === "left" ? -1 : 1,
        arm = I.arms[s] || I.arms[-s];
      // (nobody who has none is asked for one)
      if (!arm) return void (up = null);
      const z = b.size / I.hi,
        [c, n] = [Math.cos(b.yaw), Math.sin(b.yaw)],
        S = [b.x + (c * arm.S[0] + n * arm.S[2]) * z, b.y + arm.S[1] * z, b.z + (c * arm.S[2] - n * arm.S[0]) * z],
        far = (arm.E ? len(sub(arm.E, arm.S)) + len(sub(arm.H, arm.E)) : len(sub(arm.H, arm.S))) * z * 0.8,
        // (and out to its own side, clear of a large head)
        d = add(sub(h ? h.p : e, S), [c * s * far * 0.7, 0, -n * s * far * 0.7]),
        // (up, whatever: a hand held out level is no high five)
        v = norm([d[0], Math.max(d[1], Math.hypot(d[0], d[2]) * 0.75), d[2]]),
        at = add(S, mul(v, Math.min(far, len(d) - 1.2)));
      up.at = up.at ? mix(up.at, at, 1 - Math.exp(-dt * 10)) : at;
      GRIP.hold(b, s, up.at, 0.2, ease(up.k), true);
      if (!up.hit && h && up.k > 0.6 && len(h.v) > 7 && len(sub(h.p, up.at)) < 3.4) {
        up.hit = T;
        SOUND.clap();
        SOUND.thump(0.35 * clamp(len(h.v) / 25, 0.4, 1));
        burst(up.at, [1, 0.85, 0.35], 10);
        HEADSET.buzz(up.side, 1, 50);
        H.liked(b);
      }
      if (!on && up.k <= 0) ((up = null), (asked = { left: -1.5, right: -1.5 }));
      return;
    }
    for (const h of mine) {
      const q = h.open && !holding(h) && !JAM.on && h.p[1] > e[1] - HEADSET.unit * 0.28 && len(h.v) < 9 ? before(h.p, 24) : null; // prettier-ignore
      // (somebody who is only going by stops for it; not whoever an agent plays, or who is talking)
      if (q && asked[h.side] > 0.12 && !q.b.held && !q.b.talk) ((q.b.path = q.b.then = null), (q.b.rest = Math.max(q.b.rest || 0, 1.2)), (q.b.look = Math.atan2(e[0] - q.b.x, e[2] - q.b.z))); // prettier-ignore
      asked[h.side] = q ? asked[h.side] + dt : Math.min(0, asked[h.side] + dt);
      if (asked[h.side] > 0.4) up = { b: q.b, side: h.side, at: null, k: 0, t: 0, hit: 0 };
    }
  };
  // a wave: an open hand up high that goes to and fro, three times over
  const wave = L => {
    const e = HEADSET.eyes(),
      y = HEADSET.yaw,
      r = [Math.cos(y), 0, -Math.sin(y)];
    for (const h of L) {
      if (!h.id.startsWith("me")) continue;
      const v = b3.dot(h.v, r),
        w = waves[h.side];
      if (!h.open || h.p[1] < e[1] - HEADSET.unit * 0.25) {
        waves[h.side] = null;
        continue;
      }
      if (Math.abs(v) < 4) continue;
      const s = Math.sign(v);
      if (!w || T - w.t > 0.7) waves[h.side] = { s, n: 1, t: T };
      else if (w.s !== s) ((w.s = s), w.n++, (w.t = T));
      if (waves[h.side].n < 4 || !once("wave", 6)) continue;
      waves[h.side] = null;
      const q = before(h.p, 60);
      if (q) H.wavedAt(q.b);
    }
  };
  const tick = dt => {
    T += dt;
    for (const b of bits) {
      b.t += dt;
      b.v[1] -= 22 * dt;
      b.p = add(b.p, mul(b.v, dt));
    }
    bits = bits.filter(b => b.t < b.l);
    if ((AWAY.on && !AWAY.bodily) || (!HEADSET.on && !TOGETHER.on())) return;
    const L = hands(dt);
    meet(L);
    mugs(dt);
    // (who lives in other places has other manners)
    if (HEADSET.on && !AWAY.on) {
      five(dt, L);
      wave(L);
    } else up = null;
  };
  return {
    start: h => {
      H = h;
      A = h.api;
    },
    tick,
    heard,
    scene: (s, out) => {
      for (const b of bits) out.dot(b.p, b.r * (1 - (b.t / b.l) * 0.6), b.c, 1 - b.t / b.l, { s: 2, add: 0.6 });
    },
    lifted: () => up && up.b,
    get state() {
      return { up, bits: bits.length, since, ago: T - lately };
    },
  };
})();
