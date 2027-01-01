// What fits in a hand, and whose hand it is in. A thing is taken by a fist, goes wherever that hand goes, is thrown, put down or taken out of it by somebody else, and everybody who is over sees the same: nobody is sent where it is, only whose hand it is in and how it lies there, so it sits still in that hand on every screen. What flies is worked out by each page for itself, and whoever threw it says where it came to lie.
//   HELD.kind(name, {r, mesh: () => a mesh, or draw(q, M, s), scale, home(q): {p, R} where it belongs, grip: true if it is held one way only (its y along the thumb), reach, life: seconds it lies about,
//                    step(q, old, dt), landed(q), floor(q): what it comes to lie on, glow,
//                    is(id): is there one of that name? (a friend could say anything)})
//   HELD.make(kind, id)       one that has its place somewhere, there for everybody under that id
//   HELD.give(kind)           one out of nowhere into my hand; HELD.away() puts it back there
//   HELD.takes(side, p), drops by itself when the fist opens, HELD.holds(side), HELD.of(side)
//   HELD.heard(i, m)          what a friend says (together.js). n goes up with every hand it goes through: the highest is right
// yard.js has its coconuts here, cairn.js its stones, locals.js the hammer of the forge. isles.js calls start and tick, picture.js scene, offers.js offer. Without a headset one holds a thing in one's right hand. Author: rivet.
"use strict";
const HELD = (() => {
  const { add, sub, mul, len, norm, cross } = b3,
    FALL = 62,
    MOST = 80, // (things altogether)
    I3 = [1, 0, 0, 0, 1, 0, 0, 0, 1],
    // (3 by 3, its columns one after another)
    mv = (m, v) => [0, 1, 2].map(i => m[i] * v[0] + m[3 + i] * v[1] + m[6 + i] * v[2]),
    mm = (a, b) => [0, 3, 6].flatMap(i => mv(a, b.slice(i, i + 3))),
    T3 = m => [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]],
    spin = (w, dt) => {
      const a = len(w) * dt;
      if (a < 1e-5) return I3;
      const [x, y, z] = norm(w),
        c = Math.cos(a),
        s = Math.sin(a),
        t = 1 - c;
      return [t * x * x + c, t * x * y + s * z, t * x * z - s * y, t * x * y - s * z, t * y * y + c, t * y * z + s * x, t * x * z + s * y, t * y * z - s * x, t * z * z + c]; // prettier-ignore
    },
    SIDE = { left: 1, right: -1 },
    NAME = { 1: "left", "-1": "right" };
  let H = null,
    A = null,
    T = 0,
    told = 0,
    n1 = 0,
    seen = []; // the last picture's people, for the hands of whoever has no headset
  const KIND = new Map(),
    L = new Map(); // id: {id, kind, st: home | held | free | rest, p, R, v, w, i, side, o, g, n, own, t}
  const me = () => TOGETHER.id || 0,
    K = q => KIND.get(q.kind);
  // (which place it is in: what is let go of in the workshop below lies there, and not in the same spot above)
  const site = () => (AWAY.on ? AWAY.id : ""),
    there = q => (q.site || "") === site();
  const make = (kind, id, more) => {
    let q = L.get(id);
    if (!q) L.set(id, (q = { id, kind, st: "home", p: null, R: I3, v: [0, 0, 0], w: [0, 0, 0], i: 0, side: 0, o: [0, 0, 0], g: I3, n: 0, own: 0, t: 0 })); // prettier-ignore
    return Object.assign(q, more);
  };
  // the hand of somebody: {p, B: thumb up (y), fingers ahead (z)}. With a headset on it is their own, and else that of the body they are in
  const frame = (p, f, t) => {
    const x = norm(cross(t, f));
    return { p, B: [...x, ...t, ...norm(cross(x, t))] };
  };
  // (a friend who is in another world just now has it with them there)
  const whose = i => {
    const p = TOGETHER.people.get(i);
    return p && p.b && TOGETHER.here(p) ? p.b : null;
  };
  // Without a headset nobody says how it is held. So an arm that has nothing else to do bends, and has it before its owner and upright: a mug that hangs from a hand pours out. Where that is, or null
  const lifts = (b, side) => {
    if (b.oscs || (b.act && b.act !== "sit" && !b.stop) || (b.vrAt && b.vrAt[7]) || !b.K || !b.K.acts) return null;
    const I = b3Limbs(b.name),
      a = I.arms[side];
    if (!a || !a.E) return null;
    const z = (b.size || 16) / I.hi,
      far = len(sub(a.E, a.S)) + len(sub(a.H, a.E)),
      // (further out on the run, when one leans into it, and out to the side)
      go = Math.min(1, b.amp || 0),
      [x, y, d] = [a.S[0] + side * far * (0.1 + 0.14 * go), a.S[1] - far * 0.55, a.S[2] + far * (0.52 + 0.14 * go)].map(v => v * z), // prettier-ignore
      c = Math.cos(b.yaw),
      s = Math.sin(b.yaw);
    // (on deck where he stands is said by the ship, and where a hand goes by him: grip.js, `to`)
    let o = b.deck ? [b.deck[12], b.deck[13], b.deck[14]] : [b.x, b.y + (b.up || 0), b.z],
      [u, v, w] = [x, y, d];
    // (on a seat his shoulders are where the last picture had them)
    if (b.act === "sit") {
      const m = seen.find(m => m.who === b.id && m.name === b.name);
      if (!m || !m.pose) return null;
      o = b3.at(m.M, B3B.at(m.pose.L[0], a.S));
      [u, v, w] = [side * far * 0.1 * z, -far * 0.5 * z, far * 0.5 * z];
    }
    const p = add(o, [c * u + s * w, v, c * w - s * u]);
    if (!b.deck) return p;
    const M = b.deck,
      k = 1 / (M[0] * M[0] + M[1] * M[1] + M[2] * M[2]),
      q = sub(p, [M[12], M[13], M[14]]);
    return { own: [0, 1, 2].map(i => (M[i * 4] * q[0] + M[i * 4 + 1] * q[1] + M[i * 4 + 2] * q[2]) * k) };
  };
  const hand = (i, side, lean = 0.12) => {
    if (i === me() && HEADSET.on) {
      const q = HEADSET.fist(NAME[side]);
      return q && frame(q.at, q.f, q.t);
    }
    const b = i === me() ? A.st.me : whose(i);
    if (!b) return null;
    const q = HEADSET.hands(b)[side];
    if (q) return frame(q.p, q.f, q.t);
    const m = seen.find(m => m.who === b.id);
    if (!m) return null;
    const c = Math.cos(b.yaw),
      s = Math.sin(b.yaw);
    // (held up before them: as upright as it is meant to be)
    if (lifts(b, side)) return frame(H.hands(m, side > 0 ? 0 : 1), [s, 0, c], [s * lean, Math.sqrt(1 - lean * lean), c * lean]); // prettier-ignore
    return frame(H.hands(m, side > 0 ? 0 : 1), [s * 0.5, -0.86, c * 0.5], [s * 0.86, 0.5, c * 0.86]);
  };
  const lies = q => {
    const h = hand(q.i, q.side, K(q).lean);
    if (!h) return false;
    q.R = mm(h.B, q.g);
    q.p = add(h.p, mv(h.B, q.o));
    return true;
  };
  // ---- to the others
  const r3 = v => v.map(x => Math.round(x * 1000) / 1000),
    // (last of all the place it is in, if that isn't the isles: an older page doesn't look there)
    row = q => [q.id, q.kind, q.n, { home: "0", held: "h", free: "f", rest: "r" }[q.st], ...(q.st === "held" ? [q.i, q.side, r3(q.o), r3(q.g)] : q.st === "home" ? [] : [r3(q.p), r3(q.R), r3(q.v), r3(q.w)]), ...(q.site && q.st !== "home" ? [q.site] : [])], // prettier-ignore
    say = (...Q) => TOGETHER.on() && Q.length && TOGETHER.send({ t: "held", L: Q.map(row) });
  const heard = (i, m) => {
    if (!H || i === me() || !Array.isArray(m.L)) return;
    if (m.q) return PALMS.heard(i, m.q);
    const num = (v, n, a) =>
      Array.isArray(v) && v.length === n && v.every(x => typeof x === "number" && Math.abs(x) <= a);
    for (const q of m.L.slice(0, MOST)) {
      if (!Array.isArray(q) || typeof q[0] !== "string" || !/^[a-z0-9.]{1,20}$/.test(q[0]) || !KIND.has(q[1]) || !Number.isInteger(q[2]) || q[2] < 0 || q[2] > 1e9) continue; // prettier-ignore
      const st = { 0: "home", h: "held", f: "free", r: "rest", x: "x" }[q[3]],
        o = L.get(q[0]);
      if (!st || (o && (q[2] < o.n || (q[2] === o.n && i > o.own)))) continue;
      if (o && o.kind !== q[1]) continue;
      // (one that has its place here is one of those there are: a name that isn't is nobody's)
      if (KIND.get(q[1]).is && !KIND.get(q[1]).is(q[0])) continue;
      if (st === "x") {
        if (o && !K(o).home) L.delete(q[0]);
        continue;
      }
      if (!o && L.size >= MOST) continue;
      if (st === "held" ? !(Number.isInteger(q[4]) && q[4] >= 0 && q[4] < 99 && Math.abs(q[5]) === 1 && num(q[6], 3, 30) && num(q[7], 9, 1.1)) : st !== "home" && !(num(q[4], 3, 1e5) && num(q[5], 9, 1.1) && num(q[6], 3, 400) && num(q[7], 3, 60))) continue; // prettier-ignore
      const t = make(q[1], q[0]),
        same = t.n === q[2] && t.st === st;
      t.n = q[2];
      t.own = i;
      t.st = st;
      t.on = st === "held" ? "" : undefined; // (what it lies on: cairn.js looks)
      if (st === "held") {
        [t.i, t.side, t.o, t.g] = [q[4], q[5], q[6], q[7]];
        // (it was put into my hand: it is mine now, and stays in it till that hand has been shut and opened)
        if (t.i === me()) {
          t.own = me();
          t.n++;
          t.given = 1;
          if (of(NAME[t.side], t) && !of(NAME[-t.side], t)) t.side = -t.side;
          say(t);
          H.toast(
            "It's in your hand.",
            ((TOGETHER.people.get(i) || {}).who || "A friend") + " gives you a " + K(t).name,
          );
        }
      } else if (st !== "home" && !(same && st === "free")) {
        [t.p, t.R, t.v, t.w] = [q[4], q[5], q[6], q[7]];
        // (nothing said of it is the isles: a page that is too old to say could hold nothing anywhere else)
        t.site = typeof q[8] === "string" && /^[a-z]{1,16}$/.test(q[8]) ? q[8] : "";
        if (!same) t.t = 0;
      }
    }
  };
  const of = (side, not) => [...L.values()].find(q => q !== not && q.st === "held" && q.i === me() && q.side === SIDE[side]) || null; // prettier-ignore
  const into = (q, side, i = me()) => {
    const h = hand(i, side),
      k = K(q),
      was = q.st;
    if (h && q.p && !k.grip && HEADSET.on && was !== "new") {
      const B = T3(h.B);
      q.g = mm(B, q.R);
      q.o = mv(B, sub(q.p, h.p));
      // (it lies in the palm, however far off the fist was that took it)
      const l = len(q.o),
        r = (typeof k.r === "function" ? k.r(q) : k.r) * 0.75;
      if (l > r) q.o = mul(q.o, r / l);
    } else ((q.g = I3), (q.o = k.hang || [0, 0, 0]));
    Object.assign(q, { st: "held", i, side, n: q.n + 1, own: me(), given: 0, t: 0 });
    if (k.taken) k.taken(q);
    say(q);
  };
  const out = (q, v, w = [0, 0, 0]) => {
    Object.assign(q, { st: "free", v, w, own: me(), n: q.n + 1, t: 0, given: 0 });
    if (K(q).let) K(q).let(q);
    say(q);
    if (len(v) > 14) SOUND.whoosh();
  };
  const near = (p, all) => {
    let best = null,
      d = 1e9;
    for (const q of L.values()) {
      if (!q.p || !there(q) || (!all && q.st === "held") || (q.st === "held" && q.i === me() && q.given)) continue;
      const k = K(q),
        r = typeof k.r === "function" ? k.r(q) : k.r,
        l = len(sub(q.p, p)) - r;
      if (l < d && l < (k.reach || 2.6)) ((d = l), (best = q));
    }
    return best;
  };
  const gone = q => {
    if (K(q).home) return ((q.st = "home"), q.n++, (q.own = me()), say(q));
    L.delete(q.id);
    q.n++;
    if (TOGETHER.on()) TOGETHER.send({ t: "held", L: [[q.id, q.kind, q.n, "x"]] });
  };
  // On other isles than a moment ago, a friend's or my own again: what lay about stays where it was, and whatever belongs there is in its place. (And my number is another: what was mine under the old one would be somebody else's)
  let where = null,
    was = 0;
  const moved = () => {
    const w = (TOGETHER.visiting() ? "over:" : "home:") + me();
    if (where === w) return;
    // (what I had in my hand comes along)
    const had = [...L.values()].find(q => q.st === "held" && q.i === was && !K(q).home);
    if (where !== null)
      for (const q of [...L.values()])
        if (K(q).home)
          Object.assign(q, { st: "home", n: 0, own: me(), given: 0, t: 0, on: "", v: [0, 0, 0], w: [0, 0, 0] }); // prettier-ignore
        else L.delete(q.id);
    where = w;
    was = me();
    if (had) give(had.kind);
  };
  const tick = dt => {
    T += dt;
    moved();
    for (const q of [...L.values()]) {
      const k = K(q);
      q.t += dt;
      if (q.st === "held" && (q.i === me() || whose(q.i))) q.site = site();
      if (!there(q)) {
        // (it waits where it is, as long as it would anyway)
        if (q.own === me() && q.st !== "home" && q.t > (k.life || 60) && !(k.stays && k.stays(q))) gone(q);
        continue;
      }
      if (q.st === "home") {
        const h = k.home && k.home(q);
        if (h) ((q.p = h.p), (q.R = h.R || I3));
        else q.p = null;
        continue;
      }
      // (whoever had it has gone: it falls where they stood)
      if (q.own !== me() && !TOGETHER.people.has(q.own)) ((q.own = me()), q.n++, q.st === "held" && ((q.st = "free"), (q.v = [0, 0, 0]), (q.w = [0, 0, 0]), (q.t = 0))); // prettier-ignore
      if (q.st === "held") {
        const b = q.p,
          who = q.i === me() ? (HEADSET.on || H.full() ? null : A.st.me) : whose(q.i),
          to = who && lifts(who, q.side);
        if (to) GRIP.hold(who, q.side, to, 0.25, Math.min(1, q.t * 5), true);
        if (!lies(q)) {
          // (whoever has only just come somewhere isn't in the picture yet, and nor is their hand)
          if (!q.p && q.t > 3) gone(q);
          continue;
        }
        q.go = b && dt > 0 ? mul(sub(q.p, b), 1 / dt) : [0, 0, 0];
        if (q.i === me() && HEADSET.on) {
          const s = NAME[q.side],
            h = HEADSET.hand(s);
          if (q.given && h && h.grip) q.given = 0;
          if (h && !h.grip && !q.given) {
            // let go: as fast as the hand went, and a little for the wrist
            const v = mul(h.fling, HEADSET.unit * 1.45),
              fast = len(h.fling) > 0.9;
            out(q, fast ? v : mul(v, 0.25), fast ? mul(cross([0, 1, 0], v), 0.16) : [0, 0, 0]);
          }
        }
        if (k.step) k.step(q, b || q.p, dt);
        continue;
      }
      if (q.st === "free") {
        for (let c = 0; c < 2 && q.st === "free"; c++) {
          const d = dt / 2,
            old = q.p,
            r = typeof k.r === "function" ? k.r(q) : k.r;
          q.v = [q.v[0], q.v[1] - FALL * d, q.v[2]];
          q.p = add(old, mul(q.v, d));
          q.R = mm(spin(q.w, d), q.R);
          // (a place away has an end, and in the workshop below that is a wall: it comes back from there)
          const end = AWAY.on && AWAY.here && typeof AWAY.here.edge === "number" ? AWAY.here.edge : 0,
            off = Math.hypot(q.p[0], q.p[2]);
          if (end && off > end) {
            const n = [q.p[0] / off, 0, q.p[2] / off],
              to = q.v[0] * n[0] + q.v[2] * n[2];
            q.p = [n[0] * end, q.p[1], n[2] * end];
            if (to > 0) ((q.v = sub(q.v, mul(n, to * 1.4))), to > 9 && SOUND.tap());
          }
          if (k.step) k.step(q, old, d);
          const f = k.floor && k.floor(q, old);
          if (f) continue; // (that saw to it)
          const y = A.high(q.p[0], q.p[2]) + r;
          if (q.p[1] < y && (y > r || AWAY.on)) {
            q.p[1] = y;
            if (q.v[1] < -9) SOUND.tap();
            q.v = [q.v[0] * 0.72, q.v[1] < -6 ? -q.v[1] * (k.bounce ?? 0.42) : 0, q.v[2] * 0.72];
            q.w = mul(q.w, 0.7);
            if (len(q.v) < 1.2) {
              q.st = "rest";
              q.v = q.w = [0, 0, 0];
              q.t = 0;
              if (q.own === me()) say(q);
            }
          } else if (q.p[1] < 0.4 && y <= r && !AWAY.on) {
            if (q.wet === undefined || T - q.wet > 1) (SOUND.plop(q.p[0], q.p[2]), (q.wet = T));
            q.p[1] = 0.4;
            q.v = mul(q.v, 0.2);
            if (q.t > 1.5) ((q.st = "rest"), (q.t = 0));
          }
        }
      }
      if (q.own === me() && q.t > (k.life || 60) && !(k.stays && k.stays(q))) gone(q);
    }
    // (whoever comes later hears of it as well)
    if (T - told > 4) {
      told = T;
      say(...[...L.values()].filter(q => q.own === me() && q.st !== "home"));
    }
  };
  const scene = (s, light) => {
    seen = s.mons.slice();
    const e = s.cam.eye;
    for (const q of L.values()) {
      if (q.st === "held" && !lies(q)) continue;
      if (!q.p || !there(q) || Math.hypot(q.p[0] - e[0], q.p[2] - e[2]) > 420) continue;
      const k = K(q);
      // (no hands free: whatever it is stays in the pocket meanwhile. Of a friend aboard one can't tell)
      if (q.st === "held" && (q.i === me() ? !HEADSET.on && H.full() : (b => b && b.deck && !(b.vrAt && b.vrAt[7]))(whose(q.i)))) continue; // prettier-ignore
      const z = k.scale || 1,
        M = new Float32Array([...mul(q.R.slice(0, 3), z), 0, ...mul(q.R.slice(3, 6), z), 0, ...mul(q.R.slice(6), z), 0, ...q.p, 1]); // prettier-ignore
      if (k.draw) k.draw(q, M, s);
      else s.world = s.world.concat([{ m: k.m || (k.m = mesh(k.mesh)), M, own: q.st === "held" && q.i === me() }]);
      if (k.glow) light.lamp(q.p, k.glow[3], k.glow.slice(0, 3), 0.8);
    }
  };
  const mesh = f => {
    const m = new B3Mesh();
    m.seed = b3.rnd(5);
    f(m);
    return A.R.mesh(Float32Array.from(m.v), new Float32Array((m.v.length / 11) * 3));
  };
  // ---- what comes out of one's pocket
  const hx = b3.hex,
    stick = c => ({
      name: "glow stick",
      r: 0.7,
      grip: true,
      hang: [0, 1.4, 0],
      lean: 0.6,
      glow: [...c.map(v => v * 0.5), 16],
      mesh: m => {
        m.lathe(0, 0, [[0, -2.3], [0.26, -2.2], [0.26, -1.7]], 8, hx(0xf4f7fa), { sides: 2 }); // prettier-ignore
        m.lathe(0, 0, [[0.24, -1.7], [0.27, 0], [0.24, 2.4], [0, 2.7]], 8, c.map(v => v * 1.7), { sides: 2, kind: 1 }); // prettier-ignore
      },
    });
  KIND.set("glow0", stick([0.25, 1.3, 0.35]));
  KIND.set("glow1", stick([1.35, 0.25, 0.85]));
  KIND.set("glow2", stick([0.2, 0.75, 1.5]));
  KIND.set("mug", {
    name: "mug",
    r: 0.9,
    grip: true,
    hang: [0, 0.2, 0.9],
    mesh: m => {
      m.lathe(0, 0, [[0, -0.95], [0.85, -0.95], [0.9, 0.95], [0.72, 0.95], [0.7, 0.5], [0, 0.5]], 12, hx(0xd9573c), { sides: 2 }); // prettier-ignore
      m.lathe(0, 0, [[0, 0.56], [0.7, 0.56]], 12, hx(0x4a2a1a), { sides: 2 }); // prettier-ignore
      for (const [y, z] of [[0.55, -1.05], [0.3, -1.4], [-0.1, -1.45], [-0.45, -1.1]]) m.ball(0, y, z, 0.17, 0.26, 0.2, hx(0xd9573c), { seg: 6, rows: 4 }); // prettier-ignore
    },
  });
  KIND.set("flower", {
    name: "flower",
    r: 0.6,
    grip: true,
    hang: [0, 0.9, 0],
    lean: 0.62,
    mesh: m => {
      m.lathe(
        0,
        0,
        [
          [0.09, -2.4],
          [0.09, 2.3],
        ],
        5,
        hx(0x3f8f4c),
        { sides: 2 },
      );
      m.ball(0.45, 0.2, 0, 0.5, 0.12, 0.26, hx(0x54ad5e), { seg: 6, rows: 4 });
      for (let i = 0; i < 6; i++) m.ball(Math.cos(i * 1.047) * 0.62, 2.45, Math.sin(i * 1.047) * 0.62, 0.42, 0.16, 0.42, hx(0xfff4f8), { seg: 6, rows: 4 }); // prettier-ignore
      m.ball(0, 2.52, 0, 0.38, 0.24, 0.38, hx(0xffc62e), { seg: 7, rows: 5 });
    },
  });
  const give = kind => {
    if ((AWAY.on && !AWAY.bodily) || !KIND.has(kind)) return;
    const side = HEADSET.on ? (of(HEADSET.used) ? (HEADSET.used === "left" ? "right" : "left") : HEADSET.used || "right") : "right", // prettier-ignore
      was = of(side),
      O = [...L.values()].filter(q => q.own === me() && !K(q).home);
    if (was) put(was);
    // (each has six of them about at most)
    if (O.length > 5) gone(O.sort((a, b) => b.t - a.t)[0]);
    const q = make(kind, "m" + me() + "." + ((T * 100) | 0).toString(36) + (n1++).toString(36), { st: "new" }); // prettier-ignore
    into(q, SIDE[side]);
    q.given = 1;
    SOUND.tap();
  };
  const put = q => (K(q).home ? out(q, [0, 0, 0]) : gone(q));
  const throwIt = q => {
    const m = A.st.me,
      a = A.st.yaw,
      t = Math.max(0.12, 0.5 - A.st.pitch * 0.6);
    q.p = [m.x, (m.deck ? m.deck[13] : m.y) + m.size * 0.8, m.z];
    const v = [-Math.sin(a) * Math.cos(t) * 66, Math.sin(t) * 66, -Math.cos(a) * Math.cos(t) * 66];
    out(q, v, [v[2] * 0.12, 0, -v[0] * 0.12]);
    A.strike(m, "throw");
  };
  return {
    start: h => {
      H = h;
      A = h.api;
    },
    kind: (name, k) => KIND.set(name, k),
    make,
    give,
    // everything that is mine to hold, back where it came from
    away: () => [...L.values()].filter(q => q.st === "held" && q.i === me()).forEach(put),
    out,
    say,
    throwIt,
    tick,
    scene,
    heard,
    of,
    near,
    all: kind => [...L.values()].filter(q => q.kind === kind),
    // a fist was made there: is something for it to take?
    takes: (side, p) => {
      if (of(side)) return false;
      const q = near(p, true);
      if (!q) return false;
      into(q, SIDE[side]);
      return true;
    },
    holds: side => !!of(side),
    // what that one has in a hand, to be seen, by its name, or ""
    by: b => {
      const q = [...L.values()].find(q => q.st === "held" && (q.i === me() ? b === A.st.me && !H.full() : whose(q.i) === b)); // prettier-ignore
      return q ? K(q).name : "";
    },
    about: p => !!near(p, true),
    get any() {
      return !!(of("left") || of("right"));
    },
    // without a headset: what lies there is picked up, thrown, or handed to whoever stands by
    offer: o => {
      if (HEADSET.on) return;
      const m = A.st.me,
        q = of("right") || of("left"),
        on = (p, up = 6) => ({ on: { x: p[0], y: p[1] - up, z: p[2], size: up + 4, spot: true } });
      if (q) {
        const f = [...TOGETHER.people.entries()].filter(([, p]) => p.b && TOGETHER.here(p) && Math.hypot(p.b.x - m.x, p.b.z - m.z) < 15)[0]; // prettier-ignore
        if (f)
          o.act = Object.assign(["Hand " + f[1].who + " the " + K(q).name, () => { into(q, -1, f[0]); }], { on: f[1].b }); // prettier-ignore
        // (first what does no harm, for the first button is pressed without a look)
        else o.act = ["Put the " + K(q).name + " away", () => put(q)];
        o.fish = ["Throw the " + K(q).name, () => throwIt(q)];
        return;
      }
      const n = near([m.x, m.y + 4, m.z], false) || [...L.values()].filter(q => q.p && there(q) && q.st !== "held" && !K(q).quiet && Math.hypot(q.p[0] - m.x, q.p[2] - m.z) < 7 && Math.abs(q.p[1] - m.y) < 14)[0]; // prettier-ignore
      if (n && !K(n).quiet) o.act = Object.assign(["Pick up the " + K(n).name, () => into(n, -1)], on(n.p));
    },
    get state() {
      return L;
    },
  };
})();
