// How somebody goes about on foot by themselves: where they may stand, a place to go to, the way there with whatever is in it, and how they sit down, get up and turn round.
//   GETABOUT.send(b, [x, z], then)   sets out; then() once there. walk(b, dt) is a frame of it: true while on the way. idle(b, dt): a frame of standing about
//   GETABOUT.pose(b, act), rest(b)   something done where one stands, and the end of it. face(b, o): turns to o
//   GETABOUT.some(b, i, k)           somewhere dry on the isle i, k of the way out at the most if there is any ground so far in. beside(b, o): where to stand to talk to o, or null. root(i): the landward end of its landing stage
//   GETABOUT.land(x, z), open(b, x, z), onDock(i, x, z)   how high it is there; whether b may stand there, on dry land; whether that is on the landing stage of i
// b: one of A.st.herd, or whoever plays. Whoever is wedged, or too long about it, gives up, and is put somewhere else if nobody is near to see it. How to get round what stands in the way is trek.js's.
// For isles.js: GETABOUT.start({A}) before anybody takes a step.
"use strict";
const GETABOUT = (() => {
  const I = B3_ISLES,
    SEA = I.SEA,
    TAU = Math.PI * 2,
    rnd = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a)),
    one = L => L[(Math.random() * L.length) | 0];
  let A;
  const land = (x, z) => A.high(x, z),
    // (as if they came from far away: `blocked` lets whoever is in something out of it. The lawn asks this for every small square while it is sown, so no more of them is copied than is looked at: how wide they are, and how deep they wade. Indoors more is)
    from = b =>
      b.inn
        ? Object.assign({}, b, { x: 1e6, z: 1e6, y: undefined })
        : { r: b.r, low: b.low, x: 1e6, z: 1e6, y: undefined },
    open = (b, x, z) => I.h(x, z) > SEA + 0.4 && !A.blocked(from(b), x, z);
  const onDock = (i, x, z) => {
      const u = (x - i.x) * i.dx + (z - i.z) * i.dz,
        v = (x - i.x) * i.dz - (z - i.z) * i.dx;
      return u > (i.quay || i.r * 0.84) && Math.abs(v) < I.dockHalf(i, u) + 1;
    },
    root = i => {
      const u = i.quay ? i.quay - 14 : i.r * 0.74;
      return [i.x + i.dx * u, i.z + i.dz * u];
    };
  const some = (b, i, k = 0.7) => {
    // (where the land has cliffs and rivers, only what one can walk to)
    if (i.map)
      for (let n = 0; n < 40 && i.map.open.length; n++) {
        const [a, c] = i.map.middle(one(i.map.open)),
          x = i.x + a + rnd(-1.5, 1.5),
          z = i.z + c + rnd(-1.5, 1.5);
        if (Math.hypot(a, c) < i.r * k && open(b, x, z)) return [x, z];
      }
    // (and farther out where it is water so far in: Palm Isle is a ring about its lagoon)
    for (let n = 0; n < 120; n++) {
      const a = rnd(TAU),
        far = n < 40 ? k : k + Math.max(0, 0.9 - k) * Math.min(1, (n - 40) / 40),
        d = i.r * far * Math.sqrt(Math.random()),
        x = i.x + Math.cos(a) * d,
        z = i.z + Math.sin(a) * d;
      if (open(b, x, z)) return [x, z];
    }
    return root(i);
  };
  // where to stand and talk to somebody: on the near side if that bears, else as near to it as does. Out on a landing stage that is along the boards, never beside them in the sea
  const beside = (b, o) => {
    const a0 = Math.atan2(b.x - o.x, b.z - o.z);
    for (const k of [0, 0.5, -0.5, 1, -1, 1.5, -1.5, 2, -2, 2.6, -2.6, Math.PI]) {
      const x = o.x + Math.sin(a0 + k) * 7.5,
        z = o.z + Math.cos(a0 + k) * 7.5;
      if (open(b, x, z) || (onDock(o.isle, x, z) && land(x, z) > 0.5)) return [x, z];
    }
    return null;
  };
  const send = (b, to, then) => {
    const i = b.isle,
      p = [];
    if (onDock(i, b.x, b.z) !== onDock(i, to[0], to[1])) p.push(root(i));
    p.push(to);
    // round by the steps and the bridges, if there are any
    if (i.map) {
      const L = [[b.x, b.z], ...p];
      p.length = 0;
      for (let k = 1; k < L.length; k++) {
        const [a, c] = [L[k - 1], L[k]],
          way = i.map.route(a[0] - i.x, a[1] - i.z, c[0] - i.x, c[1] - i.z);
        p.push(...(way ? way.map(q => [q[0] + i.x, q[1] + i.z]) : [c]));
      }
    }
    b.path = p;
    b.then = then || null;
    b.long = 0;
    b.slow = 0;
    b.since = 0;
    b.best = 1e9;
    b.tries = 0;
    b.stop = !!b.act;
  };
  // true while on the way
  const walk = (b, dt) => {
    if (!b.path) return false;
    const q = b.path[0],
      dx = q[0] - b.x,
      dz = q[1] - b.z,
      l = Math.hypot(dx, dz);
    if (l < (b.path.length > 1 ? 4 : 1.6)) {
      b.path.shift();
      if (!b.path.length) {
        b.path = null;
        const f = b.then;
        b.then = null;
        if (f) f();
      }
      return true;
    }
    // he looks a few steps ahead, and goes round what stands there, by the side he began with
    const to = TREK.next(b, q[0], q[1], b.path.length > 1 ? 3.6 : 1.4, dt);
    if (!to) {
      A.go(b, 0, 0, false, dt);
      return true;
    }
    // (as near as one can get to that: near enough)
    if (l < 9 && TREK.there(b)) {
      TREK.forget(b);
      b.path.shift();
      if (!b.path.length) {
        b.path = null;
        const f = b.then;
        b.then = null;
        if (f) f();
      }
      return true;
    }
    const a0 = Math.atan2(to[0] - b.x, to[1] - b.z),
      // (they wade, and no deeper: into the Marsh's ponds nobody goes, unless they are in one already)
      wades = b.y < -1.4,
      clear = (a, r) => {
        const x = b.x + Math.sin(a) * r,
          z = b.z + Math.cos(a) * r;
        return r > l + 1 || (!A.blocked(b, x, z) && (wades || A.high(x, z, b.y) > -1.4));
      },
      q0 = b.side || (b.id % 2 ? 1 : -1);
    let a = a0;
    if (b.keepT > 0 && clear(b.keepA, 2)) {
      b.keepT -= dt;
      a = b.keepA;
    } else if (!clear(a0, 2.2) || !clear(a0, 5)) {
      a = undefined;
      for (const k of [0.45, 0.9, 1.35, 1.8, 2.3, 2.8])
        for (const e of [q0, -q0])
          if (a === undefined && clear(a0 + k * e, 2.2) && clear(a0 + k * e, 4.5)) {
            a = a0 + k * e;
            b.side = e;
            b.keepA = a;
            b.keepT = 0.45;
          }
      if (a === undefined) a = a0;
    } else if (l < 3 || Math.random() < dt * 0.5) b.side = 0;
    const x = b.x,
      z = b.z;
    b.stuck = false;
    A.go(b, Math.sin(a), Math.cos(a), b.hurry || false, dt);
    if (b.act || b.actK > 0) return true;
    b.slow = (b.slow || 0) * 0.98 + (Math.hypot(b.x - x, b.z - z) < b.K.go * b.k * dt * 0.2 && b.amp > 0.7 ? 0.02 : 0);
    b.long = (b.long || 0) + dt;
    // truly wedged, or far too long about it: he thinks of something else, a step from where he was
    if (b.bestN !== b.path.length || !(l > b.best - 1)) {
      b.best = l;
      b.bestN = b.path.length;
      b.since = 0;
    } else b.since = (b.since || 0) + dt;
    if (b.slow > 0.6 || b.since > 16 || b.long > 60) {
      b.since = 0;
      b.best = 1e9;
      b.slow = b.long = 0;
      b.path = b.then = null;
      b.job = null;
      b.side = 0;
      const [u, v] = some(b, b.isle, 0.6);
      if (!b.held && Math.hypot(b.x - A.st.me.x, b.z - A.st.me.z) > 60) [b.x, b.z] = [u, v];
      else A.settleIn(b);
    }
    return true;
  };
  const pose = (b, a) => {
      if (b.act === a && !b.stop) return;
      b.act = a;
      b.actK = Math.min(b.actK, 0.01);
      b.stop = false;
    },
    rest = b => {
      if (b.act) b.stop = true;
    },
    face = (b, o) => {
      b.look = Math.atan2(o.x - b.x, o.z - b.z);
    };
  const idle = (b, dt) => {
    A.go(b, 0, 0, false, dt);
    if (b.look !== undefined) {
      const d = A.turn(b.look - b.yaw);
      b.yaw += d * (1 - Math.exp(-dt * 5));
      b.want = b.yaw;
      if (Math.abs(d) < 0.02) b.look = undefined;
    }
  };
  return {
    start: h => void (A = h.A),
    land,
    open,
    onDock,
    root,
    some,
    beside,
    send,
    walk,
    pose,
    rest,
    face,
    idle,
  };
})();
