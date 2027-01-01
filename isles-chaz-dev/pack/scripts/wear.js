// The body of whoever has a headset on, as they see it, as a mirror shows it and as friends do. It is not the body everybody else has with hands pulled about: from the hips up nothing of it moves by itself. The head is where the headset is and turned as that is; the body hangs from it, upright, and faces where head and hands do; each arm is worked out anew from its shoulder to the hand that holds the controller; and only the legs still walk, swim or sit.
//   WEAR.on(m, q)  m: as it is about to be drawn (name, pose, M). q: {k: how large a unit of the model is, eye, basis: [right, up, back] of the head, yaw: where the body faces, floor, own: do his arms stay as they were, hands: {1: left, -1: right, each {p: the middle of the palm, f: where flat fingers would point, t: where the thumb does, fist: 0 to 1, curl: how far each finger is closed, from the thumb to the little one, or nothing and all of them go by fist}}, legs: may they bend to the floor, steps: hips and feet, from trackers.js}
//   WEAR.faces(state, basis, eye, hands, dt)  which way that body turns
//   WEAR.eye(name) how high its own eyes are, in the units of the model, and how far they are before the middle
// How others do it, and what was taken from that: docs/VR_MARK2.md. An arm is longer when it has to be (each bone along itself, never askew), its elbow is never straight (b3Fold's rule, src/b3dbody.js, with its own numbers), and half the turn of a hand is in the forearm. The hand is one piece from the wrist on (b3Wrists, src/b3dgl.js). Author: wingnut.
"use strict";
const WEAR = (() => {
  const { add, sub, mul, dot, cross, norm, len } = b3,
    { mm, mv } = B3B,
    TAU = Math.PI * 2,
    clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
    sm = (a, b, v) => {
      const t = clamp((v - a) / (b - a), 0, 1);
      return t * t * (3 - 2 * t);
    },
    turned = a => a - TAU * Math.round(a / TAU),
    T3 = m => [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]],
    // out of three directions that stand square to one another, as columns
    cols = (a, b, c) => [a[0], b[0], c[0], a[1], b[1], c[1], a[2], b[2], c[2]],
    // what is left of v beside d
    beside = (v, d, or) => {
      const w = sub(v, mul(d, dot(v, d)));
      return len(w) > 1e-3 ? norm(w) : beside(or || [0.31, 0.17, 0.93], d);
    },
    // (d, then something square to it) as a frame
    frame = (d, h) => cols(d, h, cross(d, h)),
    at = (P, v) => add(mv(P.m, v), P.o),
    KNOWN = new Map(),
    // the turn of each hand, as it was: past half a turn it must not flip over
    WAS = new WeakMap();
  const eye = name => {
    const o = known(name);
    return o ? o.eye : null;
  };
  // what there is to know of a model once
  const known = name => {
    const M = monModel(name),
      was = KNOWN.get(name);
    if (!M) return null;
    // (somebody who was drawn anew has other bones)
    if (was && was.M === M) return was;
    const D = M.D,
      R = D.rig,
      I = b3Limbs(name),
      seen = (D.st || []).filter(s => s[8]),
      mean = i => seen.reduce((a, s) => a + s[i], 0) / seen.length,
      piv = i => R[i].slice(2, 5);
    let top = 0;
    for (const q of M.parts) for (let v = 1; v < q.p.length; v += 3) top = Math.max(top, q.p[v]);
    const head = I.head,
      neck = head >= 0 ? piv(head) : [0, top * 0.6, 0],
      look = seen.length ? [0, mean(2), mean(3) * 0.75] : [0, neck[1] + (top - neck[1]) * 0.4, neck[2]],
      wrists = b3Wrists(M),
      // which of its parts belongs to what: "head", "arm1", "low1", "arm-1", "low-1", "leg" or the body
      kin = R.map(() => "");
    R.forEach((r, i) => {
      let k = "";
      if (i === head) k = "head";
      else
        for (const s of [1, -1]) if (I.arms[s]) k = i === I.arms[s].i ? "arm" + s : i === I.arms[s].e ? "low" + s : k;
      if (!k && r[5] === "leg") k = "leg";
      kin[i] = k || (r[1] >= 0 ? kin[r[1]] : "");
    });
    const o = { D, R, I, neck, eye: look, wrists, digits: b3Digits(M), kin, body: monPose(name, { ph: 0, amp: 0, run: 0, t: 36, id: 0, still: 1, yaw: 0, air: 0 }).L[0] }; // prettier-ignore
    o.M = M;
    KNOWN.set(name, o);
    return o;
  };
  const C0 = (A, u, r) => add(A, mul(u, r));
  // Where an elbow goes. Shoulder and hand leave it one freedom: to swing about the line between them. By where the hand is it hangs under an arm held out, behind one that hangs, outside of one that is raised or bent across the chest (`lies`); and from there it swings to where the wrist is easiest: palm down it lifts outward, palm up it goes in under the arm. So a few places round that line are tried, and the one with the least twist in the forearm, the least bend in the wrist, and nothing in the ribs, is taken. Rince, 2026-12-31: before, it only ever pointed down
  const lies = (s, u) => {
    const low = sm(0.4, 0.95, -u[1]),
      high = sm(0.25, 0.9, u[1]),
      over = sm(0, 0.8, -u[0] * s) * (1 - low),
      back = sm(0.15, 0.7, -u[2]) * (1 - low * 0.5),
      mid = Math.max(0, 1 - low - high - over - back);
    let v = [0, 0, 0];
    for (const [w, d] of [
      [mid, [s * 0.5, -1, -0.2]],
      [low, [s * 0.4, 0, -1]],
      [high, [s, -0.35, 0.3]],
      [over, [s * 0.7, -0.75, 0.35]],
      [back, [s * 0.9, 0.35, -0.3]],
    ])
      v = add(v, mul(norm(d), w));
    return beside(v, u, [s, -0.4, -0.5]);
  };
  const elbow = (s, u, x, y, C, f, t, keep, A) => {
    const p0 = lies(s, u),
      p1 = cross(u, p0),
      at = a => add(mul(p0, Math.cos(a)), mul(p1, Math.sin(a))),
      was = keep["e" + s],
      cost = a => {
        const p = at(a),
          B = add(A, add(mul(u, x), mul(p, y))),
          d1 = norm(sub(B, A)),
          d2 = norm(sub(C, B)),
          n = norm(cross(d1, d2)),
          // (where the thumb is when nothing is twisted)
          T0 = mul(cross(d2, n), -1),
          to = sub(t, mul(d2, dot(t, d2))),
          sure = sm(0.2, 0.6, len(to)),
          twist = Math.atan2(dot(to, cross(d2, T0)), dot(to, T0)) * sure,
          bend = Math.acos(clamp(dot(f, d2), -1, 1)),
          // (as far as the elbow is inside of the shoulder, in lengths of what it can swing)
          ribs = Math.max(0, (A[0] - B[0]) * s) / (y + 1e-3);
        return a * a * 0.6 + twist * twist * 0.85 + bend * bend * 0.3 + ribs * ribs * 1.5 + (was === undefined ? 0 : (a - was) ** 2 * 0.15); // prettier-ignore
      };
    let best = 0,
      least = 1e9;
    const N = 12,
      D = 1.9 / N;
    for (let i = -N; i <= N; i++) {
      const c = cost(i * D);
      if (c < least) ((least = c), (best = i));
    }
    // (between two of them)
    const l = cost((best - 1) * D),
      r = cost((best + 1) * D),
      q = l + r - 2 * least,
      a = (best + (q > 1e-6 ? clamp((l - r) / (2 * q), -0.5, 0.5) : 0)) * D;
    // (an elbow has weight: it follows, and never flicks over from one side to the other)
    let v = at(a);
    const old = keep["p" + s] && beside(keep["p" + s], u, v);
    if (old) {
      const w = Math.acos(clamp(dot(old, v), -1, 1)),
        // (by the clock: as fast with 72 pictures a second as with 120, and no faster for a mirror that has him drawn twice)
        now = performance.now() / 1000,
        dt = clamp(now - (keep["t" + s] ?? now - 0.011), 0, 0.05),
        k = w > 1e-4 ? Math.min(w * (1 - Math.exp(-dt * 32)), dt * 11.7) / w : 1;
      keep["t" + s] = now;
      v = beside(add(mul(old, 1 - k), mul(v, k)), u, old);
    }
    keep["p" + s] = v;
    keep["e" + s] = Math.atan2(dot(v, p1), dot(v, p0));
    return v;
  };
  // an arm: [upper, lower, hand], each {m, o}. A: its shoulder; P: the palm, f, t: fingers and thumb, all in the measure of the model
  const arm = (o, s, A, h, keep) => {
    const a = o.I.arms[s],
      S = a.S,
      E = a.E,
      w = o.wrists.find(q => q.side === s && q.e === a.e),
      W = w ? w.at : a.H,
      // (as it hangs: down the bones, the hinge of the elbow across, the thumb to the fore)
      v1 = norm(sub(E, S)),
      v2 = norm(sub(W, E)),
      h1 = beside([-1, 0, 0], v1),
      h2 = beside([-1, 0, 0], v2),
      t0 = beside([0, 0, 1], v2),
      f = norm(h.f),
      t = beside(h.t, f, [0, 1, 0]),
      hand = mm(frame(f, t), T3(frame(v2, t0))),
      goal = w ? sub(h.p, mv(hand, sub(a.H, W))) : h.p,
      l1 = len(sub(E, S)),
      l2 = len(sub(W, E));
    let d = sub(goal, A),
      far = len(d) || 1e-3;
    // the shoulder goes along a little
    const most = (l1 + l2) * 0.16,
      give = Math.min(most, Math.max(0, far - (l1 + l2) * 0.62) * 0.4);
    A = add(A, mul(d, give / far));
    d = sub(goal, A);
    far = len(d) || 1e-3;
    const u = mul(d, 1 / far),
      el = Math.asin(clamp(u[1], -1, 1)) * 57.2958,
      // (nobody holds an arm out straight: src/b3dbody.js)
      cap = Math.min(0.95, 1 - (1 - B3FOLD.most - (B3FOLD.top - B3FOLD.most) * sm(B3FOLD.till, 90, el)) * sm(B3FOLD.from, B3FOLD.full, el)), // prettier-ignore
      // (and nobody's arm is longer than it is: a hand of mine that is further off than his goes is where his ends, on the way to it. `off` says how far that is, and whatever is held is there as well)
      grow = clamp(far / (cap * (l1 + l2)), 1, 1.04),
      L1 = l1 * grow,
      L2 = l2 * grow,
      r = clamp(far, Math.abs(L1 - L2) + 0.02, cap * (L1 + L2)),
      x = (L1 * L1 + r * r - L2 * L2) / (2 * r),
      y = Math.sqrt(Math.max(0, L1 * L1 - x * x)),
      pole = elbow(s, u, x, y, C0(A, u, r), f, t, keep, A),
      B = add(A, add(mul(u, x), mul(pole, y))),
      C = add(A, mul(u, r)),
      d1 = norm(sub(B, A)),
      d2 = norm(sub(C, B)),
      n = beside(cross(d1, d2), d1),
      long = v => [0, 1, 2].flatMap(i => [0, 1, 2].map(j => (i === j ? 1 : 0) + (grow - 1) * v[i] * v[j])),
      up = mm(mm(frame(d1, n), T3(frame(v1, h1))), long(v1)),
      R2 = mm(frame(d2, beside(n, d2)), T3(frame(v2, h2))),
      // half of what the hand is turned about the forearm is in the forearm
      T0 = mv(R2, t0),
      side = cross(d2, T0),
      to = sub(t, mul(d2, dot(t, d2))),
      sure = sm(0.15, 0.5, len(to)),
      now = Math.atan2(dot(to, side), dot(to, T0));
    let q = keep["w" + s];
    q = q === undefined ? now : q + turned(now - q) * (0.12 + 0.88 * sure);
    if (Math.abs(q) > 3.9) q = turned(q);
    keep["w" + s] = q;
    const by = clamp(q, -2.6, 2.6) * (w ? 0.5 : 0.85),
      R3 = mm(B3B.rot(mul(d2, by)), R2),
      low = mm(R3, long(v2));
    return [
      { m: up, o: sub(A, mv(up, S)) },
      { m: low, o: sub(B, mv(low, E)) },
      w ? { m: hand, o: sub(C, mv(hand, W)) } : null,
      w,
    ];
  };
  const on = (me, q) => {
    const o = known(me.name);
    if (!o || !me.pose || o.kin.length !== me.pose.L.length) return false;
    const { R, I, kin } = o,
      old = me.pose.L,
      k = q.k,
      c = Math.cos(q.yaw),
      n = Math.sin(q.yaw),
      // from the isles into the measure of the model
      own = v => [c * v[0] - n * v[2], v[1], n * v[0] + c * v[2]],
      out = v => [c * v[0] + n * v[2], v[1], -n * v[0] + c * v[2]],
      [r, u, b] = q.basis.map(own),
      skull = cols(mul(r, -1), u, mul(b, -1)),
      body = o.body,
      neck = at(body, o.neck),
      // the joint of the head is where that head has it, whose eyes are mine
      joint = sub(q.eye, mul(out(mv(skull, sub(o.eye, o.neck))), k)),
      foot = sub(joint, mul(out(neck), k));
    // (one who looks down draws his neck back, and doesn't float up)
    foot[1] = Math.min(foot[1], q.floor);
    me.M = new Float32Array([c * k, 0, -n * k, 0, 0, k, 0, 0, n * k, 0, c * k, 0, ...foot, 1]);
    const L = old.slice(),
      // what hangs on something goes along with it as it did
      along = (P, Q) => {
        const inv = T3(P.m);
        return j => {
          const m = mm(inv, old[j].m),
            p = mv(inv, sub(old[j].o, P.o));
          L[j] = Object.assign({}, old[j], { m: mm(Q.m, m), o: add(mv(Q.m, p), Q.o) });
        };
      },
      put = (kind, i, Q) => {
        const f = along(old[i], Q);
        kin.forEach((v, j) => v === kind && j !== i && f(j));
        L[i] = Object.assign({}, old[i], Q);
      };
    const rides = along(old[0], body);
    // (own: whoever plays an instrument has his arms from that)
    kin.forEach((v, j) => (v === "" || v === "leg" || (q.own && /^(arm|low)/.test(v))) && j && rides(j));
    L[0] = Object.assign({}, old[0], body);
    if (I.head > 0) put("head", I.head, { m: skull, o: sub(neck, mv(skull, o.neck)) });
    const pose = (me.pose = Object.assign({}, me.pose, { L, hands: {}, digits: {} }));
    // hips and feet: those of whoever has trackers, and else his own, which stay on the floor when one ducks
    if (q.steps) TRACKERS.stand(me, q.steps);
    else if (q.legs && foot[1] < q.floor - 0.05 * k && I.bends) {
      const feet = {};
      for (const l of I.legs) {
        const j = l.f < 0 ? l.s : l.f,
          p = b3.at(me.M, at(L[j], l.ankle)),
          f = out(mv(L[j].m, [0, 0, 1]));
        feet[l.side] = { p: [p[0], Math.max(p[1], q.floor + l.ankle[1] * k), p[2]], f: norm([f[0], 0, f[2]]) };
      }
      TRACKERS.stand(me, { feet });
    }
    const P = me.pose.L,
      into = p => own(mul(sub(p, foot), 1 / k));
    let keep = WAS.get(q.keep || me);
    if (!keep) WAS.set(q.keep || me, (keep = {}));
    for (const s of [1, -1]) {
      const a = I.arms[s];
      if (!a || q.own) continue;
      const h = q.hands && q.hands[s],
        A = at(P[0], a.S);
      if (a.e < 0) {
        // (a flipper, a fin: it points there, as far as it goes)
        if (!h) continue;
        const v = norm(sub(into(h.p), A)),
          e = Math.asin(clamp(v[1], -1, 1)) * 57.2958,
          low = e > -9 && e < 84 ? Math.sin(-9 / 57.2958) : v[1],
          l = Math.hypot(v[0], v[2]) || 1e-6,
          w = Math.sqrt(1 - low * low),
          m = B3B.onto(norm(sub(a.H, a.S)), [(v[0] / l) * w, low, (v[2] / l) * w]);
        const f = along(old[a.i], { m, o: sub(A, mv(m, a.S)) });
        kin.forEach((v, j) => v === "arm" + s && j !== a.i && f(j));
        P[a.i] = Object.assign({}, old[a.i], { m, o: sub(A, mv(m, a.S)) });
        continue;
      }
      // (without a controller an arm hangs, and its elbow is a little bent)
      const rest = { p: add(A, [s * 0.5, -len(sub(a.H, a.S)) * 0.93, 0.6]), f: [s * 0.1, -1, 0.12], t: [-s * 0.25, 0, 1], fist: 0 }, // prettier-ignore
        g = h ? { p: into(h.p), f: own(h.f), t: own(h.t), fist: h.fist || 0, curl: h.curl } : rest,
        [Q1, Q2, Q3, w] = arm(o, s, A, g, keep);
      const f1 = along(old[a.i], Q1),
        f2 = along(old[a.e], Q2);
      kin.forEach((v, j) => {
        if (v === "arm" + s && j !== a.i) f1(j);
        else if (v === "low" + s && j !== a.e) f2(j);
      });
      P[a.i] = Object.assign({}, old[a.i], Q1);
      P[a.e] = Object.assign({}, old[a.e], Q2);
      if (!Q3) continue;
      pose.hands[s] = Q3;
      if (h) keep["off" + s] = mul(out(sub(at(Q3, a.H), g.p)), k);
      me.pose.hands = pose.hands;
      // each finger by itself, those that there are (b3Digits)
      {
        const C = g.curl || [0.75, 1, 1, 1, 1].map(v => v * g.fist),
          D = {};
        for (const d of o.digits)
          if (d.side === s) {
            // (a hand in one piece goes by its middle; one with fewer fingers by the ones it has)
            const c = clamp(C[d.k], 0, 1),
              // (a thumb that is held up while the rest is shut is meant to be seen, and most of them are short)
              up = d.k ? 0 : (1 - c) * Math.min(C[2], C[3], C[4]),
              m = d.k ? B3B.rot([(d.k - 2.4) * -0.11 * (1 - c), 0, -s * (0.1 + 1.5 * c)]) : B3B.rot([0.25 * c, -s * (1.15 * c - 0.15 * up), 0]).map(v => v * (1 + 0.45 * up)); // prettier-ignore
            D[d.k] = { m: mm(Q3.m, m), o: sub(at(Q3, d.at), mv(mm(Q3.m, m), d.at)) };
          }
        me.pose.digits = Object.assign({}, me.pose.digits, { [s]: D });
      }
      // what it holds and its fingers go with the hand; and they close about whatever is held
      kin.forEach((v, j) => {
        if (v !== "low" + s || j === a.e) return;
        let i = j;
        while (R[i][1] !== a.e) i = R[i][1];
        const fingers = R[i][5] === "fingers";
        if (!fingers && R[i][3] > w.at[1] + 0.2) return;
        const J = R[i].slice(2, 5),
          curl = fingers ? B3B.rot([0, 0, -s * (0.12 + 1.15 * g.fist)]) : [1, 0, 0, 0, 1, 0, 0, 0, 1],
          m = mm(Q3.m, curl);
        P[j] = Object.assign({}, old[j], { m, o: sub(at(Q3, J), mv(m, J)) });
      });
    }
    return true;
  };
  // The body faces where the head does and the hands are: both hands to one side turn it, a glance hardly does, and it never stays behind by more than a neck can
  const faces = (o, basis, neck, hands, dt, unit) => {
    const flat = v => {
        const l = Math.hypot(v[0], v[2]);
        return l > 1e-3 ? [v[0] / l, 0, v[2] / l] : [0, 0, 0];
      },
      b = basis[2],
      // (looking straight up or down, the top of one's head says where one faces)
      ahead = flat(Math.abs(b[1]) < 0.85 ? mul(b, -1) : mul(basis[1], b[1] > 0 ? 1 : -1));
    let v = ahead;
    for (const s of [1, -1]) {
      const h = hands[s];
      if (!h) continue;
      const d = sub(h.p, neck),
        l = Math.hypot(d[0], d[2]) / unit;
      // (a hand behind one's back says nothing)
      if (dot(flat(d), ahead) > -0.2) v = add(v, mul(flat(d), 0.55 * sm(0.15, 0.45, l)));
    }
    const look = Math.atan2(ahead[0], ahead[2]),
      to = look + clamp(turned(Math.atan2(v[0], v[2]) - look), -0.7, 0.7);
    if (o.yaw === undefined) o.yaw = to;
    o.yaw += turned(to - o.yaw) * (1 - Math.exp(-dt * 7));
    o.yaw = look + clamp(turned(o.yaw - look), -1.15, 1.15);
    return o.yaw;
  };
  MODELS.forgets(n => KNOWN.delete(n));
  return {
    on,
    faces,
    eye,
    off: (who, s) => (WAS.get(who) || {})["off" + s] || [0, 0, 0],
    wrist: (name, s) => (known(name) || { wrists: [] }).wrists.find(w => w.side === s) || null,
  };
})();
