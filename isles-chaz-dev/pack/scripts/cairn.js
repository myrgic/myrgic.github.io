// Stones that are stacked with one's own hands, a few steps from Basalt on Ember Rock. They lie on one flat rock; one takes them, turns them and builds on another one. A stone comes to lie flat on whatever is under it, and stays if the middle of all that is above each stone lies over that stone: the same rule as in stones.js, but every way round. Friends build on the same pile (held.js). isles.js calls start, tick and scene. Author: rivet.
"use strict";
const CAIRN = (() => {
  const TAU = Math.PI * 2,
    N = 11,
    AT = [24, -140], // where on Ember Rock, not far from Basalt: it is nearly flat there
    TALL = 6.6, // how high the two rocks are: one gets there without bending down
    // (wide, high, deep, which stone, where it lies on its rock)
    SIZE = Array.from({ length: N }, (_, i) => {
      const r = k => ((Math.sin(i * 12.9 + k * 78.2) * 43758.5) % 1 + 1) % 1, // prettier-ignore
        w = 1.75 - i * 0.075 + r(1) * 0.25;
      return { w, h: 0.75 + r(2) * 0.5, d: w * (0.78 + r(3) * 0.2), k: i % 3, a: r(4) * TAU, at: i < 7 ? [4.1, (i / 7) * TAU] : [1.75, ((i - 7) / 4) * TAU + 0.4] }; // prettier-ignore
    });
  let H = null,
    A = null,
    P = null,
    M = null,
    most = 0;
  const place = () => {
    const i = H.isles.L.find(q => q.id === "ember");
    if (!i) return null;
    const key = [i.x, i.z].join();
    if (P && P.key === key) return P;
    const [x, z] = B3_MORE.spotOn(i, AT),
      a = Math.atan2(x - i.x, z - i.z),
      at = (u, v, r) => {
        const [p, q] = [x + Math.cos(a) * u + Math.sin(a) * v, z - Math.sin(a) * u + Math.cos(a) * v],
          G = Array.from({ length: 9 }, (_, k) => A.high(p + (k ? Math.cos(k) * r : 0), q + (k ? Math.sin(k) * r : 0)));
        return { x: p, z: q, y: Math.max(...G) + TALL, low: Math.min(...G), r };
      };
    P = { key, a, build: at(-5, 0.5, 2.9), store: at(6, 0, 5.8) };
    return P;
  };
  const size = q => SIZE[+q.id.slice(3)],
    yaw = R => Math.atan2(-R[2], R[0]),
    turned = a => [Math.cos(a), 0, -Math.sin(a), 0, 1, 0, Math.sin(a), 0, Math.cos(a)],
    // how far a stone reaches, that way
    far = (q, dx, dz) => {
      const s = size(q),
        l = Math.hypot(dx, dz) || 1,
        a = yaw(q.R),
        u = (dx * Math.cos(a) - dz * Math.sin(a)) / l,
        v = (dx * Math.sin(a) + dz * Math.cos(a)) / l;
      return 1 / Math.hypot(u / s.w, v / s.d);
    },
    lying = () => HELD.all("stone").filter(q => q.p && (q.st === "rest" || q.st === "home")),
    top = q => q.p[1] + size(q).h / 2,
    foot = q => q.p[1] - size(q).h / 2;
  // what is under it: the highest that its middle, or a good part of it, is over
  const under = (q, from = foot(q)) => {
    let best = null;
    const see = (y, o) => y <= from + 0.35 && (!best || y > best.y) && (best = { y, o });
    for (const o of lying()) {
      if (o === q) continue;
      const dx = q.p[0] - o.p[0],
        dz = q.p[2] - o.p[2],
        l = Math.hypot(dx, dz);
      if (l < far(o, dx, dz) * 0.8 + far(q, dx, dz) * 0.5) see(top(o), o);
    }
    for (const r of [P.build, P.store]) if (Math.hypot(q.p[0] - r.x, q.p[2] - r.z) < r.r) see(r.y, r);
    see(A.high(q.p[0], q.p[2]), null);
    return best;
  };
  const kids = (o, L) => L.filter(q => q !== o && Math.abs(foot(q) - top(o)) < 0.2 && q.on === o.id);
  // (its weight, and the middle of it with all that it bears)
  const load = (q, L, d = 0) => {
    const s = size(q);
    let g = s.w * s.h * s.d,
      c = [q.p[0] * g, q.p[2] * g];
    if (d < 20) for (const k of kids(q, L)) { const r = load(k, L, d + 1); g += r.g; c = [c[0] + r.c[0] * r.g, c[1] + r.c[1] * r.g]; } // prettier-ignore
    return { g, c: [c[0] / g, c[1] / g] };
  };
  const fall = (q, dx, dz, k, L) => {
    for (const o of kids(q, L)) fall(o, dx, dz, k + 0.5, L);
    HELD.out(q, [dx * (5 + k * 4), 2, dz * (5 + k * 4)], [dz * 3, 0, -dx * 3]);
  };
  // does everything stand? Only whoever moved a stone asks, and says what comes of it
  const check = () => {
    const L = lying().filter(q => q.st === "rest");
    for (const q of L) {
      const o = L.find(o => o.id === q.on);
      if (!q.on || q.on === "rock" || SIZE[+String(q.on).slice(3)] === undefined) continue;
      const b = o || lying().find(o => o.id === q.on);
      if (!b || Math.abs(foot(q) - top(b)) > 0.25) {
        fall(q, 0, 0, 0, L); // (what it lay on has been taken away)
        return true;
      }
      const w = load(q, L),
        dx = q.p[0] - b.p[0],
        dz = q.p[2] - b.p[2],
        l = Math.hypot(dx, dz) || 1e-3,
        [ux, uz] = [dx / l, dz / l],
        r0 = far(b, dx, dz) * 0.84,
        r1 = far(q, dx, dz) * 0.84,
        lo = Math.max(-r0, l - r1),
        hi = Math.min(r0, l + r1),
        c = [w.c[0] - b.p[0], w.c[1] - b.p[2]],
        a = c[0] * ux + c[1] * uz,
        e = c[0] * -uz + c[1] * ux,
        off = a - (lo + hi) / 2,
        half = (hi - lo) / 2,
        side = Math.min(far(b, -uz, ux), far(q, -uz, ux)) * 0.84;
      if (half <= 0.05 || Math.abs(off) > half || Math.abs(e) > side) {
        const v = [ux * off - uz * e, uz * off + ux * e],
          n = Math.hypot(...v) || 1;
        SOUND.rattle(7);
        fall(q, v[0] / n, v[1] / n, 0, L);
        return true;
      }
    }
    return false;
  };
  const high = q => {
    let n = 1,
      o = q;
    for (let i = 0; i < 30; i++) {
      const id = o.on;
      o = lying().find(b => b.id === id);
      if (!o) return id === "rock" ? n : 0;
      n++;
    }
    return 0;
  };
  const kind = {
    name: "stone",
    is: id => /^st\.\d+$/.test(id) && +id.slice(3) < N,
    r: q => Math.min(size(q).w, size(q).d) * 0.7,
    reach: 2.2,
    life: 14,
    quiet: true, // (without a headset one stacks with Basalt: stones.js)
    home: q => {
      if (!place()) return null;
      const s = size(q),
        [r, a] = s.at;
      return { p: [P.store.x + Math.cos(a) * r, P.store.y + s.h / 2, P.store.z + Math.sin(a) * r], R: turned(s.a) };
    },
    // (what stands on the rock stays there; what fell beside it goes back by and by)
    stays: q => !!q.on || q.st === "held",
    taken: q => {
      q.on = "";
      later = 0.05;
    },
    let: q => (q.on = ""),
    floor: (q, old) => {
      if (!P || q.v[1] > 0) return false;
      const s = size(q),
        b = under(q, old[1] - s.h / 2);
      if (q.p[1] - s.h / 2 > b.y) return true;
      // (thrown or fallen, and on the bare ground: it rolls a little yet)
      if (!b.o && (Math.abs(q.v[0]) + Math.abs(q.v[2]) > 3 || q.v[1] < -16)) {
        q.p[1] = b.y + s.h / 2;
        q.v = [q.v[0] * 0.55, Math.max(0, -q.v[1] * 0.2 - 1), q.v[2] * 0.55];
        q.w = b3.mul(q.w, 0.5);
        SOUND.thud(0.3);
        return true;
      }
      q.p[1] = b.y + s.h / 2;
      q.R = turned(yaw(q.R));
      q.st = "rest";
      q.v = q.w = [0, 0, 0];
      q.t = 0;
      q.on = b.o === P.build ? "rock" : b.o && b.o.id ? b.o.id : "";
      SOUND.thud(0.35 + s.w * 0.2);
      if (q.own === (TOGETHER.id || 0)) {
        HELD.say(q);
        later = 0.12;
        fresh = q.id;
      }
      return true;
    },
    draw: (q, M, s) => {
      const z = size(q);
      s.mons.push(
        H.thing(
          "cairn" + q.id,
          "a_stone" + z.k,
          A.b3.mm(
            A.b3.mm(M, A.b3.trs([0, 0, 0], 0, [1, 1, 1])),
            A.b3.trs([0, 0, 0], 0, [z.w / 12, z.h / 24, z.d / 12]),
          ),
        ),
      ); // (the shape is twelve times as large: tools/blender/locals.py) // prettier-ignore
    },
  };
  let later = 0,
    fresh = "";
  const by = () => place() && Math.hypot(A.st.me.x - P.build.x, A.st.me.z - P.build.z) < 260;
  const tick = dt => {
    if (AWAY.on || !by()) return;
    // (each by itself: a friend may have told of one of them before I came)
    for (let i = 0; i < N; i++) if (!HELD.state.has("st." + i)) HELD.make("stone", "st." + i);
    // (where a friend put one is said, and what is under it seen)
    for (const q of lying()) if (q.st === "rest" && q.on === undefined) q.on = (b => (b.o === P.build ? "rock" : (b.o && b.o.id) || ""))(under(q)); // prettier-ignore
    if (!later || (later -= dt) > 0) return;
    later = 0;
    if (check()) return void ((fresh = ""), (most = 0));
    const q = HELD.state.get(fresh);
    fresh = "";
    const n = q && q.st === "rest" ? high(q) : 0;
    if (n > 1) {
      SOUND.tone(330 * 2 ** ([0, 2, 4, 7, 9][n % 5] / 12 + Math.floor(n / 5)), "chimes", 0.6);
      H.float(String(n), q.p[0], top(q) + 2.4, q.p[2]);
      if (n > most) ((most = n), n > 2 && STONES.byHand(n));
    }
  };
  return {
    start: h => {
      H = h;
      A = h.api;
      HELD.kind("stone", kind);
    },
    tick,
    scene: s => {
      if (AWAY.on || !by()) return;
      // two flat rocks
      if (!M || M.key !== P.key) {
        M = [P.build, P.store].map((r, k) => {
          const h = (r.y - r.low) / 2 + 0.6;
          return H.thing(
            "cairnrock" + k,
            "a_stone" + k,
            A.b3.trs([r.x, r.y - h, r.z], k * 0.7, [(r.r + 0.5) / 12, h / 12, (r.r + 0.3) / 12]),
          );
        });
        M.key = P.key;
      }
      s.mons.push(...M);
    },
    get state() {
      return { P, lying: lying(), high };
    },
  };
})();
