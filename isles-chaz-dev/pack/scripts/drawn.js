// How a thing is put into the picture that area.js knows nothing of: a boat with all that is on it, a windmill's sails, a fish on the line. And where somebody's hands are, for whatever they hold.
//   DRAWN.thing(who, kind, M, live, o, [ph, amp])   one of a kind at M, for s.mons. who: a name of its own in the picture. live: an object that is kept for it, if it has springs
//   DRAWN.vessel(who, o)             a boat o ({kind, x, z, yaw, v, live}), its oars, paint and sails with it
//   DRAWN.boats(s, out)              mine, their gear and their lamps
//   DRAWN.hands(m, side)             where m, who is in s.mons, has their hands: 0 the left one, 1 the right, else the middle between them
//   DRAWN.dusk(s, far, f)            whatever f draws is gone, dot by dot, before far
//   DRAWN.next()                     a new picture
// For isles.js: DRAWN.start({A, T, dark}) before the first picture. T is asked for each time.
"use strict";
const DRAWN = (() => {
  const TAU = Math.PI * 2,
    dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z),
    { R0, SHIPS, boat, fleet } = SHIPYARD,
    { hull } = SAILING;
  let H, A;
  // whatever f has drawn is gone, dot by dot, before the place where it stops being drawn at all
  const dusk = (s, far, f) => {
    const n = s.mons.length;
    f();
    for (let k = n; k < s.mons.length; k++) if (!s.mons[k].far) s.mons[k].far = far;
  };
  // a boat, and its oars if it has them: they keep time with the one who rows (`row` in src/hd2dmon.js)
  const vessel = (who, o) =>
    BOATS.paint(
      BOATS.trim(
        Object.assign(
          thing(
            who,
            o.kind,
            hull(o),
            o.live,
            { soft: 0.8 },
            o.kind === "rowboat"
              ? [(o.ph === undefined ? H.T * 2.6 : o.ph) % TAU, o.ph === undefined ? Math.min(1, Math.abs(o.v) / 8) : 1]
              : [0, 0],
          ),
          { whole: R0(o.kind), wet: ABOARD.wet(o) },
        ),
        o,
      ),
      o,
    );
  // (what surely isn't in the picture keeps its pose for four of them: A.maybe. Not what has springs: its pose is worked on further)
  // (a few of them in each picture and never all in the same one, or every fourth would be late)
  const POSED = new Map();
  let turn = 0;
  const thing = (who, n, M, live, o, [ph, amp] = [0, 0]) => {
    const K = A.kindOf(n),
      was = live ? null : POSED.get(who),
      p =
        was && was.n === n && was.t > H.T - 0.2 && was.t <= H.T && (turn + was.k) % 4 && !A.maybe(M[12], M[13], M[14])
          ? was.p
          : A.monPose(n, { ph, amp: Math.max(0, amp), fold: amp < 0, run: 0, t: H.T * 60, id: 0, yaw: 0, fine: 1 });
    if (live) A.alive(live, n, p, M, Object.assign({ air: 1 }, o));
    else if (!was) {
      if (POSED.size > 500) POSED.clear();
      POSED.set(who, { n, p, t: H.T, k: POSED.size });
    } else if (was.p !== p) ((was.n = n), (was.p = p), (was.t = H.T));
    return {
      who,
      name: n,
      pose: p,
      M,
      pal: K.pal,
      palKey: MODELS.key(n),
      flash: [1, 1, 1, 0],
      ink: K.ink,
      tint: null,
      shut: false,
    };
  };
  // where his hands are: the far end of what he has at the end of each arm
  const GRASPS = new Map(),
    hands = (m, side) => {
      let H = GRASPS.get(m.name);
      if (!H) {
        const D = MODELS.of(m.name),
          P = monModel(m.name).parts;
        GRASPS.set(
          m.name,
          (H = [1, -1].map(q => {
            let i = -1;
            D.rig.forEach((r, k) => {
              if (/^(arm|elbow|fingers)$/.test(r[5]) && r[2] * q > 0) i = k;
            });
            if (i < 0) return [0, [q * D.rig[0][3] * 0.12, D.rig[0][3] * 1.25, D.rig[0][3] * 0.3]]; // (whose hands are in his pockets holds it all the same)
            const p = P[i].p;
            let lo = 1e9;
            for (let v = 1; v < p.length; v += 3) lo = Math.min(lo, p[v]);
            const c = [0, 0, 0];
            let n = 0;
            for (let v = 0; v < p.length; v += 3)
              if (p[v + 1] < lo + 1.6) {
                for (let a = 0; a < 3; a++) c[a] += p[v + a];
                n++;
              }
            return [i, c.map(v => v / n)];
          })),
        );
      }
      const o = H.map(([i, c]) => {
        const w = m.pose.L[i],
          q = [0, 1, 2].map(a => w.m[a * 3] * c[0] + w.m[a * 3 + 1] * c[1] + w.m[a * 3 + 2] * c[2] + w.o[a]);
        return A.b3.at(m.M, q);
      });
      // (side: 0 the left one, 1 the right; else the middle between them)
      return side === undefined ? [0, 1, 2].map(a => (o[0][a] + o[1][a]) / 2) : o[side];
    };
  const boats = (s, out) => {
    const V = A.b3,
      st = A.st;
    for (const o of [boat, ...(TOGETHER.visiting() ? [] : fleet)])
      if (dist(o, st.me) < A.afar(SHIPS[o.kind].room ? 2200 : 800)) {
        const t = Object.assign(vessel(o === boat ? "boat" : "boat_" + o.kind, o), {
          far: A.afar(SHIPS[o.kind].room ? 2200 : 800),
        });
        s.mons.push(t);
        BOATS.gear(s, out, t, o);
        if (H.dark() && dist(o, st.me) < 900)
          for (const q of SHIPS[o.kind].lamps)
            out.lamp(V.at(hull(o), RIG.lamp(o, q)), R0(o.kind) ? 28 : 32, BOATS.glow(o), R0(o.kind) ? 0.6 : 0.42);
      }
  };
  return {
    start: h => {
      H = h;
      A = h.A;
      MODELS.forgets(n => {
        GRASPS.delete(n);
        POSED.clear();
        A.forget(n);
      });
    },
    next: () => void turn++,
    dusk,
    vessel,
    thing,
    hands,
    boats,
  };
})();
