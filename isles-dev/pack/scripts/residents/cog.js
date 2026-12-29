// How Fruiting Ground lies: a ridge that begins high in the north and comes round, lower and lower, like the tip of a fern, with a hollow in the middle of it. In the hollow is the ring of mushrooms with its one lamp, and there is nothing between it and the landing but a brook and a bridge. Every way on the island comes back to it. Behind it, on the highest place, stands what is left of a tree, and up on that is Ornith's house (`lodge`), with a way that goes up round the outside (`rise`). Everything is from the middle of the island, which is the lamp, as [u: toward the water before its stage, v: across that] (shores.js says what each part is for).
// There is one lamp here and no other. What glows besides grows.
"use strict";
SHORES.lend(
  "fern",
  (() => {
    const { sin, cos, max, min, abs, hypot, atan2, sqrt, exp, PI } = Math,
      { sm, noise, beach, line } = SHORES,
      TAU = 2 * PI,
      STUMP = [-134, 0],
      POND = [-44, -61, 13],
      BROOK = [[-44, -61], [-14, -51], [16, -46], [36, -27], [47, 0], [47, 26], [62, 48], [92, 58], [116, 52]], // prettier-ignore
      // how far along the ridge a place is: 0 where it begins in the west, 1.3 behind the ring, 3.9 at the tip
      along = (u, v) => {
        const t = (((-1.9 - atan2(v, u)) % TAU) + TAU) % TAU;
        return t > 5.1 ? t - TAU : t;
      },
      HIGH = 44,
      ridge = t =>
        t < 1.45 ? 20 + (HIGH - 20) * sm(-0.1, 0.7, t) : max(6, HIGH - (HIGH - 6) * min(1, (t - 1.45) / 2.35)),
      // ---- Ornith's house on the old tree. FACE: the way it looks, round the tree from the front (toward the bay, past the ring); UP: how high over the ground its floor is; A, B: half as wide as it is, and from where to where it goes, from the middle of the tree outward
      FACE = -0.6,
      UP = 38,
      A = 11,
      B = [-3.5, 11.5],
      EAVES = 29,
      // the way up: it begins beside the front door, passes over the back one, and ends on the balcony. How high it is, and how far out, at w round the tree
      FROM = 1,
      TO = TAU + FACE - 0.72,
      WAY = 9.8,
      rise = w => min(UP - 0.25, w < 2.6 ? (27 * (w - FROM)) / (2.6 - FROM) : 27 + (11 * (w - 2.6)) / (TO - 0.2 - 2.6)),
      away = w => 30 + 11 * exp(-max(0, rise(w)) / 9),
      // so far to each side goes the floor, b out from the middle of the tree
      floor = b => (b < 12.2 ? sqrt(16.7 ** 2 - b * b) : min(21, 1.35 * b, sqrt(max(0, 36 ** 2 - b * b)))),
      round = (w, d) => [STUMP[0] + cos(w) * d, STUMP[1] + sin(w) * d],
      // M, y and the middle of the tree as `dress` has them; wall: how thick the tree is at (w, h)
      lodge = (M, { X, Z, y, D, f, beam, wall, wood, lit, dim }) => {
        const { hex, mul } = b3,
          yaw = FACE + D,
          [S, C] = [sin(yaw), cos(yaw)],
          many = M.stands.length,
          solid = [],
          P = (a, b, h) => [X + C * a + S * b, y + UP + h, Z - S * a + C * b],
          R = (w, d, h) => [X + sin(w + D) * d, y + h, Z + cos(w + D) * d],
          box = (a, b, h, w, t, d, c, k = 0) => M.box(...P(a, b, h), w, t, d, c, k, 0, yaw),
          // whoever plays doesn't walk through this, from one place to another at one height
          stop = (p, q, foot, top) => {
            const n = max(1, Math.ceil(hypot(q[0] - p[0], q[2] - p[2]) / 1.4));
            for (let k = 0; k <= n; k++)
              solid.push([
                p[0] + ((q[0] - p[0]) * k) / n,
                p[2] + ((q[2] - p[2]) * k) / n,
                0.95,
                p[1] + foot,
                p[1] + top,
              ]);
          },
          rail = (p, q) => {
            beam([p[0], p[1] - 1, p[2]], [p[0], p[1] + 6.6, p[2]], 0.42, 0.34, mul(POLE, 0.9), 0, 5);
            const m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2];
            for (const [h, sag] of [[6, 0.7], [3.2, 0.5]]) {
              beam([p[0], p[1] + h, p[2]], [m[0], m[1] + h - sag, m[2]], 0.2, 0.2, ROPE, 0, 4);
              beam([m[0], m[1] + h - sag, m[2]], [q[0], q[1] + h, q[2]], 0.2, 0.2, ROPE, 0, 4);
            } // prettier-ignore
            stop(p, q, -1, 7);
          },
          PLANK = hex(0xb98a5c),
          POLE = hex(0x7a5540),
          ROPE = hex(0xe2cfa4),
          CREAM = hex(0xf6ecd8),
          NAVY = hex(0x2b3a63),
          CORAL = hex(0xf0785a),
          PLUME = hex(0xffe9a8),
          INK = hex(0x1c1a22),
          STRAW = hex(0xd9b566),
          PANE = hex(0xc4e2e6),
          LAMP = mul(hex(0xffd894), dim * 0.85); // (dark by day, a light in the window at night)

        // ---- the way up: boards from the tree outward, on two beams, with a rope along the outside
        const n = Math.round((TO - FROM) * 16.5);
        let was = null;
        for (let k = 0; k <= n; k++) {
          const w = FROM + ((TO - FROM) * k) / n,
            d = away(w),
            [x, , z] = R(w, d, 0),
            h = max(rise(w), f(x, z) - y + 0.3),
            c = mul(PLANK, 0.86 + 0.22 * ((k * 0.618) % 1));
          M.box(x, y + h - 0.7, z, (d + 5.2) / 16.5, 0.7, WAY + 0.5 * sin(k * 2.4), c, 0, 0, w + D);
          if (k % 3 === 0) {
            const now = [R(w, d - 3.2, h - 1.2), R(w, d + 3.4, h - 1.2), R(w, d + WAY / 2 - 0.3, h)];
            if (was) {
              for (const e of [0, 1]) beam(was[e], now[e], 0.62, 0.62, POLE, 0, 5);
              rail(was[2], now[2]);
            }
            was = now;
          }
          // (what holds it: low down a post to the ground, higher up a strut to the tree, and over the back door nothing)
          if (k % 6 === 3 && h > 3) {
            const o = R(w, d + 3.4, h - 1.4);
            if (h < 11) beam([o[0], f(o[0], o[2]) - 1, o[2]], o, 0.8, 0.66, POLE, 0, 6);
            else if (abs(sin(w)) * 26 > 14) beam(R(w, wall(w, h - 11) - 1.5, h - 11), o, 0.95, 0.7, POLE, 0, 6);
          }
        }

        // ---- the floor, and the balcony it is outside
        for (let b = -5.2, k = 0; b < 33.4; b += 2.2, k++) {
          const a = floor(b);
          // (and under the cracks something dark, that no foot goes through)
          box(0, b, -0.9, 2 * a - 0.4, 0.5, 2.2, mul(POLE, 0.7));
          box(0, b, -0.7 - 0.02 * (k % 2), 2 * a, 0.7, 2.06, mul(PLANK, 0.88 + 0.2 * ((k * 0.618) % 1)));
        }
        for (const a of [-13, 0, 13]) beam(P(a, a ? 15 : 17, -1.4), P(a, 32, -1.4), 0.8, 0.8, POLE, 0, 6);
        // (none of them in the door underneath)
        for (const [a, w] of [[-13, -1.2], [0, -0.68], [9, -0.46]]) beam(R(w, wall(w, 21) - 1.5, 21), P(a, 28, -1.8), 1.1, 0.8, POLE, 0, 6); // prettier-ignore
        // (open on the side where the way comes up)
        const edge = [[-20.2, 25.6], [-19, 29], [-12.6, 32], [-4.2, 32.6], [4.2, 32.6], [12.6, 32], [19.6, 27.6], [19.9, 21.4], [19.7, 15.8], [18.6, 13]]; // prettier-ignore
        for (let k = 1; k < edge.length; k++) rail(P(...edge[k - 1], 0), P(...edge[k], 0));
        beam(P(...edge.at(-1), -1), P(...edge.at(-1), 6.6), 0.42, 0.34, mul(POLE, 0.9), 0, 5);

        // ---- the house. From before it has the face of whoever lives in it: two round glasses, a beak over the door, and a plume
        const [b0, b1] = B,
          mid = (b0 + b1) / 2,
          deep = b1 - b0,
          DOOR = 4.6,
          TOP = 43;
        for (const e of [-1, 1]) {
          box((e * (A + DOOR)) / 2, b1 - 0.5, 0, A - DOOR, EAVES, 1, CREAM);
          box(e * (A - 0.5), mid, 0, 1, EAVES, deep - 2, mul(CREAM, 0.96));
          box(e * A, b1 - 0.2, 0, 1.3, EAVES, 1.3, POLE);
          box(e * A, b0 + 0.2, 0, 1.3, EAVES, 1.3, POLE);
          box(e * (DOOR + 0.35), b1 - 0.4, 0, 0.9, 18.6, 1.7, POLE);
          stop(P(e * (DOOR + 0.8), b1 - 0.5, 0), P(e * (A - 0.4), b1 - 0.5, 0), 0, EAVES);
          stop(P(e * (A - 0.5), b1 - 1.5, 0), P(e * (A - 0.5), b0 + 0.5, 0), 0, EAVES);
        }
        box(0, b1 - 0.5, 18.6, 2 * DOOR, EAVES - 18.6, 1, CREAM);
        box(0, b0 + 0.5, 0, 2 * A, EAVES, 1, mul(CREAM, 0.93));
        box(0, b0 + 1.2, 0, 2 * A - 2, EAVES, 0.4, mul(PLANK, 0.72));
        stop(P(-A + 1, b0 + 0.5, 0), P(A - 1, b0 + 0.5, 0), 0, EAVES);
        for (const [b, o] of [[b1, 1], [b0, -1]])
          M.sides(o > 0 ? [P(-A, b - 0.1, EAVES), P(A, b - 0.1, EAVES), P(0, b - 0.1, TOP - 1)] : [P(A, b + 0.1, EAVES), P(-A, b + 0.1, EAVES), P(0, b + 0.1, TOP - 1)], CREAM, mul(CREAM, 0.8)); // prettier-ignore
        // the roof
        for (const e of [-1, 1]) {
          const [o, i, u, v] = [P(e * (A + 2.6), b1 + 2.6, EAVES - 0.8), P(e * (A + 2.6), b0 - 1.8, EAVES - 0.8), P(0, b0 - 1.8, TOP), P(0, b1 + 2.6, TOP)],
            down = q => [q[0], q[1] - 1.1, q[2]],
            side = [C * e, 0.9, -S * e];
          M.quad(o, i, u, v, NAVY, 0, 0, side);
          M.quad(down(o), down(i), down(u), down(v), mul(NAVY, 0.7), 0, 0, side.map(q => -q));
          M.quad(o, v, down(v), down(o), mul(NAVY, 1.35), 0, 0, [S, 0, C]);
          M.quad(i, u, down(u), down(i), mul(NAVY, 1.1), 0, 0, [-S, 0, -C]);
          M.quad(o, i, down(i), down(o), mul(NAVY, 1.35), 0, 0, [C * e, 0, -S * e]);
        } // prettier-ignore
        // the glasses: a black frame, and a pane in it
        const disc = (a, h, r, out, c, k) => {
          for (let q = 0; q < 14; q++) {
            const [s, t] = [(q / 14) * TAU, ((q + 1) / 14) * TAU];
            M.tri(P(a, b1 + out, h), P(a + sin(s) * r, b1 + out, h + cos(s) * r), P(a + sin(t) * r, b1 + out, h + cos(t) * r), c, k, 0, [S, 0, C]); // prettier-ignore
          }
        };
        for (const e of [-1, 1]) {
          M.stands.length = many;
          disc(e * 4.9, 27, 4.2, 0.35, INK, 0);
          disc(e * 4.9, 27, 3.25, 0.6, PANE, 0);
          disc(e * 4.7, 26.7, 1.6, 0.85, LAMP, lit ? 1.5 : 0);
          box(e * 9.9, b1 + 0.45, 27.2, 1.8, 0.9, 0.4, INK);
        }
        box(0, b1 + 0.45, 27.4, 1.8, 1, 0.5, INK);
        // the beak, which keeps the rain off whoever stands at the door
        {
          const [l, q, t, m] = [P(-4.6, b1, 20), P(4.6, b1, 20), P(0, b1, 23.6), P(0, b1 + 6.4, 18.9)];
          M.tri(l, m, t, CORAL, 0, 0, b3.norm([S - C, 0.9, C + S]));
          M.tri(m, q, t, mul(CORAL, 0.94), 0, 0, b3.norm([S + C, 0.9, C - S]));
          M.tri(l, q, m, mul(CORAL, 0.7), 0, 0, [0, -1, 0]);
        }
        // the plume, swept back
        for (const [a, l, h, g] of [[0, 1, 1, 1], [-1, 0.86, 0.66, 0.8], [1, 0.78, 0.5, 0.74]]) {
          let p = P(a * 0.5, b1 + 1.4, TOP - 1.4),
            was = 1.3 * g;
          for (let k = 1; k <= 7; k++) {
            const t = k / 7,
              q = P(a * (0.5 + 1.7 * t), b1 + 1.4 - 13 * l * t ** 1.3, TOP - 1.4 + 8.5 * h * sin(t * 2.3) + 1.2),
              now = g * [1.9, 2.3, 2.4, 2.2, 1.7, 1, 0.1][k - 1];
            beam(p, q, was, now, mul(PLUME, 1.04 - 0.05 * k), 0, 7);
            p = q;
            was = now;
          }
        } // prettier-ignore

        // ---- in it: a nest to sleep in, a desk with a laptop on it, and something to sit on
        const nest = P(-5.6, 1.4, 0);
        M.lathe(nest[0], nest[2], [[3.2, nest[1]], [4.1, nest[1] + 0.9], [3.9, nest[1] + 1.9], [3, nest[1] + 2.1], [2.5, nest[1] + 1]], 12, k => mul(STRAW, 0.8 + 0.25 * k), { jag: 0.12, flat: true }); // prettier-ignore
        M.ball(nest[0], nest[1] + 1.1, nest[2], 2.7, 0.9, 2.7, NAVY, { seg: 10, rows: 5 });
        for (const e of [-1, 1]) box(6.6 + e * 2.6, -0.4, 0, 0.7, 5.4, 3, POLE);
        box(6.6, -0.4, 5.4, 6.6, 0.6, 3.8, PLANK);
        box(6.4, 0, 6, 3, 0.25, 2, mul(CREAM, 0.8));
        box(6.4, -1.1, 6.2, 3, 2.1, 0.25, INK);
        for (const [a, c] of [[5.6, CORAL], [6.4, PLUME], [7.2, CORAL]]) box(a, -0.92, 6.95, 0.42, 0.6, 0.1, lit ? mul(c, dim) : c, lit ? 1.5 : 0); // prettier-ignore
        beam(P(6.4, 4, 0), P(6.4, 4, 2.6), 1.1, 1.3, wood, 0, 8);
        M.stands.length = many;
        M.stands.push(...solid);
        const desk = P(6.6, -0.4, 0);
        M.stands.push([desk[0], desk[2], 2, desk[1], desk[1] + 6]);
      };
    return {
      dock: 0,
      r: 208,
      top: 138,
      berth: 50,
      rock: 0x55655c,
      green: 0x36806a,
      blocks: 60,
      lush: true,
      look: { leaf: [0x2c7a62, 0x4a9a5c], tip: 0x7cc49a, dots: [0xffc06a, 0x8ff0dc] },
      grow: { leafy: 34, pine: 22, bush: 44, tuft: 380, flower: 70 },
      spots: [
        [0.64, -PI / 2, "Inside the old tree, where the floor is softest."],
        [0.341, -2.766, "Where the brook begins. It has been digging as well."],
      ],
      s: (u, v) => {
        const t = along(u, v),
          far = t < 0 || t > 4 ? 132 + 34 * sm(-0.7, 0, t > 4 ? t - TAU : t) : 166 + 36 * sm(0, 1, t) - 14 * sm(1.6, 2.6, t) + 10 * sm(2.8, 3.5, t) - 62 * sm(3.72, 4, t); // prettier-ignore
        return (
          min(far - hypot(u, v), hypot(u - 158, v) - 80) + 5 * noise(u / 38, v / 38) + 2 * noise(u / 14 + 4, v / 14)
        );
      },
      y: (u, v, s) => {
        const d = hypot(u, v),
          t = along(u, v);
        // (behind, it all falls straight into the sea)
        if (s <= 0) return t > 0.1 && t < 2.3 ? max(-11, 0.9 * s) : max(-11, 0.4 * s);
        const low = min(4.6 + 0.5 * noise(u / 24, v / 24), 1.6 * beach(s));
        let y = low;
        if (t > -0.3 && t < 4.2) {
          const H = ridge(t),
            is = sm(-0.16, 0.12, t),
            // half way up there is a shelf, behind the ring only
            half = sm(0.55, 0.85, t) * sm(2.7, 2.2, t),
            wave = 3 * noise(u / 19, v / 19);
          y += (H - y) * 0.42 * half * is * sm(70, 77, d + wave);
          y += (H - y) * is * sm(90, 98 + 10 * sm(2.4, 3.4, t), d + wave);
          y = t > 0.1 && t < 2.3 ? y * sm(0, 6, s) : min(y, 0.2 + 0.46 * s);
        }
        // the ring stands a little higher than what is round it
        y += 3.2 * sm(36, 25, d);
        const p = hypot(u - POND[0], v - POND[1]) - POND[2],
          b = line(u, v, BROOK);
        if (p < 6) y = min(y, -4.5 + (y + 4.5) * sm(-4, 5, p));
        if (b < 11) y = min(y, -3 + (y + 3) * sm(4.2, 11, b));
        return y;
      },
      ways: [
        // from the ring up to the old tree, through it, and down behind to a shore in the west that one doesn't see from the bay
        { p: [[-27, 0, 7.6], [-58, -20, 20], [-84, -14, 32], [-108, 0, HIGH - 0.4]], w: 7 }, // prettier-ignore
        { p: [[-112, 0, HIGH - 0.4], [-162, 0, HIGH - 0.4], [-178, -28, 36], [-160, -72, 20], [-136, -106, 6], [-130, -124, 1.4]], w: 7 }, // prettier-ignore
        // onto the tip of the ridge, from where one walks up along all of it
        { p: [[20, 24, 7], [50, 66, 5.6], [76, 98, 8.6]], w: 7 }, // prettier-ignore
      ],
      // (the brook runs about the hollow and under this one)
      planks: [[[36, 0], [58, 0], 5.4]],
      falls: [{ at: [-58, -80, 33], to: [-50, -69, 0], w: 8 }],
      wet: [BROOK, [[-50, -61], [-38, -61]]], // prettier-ignore
      grass: (s, y, u, v) => sm(16, 26, s + 5 * noise(u / 18, v / 18)) * (hypot(u, v) < 21 ? 0.55 : 1),
      level: [
        [-126, 66, 19],
        [STUMP[0], STUMP[1], 30],
      ],
      house: [-126, 66],
      clear: [
        // (from the landing one sees the ring, and nothing stands before it)
        [0, 0, 44],
        [48, 0, 34],
        [80, 0, 34],
        [POND[0], POND[1], 22],
        [STUMP[0], STUMP[1], 50],
        [-126, 66, 25],
        [-172, -40, 12],
        [-84, -106, 16],
        [14, -94, 20],
      ],
      built: [
        [0, 0, 26],
        [POND[0], POND[1], 17],
        [STUMP[0], STUMP[1], 44],
      ],
      // prettier-ignore
      streets: [
        [[74, 0], [22, 0]],
        [[-22, 0], [-58, -20], [-84, -14], [-108, 0], [-162, 0], [-178, -28], [-160, -72], [-136, -106]],
        [[20, 24], [50, 66], [76, 98], [98, 102], [70, 118], [24, 134], [-28, 134], [-74, 108], [-98, 66], [-102, 36], [-108, 4]],
        [[-98, 66], [-112, 66]],
        // (to the foot of the way up the old tree)
        [[-102, 36], round(FROM, away(FROM) + 1)],
        // (to where one sits and looks over the sea)
        [[-108, -4], [-114, -40], [-104, -76], [-88, -100]],
        [[-6, -24], [-24, -44]],
        [[68, -8], [62, -46], [36, -92]],
      ],
      // the way up to the house on the old tree, from its foot to the balcony and indoors: whoever goes up keeps to it
      climb: [
        ...Array.from({ length: 15 }, (_, k) => FROM + ((TO + 0.06 - FROM) * k) / 14).map(w => round(w, away(w))),
        round(FACE - 0.3, 25),
        round(FACE, 21),
        round(FACE, 6),
      ],
      lamps: [[0, 0]],
      lamp: { post: 0x4a3a34, light: [0xffc46a], tall: 13 },
      dress: (M, i, { f, at, put, r, lit, beam, trunk, K, off }) => {
        const { hex, mul, mix } = b3,
          D = i.lay.dock,
          TEAL = hex(0x3fae9c),
          AMBER = hex(0xffb050),
          PALE = hex(0xd4fff4),
          ROSE = hex(0xc8507c),
          stem = hex(0xf2ead2),
          bark = hex(0x6a4c40),
          core = hex(0xa87850),
          moss = hex(0x4a9468),
          glow = lit ? 1.5 : 0,
          // a mushroom: q how large it is, c its cap. It leans a little, and what is under the cap and the dots on it have light in them
          shroom = (u, v, q, c, shine = AMBER) => {
            const [x, z] = at(u, v),
              y = f(x, z),
              a = r() * TAU,
              lean = 0.16 * q * r(),
              [X, Z] = [x + sin(a) * lean, z + cos(a) * lean],
              t = q * (1.05 + r() * 0.4),
              n = M.stands.length;
            beam([x, y - 0.6, z], [X, y + t, Z], 0.24 * q, 0.15 * q, stem);
            M.lathe(X, Z, [[0.12 * q, y + t * 0.86], [0.74 * q, y + t]], 10, mix(stem, shine, 0.55), { flat: true, kind: glow, cap: false }); // prettier-ignore
            M.lathe(X, Z, [[0.72 * q, y + t - 0.02 * q], [0.86 * q, y + t + 0.1 * q], [0.74 * q, y + t + 0.4 * q], [0.4 * q, y + t + 0.66 * q], [0.03, y + t + 0.74 * q]], 10, k => mul(c, 0.8 + 0.3 * k), {}); // prettier-ignore
            if (q > 2)
              for (let k = 0; k < 6; k++) {
                const w = a + (k / 6) * TAU,
                  e = k % 2 ? 0.7 : 0.42;
                M.ball(X + sin(w) * e * q, y + t + (e > 0.5 ? 0.46 : 0.65) * q, Z + cos(w) * e * q, 0.11 * q, 0.07 * q, 0.11 * q, PALE, { kind: lit ? 1.5 : 1, seg: 6, rows: 4 }); // prettier-ignore
              }
            M.stands.length = n;
            if (q > 3.4) trunk(x, z, 0.26 * q);
          };

        // ---- the ring. It is open to the landing, and behind, where the way goes up
        for (let k = 0; k < 18; k++) {
          const a = ((k + 0.5) / 18) * TAU;
          if (min(abs(a), abs(a - TAU), abs(a - PI), abs(a - 0.87)) < 0.3) continue;
          const d = 20 + (r() - 0.5) * 1.6;
          shroom(cos(a) * d, sin(a) * d, 3.2 + r() * 2.6, k % 3 === 1 ? AMBER.map(c => c * 0.86) : TEAL);
          if (r() < 0.8) shroom(cos(a + 0.13) * (d + 3), sin(a + 0.13) * (d + 3), 1.1 + r() * 0.8, TEAL);
        }
        // a log at the lookout, to sit on: it lies toward the bay and the islands in the south
        {
          const [x, z] = at(-82, -106),
            y = f(x, z),
            n = M.stands.length;
          beam([x - 6, y + 2.2, z - 3], [x + 6, y + 2.2, z + 3], 2, 1.8, mix(bark, moss, 0.25));
          M.stands.length = n;
        }
        // ---- the glade in the west (CogDot's): open in the middle, two families of small ones at its edge, and a low rock that looks out over the water. No lamp, and the way ends before it
        for (const [u, v, c] of [[26, -104, TEAL], [0, -84, ROSE]])
          for (let q = 0; q < 5; q++) shroom(u + (r() - 0.5) * 9, v + (r() - 0.5) * 9, 0.7 + r() * (q ? 0.8 : 1.5), c, PALE); // prettier-ignore
        put(8, -106, 5, 3.4, 2.6, 0.2, 0, 0.8);
        // the stone to sit on
        put(9, -9, 3.4, 2.6, 3.2, 0.5, 0, 0.8);

        // ---- others, in families along the ways, so that one finds back to it at night
        i.lay.streets.forEach((L, n) => {
          let d = 8;
          for (let k = 1; k < L.length; k++) {
            const [a, b] = [L[k - 1], L[k]],
              l = hypot(b[0] - a[0], b[1] - a[1]);
            for (; d < l; d += 19 + r() * 8) {
              const e = (r() < 0.5 ? -1 : 1) * (9.5 + r() * 3),
                u = a[0] + ((b[0] - a[0]) * d) / l - ((b[1] - a[1]) * e) / l,
                v = a[1] + ((b[1] - a[1]) * d) / l + ((b[0] - a[0]) * e) / l;
              if (!n || hypot(u, v) < 30 || hypot(u - STUMP[0], v - STUMP[1]) < 34 || i.lay.s(u, v) < 9) continue;
              if (hypot(u + 126, v - 66) < 24 || i.lay.streets.some(W => line(u, v, W) < 7)) continue;
              const [x, z] = at(u, v),
                y = f(x, z);
              if (y < 2 || hypot(f(x + 3, z) - y, f(x, z + 3) - y) > 1.8) continue;
              const c = [TEAL, AMBER.map(c => c * 0.86), ROSE][(r() * 3) | 0];
              for (let q = 0; q < 4; q++) shroom(u + (r() - 0.5) * 6, v + (r() - 0.5) * 6, q ? 0.8 + r() * 0.9 : 1.8 + r() * 1.3, c); // prettier-ignore
            }
            d -= l;
          }
        });

        // ---- what is left of the tree: hollow, open before and behind, and higher on one side than on the other
        {
          const [X, Z] = at(...STUMP),
            y = f(X, Z),
            n = 56,
            DOOR = 9.5,
            INNER = 17,
            // (w: round it, 0 to the front)
            to = (w, d, h) => [X + sin(w + D) * d, y + h, Z + cos(w + D) * d],
            out = w => [sin(w + D), 0.1, cos(w + D)],
            into = w => [-sin(w + D), 0, -cos(w + D)],
            wide = (w, h) =>
              23 + 13 * exp(-max(0, h) / 10) * (0.75 + 0.35 * sin(w * 7 + 1)) + 1.1 * sin(w * 13) - h * 0.02,
            // (where the house stands on it, it is sawn off level)
            top = w => {
              const t = 58 + 22 * cos(w - 2.2) + 7 * noise(cos(w) * 5 + 20, sin(w) * 5) + 5 * sin(w * 11),
                e = abs(((((w - FACE + PI) % TAU) + TAU) % TAU) - PI);
              return e < 0.98 ? UP - 0.8 : e < 1.5 ? max(t, UP + 7) : t;
            },
            // where the wall begins over the ground: over the doors in an arch
            sill = w => {
              const e = abs(sin(w)) * 26;
              return e < DOOR ? 14 + 13 * sqrt(1 - (e / DOOR) ** 2) : -4;
            },
            H = [0, 0.05, 0.13, 0.24, 0.42, 0.66, 1];
          for (let k = 0; k < n; k++) {
            const [a, b] = [(k / n) * TAU, ((k + 1) / n) * TAU],
              m = (a + b) / 2,
              [sa, sb, ta, tb] = [sill(a), sill(b), top(a), top(b)],
              tone = 0.82 + 0.3 * abs(sin(m * 6.5)) + r() * 0.08;
            for (let q = 1; q < H.length; q++) {
              const h = (s, t, k) => s + (t - s) * H[k],
                [a0, a1, b0, b1] = [h(sa, ta, q - 1), h(sa, ta, q), h(sb, tb, q - 1), h(sb, tb, q)],
                green = max(0, 0.75 - a1 / 26) * (0.5 + 0.5 * noise(m * 4, q));
              M.quad(to(a, wide(a, a0), a0), to(b, wide(b, b0), b0), to(b, wide(b, b1), b1), to(a, wide(a, a1), a1), mul(mix(bark, moss, max(0, green)), tone), 0, 0, out(m)); // prettier-ignore
              M.quad(to(b, INNER, b0), to(a, INNER, a0), to(a, INNER, a1), to(b, INNER, b1), mul(core, 0.42 + 0.34 * H[q]), 0, 0, into(m)); // prettier-ignore
            }
            M.quad(to(a, wide(a, ta), ta), to(b, wide(b, tb), tb), to(b, INNER, tb), to(a, INNER, ta), mul(k % 3 ? core : moss, 1.05), 0, 0, [0, 1, 0]); // prettier-ignore
            // (how thick the wall is, where the doors are cut out of it)
            if (sa > 0 || sb > 0) M.sides([to(a, INNER, sa), to(b, INNER, sb), to(b, wide(b, sb), sb), to(a, wide(a, sa), sa)], mul(core, 0.62), mul(core, 0.62)); // prettier-ignore
            if (abs(sin(m)) * 24 > DOOR + 4) {
              const [x, , z] = to(m, 21, 0);
              M.stands.push([x, z, 4, y - 5, y + min(56, max(ta, tb))]);
            }
          }
          // its roots
          const HUT = at(-126, 66);
          for (let k = 0; k < 11; k++) {
            const w = (k / 11) * TAU + 0.28;
            // (nor where the way up begins)
            if (abs(sin(w)) < 0.52 || (w > 0.6 && w < 1.6)) continue;
            let p = to(w, 27, 9),
              q = 5;
            for (let e = 1; e < 6; e++) {
              const s = to(w + sin(e * 1.7 + k) * 0.07 * e, 27 + e * 6.5, 0);
              // (one of them ends beside the hut, and not so near that somebody indoors could pull themselves up on it through the wall)
              if (hypot(s[0] - HUT[0], s[2] - HUT[1]) < 33) break;
              s[1] = f(s[0], s[2]) + [0, 4.4, 2.6, 1.5, 0.7, -1.2][e];
              if (s[1] < y - 9) break;
              const c = M.stands.length;
              beam(p, s, q, q * 0.76, mul(mix(bark, moss, 0.18 + 0.09 * e), 0.9 + r() * 0.2));
              M.stands.length = c;
              p = s;
              q *= 0.76;
            }
          }
          // the shelves that grow on it, one over another, and round it as they go up. At night they are what is seen from the sea
          const DIM = lit ? 0.42 : 1; // (the lamp in the ring stays the brightest thing on the island)
          const shelf = (w, h, q, c) => {
            const o = wide(w, h) - 1.5,
              m = 9,
              p = (k, e, d) => {
                const t = (k / m) * PI - PI / 2,
                  g = o + cos(t) * q * e,
                  s = sin(t) * q * 1.25 * e;
                return [X + sin(w + D) * g + cos(w + D) * s, y + h + d, Z + cos(w + D) * g - sin(w + D) * s];
              };
            for (let k = 0; k < m; k++) {
              M.quad(p(k, 0, 0.16 * q), p(k + 1, 0, 0.16 * q), p(k + 1, 0.72, 0.1 * q), p(k, 0.72, 0.1 * q), c, 0, 0, [0, 1, 0]); // prettier-ignore
              M.quad(p(k, 0.72, 0.1 * q), p(k + 1, 0.72, 0.1 * q), p(k + 1, 1, -0.04 * q), p(k, 1, -0.04 * q), mix(c, stem, 0.6), 0, 0, [0, 1, 0]); // prettier-ignore
              const t = ((k + 0.5) / m) * PI - PI / 2,
                N = [sin(w + D + t), -0.4, cos(w + D + t)];
              M.quad(p(k, 1, -0.04 * q), p(k + 1, 1, -0.04 * q), p(k + 1, 0.93, -0.15 * q), p(k, 0.93, -0.15 * q), mul(AMBER, DIM), glow, 0, N); // prettier-ignore
              M.quad(p(k, 0.93, -0.15 * q), p(k + 1, 0.93, -0.15 * q), p(k + 1, 0, -0.42 * q), p(k, 0, -0.42 * q), mul(mix(AMBER, stem, 0.35), DIM), glow, 0, [N[0] * 0.4, -1, N[2] * 0.4]); // prettier-ignore
            }
          };
          const RUST = hex(0xb8683c);
          // (the first time round they carry the way up; higher than that they are over the heads of whoever is on it)
          for (let k = 0; k < 9; k++) {
            const w = 1.4 + k * 0.42,
              h = rise(w) - 3.4;
            if (w > TO - 0.1 || (abs(sin(w)) * 26 < 15.5 && h < 32)) continue;
            shelf(w, h, 8.6 - k * 0.2, mix(RUST, ROSE, (k % 4) / 5));
          }
          for (const [w, h, q] of [[1.15, 44, 6.4], [1.6, 51, 6], [2.05, 57, 5.4], [2.5, 62, 4.8], [2.95, 62, 4.2], [0.62, 36, 6], [0.5, 44, 4.6], [-1.5, 12, 7], [-1.62, 19, 5.4], [-1.05, 26, 5]]) if (h < top(w) - 5) shelf(w, h, q, mix(RUST, ROSE, 0.25)); // prettier-ignore
          // inside: small ones along the wall, and what fell in from above
          for (let k = 0; k < 16; k++) {
            const a = (k / 16) * TAU + 0.2;
            if (abs(sin(a)) < 0.6) continue;
            const d = 13.6 + r() * 1.6;
            shroom(STUMP[0] + cos(a) * d, STUMP[1] + sin(a) * d, 0.9 + r() * 1.1, k % 2 ? TEAL : ROSE, PALE);
          }
          // and a young tree up on its edge, for which there was room now
          const w = 0.82,
            c = M.stands.length,
            [x, h, z] = to(w, 20, top(w) - 0.5);
          beam([x, h - 1, z], [x + 0.8, h + 10, z], 0.9, 0.5, mul(bark, 1.2));
          for (const [a, b, e, q] of [[0.8, 13, 0, 5], [-2.6, 10.4, 1.6, 3.6], [3.8, 10.8, -1.4, 3.8]]) M.ball(x + a, h + b, z + e, q, q * 0.84, q, k => mul(hex(0x7cc46a), 0.7 + 0.45 * k), { seg: 8, rows: 6, jag: 0.1, flat: true, kind: 2, num: 0.16 }); // prettier-ignore
          for (const e of [-0.16, 0.12]) beam([x, h + 1, z], to(w + e, wide(w + e, top(w) - 9) + 0.4, top(w) - 12), 0.8, 0.3, mul(bark, 1.2)); // prettier-ignore
          M.stands.length = c;
          lodge(M, { X, Z, y, D, f, beam, wall: wide, wood: core, lit, dim: DIM });
        }
      },
    };
  })(),
);
