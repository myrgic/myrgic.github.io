// Sitting, kneeling, lying about, for anybody with two legs and wherever they like, with a headset or without: what GoGo Loco is to VRChat's avatars, thought up anew for ours (its own pages say what it does and give no leave to take anything from it; nothing is taken). A pose is said as one would say it, hips on the floor, knees up, hands on the knees, and worked out from each body's own legs and arms, so that it suits long ones and short ones.
//   LOCO.take(id)      into a pose, or out of it again if it was that one; "" gets up
//   LOCO.half          how far down one is, 0 standing to 1 all the way: anywhere between is a place to stay, for whoever sits on a high chair or half sits. With a headset it can go by the height of one's own head (S.locoHead)
//   LOCO.lock          one stays where one is, whatever the stick does. In a headset that is so from the start
//   LOCO.solve(name, id, half)  a pose for a body: {eye, look, lean: [from, to], feet: {1, -1: {p, f, knee}}, hands: {1, -1: {p, f, t}}} in the measure of its model, the ground at 0 and the feet about the middle
// isles.js calls start, tick, and asks holds(); osc.js takes `bundle` for whoever has no headset, headset.js `steps` and `drop` for whoever has. A line in POSES is a pose. Author: rivet.
"use strict";
const LOCO = (() => {
  const { add, sub, mul, dot, norm, len, cross } = b3,
    RAD = Math.PI / 180,
    clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
    mix = (a, b, k) => a + (b - a) * k,
    mix3 = (a, b, k) => a.map((v, i) => mix(v, b[i], k)),
    // how high a thing points, and how far out to its side
    way = (up, out, side) => [side * Math.sin(out * RAD) * Math.cos(up * RAD), Math.sin(up * RAD), Math.cos(out * RAD) * Math.cos(up * RAD)], // prettier-ignore
    // about the axis across: back is more than 0
    tip = (v, a) => {
      const c = Math.cos(-a * RAD),
        s = Math.sin(-a * RAD);
      return [v[0], v[1] * c - v[2] * s, v[1] * s + v[2] * c];
    };
  // name; hip: how high (floor: on it, seat: as high as his shins, or in lengths of his leg); lean: his back, degrees, back is more than 0; look: his head, up is more than 0; each leg [how high the thigh points, how far out, what the shin does: "down" to a foot flat on the ground, or [how high it points, how far out], and how far out the toes]; hands: where
  const POSES = {
    chair: { name: "Chair", hip: "seat", lean: 3, legs: [[2, 7, "down", 6]], hands: ["knee", "knee"] },
    sit: { name: "Sit", hip: "floor", lean: 16, legs: [[50, 9, "down", 8]], hands: ["over", "over"] },
    cross: { name: "Cross-legged", hip: "floor", lean: 4, legs: [[10, 62, [-7, -84], 0], [10, 54, [-8, -76], 0]], hands: ["knee", "knee"] }, // prettier-ignore
    lounge: { name: "Lounge", hip: "floor", lean: 34, legs: [[4, 6, [-5, 6], 10], [48, 8, "down", 6]], hands: ["behind", "behind"] }, // prettier-ignore
    kneel: { name: "Kneel", hip: "heels", lean: 2, legs: [[-9, 9, "under", 0]], hands: ["thigh", "thigh"] },
    crouch: { name: "Crouch", hip: 0.42, lean: -24, legs: [[14, 16, "down", 14]], hands: ["over", "over"] },
    back: { name: "On your back", hip: "back", lean: 88, look: 62, legs: [[1, 6, [-1, 6], 12], [52, 5, "down", 5]], hands: ["belly", "head"] }, // prettier-ignore
    front: { name: "On your front", hip: "front", lean: -58, look: 6, legs: [[-178, 7, [-178, 7], 0], [-178, 7, [112, 4], 0]], hands: ["chin", "chin"] }, // prettier-ignore
  };
  // what there is to know of a body once
  const KNOWN = new Map(),
    known = name => {
      const M = monModel(name),
        was = KNOWN.get(name);
      // (somebody who was drawn anew has other legs)
      if (was && was.M === M) return was.o;
      const I = M && b3Limbs(name);
      let o = null;
      if (M && I.legs.length === 2 && I.bends && I.head >= 0) {
        const R = M.D.rig,
          p = M.parts[0].p,
          neck = R[I.head].slice(2, 5),
          hip = mul(add(I.legs[0].P, I.legs[1].P), 0.5),
          l = I.legs[0],
          T = len(sub(l.K, l.P)),
          S = len(sub(l.ankle, l.K));
        // (how thick he is behind, before and below his hips: at the height of those, and not where a rucksack is)
        let low = hip[1],
          back = 0,
          front = 0;
        for (let v = 0; v < p.length; v += 3) {
          if (Math.abs(p[v]) > Math.abs(l.P[0]) * 1.6) continue;
          low = Math.min(low, p[v + 1]);
          if (Math.abs(p[v + 1] - hip[1]) < T * 0.35) ((back = Math.max(back, hip[2] - p[v + 2])), (front = Math.max(front, p[v + 2] - hip[2]))); // prettier-ignore
        }
        // (and his leg, at the middle of the thigh)
        const q = M.parts[l.i].p,
          mid = (l.P[1] + l.K[1]) / 2;
        let thick = 0;
        for (let v = 0; v < q.length; v += 3) if (Math.abs(q[v + 1] - mid) < T * 0.2) thick = Math.max(thick, l.P[2] - q[v + 2], q[v + 2] - l.P[2]); // prettier-ignore
        const e = WEAR.eye(name) || [0, neck[1] + 4, 2];
        o = { I, neck, hip, T, S, a: l.ankle[1], eye: e, seat: clamp(Math.max(hip[1] - low, thick * 0.8), T * 0.12, T * 0.6), back: clamp(back, T * 0.1, T), front: clamp(front, T * 0.1, T), thick: clamp(thick, T * 0.1, T * 0.5) }; // prettier-ignore
      }
      KNOWN.set(name, { M, o });
      return o;
    };
  // a pose all the way down: {hip, lean, look, feet: {side: {p, f, knee}}}
  const whole = (o, P) => {
    const { T, S, a } = o,
      legs = [1, -1].map((s, i) => ({ s, q: P.legs[i] || P.legs[0] })),
      heel = 0.3 * S;
    let y =
      P.hip === "floor" ? o.seat
      : P.hip === "seat" ? a + S - T * Math.sin(P.legs[0][0] * RAD)
      : P.hip === "back" ? o.back
      : P.hip === "front" ? o.front
      : P.hip === "heels" ? o.thick * 0.5 + a * 0.55 + o.seat * 0.75
      : (T + S + a) * P.hip; // prettier-ignore
    const hip = [0, y, 0],
      feet = {};
    for (const { s, q } of legs) {
      const [up, out, shin, toe] = q,
        L = o.I.legs.find(l => l.side === s),
        J = add(hip, [L.P[0] - o.hip[0], 0, 0]);
      let d = way(up, out, s),
        K = add(J, mul(d, T)),
        p,
        f = way(0, toe, s);
      if (shin === "down") {
        // (from the knee to a foot that stands flat, a little nearer than the knee or right under it)
        const h = clamp((K[1] - a) / S, 0.05, 1),
          w = Math.sqrt(1 - h * h) * S * (P.hip === "floor" ? 1 : P.hip === "back" ? 0.5 : -0.35);
        p = [K[0], a, K[2] + (h > 0.98 ? 0 : w)];
        if (P.hip === "floor" || P.hip === "back") p[2] = Math.min(p[2], J[2] + (T + S) * 0.8);
      } else if (shin === "under") {
        // (kneeling: the knee on the ground, the shin along it, back to under the hips, the sole up)
        K = add(J, [s * T * Math.sin(out * RAD), 0, 0]);
        K[1] = o.thick * 0.55;
        const v = K[1] - J[1];
        K[2] = J[2] + Math.sqrt(Math.max(0, T * T - v * v - (K[0] - J[0]) ** 2));
        p = [J[0] * 0.8, Math.min(a, K[1]), K[2] - S * 0.985];
        f = norm([0, -0.45, -1]);
      } else {
        const e = way(shin[0], shin[1], s);
        p = add(K, mul(e, S));
        p[1] = Math.max(p[1], P.hip === "front" ? o.thick * 0.4 : a * 0.8);
        // (a leg that lies: on its heel, the toes up; one that lies on its front: the toes behind it)
        if (P.hip === "front") f = Math.abs(shin[0]) > 150 ? norm([0, -0.25, -1]) : norm([0, 0.9, 0.45]);
        else if (Math.abs(out) < 20) f = norm([s * Math.sin(toe * RAD), 1.5, 0.55]);
        // (crossed: on their outer edges, each to the other side)
        else f = norm([s * -0.8, 0.05, 0.6]);
      }
      feet[s] = { p, f, knee: norm(sub(K, mul(add(J, p), 0.5))) };
      if (len(sub(K, mul(add(J, p), 0.5))) < T * 0.12) feet[s].knee = P.hip === "front" ? [0, -1, 0] : [0, 1, 0.2];
    }
    // (feet that stand are what everything is about: the hips go down behind them)
    const flat = legs.every(l => l.q[2] === "down"),
      z = flat ? (feet[1].p[2] + feet[-1].p[2]) / 2 - o.I.legs[0].ankle[2] : 0,
      go = v => [v[0], v[1], v[2] - z];
    for (const s of [1, -1]) feet[s].p = go(feet[s].p);
    // (up on his elbows, as high as his upper arms are long)
    let lean = P.lean;
    if (P.hip === "front") {
      const a1 = o.I.arms[1];
      if (a1 && a1.E) lean = -90 + Math.asin(clamp((len(sub(a1.E, a1.S)) * 1.02 - hip[1]) / Math.max(1, a1.S[1] - o.hip[1]), 0.05, 0.75)) / RAD; // prettier-ignore
    }
    return { hip: go(hip), lean, look: P.look || 0, feet };
  };
  const upright = o => ({ hip: o.hip, lean: 0, look: 0, feet: Object.fromEntries(o.I.legs.map(l => [l.side, { p: l.ankle, f: [0, 0, 1], knee: [0, 0, 1] }])) }); // prettier-ignore
  // (asked several times for one picture, and for somebody who sits still the same again in the next: the last few are kept)
  const FLAT = [0, 0],
    KEPT = new Map(),
    solve = (name, id, half = 1, lie = FLAT, full = 0) => {
      const o = known(name),
        k = [name, id, half, ...lie, full].join("|");
      let q = KEPT.get(k);
      if (q && q.of === o) return q.q;
      if (KEPT.size > 11) KEPT.clear();
      KEPT.set(k, (q = { of: o, q: work(name, id, half, lie, full) }));
      return q.q;
    };
  // lie: how the ground lies there, how much higher it is a unit to his left and a unit ahead
  // full: which hand has something in it, 1 the left, -1 the right, 0 neither
  const work = (name, id, half, lie = FLAT, full = 0) => {
    const o = known(name),
      P = POSES[id];
    if (!o || !P) return null;
    const A = upright(o),
      B = whole(o, P),
      k = clamp(half),
      // (one goes down with one's back bent a little, and back over one's heels)
      // (legs go with the ground, and somebody who lies goes with it from head to foot; the back of somebody who sits stays upright)
      rise = v => k * (lie[0] * v[0] + lie[1] * v[2]),
      on = v => [v[0], v[1] + rise(v), v[2]],
      lies = /back|front/.test(P.hip) ? Math.atan(k * lie[1]) / RAD : 0,
      lean = mix(A.lean, B.lean, k * k * (3 - 2 * k)) - (B.lean > -10 && B.lean < 40 ? 22 * Math.sin(k * Math.PI) : 0) + lies, // prettier-ignore
      hip = on(mix3(A.hip, B.hip, k)),
      feet = {},
      knees = {};
    for (const l of o.I.legs) {
      const s = l.side,
        a = A.feet[s],
        b = B.feet[s],
        p = mix3(a.p, b.p, k);
      p[1] = Math.max(p[1], Math.min(a.p[1], b.p[1]));
      p[1] += rise(p);
      feet[s] = { p, f: norm(on(mix3(a.f, b.f, k))), knee: norm(mix3(a.knee, b.knee, k)) };
      // where the knee is then
      const J = add(hip, [l.P[0] - o.hip[0], 0, 0]),
        d = sub(p, J),
        far = Math.min(len(d), (o.T + o.S) * 0.995),
        u = mul(d, 1 / (len(d) || 1)),
        x = (o.T * o.T + far * far - o.S * o.S) / (2 * far),
        n = sub(feet[s].knee, mul(u, dot(feet[s].knee, u)));
      knees[s] = add(J, add(mul(u, x), mul(norm(len(n) > 1e-3 ? n : [0, 0, 1]), Math.sqrt(Math.max(0, o.T * o.T - x * x))))); // prettier-ignore
    }
    // (short arms: one bends to one's knees, as far as it takes, and doesn't get longer)
    const at = i => finish(o, P, B, name, k, lean - i * 4 * k, hip, feet, knees, rise, lies, full);
    let bent = at(0);
    if (/knee|over|thigh/.test(P.hands[0]) && bent.short > 1.01) {
      let i = 1;
      for (; i <= 9; i++) if ((bent = at(i)).short <= 1.01) break;
      // (and if they don't get there even so he sits up, rather than hunch over for nothing)
      if (i > 9) bent = at(2);
    }
    return bent;
  };
  const finish = (o, P, B, name, k, lean, hip, feet, knees, rise, lies, full) => {
    let short = 0; // (how much further it is than an arm goes)
    const turn = v => tip(v, lean),
      neck = sub(hip, turn(sub(o.hip, o.neck))),
      look = mix(0, B.look, k) + lies,
      eye = add(neck, tip(sub(o.eye, o.neck), look)),
      hands = {};
    for (const s of [1, -1]) {
      const a = o.I.arms[s],
        // (what is in it is held up before him, and not laid on a knee; whoever lies keeps it as it is)
        w = s === full && !/back|front/.test(P.hip) ? "up" : P.hands[s > 0 ? 0 : 1];
      if (!a || a.e < 0 || k < 0.35) continue;
      const S = add(hip, turn(sub(a.S, o.hip))),
        reach = len(sub(a.E, a.S)) + len(sub(a.H, a.E)),
        J = add(hip, [o.I.legs.find(l => l.side === s).P[0] - o.hip[0], 0, 0]),
        th = norm(sub(knees[s], J)),
        shin = norm(sub(feet[s].p, knees[s])),
        over = norm(sub([0, 1, 0], mul(th, th[1]))),
        t = [-s, 0, 0];
      let q;
      // (the forearm lies over the knee, the hand hangs before it)
      if (w === "up") q = { p: add(S, [s * reach * 0.06, -reach * 0.5, reach * 0.54]), f: norm([-s * 0.2, 0, 1]), t: [0, 1, 0] };
      else if (w === "over") q = { p: add(add(knees[s], [-s * o.T * 0.1, 0, 0]), add(mul(th, o.T * 0.2), mul(shin, o.T * 0.16))), f: norm(add(mul(shin, 1), [-s * 0.3, 0, 0.35])), t: norm([-s, 0.2, 0.2]) }; // prettier-ignore
      else if (w === "knee") q = { p: add(add(knees[s], mul(th, o.T * 0.1)), mul(norm(add(over, mul(shin, -0.4))), o.thick * 0.95)), f: norm(add(mul(th, 0.8), mul(shin, 0.75))), t }; // prettier-ignore
      else if (w === "thigh") q = { p: add(mix3(J, knees[s], 0.66), mul(over, o.thick * 0.95)), f: norm(add(th, [-s * 0.35, 0, 0])), t: [-s, 0, -0.35] }; // prettier-ignore
      else if (w === "behind") {
        q = { p: [S[0] + s * reach * 0.16, o.a * 0.5, Math.min(S[2] - reach * 0.22, hip[2] - o.T * 0.55)], f: norm([s * 0.75, -0.1, -0.7]), t: [-s * 0.6, 0, -0.75] }; // prettier-ignore
        q.p[1] += rise(q.p);
      }
      else if (w === "belly") q = { p: add(mix3(hip, neck, 0.42), [s * 0.12 * o.T, o.front * 1.05, 0]), f: norm([-s, -0.1, 0.35]), t: [0, 0, -1] }; // prettier-ignore
      else if (w === "head") q = { p: add(eye, [s * reach * 0.2, -o.back * 0.55, -reach * 0.1]), f: norm([-s, 0.1, -0.3]), t: [0, 0, 1] }; // prettier-ignore
      else q = { p: add(eye, [s * reach * 0.13, -reach * 0.24, reach * 0.05]), f: norm([-s * 0.25, 1, 0.1]), t: norm([s * 0.3, 0.1, -1]) }; // prettier-ignore
      // As far as the arm goes with its elbow as bent as it has to be (B3FOLD, src/b3dbody.js: the rule for raised arms, which holds here as everywhere), and no further, or it would be drawn longer than it is. What lies on a leg slides up along it until the arm gets there; everything else comes nearer
      const cap = v => {
          const d = sub(v, S),
            el = Math.asin(clamp(d[1] / (len(d) || 1), -1, 1)) / RAD,
            step = (a, b) => {
              const t = clamp((el - a) / (b - a));
              return t * t * (3 - 2 * t);
            };
          return (len(sub(a.E, a.S)) + len(sub(wrist, a.E))) * Math.min(0.93, 1 - (1 - B3FOLD.most - (B3FOLD.top - B3FOLD.most) * step(B3FOLD.till, 90)) * step(B3FOLD.from, B3FOLD.full)) * 0.97; // prettier-ignore
        },
        // (the palm is what is said here, and the wrist is what the arm gets to)
        wrist = (WEAR.wrist(name, s) || {}).at || a.H,
        palm = len(sub(a.H, wrist)),
        at = v => sub(v, mul(q.f, palm)),
        near = /knee|over|thigh/.test(w)
          ? add(add(J, mul(th, o.T * 0.3)), mul(over, o.thick * 1.05))
          : mix3(q.p, S, 0.5),
        far1 = q.p;
      for (let i = 0; i <= 20 && len(sub(at(q.p), S)) > cap(at(q.p)); i++) q.p = mix3(far1, near, i / 20);
      // (and what is out of reach even so is not reached: the hand hangs before it)
      {
        const d = sub(at(q.p), S),
          far = len(d) / cap(at(q.p));
        short = Math.max(short, far);
        if (far > 1) q.p = add(q.p, mul(d, 1 / far - 1));
      }
      hands[s] = q;
    }
    const from = norm(sub(o.hip, o.neck));
    return { eye, look, lean: [from, norm(turn(from))], feet, hands, short, bones: { hip, neck, knees } };
  };
  // a pose as a sign, 24 by 24, for the wheel: from the side, or from in front where its legs go out to the sides. Always the same slim body, so that it is the pose one sees
  const figure = id => {
    const q = work("rince", id, 1) || work(A.st.me.name, id, 1);
    // (worked out for this alone: what solve gives is kept, and the sign pulls it about)
    if (!q) return null;
    // (on one's heels: the shins drawn out a little from under the thighs, or it is a post)
    if (id === "kneel") for (const s of [1, -1]) ((q.bones.knees[s] = add(q.bones.knees[s], [0, 0, 3])), (q.feet[s].p = add(q.feet[s].p, [0, -2, -3]))); // prettier-ignore
    const { hip, neck, knees } = q.bones,
      front = id === "cross",
      at = v => (front ? [v[0], -v[1]] : [v[2], -v[1]]),
      d = norm(sub(neck, hip)),
      up = Math.max(8, len(sub(neck, hip))),
      head = add(neck, mul(norm(add(d, [0, id === "front" ? 0.9 : 0.35, 0])), up * 0.4)),
      S = add(neck, mul(d, -up * 0.12)),
      lines = [[at(neck), at(hip)]];
    for (const s of [1, -1]) lines.push([at(hip), at(knees[s]), at(q.feet[s].p)]);
    if (/lounge|front|cross/.test(id)) for (const s of front ? [1, -1] : [1]) if (q.hands[s]) lines.push([at(S), ...(id === "front" ? [at([0, 1, S[2]])] : []), at(q.hands[s].p)]); // prettier-ignore
    const r = up * 0.27,
      h = at(head),
      P = [...lines.flat(), [h[0] - r, h[1] - r], [h[0] + r, h[1] + r]],
      lo = [0, 1].map(i => Math.min(...P.map(v => v[i]))),
      hi = [0, 1].map(i => Math.max(...P.map(v => v[i]))),
      // (whoever lies is as large as whoever sits, and so a little wider than the rest)
      k = Math.min(26 / (hi[0] - lo[0]), 20 / (hi[1] - lo[1]), 24 / up), // prettier-ignore
      to = v => v.map((x, i) => 12 + (x - (lo[i] + hi[i]) / 2) * k);
    return { lines: lines.map(l => l.map(to)), head: [...to(h), r * k] };
  };
  // ---- whoever plays, in one of them
  let H = null,
    A = null,
    T = 0,
    on = "", // which
    to = 1, // how far down it is to be
    half = 0, // and is
    lock = false,
    turn = 0, // which way the pose faces, as it was when it began
    fall = 0, // how much lower one sees than one's own head is, in units of the isles
    site = "",
    spot = [0, 0], // where I was a moment ago
    lie = FLAT, // how the ground lies under it
    going = "", // the one that comes after this, once one is up
    off = false; // on the way up
  const me = () => A.st.me,
    may = () => !!known(me().name) && H.may();
  const take = id => {
    if (!POSES[id]) id = "";
    if (id === on && !off) id = "";
    if (!id) return void ((off = true), (going = ""));
    if (!may()) return H.say("Get both feet on the ground first, and your hands free.");
    if (on && !off) {
      // (from one to another by way of half up, and not through the ground)
      going = id;
      return;
    }
    const m = me();
    on = id;
    H.S.locoLast = id;
    off = false;
    half = half || 0.001;
    to = 1;
    m.act = "";
    turn = HEADSET.on ? HEADSET.yaw : m.yaw;
    // (with a headset one's thumb is on the stick all the time: there it holds from the start)
    lock = HEADSET.on;
    ground(0);
  };
  // (a stick that has been about never quite rests: it takes a real push to get somebody up)
  const idle = () => {
    const s = Math.hypot(A.stick.x, A.stick.y);
    return s > 0 && s < 0.6;
  };
  const done = () => {
    on = going = "";
    half = fall = 0;
    off = lock = false;
    OSC.forget(me());
  };
  const hand = () => (HEADSET.on ? 0 : HELD.holds("right") ? -1 : HELD.holds("left") ? 1 : 0);
  const ground = dt => {
    const m = me(),
      c = Math.cos(turn),
      n = Math.sin(turn),
      r = (m.size || 16) * 0.35,
      h = (u, v) => A.high(m.x + (c * u + n * v) * r, m.z + (c * v - n * u) * r, m.y),
      h0 = h(0, 0),
      // (on deck and indoors it is a floor, and at an edge or beside a step it is flat as far as he is concerned)
      along = (a, b) => (Math.abs(a + b - 2 * h0) > r * 0.5 ? 0 : clamp((a - b) / (2 * r), -0.6, 0.6)),
      g = m.deck || !H.ground() ? FLAT : [along(h(1, 0), h(-1, 0)), along(h(0, 1), h(0, -1))],
      w = dt ? 1 - Math.exp(-dt * 8) : 1;
    lie = lie.map((v, i) => Math.round((v + (g[i] - v) * w) * 1000) / 1000);
  };
  const tick = (dt, moved) => {
    T += dt;
    // (through a door and into another place: one comes in on one's feet)
    const at = AWAY.on ? AWAY.id : "";
    const m = me();
    // (and so does whoever is set down elsewhere: taken home, over to a friend's, brought by Captain Bill)
    if (on && (at !== site || Math.hypot(m.x - spot[0], m.z - spot[1]) > 12)) done();
    site = at;
    spot = [m.x, m.z];
    if (!on) return;
    if (!H.may(true) || SWIM.on || !known(me().name)) return done();
    // (with the camera up the stick moves that)
    if (moved && !lock && !off && !PHOTO.on && !idle()) take("");
    ground(dt);
    // (to wave, dance, sow or nap one gets up first, and then does it)
    if (!off && me().act && !me().stop) take("");
    if (going) {
      half += (0.45 - half) * (1 - Math.exp(-dt * 9));
      if (Math.abs(half - 0.45) < 0.06) ((on = going), (going = ""));
    } else {
      const want = off ? 0 : HEADSET.on && H.S.locoHead ? byHead() : to;
      half += clamp(want - half, -dt * 1.7, dt * 1.7) * (1 - Math.exp(-dt * 14)) + (want - half) * (1 - Math.exp(-dt * 3)) * 0.5; // prettier-ignore
      if (off && half < 0.03) return done();
    }
    if (HEADSET.on) {
      // (one sees from where the head of the pose is: what lies between that and one's own head is taken off, slowly, and by one's own head not at all if that is what says how far down one is)
      const q = solve(me().name, on, half, lie),
        w = H.S.locoHead ? 0 : HEADSET.head() - q.eye[1] * me().k * HEADSET.size;
      fall += (w - fall) * (1 - Math.exp(-dt * 5));
    } else me().yaw = me().want = turn;
  };
  // how far down one's own head is, between where it is standing and where the pose has it
  const byHead = () => {
    const h = HEADSET.head() / (me().k * HEADSET.size),
      a = known(me().name).eye[1],
      b = solve(me().name, on, 1, lie).eye[1];
    return clamp((a - h) / Math.max(0.5, a - b));
  };
  // for whoever has no headset: the bundle that osc.js draws and friends are told (place in headset.js), in heights of the body
  const bundle = q0 => {
    const m = me(),
      q = solve(m.name, on, half, lie, hand()),
      k = m.k / (m.size || 16),
      at = v => v.map(x => x * k),
      a = q.look * RAD,
      // (one looks about a little with the camera)
      w = clamp(A.turn(A.st.yaw + Math.PI - m.yaw), -0.7, 0.7) * (Math.abs(q.look) < 30 ? 0.7 : 0),
      tilt = Math.cos(a) * Math.sin(w),
      ahead = [tilt, Math.sin(a), Math.cos(a) * Math.cos(w)],
      up = norm(sub([0, 1, 0], mul(ahead, ahead[1]))),
      breath = Math.sin(T * 1.5) * 0.0016,
      out = Array(12).fill(0),
      f7 = [0, 1, ...ahead.map(v => -v), ...(Math.abs(q.look) > 80 ? [0, 0, -1] : up)];
    out[0] = w;
    out[1] = -a;
    for (const [s, i] of [
      [1, 2],
      [-1, 3],
    ]) {
      // prettier-ignore
      const h = q.hands[s];
      if (h) ((out[i] = at(h.p)), f7.push(...h.f, ...h.t, 0));
      else f7.push(0, 0, 0, 0, 0, 0, 0);
    }
    out[7] = f7;
    out[8] = add(at(q.eye), [0, breath, 0]);
    out[4] = [...q.lean[0], ...q.lean[1]];
    for (const [s, i] of [[1, 5], [-1, 6]]) out[i] = [...at(q.feet[s].p), ...q.feet[s].f]; // prettier-ignore
    out[11] = [...q.feet[1].knee, ...q.feet[-1].knee];
    out[9] = (q0 && q0[9]) || [0.2, 0.2, 0.22, 0.26, 0.3, 0.2, 0.2, 0.22, 0.26, 0.3];
    out[10] = (q0 && q0[10]) || [0, 0, 0];
    return out;
  };
  // with a headset: hips and feet as if there were trackers on them. The feet stay where they were put, and the back goes from the hips to wherever one's own head is
  const steps = (eye, out, foot) => {
    const m = me(),
      q = solve(m.name, on, half, lie, hand()),
      k = m.k * HEADSET.size,
      c = Math.cos(turn),
      n = Math.sin(turn),
      way1 = v => [c * v[0] + n * v[2], v[1], -n * v[0] + c * v[2]],
      // (the pose lies so that its head is under mine)
      base = [eye[0], foot, eye[2]],
      e = way1(mul(q.eye, k)),
      at = v => add(base, sub(way1(mul(v, k)), [e[0], 0, e[2]]));
    return {
      lean: q.lean.map(way1),
      feet: { 1: { p: at(q.feet[1].p), f: way1(q.feet[1].f), knee: way1(q.feet[1].knee) }, "-1": { p: at(q.feet[-1].p), f: way1(q.feet[-1].f), knee: way1(q.feet[-1].knee) } }, // prettier-ignore
    };
  };
  MODELS.forgets(n => KNOWN.delete(n));
  return {
    POSES,
    solve,
    known,
    figure,
    start: h => {
      H = h;
      A = h.api;
    },
    take,
    tick,
    bundle,
    steps,
    may: () => may(),
    // is one to be walked about? Not while the pose holds
    get holds() {
      // (and nobody is off before they are on their feet: they slid away on their seat)
      return !!on && (off ? half > 0.3 : lock || idle());
    },
    get on() {
      return on;
    },
    get up() {
      return off;
    },
    get half() {
      return to;
    },
    set half(v) {
      to = clamp(v);
      off = false;
      H.byHand();
    },
    get lock() {
      return lock;
    },
    set lock(v) {
      lock = !!v;
    },
    turned: by => (turn += by),
    get drop() {
      return on ? fall : 0;
    },
    done: () => on && done(),
  };
})();
