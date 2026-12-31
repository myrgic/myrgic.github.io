// What glows by itself: the crater of Ember Rock with its sparks and smoke, the camp fire in Pinewood, the arch on Lantern Reef, and now and then a star that falls.
// For isles.js: EMBERS.start({A, T, dark}) before the first picture, and EMBERS.scene(s, out) in each. T is asked for each time.
"use strict";
const EMBERS = (() => {
  const I = B3_ISLES,
    TAU = Math.PI * 2,
    dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  let H, A;
  const scene = (s, out) => {
    const st = A.st;
    // Ember Rock: light from the crater, sparks and smoke over it
    {
      const i = I.L.find(i => i.id === "ember");
      if (dist(i, st.me) < A.afar(1500)) {
        const y = SHORES.ALL.ember.crater - 1.5;
        if (dist(i, st.me) < A.afar(900))
          out.lamp(
            [i.x, y + 6, i.z],
            46,
            [1.5, 0.55, 0.16],
            (H.dark() ? 1.7 : 0.5) * (0.88 + 0.12 * Math.sin(H.T * 2.3)),
          );
        for (let k = 0; k < 26; k++) {
          const q = (H.T * (0.1 + (k % 5) * 0.022) + k * 0.381) % 1,
            a = k * 2.4 + H.T * 0.25;
          out.dot(
            [i.x + Math.cos(a) * (2 + q * 7) + q * 6, y + q * (18 + (k % 4) * 6), i.z + Math.sin(a) * (2 + q * 7)],
            0.55 * (1 - q * 0.6),
            [1, 0.62 - 0.3 * q, 0.2],
            (1 - q) * (H.dark() ? 1 : 0.7),
            { s: 0, add: 1 },
          );
        }
        for (let k = 0; k < 9; k++) {
          const q = (H.T * 0.055 + k / 9) % 1;
          out.dot(
            [i.x + q * 26 + Math.sin(k * 2.1 + H.T * 0.3) * 2, y + 3 + q * 34, i.z + q * 6 + Math.cos(k * 1.7) * 2],
            3 + q * 10,
            H.dark() ? [0.34, 0.26, 0.3] : [0.5, 0.45, 0.46],
            0.42 * Math.sin(q * Math.PI),
            { s: 0 },
          );
        }
      }
    }
    // the camp fire in Pinewood, and what the arch on Lantern Reef gives off
    for (const [id, at, y, c, far] of [
      ["pine", I.CAMP, 4, [1.3, 0.68, 0.28], 26],
      ["lantern", I.ARCH, 13, [0.62, 0.5, 1.15], 40],
    ]) {
      const i = I.L.find(i => i.id === id),
        [x, z] = I.from(i, at);
      if (H.dark() && Math.hypot(x - st.me.x, z - st.me.z) < 400)
        out.lamp(
          [x, I.h(x, z) + y, z],
          far,
          c,
          0.9 + 0.12 * Math.sin(H.T * (id === "pine" ? 9 : 0.8)) * Math.sin(H.T * 5.3),
        );
    }
    // now and then a star falls
    if (HOURS.stars > 0.5) {
      const n = Math.floor(H.T / 11),
        q = (H.T / 11 - n) * 11,
        w = v => (((Math.sin(n * 12.9898 + v * 78.233) * 43758.5453) % 1) + 1) % 1;
      if (q < 0.9 && w(1) < 0.7) {
        const a = w(2) * TAU,
          e = 0.5 + w(3) * 0.4,
          c = [Math.cos(a) * 330, 330 * e, Math.sin(a) * 330];
        for (let k = 0; k < 16; k++) {
          const u = q * 150 - k * 3.2;
          if (u > 0)
            out.dot(
              [st.me.x + c[0] - Math.sin(a) * u, c[1] - u * 0.35, st.me.z + c[2] + Math.cos(a) * u],
              2.6 * (1 - k / 18),
              [0.9, 0.95, 1],
              (1 - k / 16) * Math.sin((q / 0.9) * Math.PI),
              { s: 0, add: 1 },
            );
        }
      }
    }
  };
  return {
    start: h => {
      H = h;
      A = h.A;
    },
    scene,
  };
})();
