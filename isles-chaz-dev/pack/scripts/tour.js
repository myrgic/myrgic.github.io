// What the picture does when nobody is there to steer it: after a while it leaves whoever plays and goes round the isles by itself, one slow shot after another, with whatever is going on in them. A touch or a key brings it straight back. For whoever has asked for less motion it stays where it is. isles.js calls start and tick. Author: wingnut.
"use strict";
const TOUR = (() => {
  const TAU = Math.PI * 2,
    AFTER = 75, // seconds of nobody
    rnd = (a, b = 0) => b + Math.random() * (a - b),
    one = L => L[(Math.random() * L.length) | 0];
  let H = null,
    A = null,
    on = null, // the shot: {eye(t), to(t), t, long}
    was = null,
    dim = 0,
    lead = null,
    pace = 1,
    last = "";
  const calm = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion:reduce)").matches;
  const start = h => {
    H = h;
    A = h.api;
  };
  // round something: c() where it is, r how far, h how high, y what to look at above it, v how fast
  const round = (c, r, h, y, v, a = rnd(TAU), long = 14) => ({
    long,
    eye: t => {
      const [x, , z] = c();
      return [x + Math.sin(a + v * t) * r, c()[1] + h, z + Math.cos(a + v * t) * r];
    },
    to: () => {
      const [x, b, z] = c();
      return [x, b + y, z];
    },
  });
  // (what each is about is let off the search: `own`. wide: how far along the way has to be free)
  const SHOTS = {
    isle: () => {
      const i = one(H.isles.L.filter(i => !i.old && i.name !== last));
      last = i.name;
      return Object.assign(
        round(() => [i.x, 0, i.z], i.r * rnd(2.1, 1.55), rnd(46, 20), 7, one([-1, 1]) * rnd(0.05, 0.03)),
        { wide: 0.45 },
      );
    },
    friend: () => {
      const L = A.st.herd.filter(b => !b.guest && b.act !== "sleep" && !b.deck);
      if (!L.length) return null;
      const b = one(L);
      return round(
        () => [b.x, b.y, b.z],
        b.size * 1.9 + 12,
        b.size * 0.85,
        b.size * 0.58,
        one([-1, 1]) * 0.045,
        b.yaw + rnd(0.7, -0.7),
        11,
      );
    },
    visitor: () => {
      const L = A.st.herd.filter(b => b.guest);
      if (!L.length) return null;
      const b = one(L);
      return round(
        () => [b.x, b.y, b.z],
        b.size * 2 + 16,
        b.size * 0.7 + 4,
        b.size * 0.5,
        0.04,
        b.yaw + rnd(0.8, -0.8),
        11,
      );
    },
    me: () => {
      if (INDOORS.inside) return null;
      const m = A.st.me,
        o = H.g.aboard ? H.ship() : null,
        at = () => (m.deck ? [m.deck[12], m.deck[13], m.deck[14]] : [m.x, m.y, m.z]);
      return Object.assign(round(at, o ? 62 : 42, o ? 20 : 15, 9, one([-1, 1]) * 0.05), { own: o });
    },
    ship: () => {
      const o = one(H.fleet().filter(o => o.kind !== "rowboat"));
      return (
        o &&
        Object.assign(
          round(() => [o.x, 0, o.z], 78, rnd(30, 9), 19, one([-1, 1]) * 0.045),
          { own: o },
        )
      );
    },
    dragon: () => {
      const b = WYRM.b;
      return b && !b.fly
        ? round(() => [b.x, b.y, b.z], 66, rnd(24, 9), 17, one([-1, 1]) * 0.05, b.yaw + rnd(1, -1))
        : null;
    },
    // low over the water, from one island toward another
    sea: () => {
      const L = H.isles.L.filter(i => !i.old),
        i = one(L),
        j = one(L.filter(j => j !== i)),
        d = Math.hypot(j.x - i.x, j.z - i.z),
        u = [(j.x - i.x) / d, (j.z - i.z) / d],
        s = i.r * 1.5 + 12,
        y = rnd(13, 7);
      return {
        long: 13,
        wide: 0.35,
        eye: t => [i.x + u[0] * (s + t * 5) - u[1] * 14, y, i.z + u[1] * (s + t * 5) + u[0] * 14],
        to: () => [j.x, 9, j.z],
      };
    },
  };
  const ORDER = ["isle", "friend", "sea", "isle", "me", "dragon", "isle", "visitor", "ship", "friend"];
  let n = (Math.random() * 3) | 0;
  // is there anything between the lens and what it looks at? Houses, trees, the mill, and ships but the one it is about
  // (first what is anywhere near the way between, and only that is asked about at each step along it: to ask all there is at each of them was a quarter of the game's work while nobody did anything)
  const seen = (e, q, own) => {
    const st = A.st,
      L = Math.hypot(q[0] - e[0], q[1] - e[1], q[2] - e[2]),
      stop = Math.max(0, L - 9);
    if (!(stop > 0)) return true;
    const u = (q[0] - e[0]) / L,
      v = (q[2] - e[2]) / L,
      flat = u * u + v * v || 1,
      by = (x, z, r) => {
        const t = Math.max(0, Math.min(stop, ((x - e[0]) * u + (z - e[2]) * v) / flat));
        return Math.hypot(e[0] + u * t - x, e[2] + v * t - z) < r;
      },
      near = [];
    for (const p of st.props)
      if (p.r > 5 && by(p.x, p.z, p.r * 1.25 + 3)) near.push([p.x, p.z, p.r * 1.25 + 3, H.isles.h(p.x, p.z) + p.h + 2]);
    for (const [x, z, r] of st.land.stands || [])
      if (r > 0.8 && by(x, z, Math.max(r + 2, 5.5)))
        near.push([x, z, Math.max(r + 2, 5.5), H.isles.h(x, z) + (r > 2 ? 34 : 19)]);
    for (let d = 0; d < stop; d += 3) {
      const [x, y, z] = [0, 1, 2].map(a => e[a] + ((q[a] - e[a]) * d) / L);
      if (near.some(([a, b, r, top]) => y < top && Math.hypot(a - x, b - z) < r)) return false;
      if (y < H.isles.h(x, z) + 1) return false;
      for (const o of H.fleet())
        if (o !== own && y < (o.kind === "rowboat" ? 10 : 142) && H.hull(o, { x, z }) < 5) return false;
    }
    return true;
  };
  const next = () => {
    // (somebody knows better what is going on: watch.js)
    for (let j = 0; lead && j < 14; j++) {
      const s = lead(round);
      if (!s) break;
      if ([0, 0.5, 1].every(q => seen(high(s.eye(q * s.long)), s.to(q * s.long), s.own)))
        return Object.assign(s, { t: 0 });
    }
    for (let k = 0; k < ORDER.length; k++) {
      const make = SHOTS[ORDER[n++ % ORDER.length]];
      for (let j = 0; j < 9; j++) {
        const s = make();
        if (!s) break;
        // (an island is looked at from outside: only the way to its shore has to be free)
        if (
          [0, 0.5, 1].every(q =>
            seen(
              high(s.eye(q * s.long)),
              s.wide ? mid(s.eye(q * s.long), s.to(q * s.long), s.wide) : s.to(q * s.long),
              s.own,
            ),
          )
        )
          return Object.assign(s, { t: 0 });
      }
    }
    return null;
  };
  const mid = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k),
    high = e => [e[0], Math.max(e[1], H.isles.h(e[0], e[2]) + 6, H.isles.SEA + 5), e[2]];
  const aim = () => {
    const st = A.st,
      e = on.eye(on.t),
      q = on.to(on.t);
    st.free = { eye: high(e) };
    e[1] = st.free.eye[1];
    st.yaw = Math.atan2(e[0] - q[0], e[2] - q[2]);
    st.pitch = Math.atan2(e[1] - q[1], Math.hypot(e[0] - q[0], e[2] - q[2]));
  };
  const veil = v => document.getElementById("veil").classList.toggle("on", v),
    hush = v => document.body.classList.toggle("tour", v);
  const stop = () => {
    if (!was) return;
    const st = A.st;
    st.free = null;
    st.yaw = was[0];
    st.pitch = was[1];
    was = on = null;
    dim = 0;
    veil(false);
    hush(false);
  };
  const tick = (dt, quiet, may) => {
    if ((calm && !lead) || !may || quiet < AFTER) {
      stop();
      return;
    }
    if (!was) {
      was = [A.st.yaw, A.st.pitch];
      hush(true);
      dim = 0.62;
      veil(true);
    }
    if (dim > 0) {
      // (dark for half a moment between two shots)
      if ((dim -= dt) <= 0) {
        on = next();
        if (!on) {
          stop();
          return;
        }
        veil(false);
      }
    } else if (on && on.t > on.long) {
      dim = 0.62;
      veil(true);
    }
    if (on) {
      on.t += dt * pace;
      // (less motion: every shot stands where it began, whoever made it)
      if (calm && !on.stands) {
        const e = on.eye(0);
        on.eye = () => [...e];
        on.stands = true;
      }
      aim();
    }
  };
  return {
    start,
    tick,
    stop,
    SHOTS,
    calm,
    // f(round) gives the next shot, or nothing for one of ours; null: ours alone
    follow: f => void (lead = f),
    // how fast it goes round: 0.5 is half as fast, and each shot twice as long (wallpaper.js)
    slow: k => void (pace = k),
    // is it dark between two shots?
    get dark() {
      return dim > 0;
    },
    // the shot that is on, and on to the next one
    get shot() {
      return on;
    },
    cut: () => on && (on.t = on.long + 1),
    get on() {
      return !!was;
    },
  };
})();
