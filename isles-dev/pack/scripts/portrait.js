// Behind the title: I am seen from the front, from wherever the view is best: nobody and nothing between, and something to look at behind me. The picture turns there by itself, slowly, and never stands quite still
// For isles.js: PORTRAIT.start({A, T}) once, and PORTRAIT.tick(dt) for each picture with the title up; T is asked for each time.
"use strict";
const PORTRAIT = (() => {
  const I = B3_ISLES,
    SEA = I.SEA,
    TAU = Math.PI * 2,
    dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  let H, A;
  let best = null,
    looked = 0;
  const tick = dt => {
    const m = A.st.me;
    if (DOING.is("aboard indoors dragon swim") || m.act) return;
    if ((looked -= dt) < 0) {
      looked = 2.5;
      const own = Math.hypot(I.L[0].x - m.x, I.L[0].z - m.z) < I.L[0].r;
      let top = -1e9;
      for (let k = 0; k < 24; k++) {
        const a = (k / 24) * TAU,
          s = Math.sin(a),
          c = Math.cos(a);
        let v = best === null ? 0 : -1.2 * Math.abs(A.turn(a - best));
        const by = (x, z, r, w) => {
          const u = (x - m.x) * s + (z - m.z) * c,
            q = Math.abs((x - m.x) * c - (z - m.z) * s);
          // before me on the way to the lens it costs; behind me and a little to one side it is welcome
          if (u > 2 && u < 62 && q < r + 3 + u * 0.12) v -= w;
          else if (u < -12 && u > -110 && q > 6 && q < 14 + -u * 0.35) v += w * 0.22;
        };
        for (const b of st4()) by(b.x, b.z, 4, 3.4);
        for (const p of A.st.props) if (p.r > 1.6) by(p.x, p.z, Math.min(20, p.r), p.house ? 5 : 1.6);
        for (const [x, z] of I.trees) if (Math.hypot(x - m.x, z - m.z) < 130) by(x, z, 9, 3);
        // the sea behind, and not only grass
        if (I.h(m.x - s * 130, m.z - c * 130) < SEA) v += 1.4;
        if (own && u0(m, s, c)) v += 0.8;
        if (v > top) {
          top = v;
          best = best === null || top > -1e8 ? a : best;
        }
      }
    }
    if (best === null) return;
    const to = best + Math.sin(H.T * 0.16) * 0.12,
      first = H.T < 1.5;
    A.st.yaw += A.turn(to - A.st.yaw) * (first ? 1 : Math.min(1, dt * 0.55));
    A.st.pitch += (0.2 - A.st.pitch) * (first ? 1 : Math.min(1, dt));
    m.want = best;
    if (first) m.yaw = best;
    else m.yaw += A.turn(m.want - m.yaw) * Math.min(1, dt * 2);
  };
  const st4 = () => A.st.herd.filter(b => !b.deck && dist(b, A.st.me) < 90),
    // (the fire is behind me, a little to the side)
    u0 = (m, s, c) => -m.x * s - m.z * c < -10;
  return {
    tick,
    start: h => {
      H = h;
      A = h.A;
    },
  };
})();
