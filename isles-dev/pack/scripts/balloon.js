// The balloon to the mainland and back. It lies on Hearth Isle and, over there, at the end of the pier (mainland.js). One climbs in and goes up into the clouds; while nothing but white is to be seen one land is put away and the other comes, and out of the clouds one sinks to the other mooring. Nobody is ever shown a black picture.
//   BALLOON.near()   is whoever plays beside it; .out() off to the mainland, .back() home; .on while it is in the air
// On the way up the mainland is made, a few thousandths of a second in each picture (MAINLAND.make), and if that isn't done in time the clouds are a little thicker. On the isles it is moved on as a game is (plays.js), over there by mainland.js. Author: wingnut
"use strict";
const BALLOON = (() => {
  const TAU = Math.PI * 2,
    HX = b3.hex,
    { mix, mul, add, sub } = b3,
    SPOT = { isle: "hearth", at: [-250, 60] }, // (from the island's middle; the nearest open place to it is taken)
    TOP = 400, // how far up the clouds are
    UP = 17, // seconds to there, and down again
    DOWN = 27,
    HOME = 15,
    clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
    sm = (a, b, v) => {
      const t = clamp((v - a) / (b - a));
      return t * t * (3 - 2 * t);
    },
    bez = (P, u) => {
      const q = (i, k) => mix(P[i], P[i + 1], k),
        [a, b, c] = [q(0, u), q(1, u), q(2, u)];
      return mix(mix(a, b, u), mix(b, c, u), u);
    };
  let H = null,
    A = null,
    T = 0,
    X = null, // on the way: {home, leg: 0 up, 1 down, t, from, yaw, p, fast}
    moor = null, // where it lies on the isles, and of which land that was found out
    kit = null,
    puff = 0;

  // an open, level place for it, as near as there is one to SPOT
  const mooring = () => {
    const land = A.st.land;
    if (AWAY.on || (moor && moor.land === land)) return moor;
    const I = H.isles,
      i = I.L.find(i => i.id === SPOT.isle);
    if (!i || !land || !land.stands) return null;
    const me = Object.assign({}, A.st.me, { x: 1e6, z: 1e6, y: undefined, r: 4 }),
      open = (x, z) => {
        const y = I.h(x, z);
        if (y < I.SEA + 2.5) return false;
        for (let k = 0; k < 10; k++)
          for (const d of [6, 13]) {
            const u = x + Math.sin(k * 0.628) * d,
              w = z + Math.cos(k * 0.628) * d;
            if (Math.abs(I.h(u, w) - y) > 1.6 || A.blocked(me, u, w)) return false;
          }
        return !A.st.props.some(p => Math.hypot(p.x - x, p.z - z) < p.r + 16);
      };
    for (let n = 0; n < 900; n++) {
      const a = n * 2.4,
        d = 5 * Math.sqrt(n),
        x = i.x + SPOT.at[0] + Math.sin(a) * d,
        z = i.z + SPOT.at[1] + Math.cos(a) * d;
      if (!open(x, z)) continue;
      moor = { x, z, y: I.h(x, z), land, isle: i };
      // (nobody walks through its basket)
      land.stands.push([x, z, 6.4, moor.y - 2, moor.y + 9]);
      return moor;
    }
    return (moor = { land, none: true });
  };
  const lies = () => {
    if (AWAY.on) {
      const P = MAINLAND.PLAN;
      return AWAY.id === "mainland" ? { x: P.pier.x, z: P.pier.z, y: P.isle.h + 1 } : null;
    }
    const q = mooring();
    return q && !q.none ? q : null;
  };
  const near = () => {
    const q = !X && lies(),
      m = A.st.me;
    return !!q && !m.deck && Math.hypot(m.x - q.x, m.z - q.z) < 21 && Math.abs(m.y - q.y) < 14;
  };
  // where one steps out
  const beside = q => (AWAY.on ? [q.x, q.z + 19] : [q.x + 12, q.z + 12]);

  // ---- what it looks like: once, standing on the ground with its basket about the middle
  const mesh = () => {
    if (kit) return kit;
    const M = new B3Mesh(),
      n = 16,
      C = [0xe85a48, 0xf6ead2, 0xf2b23c, 0xf6ead2].map(HX),
      R = [[3.6, 27], [9, 33], [17, 42], [22.6, 53], [23.6, 62], [20.6, 71], [13, 78.4], [5, 81.6], [0.1, 82.2]], // prettier-ignore
      P = (j, i) => {
        const a = (i / n) * TAU,
          b = i % 2 ? 1 : 0.955;
        return [Math.cos(a) * R[j][0] * b, R[j][1], Math.sin(a) * R[j][0] * b];
      };
    for (let j = 0; j + 1 < R.length; j++)
      for (let i = 0; i < n; i++) {
        // (gores, two cells to each, and a band of blue round its waist)
        const c = j === 3 ? mix(HX(0x3d7fb4), HX(0xf6ead2), (i >> 1) % 2 ? 0.12 : 0) : C[(i >> 1) % 4],
          f = [0.66, 0.74, 0.86, 0.96, 1.03, 1.08, 1.1, 1.1, 1.1],
          q = k => mul(c, f[k]);
        M.quad(P(j, i + 1), P(j, i), P(j + 1, i), P(j + 1, i + 1), [q(j), q(j), q(j + 1), q(j + 1)]);
      }
    for (let i = 0; i < n; i++) M.tri([0, 31, 0], P(0, i), P(0, i + 1), HX(0x3a2420));
    // a wingnut on top, or who would have known whose it is
    const BRASS = HX(0xd8a848);
    M.lathe(0, 0, [[3, 81.6], [3, 85.4]], 6, BRASS, { flat: true }); // prettier-ignore
    for (const q of [-1, 1]) M.ball(q * 4.6, 86, 0, 2.9, 3.4, 1, BRASS, { seg: 8, rows: 5 });
    // the basket: woven, a rim one can lean on
    const WEAVE = HX(0xb98348),
      W = 6.2;
    M.box(0, 0, 0, W * 2, 1, W * 2, mul(WEAVE, 0.7));
    for (const [x, z, w, d] of [
      [0, W, 2, 0],
      [0, -W, 2, 0],
      [W, 0, 0, 2],
      [-W, 0, 0, 2],
    ])
      // prettier-ignore
      for (let k = 0; k < 5; k++)
        M.box(x, 0.6 + k * 1.3, z, w ? W * 2 + 0.9 : 0.9, 1.24, d ? W * 2 + 0.9 : 0.9, mul(WEAVE, 0.8 + 0.16 * (k % 2)));
    for (const [x, z, w, d] of [
      [0, W, 2, 0],
      [0, -W, 2, 0],
      [W, 0, 0, 2],
      [-W, 0, 0, 2],
    ])
      // prettier-ignore
      M.box(x, 7, z, w ? W * 2 + 1.8 : 1.6, 1.1, d ? W * 2 + 1.8 : 1.6, HX(0x8a4a34));
    const rope = (a, b, w, c) => {
      const s = [w, 0, 0],
        t = [0, 0, w];
      M.sides([a, add(a, s), add(b, s), b], c, c);
      M.sides([a, add(a, t), add(b, t), b], c, c);
    };
    for (const u of [-1, 1])
      for (const v of [-1, 1]) {
        rope([u * W, 8, v * W], [u * 3.2, 27, v * 3.2], 0.34, HX(0x7a6248));
        // sacks of sand
        M.ball(u * (W + 1.2), 4.4, v * 3, 1.1, 1.7, 1.1, HX(0xd2bb90), { seg: 7, rows: 5 });
      }
    for (const u of [-1, 1]) M.box(u * 1.6, 19.4, 0, 0.5, 4, 0.5, HX(0x6a7074));
    M.box(0, 19, 0, 5, 0.7, 2, HX(0x6a7074));
    M.lathe(0, 0, [[1.3, 19.6], [1.7, 21.8]], 8, HX(0x8a9094)); // prettier-ignore
    return (kit = A.R.mesh(M.data()));
  };

  // ---- the way
  const begin = home => {
    const q = lies(),
      m = A.st.me;
    if (!q || X) return;
    X = { home, leg: 0, t: 0, from: [q.x, q.y, q.z], yaw: 0, p: [q.x, q.y, q.z], fast: 1, u: 0 };
    X.look = [A.st.pitch, A.st.zoom];
    A.st.pitch = 0.2;
    A.st.zoom = 1;
    m.act = "";
    m.actK = 0;
    m.up = m.uv = 0;
    SOUND.whoosh?.();
    if (!home) H.log("Climbed into the balloon.");
  };
  const hold = () => {
    const m = A.st.me,
      a = A.st.yaw + Math.PI,
      // (it swings a little under its envelope)
      tip = 0.016 * Math.sin(T * 0.9);
    X.M = A.b3.trs(X.p, X.yaw, 1, tip, 0.014 * Math.sin(T * 0.7 + 1));
    m.deck = A.b3.mm(X.M, A.b3.trs([0, 1, 0], a - X.yaw, [m.k, m.k, m.k]));
    [m.x, m.y, m.z] = [X.p[0], X.p[1] + 1, X.p[2]];
    m.up = m.uv = 0;
    m.yaw = m.want = a;
    m.amp = m.run = 0;
  };
  const step = () => {
    const q = lies(),
      m = A.st.me,
      [x, z] = beside(q);
    A.st.pitch = X.look[0];
    A.st.zoom = X.look[1];
    X = null;
    m.deck = null;
    m.x = x;
    m.z = z;
    m.y = undefined;
    m.y = A.high(x, z, q.y + 4);
    m.up = m.uv = 0;
    A.settleIn(m);
    m.y = A.high(m.x, m.z, q.y + 4);
    SOUND.thud?.();
  };
  // from one land to the other, in the white
  const cross = () => {
    const look = [A.st.yaw, A.st.pitch, A.st.zoom];
    if (X.home) {
      const m = AWAY.kept;
      A.st.me.deck = null;
      AWAY.out();
      moor = null;
      const q = lies();
      if (!q) return void (X = null);
      if (m) A.st.me.y = q.y;
      H.g.isle = q.isle;
      X.way = [[q.x + 260, q.y + TOP, q.z + 210], [q.x + 200, q.y + 250, q.z + 190], [q.x + 10, q.y + 130, q.z + 20], [q.x, q.y, q.z]]; // prettier-ignore
    } else {
      const q = mooring();
      A.st.me.deck = null;
      AWAY.cross(MAINLAND);
      // (wherever one got in: it is beside its mooring that one is found again)
      if (q && !q.none) Object.assign(AWAY.kept, { at: [q.x + 12, q.z + 12], isle: q.isle });
      const P = lies(),
        I = MAINLAND.PLAN.isle;
      // (over the whole of the plateau first, with all that lies beyond it ahead, and round to the pier)
      X.way = [[I.x - 260, P.y + TOP, I.z + 640], [I.x - 330, P.y + 330, I.z + 40], [I.x - 260, P.y + 120, P.z - 260], [P.x, P.y, P.z]]; // prettier-ignore
      look[0] = -0.12;
      look[1] = 0.16;
    }
    [A.st.yaw, A.st.pitch, A.st.zoom] = look;
    X.leg = 1;
    X.t = X.u = 0;
    X.fast = 1;
  };
  const white = () => {
    if (!X) return 0;
    const u = X.u || 0;
    return X.leg ? 1 - sm(0.02, 0.17, u) : sm(0.66, 0.97, u);
  };
  const tick = dt => {
    T += dt;
    if (!X) return;
    dt = Math.min(dt, 0.1);
    if (!X.leg) {
      const made = X.home || MAINLAND.make(HANDS.phone ? 9 : 8);
      X.t += dt * X.fast;
      X.u = Math.min(made ? 1 : 0.985, X.t / UP);
      const e = X.u * X.u * (1.6 - 0.6 * X.u),
        [x, y, z] = X.from;
      X.p = [x + 90 * e * e, y + TOP * e, z + (X.home ? -260 : -130) * e * e];
      X.yaw += dt * 0.05;
      if (X.u >= 1) cross();
    } else {
      // (the picture after the land was changed is a slow one, and nobody misses anything for that)
      X.t += Math.min(dt, 0.05) * X.fast;
      X.u = Math.min(1, X.t / (X.home ? HOME : DOWN));
      const u = X.u < 1 ? 1 - (1 - X.u) ** 1.7 * (1 + 0.0 * X.u) : 1;
      X.p = bez(X.way, u * 0.35 + 0.65 * sm(0, 1, X.u));
      X.yaw += dt * 0.05 * (1 - X.u);
      if (X.u >= 1) return step();
    }
    if (X) hold();
    if ((puff -= dt) < 0) {
      puff = X && !X.leg ? 2.6 : 5.5;
      SOUND.whoosh?.();
    }
  };
  // friends who are in the air: each in a balloon of their own, or on a sail (1: a sail, 2: a balloon)
  const aloft = () => (X ? 2 : AWAY.id === "mainland" && MAINLAND.fly ? 1 : 0);
  const others = s => {
    for (const p of TOGETHER.people.values()) {
      if (!p.aloft || !p.b || !TOGETHER.here(p) || Math.hypot(p.b.x - A.st.me.x, p.b.z - A.st.me.z) > 900) continue;
      const b = p.b,
        y = b.y + b.up;
      s.world.push(p.aloft === 2 ? { m: mesh(), M: A.b3.trs([b.x, y - 1, b.z], 0.4, 1) } : { m: MAINLAND.sail(), M: A.b3.trs([b.x, y, b.z], b.yaw, b.size / 15, 0.1) }); // prettier-ignore
    }
  };
  const scene = (s, out) => {
    if (TOGETHER.people.size) {
      s.world = s.world.slice();
      others(s);
    }
    const q = X ? null : lies();
    if (!X && !q) return;
    // (it hangs beside the van, and whoever sat in there looked at cloth: nobody in a room sees it from so near)
    if (!X && INDOORS.inside && Math.hypot(q.x - A.st.me.x, q.z - A.st.me.z) < 130) return;
    const M = X ? X.M || A.b3.trs(X.p, X.yaw, 1) : A.b3.trs([q.x, q.y, q.z], 0.4, 1, 0.012 * Math.sin(T * 0.8), 0.01 * Math.sin(T * 0.6)); // prettier-ignore
    s.world = s.world.slice();
    s.world.push({ m: mesh(), M });
    const burns = X ? (X.leg ? (puff > 4.4 ? 1 : 0.15) : 0.5 + 0.5 * sm(1.2, 2.2, puff)) : 0.12,
      f = A.b3.at(M, [0, 24, 0]);
    out.dot(f, 3.4 * burns + 0.6, [1.5, 0.8, 0.25], 0.9, { s: 0, add: 1 });
    if (burns > 0.3) out.lamp(A.b3.at(M, [0, 15, 0]), 46, [1.5, 0.9, 0.4], burns * 0.8);
    if (!X) return;
    // (nothing is before whoever stands in a basket: or a window would be cut into that)
    s.hole = null;
    // through the clouds: shreds that go by, and then nothing but white
    const w = white(),
      up = X.p[1] - X.from[1],
      c = s.cam ? s.cam.eye : X.p,
      col = mul(inside(s.env), 1.06);
    if (w > 0.01 || up > TOP * 0.42) {
      const k = Math.max(w, X.leg ? 0 : 0.5 * sm(0.42, 0.66, up / TOP));
      for (let i = 0; i < 30; i++) {
        const a = i * 2.4,
          d = 60 + ((i * 37) % 130),
          fall = (((i * 53) % 260) + (X.leg ? 1 : -1) * T * 38) % 260,
          y = ((fall + 260) % 260) - 130;
        out.dot([c[0] + Math.cos(a) * d, c[1] + y, c[2] + Math.sin(a) * d], 34 + ((i * 29) % 30), col, 0.2 * k * (1 - Math.abs(y) / 140), { s: 0, k: 1.7 }); // prettier-ignore
      }
    }
  };
  // In the clouds the air itself is white: what is far goes first, then the sky, and in the end there is nobody but oneself and the balloon. It is the same on either side, and there one land is changed for the other. Last of all, when everything else has had its say about the light (picture.js)
  // (by night a cloud is lit from above, by the moon)
  const inside = E => mix([0.23, 0.28, 0.42], [0.95, 0.97, 1], sm(0, 0.9, E.day ?? 1));
  const veil = s => {
    const w = white(),
      E = s.env;
    if (w <= 0 || !E || !E.fog) return;
    const k = sm(0, 0.8, w),
      to = inside(E),
      c = mix(E.fogC, to, sm(0, 0.5, w)),
      near = E.fog[0] + (-30 - E.fog[0]) * sm(0, 0.35, w),
      far = E.fog[1] * (230 / E.fog[1]) ** k,
      F = E.flow;
    s.env = Object.assign({}, E, {
      fogC: c,
      fog: [near, far, E.fog[2] + (1 - E.fog[2]) * k, E.fog[3] * (1 - k)],
      flow:
        F &&
        Object.assign({}, F, {
          stars: F.stars * (1 - k),
          dome: F.dome.map((v, i) => v + (c[i % 3] - v) * k),
          clouds: F.clouds.map((v, i) => v + (c[i % 3] - v) * k),
          shine: F.shine.map(v => v * (1 - k)),
        }),
    });
    if (k > 0.5) s.clouds = null;
    // (whoever is far off in the white would still have an outline)
    if (k > 0.55) s.mons = s.mons.filter(m => Math.hypot(m.M[12] - X.p[0], m.M[13] - X.p[1], m.M[14] - X.p[2]) < 170);
  };
  const eye = () => {
    // (through one's own eyes one sees out of the basket: view.js)
    if (!X || VIEW.how === "eyes") return null;
    const c = [X.p[0], X.p[1] + 13, X.p[2]],
      st = A.st,
      e = clamp(st.pitch, -0.35, 1.15),
      far = (A.cv.height > A.cv.width ? 96 : 74) * clamp(st.zoom, 0.5, 2.2),
      d = [Math.sin(st.yaw) * Math.cos(e), Math.sin(e), Math.cos(st.yaw) * Math.cos(e)],
      p = add(c, mul(d, far));
    p[1] = Math.max(p[1], A.high(p[0], p[2], X.p[1] + 30) + 3);
    return { eye: p, to: add(c, [0, 4, 0]), fov: 0.92, focus: far };
  };
  return {
    start: h => {
      H = h;
      A = h.api;
    },
    near,
    aloft,
    lies,
    // where one is found again if the page was closed on the way: beside it, and not in the sea under it
    ashore: () => {
      const q = lies();
      return q ? beside(q) : null;
    },
    tick,
    scene,
    eye,
    white,
    veil,
    out: () => begin(false),
    back: () => begin(true),
    get on() {
      return !!X;
    },
    get way() {
      return X;
    },
    offer: () => ({ act: X && X.fast < 2 ? ["Burn harder", () => X && (X.fast = 3.2)] : null, fish: null, deck: null }),
    drive: () => {
      if (!X) return false;
      return true;
    },
    // (plays.js lets go of whatever was played as soon as one is somewhere else. This is what brought one there)
    stop: () => {},
  };
})();
PLAYS.add("balloon", BALLOON);
