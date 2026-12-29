// What stands in the open sea between the islands: great rocks (an arch, a needle, a fin, a stack that the water has eaten thin, teeth), and ships that came to grief on some of them. They are there to be steered by and to be looked at; nothing is to be had from them, and nothing is kept.
// Where they stand follows from where they are and nothing else, so everybody has the same ones. An island laid near one takes its place. Drawn by themselves, not with the land (that is full: land.js), so the land and its worker know nothing of them.
// isles.js calls start, tick, scene. MARKS.hit(x, z, r): does it stand there (boats, swimmers), MARKS.list: [{x, z, yaw, k, how: its shape, wreck, tops: where a gull can sit}]. wild.js has the gulls over them. Author: wingnut.
"use strict";
const MARKS = (() => {
  const { add, sub, mul, mix, cross, norm, dot, smooth: sm, hex: hx } = b3,
    TAU = Math.PI * 2,
    FOAM = [0.84, 0.92, 0.95],
    FLAT = { s: 0 },
    // one to a square so wide, somewhere in it
    STEP = 1080,
    FAR = HANDS.phone ? 2100 : 2900,
    FOOT = -58; // (how far down they go: past where anybody dives)
  let H = null,
    A = null,
    T = 0,
    list = [],
    by = "",
    about = [],
    askT = 0,
    drops = [],
    moan = 4;
  const wrecks = () => about.filter(q => q.wreck);
  const hash = (...n) => {
      const x = Math.sin(n.reduce((s, v, i) => s + v * [12.9898, 78.233, 37.719, 4.581][i], 1.7)) * 43758.5453;
      return x - Math.floor(x);
    },
    noise = (x, y, s) => {
      const i = Math.floor(x),
        j = Math.floor(y),
        u = x - i,
        v = y - j,
        a = u * u * (3 - 2 * u),
        b = v * v * (3 - 2 * v);
      return (
        (hash(i, j, s) * (1 - a) + hash(i + 1, j, s) * a) * (1 - b) +
        (hash(i, j + 1, s) * (1 - a) + hash(i + 1, j + 1, s) * a) * b
      );
    };
  // ---- rock. Colours: of its beds, light and dark, and of what grows on top
  const LIME = [hx(0xd8ccb0), hx(0xa89c8c), hx(0x7da858)],
    RUST = [hx(0xd09a6c), hx(0x94604c), hx(0x9aa050)],
    SLATE = [hx(0x8c92a0), hx(0x5c6072), hx(0x6c9468)];
  // a length of rock along a line of points (y: over the sea). wide(u): half as wide there, thick: its depth against that. It lies in beds: some stand out, others are eaten away
  const stone = (M, L, wide, { thick = 0.8, seg = 11, rows = 22, seed = 1, hue = LIME, turn = 0 } = {}) => {
    const n = L.length - 1,
      side = [Math.sin(turn), 0, Math.cos(turn)],
      at = u => {
        const k = Math.min(n - 1e-6, u * n),
          i = k | 0,
          f = k - i,
          [a, b, c, d] = [L[Math.max(0, i - 1)], L[i], L[i + 1], L[Math.min(n, i + 2)]];
        return b.map((v, q) => v + 0.5 * f * (c[q] - a[q] + f * (2 * a[q] - 5 * v + 4 * c[q] - d[q] + f * (3 * (v - c[q]) + d[q] - a[q])))); // prettier-ignore
      },
      G = [];
    for (let j = 0; j <= rows; j++) {
      const u = j / rows,
        c = at(u),
        d = norm(sub(at(Math.min(1, u + 0.02)), at(Math.max(0, u - 0.02)))),
        x = norm(cross(side, d)),
        r = wide(u),
        ring = [];
      for (let i = 0; i < seg; i++) {
        const a = (i / seg) * TAU + seed,
          p = add(c, add(mul(x, Math.cos(a) * r), mul(side, Math.sin(a) * r * thick))),
          y = p[1] + (p[0] + p[2]) * 0.14 + 5 * noise(p[0] * 0.05, p[2] * 0.05, seed),
          b = Math.floor(y / 8.5),
          // (one bed in three stands back, each as far as it likes; and the more it lies across the way the rock goes, the less there is of it)
          ledge = (hash(b, seed, 7) < 0.36 ? -0.17 * hash(b, seed, 8) : 0.05 * hash(b, seed, 9)) * Math.abs(d[1]),
          // (faces, as if pieces had split off: steps, and not swellings)
          q = noise(Math.cos(a) * 1.7 + 5, Math.sin(a) * 1.7 + p[1] * 0.036, seed),
          k =
            0.74 +
            0.34 * (0.45 * q + (0.55 * Math.round(q * 5)) / 5) +
            0.2 * noise(Math.cos(a) * 4 + 9, p[1] * 0.09 + Math.sin(a) * 4, seed + 1) -
            // (cracks from top to bottom, where the frost got in)
            0.24 * sm(0.6, 0.84, noise(Math.cos(a) * 3.6 + 20, Math.sin(a) * 3.6 + p[1] * 0.012, seed + 2)) +
            ledge +
            // (the sea has eaten into it where it stands, and what is under water is broad)
            0.22 * sm(-4, -24, p[1]) -
            0.15 * Math.exp(-(((p[1] - 2.4) / 3.6) ** 2));
        ring.push(add(c, mul(sub(p, c), k)));
      }
      G.push([c, ring]);
    }
    const face = (a, b, c, m) => {
      let n = cross(sub(b, a), sub(c, a));
      if (Math.hypot(...n) < 1e-4) return;
      n = norm(n);
      const o = mul(add(add(a, b), c), 1 / 3);
      if (dot(n, sub(o, m)) < 0) (([b, c] = [c, b]), (n = mul(n, -1)));
      const y = o[1],
        bed = Math.floor(y / 8.5 + (o[0] + o[2]) * 0.0165 + 0.6 * noise(o[0] * 0.05, o[2] * 0.05, seed));
      let q = mix(hue[0], hue[1], 0.15 + 0.7 * hash(bed, seed));
      q = mul(q, 0.9 + 0.2 * hash(Math.round(o[0] * 3), Math.round(y * 3), Math.round(o[2] * 3)));
      // on top something grows, or gulls have sat there; at the foot it is dark and wet, with weed; and under water it goes over into coral
      if (n[1] > 0.62 && y > 17) q = mix(q, hash(bed, seed, 3) < 0.7 ? hue[2] : [0.9, 0.89, 0.84], 0.85);
      if (y < 7) q = mul(q, 1 - 0.5 * sm(7, 3.4, y));
      if (y < 3 && y > -3) q = mix(q, hx(0x35563a), 0.65 * sm(3, 0.6, y));
      if (y < -3) {
        q = mix(q, hx(0x4c6c70), 0.6);
        const g = hash(Math.round(o[0]), Math.round(y), Math.round(o[2]));
        if (g > 0.8) q = mul(mix(q, [hx(0xf07a6c), hx(0xe8a848), hx(0xb080d8), hx(0x58c0a8)][Math.floor((g - 0.8) * 20) & 3], 0.75), 0.9); // prettier-ignore
      }
      M.tri(a, b, c, q, 0, 0, n);
    };
    for (let j = 0; j < rows; j++) {
      const [c0, R0] = G[j],
        [c1, R1] = G[j + 1],
        m = mul(add(c0, c1), 0.5);
      for (let i = 0; i < seg; i++) {
        const k = (i + 1) % seg;
        face(R0[i], R0[k], R1[k], m);
        face(R0[i], R1[k], R1[i], m);
      }
    }
    const [c, R] = G[rows],
      m = sub(c, mul(norm(sub(c, G[rows - 1][0])), 3));
    for (let i = 0; i < seg; i++) face(c, R[i], R[(i + 1) % seg], m);
  };
  // up from the depths to so high, leaning so far by the time it is up there
  const post = (M, x, z, h, r, o = {}) => {
    const [lx, lz] = o.lean || [0, 0];
    stone(
      M,
      [0, 0.3, 0.55, 0.8, 1].map(u => {
        const y = FOOT + (h - FOOT) * u,
          v = Math.max(0, y / h) ** 1.5;
        return [x + lx * v, y, z + lz * v];
      }),
      u => {
        const y = FOOT + (h - FOOT) * u,
          v = Math.max(0, y / h);
        return r * (y < 0 ? 1 + 0.9 * sm(0, FOOT, y) : (o.form || (q => 1 - 0.72 * q ** 1.4))(v)) * (1 - 0.6 * sm(0.93, 1, v) * (o.flat ? 0.4 : 1)); // prettier-ignore
      },
      o,
    );
  };
  // each: what draws it, [x, z, how wide] of what one runs into, and where a gull sits
  const ROCKS = {
    arch: {
      often: 3,
      hit: [[-53, 0, 17], [47, 3, 14], [-74, 16, 9], [66, -9, 6]], // prettier-ignore
      tops: [[-22, 61, 0], [8, 62, 1], [-62, 21, 16]], // prettier-ignore
      make: M => {
        stone(
          M,
          [[-64, FOOT, 0], [-55, -14, 0], [-51, 18, 0], [-42, 46, 1], [-20, 64, 2], [6, 66, 2], [30, 50, 1], [43, 24, 2], [47, 0, 3], [54, FOOT, 4]], // prettier-ignore
          u => 7.2 + 9 * Math.abs(u - 0.5) + 9 * sm(0.24, 0, u) + 8 * sm(0.8, 1, u) + 2.6 * Math.sin(u * 13) + 5 * Math.exp(-(((u - 0.36) / 0.07) ** 2)), // prettier-ignore
          { thick: 1.15, seg: 16, rows: 64, seed: 3, hue: LIME },
        );
        post(M, -74, 16, 27, 10, { seed: 5, rows: 12, seg: 8, hue: LIME, lean: [-3, 2] });
        post(M, 66, -9, 13, 6, { seed: 8, rows: 10, seg: 7, hue: LIME });
      },
    },
    needle: {
      often: 3,
      hit: [[0, 0, 17], [21, 12, 9], [-17, 19, 6]], // prettier-ignore
      tops: [[13, 88, 5], [22, 39, 14]], // prettier-ignore
      make: M => {
        post(M, 0, 0, 90, 17, {
          seed: 2,
          rows: 46,
          seg: 18,
          hue: SLATE,
          lean: [13, 5],
          form: q => 1 - 0.8 * q ** 0.75,
        });
        post(M, 21, 12, 40, 10, { seed: 6, rows: 26, seg: 13, hue: SLATE, lean: [3, 4] });
        post(M, -17, 19, 17, 7, { seed: 9, rows: 12, seg: 8, hue: SLATE });
      },
    },
    stack: {
      // (stands on a foot half as wide as itself)
      often: 2,
      hit: [[0, 0, 15]],
      tops: [[4, 57, 3], [-8, 57, -4]], // prettier-ignore
      make: M => {
        post(M, 0, 0, 57, 14, { seed: 4, rows: 40, seg: 18, hue: RUST, flat: 1, form: q => 0.86 + 0.95 * sm(0.12, 0.62, q) }); // prettier-ignore
        const r = b3.rnd(5);
        M.seed = r;
        for (let k = 0; k < 16; k++) {
          const a = r() * TAU,
            d = Math.sqrt(r()) * 15;
          M.ball(Math.cos(a) * d, 56 + r() * 2, Math.sin(a) * d * 0.8, 3 + r() * 3, 2.4 + r() * 2.6, 3 + r() * 3, mix(hx(0x4c8848), hx(0x8cb050), r()), { seg: 7, rows: 4, flat: true, jag: 0.16 }); // prettier-ignore
        }
      },
    },
    fin: {
      // (three blades that lean one way, the way the wind comes)
      often: 3,
      hit: [[-16, 0, 13], [3, 2, 13], [20, 3, 11], [44, 14, 8], [-40, -10, 6]], // prettier-ignore
      tops: [[24, 62, 6], [55, 32, 17]], // prettier-ignore
      make: M => {
        post(M, 0, 0, 64, 27, { seed: 7, thick: 0.42, rows: 38, seg: 18, hue: RUST, lean: [28, 8], form: q => 1 - 0.78 * q ** 1.1 }); // prettier-ignore
        post(M, 44, 14, 34, 14, { seed: 11, thick: 0.5, rows: 26, seg: 13, hue: RUST, lean: [14, 4] });
        post(M, -40, -10, 15, 9, { seed: 13, thick: 0.6, rows: 12, seg: 8, hue: RUST, lean: [7, 2] });
      },
    },
    teeth: {
      often: 2,
      hit: [[-34, 6, 8], [-13, -4, 10], [10, 3, 8], [31, -5, 7], [50, 4, 5]], // prettier-ignore
      tops: [[-12, 30, -4], [33, 21, -5]], // prettier-ignore
      make: M =>
        [
          [-34, 6, 18, 8],
          [-13, -4, 31, 11],
          [10, 3, 13, 9],
          [31, -5, 22, 8],
          [50, 4, 9, 6],
        ].forEach(([x, z, h, r], k) =>
          // prettier-ignore
          post(M, x, z, h, r, { seed: 14 + k, rows: 20, seg: 11, hue: SLATE, lean: [(k % 2 ? 3 : -2) + 1, 2] }),
        ),
    },
  };
  // ---- ships. A hull of ribs and strakes, laid out along z (the stern at -46, the bow at 46), whole or only from `from` to `to`, where it broke; the ribs stand out past the planks there. gone: how many planks it has lost
  const OAK = [hx(0x8a6244), hx(0x6c4a36), hx(0x57402f)],
    WORN = hx(0x9a8a70),
    SAIL = [hx(0xe4dcc4), hx(0xc4b898)];
  const timber = (M, L, r, c, seg = 5) => {
    for (let k = 0; k + 1 < L.length; k++) {
      const d = norm(sub(L[k + 1], L[k])),
        x = norm(cross(Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], d)),
        y = cross(d, x),
        P = (p, i, w) => add(p, add(mul(x, Math.cos((i / seg) * TAU) * w), mul(y, Math.sin((i / seg) * TAU) * w))),
        [a, b] = Array.isArray(r) ? [r[0] + ((r[1] - r[0]) * k) / (L.length - 1), r[0] + ((r[1] - r[0]) * (k + 1)) / (L.length - 1)] : [r, r]; // prettier-ignore
      for (let i = 0; i < seg; i++) M.quad(P(L[k], i, a), P(L[k], i + 1, a), P(L[k + 1], i + 1, b), P(L[k + 1], i, b), mul(c, 0.86 + 0.2 * ((i % 2) + 0))); // prettier-ignore
      if (k + 2 === L.length) for (let i = 0; i < seg; i++) M.tri(L[k + 1], P(L[k + 1], i, b), P(L[k + 1], i + 1, b), mul(c, 1.1)); // prettier-ignore
    }
  };
  const ship = (M, from, to, gone, seed) => {
    const r = b3.rnd(seed),
      N = 8,
      // half as wide there, how high its side goes, how deep its keel
      wide = z => 11.5 * Math.min(1, ((47.5 - z) / 34) ** 0.62) * (0.8 + 0.2 * sm(-46, -20, z)),
      top = z => 9 + 5 * sm(-6, -40, z) + 3.4 * sm(18, 46, z),
      keel = z => -9 + 12 * sm(24, 47, z) ** 2 + 4 * sm(-34, -46, z),
      // u: 0 the keel, 1 the rail
      at = (z, u, s) => [s * wide(z) * Math.sin(Math.min(1, u * 1.25) * Math.PI * 0.5) ** 0.72 * (1 - 0.08 * u), keel(z) + (top(z) - keel(z)) * u, z], // prettier-ignore
      S = 4.6;
    for (const s of [1, -1])
      for (let j = 0; j < N; j++) {
        // (each strake ends somewhere else)
        const a = from <= -46 ? from : from + r() * 13,
          b = to >= 46 ? to : to - r() * 13;
        for (let z = a; z < b - 0.4; z += S) {
          const e = Math.min(b, z + S),
            broke = (from > -46 && z < from + 20) || (to < 46 && z > to - 20);
          if (r() < gone * (broke ? 2.2 : 1)) continue;
          const c = mul(mix(OAK[(j + (seed & 1)) % 3], WORN, 0.25 * r() + (j > 5 ? 0.15 : 0)), 0.88 + 0.2 * r()),
            g = 0.012,
            P = [at(z, j / N + g, s), at(e, j / N + g, s), at(e, (j + 1) / N - g, s), at(z, (j + 1) / N - g, s)];
          if (s < 0) P.reverse();
          M.sides(P, j === N - 2 ? mix(c, hx(0xb04038), 0.55) : c, mul(c, 0.55), { gap: 0.55 });
        }
      }
    for (let z = Math.max(-44, from - 7); z <= Math.min(44, to + 7); z += 5.6)
      for (const s of [1, -1]) {
        const past = z < from || z > to,
          m = past ? 0.5 + 0.45 * r() : 1.04;
        timber(M, [0, 0.18, 0.4, 0.62, 0.82, 1].map(u => mul(at(z, u * m, s), 1)).map(p => [p[0] * 0.93, p[1] + 0.3, p[2]]), 0.62, mul(OAK[1], 0.9), 4); // prettier-ignore
      }
    // the keel, the rail, and what is left of the deck
    const zs = Array.from({ length: 12 }, (_, k) => Math.max(-46, from - 9) + (k / 11) * (Math.min(46.8, to + 9) - Math.max(-46, from - 9))); // prettier-ignore
    timber(M, zs.map(z => [0, keel(z) - 0.4, z]), 1.1, OAK[2]); // prettier-ignore
    for (const s of [1, -1]) timber(M, zs.filter(z => z >= from + 3 && z <= to - 3).map(z => at(z, 1, s)), 0.75, mul(OAK[0], 0.8)); // prettier-ignore
    for (let z = from + 5; z < to - 4; z += 2.2)
      if (r() > gone * 1.6) {
        const w = wide(z) * 0.88,
          y = top(z) - 3.4,
          c = mul(mix(WORN, OAK[0], 0.4 * r()), 0.85 + 0.25 * r()),
          a = r() < 0.2 ? w * (r() - 0.3) : -w;
        M.sides([[a, y, z + 2], [w, y, z + 2], [w, y, z], [a, y, z]], c, mul(c, 0.5), { gap: 0.4 }); // prettier-ignore
      }
    if (from <= -46) {
      // the stern: flat, with a row of windows, and one of them has a light in it
      const E = [0.12, 0.34, 0.56, 0.78, 1];
      for (let k = 0; k < 4; k++) {
        const [a, b, c, d] = [at(-46, E[k], -1), at(-46, E[k], 1), at(-46, E[k + 1], 1), at(-46, E[k + 1], -1)];
        M.sides([b, a, d, c], mul(OAK[k % 3], 1), mul(OAK[2], 0.6), { gap: 0.6 });
      }
      for (const x of [-6, -2, 2, 6]) M.box(x, top(-46) - 7.6, -46.3, 2.6, 3.6, 0.8, x === 2 ? hx(0xffd27a) : hx(0x2c3440), x === 2 ? 1.25 : 0); // prettier-ignore
      M.box(0, top(-46) - 9, -46.5, 17, 0.9, 1.2, hx(0xc89a48));
      M.box(0, top(-46) - 0.4, -46.5, 20, 1.3, 1.4, hx(0xc89a48));
    }
    if (to >= 46) timber(M, [[0, top(44) - 2, 40], [0, top(46) + 8, 66]], [1.1, 0.45], OAK[0]); // prettier-ignore
    return { at, top, r };
  };
  // a mast with a yard across it and what the wind has left of the sail
  const mast = (M, foot, head, wide, r, bare) => {
    const d = sub(head, foot),
      at = u => add(foot, mul(d, u)),
      up = norm(d),
      x = norm(cross(up, [0, 0, 1]));
    timber(M, [foot, at(0.5), head], [1.25, 0.6], mul(OAK[0], 0.95), 6);
    for (const [u, w] of [
      [0.84, wide * 0.72],
      [0.5, wide],
    ]) {
      const c = at(u),
        tip = (u < 0.6 ? 0.22 : -0.12) * w;
      timber(M, [add(add(c, mul(x, -w)), mul(up, -tip)), c, add(add(c, mul(x, w)), mul(up, tip))], 0.55, OAK[1], 4);
      if (bare) continue;
      const n = 9,
        rows = 5,
        deep = Math.hypot(...d) * 0.29,
        P = (i, j) => {
          const s = (i / n) * 2 - 1,
            v = j / rows;
          return add(add(add(c, mul(x, s * w * 0.94)), mul(up, s * tip - v * deep)), [0, 0, 0.8 + 3.4 * Math.sin(v * 2.6) * (1 - s * s * 0.6)]); // prettier-ignore
        };
      for (let i = 0; i < n; i++) {
        const l = 1 + Math.floor(r() * rows * 1.15);
        for (let j = 0; j < Math.min(rows, l); j++) {
          if (r() < 0.12) continue;
          const q = mul(mix(SAIL[0], SAIL[1], r()), 0.92 + 0.1 * r()),
            a = P(i, j),
            b = P(i + 1, j),
            e = P(i + 1, j + 1),
            f = P(i, j + 1);
          // (the lowest of each strip hangs down in a point)
          if (j === l - 1) M.sides([f, b, a], q, mul(q, 0.8), { kind: 2, num: [0.5 + j * 0.2, 0.2 + j * 0.2, 0.2 + j * 0.2] }); // prettier-ignore
          else M.sides([f, e, b, a], q, mul(q, 0.8), { kind: 2, num: [0.4 + j * 0.2, 0.4 + j * 0.2, 0.2 + j * 0.2, 0.2 + j * 0.2] }); // prettier-ignore
        }
      }
    }
    // (a few lines still hold it)
    for (const s of [1, -1]) timber(M, [at(0.93), add(foot, add(mul(x, s * 10), [0, 0, -9]))], 0.14, hx(0x4c4438), 3);
  };
  // What she ran on: a shelf that the sea washes over, low, broken at its edge and dark with weed, and the rocks on it that hold her. L: [x, z, how high, how wide]
  const shelf = (M, seed, L) =>
    L.forEach(([x, z, h, r], k) => post(M, x, z, h, r, { seed: seed + k * 2, rows: 16, seg: 15, hue: SLATE, flat: 1, thick: 0.8, turn: k * 1.3, form: q => 1.05 - 0.2 * q })); // prettier-ignore
  const reef = (M, seed, L) =>
    L.forEach(([x, z, h, r], k) => post(M, x, z, h, r, { seed: seed + k, rows: 18, seg: 10, hue: k % 2 ? LIME : SLATE, lean: [r * 0.2, r * 0.1] })); // prettier-ignore
  // tip: how she lies: [how far she is raised, how far her bow points down, how far she leans]. foot: what stays level about her
  const WRECKS = {
    stern: {
      // she went down by the head: her stern stands up out of the water, and the mast of her other half beside it
      tip: [9, 0.36, 0.24],
      hit: [[0, -30, 19], [0, -8, 25], [4, 16, 19], [27, 30, 9], [-27, 4, 9]], // prettier-ignore
      tops: [[0, 40, -34], [23, 32, 33]], // prettier-ignore
      make: M => {
        const { r } = ship(M, -46, 4, 0.07, 3);
        mast(M, [0, 2, -16], [2, 50, -20], 15, r);
      },
      foot: M => {
        const r = b3.rnd(9);
        shelf(M, 51, [
          [0, -10, 2.6, 27],
          [6, 16, 1.6, 20],
          [-14, -30, 1.9, 15],
        ]);
        reef(M, 21, [[-17, -14, 13, 9], [-27, 4, 6, 9], [16, -24, 11, 8], [14, -4, 7, 9], [-9, 12, 8, 8], [27, 30, 5, 8], [4, 27, 4, 7]]); // prettier-ignore
        mast(M, [16, -14, 26], [25, 34, 34], 11, r);
        adrift(M, r, 30);
      },
    },
    bow: {
      // her bow on the rocks, her bowsprit at the sky
      tip: [9, -0.33, -0.24],
      hit: [[0, 12, 25], [2, 34, 19], [-22, 22, 11], [20, 34, 10], [0, -10, 12]], // prettier-ignore
      tops: [[2, 43, 56], [-9, 41, -4]], // prettier-ignore
      make: M => {
        const { r } = ship(M, -6, 46, 0.1, 4);
        mast(M, [0, 0, 14], [-3, 46, 10], 14, r);
      },
      foot: M => {
        const r = b3.rnd(12);
        shelf(M, 61, [
          [0, 14, 2.4, 26],
          [4, 36, 1.7, 19],
        ]);
        reef(M, 31, [[-17, 24, 15, 10], [17, 30, 11, 9], [6, 46, 8, 9], [13, 8, 8, 8], [-14, 2, 6, 8], [-6, -14, 3, 7]]); // prettier-ignore
        adrift(M, r, 34);
      },
    },
    ribs: {
      // an old one, on her side: ribs, and little else
      tip: [6.5, 0.05, 0.5],
      hit: [[2, -24, 21], [0, 6, 25], [-2, 32, 18], [12, -42, 7]], // prettier-ignore
      tops: [[-14, 17, -6], [22, 16, 5]], // prettier-ignore
      make: M => {
        const { r } = ship(M, -40, 40, 0.5, 6);
        mast(M, [0, 2, 2], [6, 34, 0], 10, r, true);
      },
      foot: M => {
        shelf(M, 71, [
          [2, -22, 2.2, 22],
          [0, 6, 2.6, 25],
          [-2, 30, 1.8, 19],
        ]);
        reef(M, 41, [[22, 4, 14, 10], [-18, -22, 6, 8], [-8, 40, 9, 9], [12, -42, 4, 7], [15, 26, 7, 8]]); // prettier-ignore
        adrift(M, b3.rnd(15), 26);
      },
    },
  };
  // ---- and one that went all the way down, off some of the islands, where one can dive to her: in two halves, with a gap to swim through, and everything the sea lays on a ship
  const grown = M => {
    const v = M.v;
    for (let i = 0; i < v.length; i += 33) {
      const [x, y, z] = [v[i], v[i + 1], v[i + 2]],
        g = noise(x * 0.16 + 3, z * 0.16 + y * 0.1, 5),
        h = hash(Math.round(x * 2), Math.round(y * 2), Math.round(z * 2)),
        c = h > 0.93 ? [hx(0xf07a6c), hx(0xe8b04c), hx(0xb080d8), hx(0x60d0b8)][Math.floor(h * 400) & 3] : g > 0.52 ? hx(0x5c8c58) : hx(0x6c8480), // prettier-ignore
        k = h > 0.93 ? 0.85 : v[i + 4] > 0.3 ? 0.72 : 0.4;
      for (let j = 0; j < 3; j++)
        for (let q = 0; q < 3; q++) v[i + j * 11 + 6 + q] += (c[q] * 0.9 - v[i + j * 11 + 6 + q]) * k;
    }
  };
  const HULK = {
    aft: M => {
      const { r } = ship(M, -46, 2, 0.16, 11);
      mast(M, [0, 0, -18], [5, 25, -14], 9, r);
      grown(M);
    },
    fore: M => {
      ship(M, 6, 46, 0.24, 12);
      timber(M, [[0, 2, 16], [2, 17, 20]], [1.2, 0.9], OAK[0], 6); // prettier-ignore
      grown(M);
    },
  };
  let down = null; // where they lie: {x, z, y, yaw, hit: [x, z, r, how high]}
  const sunk = () => {
    if (down) return down;
    const I = H.isles;
    down = [];
    I.L.forEach((i, n) => {
      if (i.old || i.made || n % 3 !== 1) return;
      for (let k = 0; k < 40; k++) {
        const a = hash(n, k, 21) * TAU,
          d = i.r * 1.34 + 85 + 40 * hash(n, k, 22),
          x = i.x + Math.sin(a) * d,
          z = i.z + Math.cos(a) * d,
          yaw = hash(n, k, 23) * TAU,
          s = Math.sin(yaw),
          c = Math.cos(yaw),
          // (level enough for all of her, deep enough that boats go over, and not in the way in)
          L = [-44, -20, 4, 28, 52].map(u => SWIM.bed(x + s * u, z + c * u));
        if (Math.max(...L) > -30 || Math.min(...L) < -47 || Math.max(...L) - Math.min(...L) > 9) continue;
        if (Math.sin(a) * i.dx + Math.cos(a) * i.dz > 0.75 || (ABYSS.near && ABYSS.near(x, z, 90))) continue;
        const at = (u, v) => [x + s * u + c * v, z + c * u - s * v];
        down.push({ x, z, yaw, y: [L[1], L[3]], fore: at(12, 7), hit: [-34, -20, -7].map(u => [...at(u, 0), 9, 14]).concat([30, 44].map(u => [...at(u, 7), 8, 11])) }); // prettier-ignore
        break;
      }
    });
    return down;
  };
  // boards and a barrel or two that never got away from her
  const adrift = (M, r, R) => {
    for (let k = 0; k < 9; k++) {
      const a = r() * TAU,
        d = R * (0.6 + r() * 0.7),
        [x, z] = [Math.cos(a) * d, Math.sin(a) * d];
      if (k % 4 === 3) M.ball(x, 0.4, z, 1.8, 1.8, 2.4, hx(0x6c4a34), { seg: 8, rows: 5, flat: true });
      else M.box(x, 0.1, z, 7 + r() * 6, 0.5, 1.3, mul(WORN, 0.7 + 0.3 * r()), 0, 0, r() * 3);
    }
  };
  const made = new Map(),
    done = f => {
      const M = new B3Mesh();
      f(M);
      return A.R.mesh(Float32Array.from(M.v), new Float32Array((M.v.length / 11) * 3));
    },
    mesh = how => {
      const k = made.get(how);
      if (k) return k;
      const W = WRECKS[how],
        q = W ? [done(W.make), done(W.foot)] : [done(ROCKS[how].make)];
      made.set(how, q);
      return q;
    };
  // ---- where they stand
  const lots = Object.entries(ROCKS).flatMap(([k, v]) => Array(v.often).fill(k)),
    ships = Object.keys(WRECKS);
  const lay = () => {
    const I = H.isles,
      sig = I.L.map(i => [Math.round(i.x), Math.round(i.z), Math.round(i.r)].join()).join(";");
    if (sig === by) return;
    down = null;
    by = sig;
    list = [];
    const n = Math.ceil(I.charted / STEP);
    let w = 0;
    for (let a = -n; a <= n; a++)
      for (let b = -n; b <= n; b++) {
        const x = (a + 0.15 + 0.7 * hash(a, b, 1)) * STEP,
          z = (b + 0.15 + 0.7 * hash(a, b, 2)) * STEP;
        if (Math.hypot(x, z) > I.charted) continue;
        // (every third is a ship, and the three kinds take turns)
        const wreck = hash(a, b, 3) < 0.34,
          how = wreck ? ships[w++ % ships.length] : lots[Math.floor(hash(a, b, 4) * lots.length)],
          k = wreck ? 1.12 : 0.85 + 0.55 * hash(a, b, 5);
        if (I.L.some(i => Math.hypot(i.x - x, i.z - z) < i.r * (i.arms ? 1.5 : 1.2) + 250)) continue;
        if (ABYSS.near && ABYSS.near(x, z, 150)) continue;
        const yaw = hash(a, b, 6) * TAU,
          c = Math.cos(yaw) * k,
          s = Math.sin(yaw) * k,
          D = wreck ? WRECKS[how] : ROCKS[how];
        list.push({
          id: list.length,
          x,
          z,
          yaw,
          k,
          how,
          wreck,
          hit: D.hit.map(q => [x + c * q[0] + s * q[1], z - s * q[0] + c * q[1], q[2] * k]),
          tops: D.tops.map(q => [x + c * q[0] + s * q[2], I.SEA + q[1] * k, z - s * q[0] + c * q[2]]),
          wet: D.hit.map((_, i) => ({ up: 0, t: i })),
        });
      }
    I.reefs = list.filter(q => q.wreck).map(q => [q.x, q.z]);
    about = [];
    askT = 0;
  };
  const hit = (x, z, r = 0) => {
    for (const q of about) {
      if (Math.abs(q.x - x) > 120 || Math.abs(q.z - z) > 120) continue;
      for (const h of q.hit) if ((h[0] - x) ** 2 + (h[1] - z) ** 2 < (h[2] + r) ** 2) return true;
    }
    return false;
  };
  return {
    start: h => {
      H = h;
      A = h.api;
      by = "";
      lay();
    },
    get list() {
      return list;
    },
    hit,
    stone,
    sunk,
    // is something of a sunken one there, at that depth?
    deep: (x, z, y) => sunk().some(q => Math.abs(q.x - x) < 80 && Math.abs(q.z - z) < 80 && q.hit.some(h => (h[0] - x) ** 2 + (h[1] - z) ** 2 < h[2] ** 2 && y < q.y[0] + h[3])), // prettier-ignore
    // (for what sails anywhere, not only near whoever plays)
    any: (x, z, r) => list.some(q => q.hit.some(h => (h[0] - x) ** 2 + (h[1] - z) ** 2 < (h[2] + r) ** 2)),
    tick: dt => {
      T += dt;
      if (AWAY.on) return;
      const m = A.st.free ? { x: A.st.free.eye[0], z: A.st.free.eye[2] } : A.st.me;
      if ((askT -= dt) < 0) {
        askT = 0.6;
        lay();
        about = list.filter(q => Math.hypot(q.x - m.x, q.z - m.z) < FAR + 200);
      }
      // the swell breaks on them: foam that comes and goes with it, and where it comes up fast it is thrown into the air
      const sea = H.isles.SEA;
      for (const q of about) {
        if (Math.hypot(q.x - m.x, q.z - m.z) > 420) continue;
        for (let i = 0; i < q.hit.length; i++) {
          const [x, z, r] = q.hit[i],
            w = q.wet[i],
            up = SWELL.at(x, z),
            v = (up - w.up) / Math.max(dt, 1e-3);
          w.up = up;
          w.t -= dt;
          for (let n = 0; n < 2; n++) {
            const a = Math.random() * TAU,
              d = r * (0.86 + 0.4 * Math.random());
            WAKE.dab(x + Math.cos(a) * d, z + Math.sin(a) * d, 2 + Math.random() * 3, 0.42 + Math.min(0.55, Math.max(0, v) * 0.13)); // prettier-ignore
          }
          if (v > 1.5 && w.t < 0 && up > 0) {
            w.t = 2.6 + Math.random() * 2;
            const a0 = Math.atan2(0.6, 0.8) + Math.PI + (Math.random() - 0.5) * 1.2,
              big = Math.min(1.5, v * 0.42);
            for (let n = 0; n < 44 && drops.length < 260; n++) {
              const a = a0 + (Math.random() - 0.5) * 1.5,
                o = Math.random();
              drops.push({
                p: [x + Math.cos(a) * r, sea + up, z + Math.sin(a) * r],
                v: [Math.cos(a) * (3 + 7 * o), (9 + 17 * Math.random()) * big, Math.sin(a) * (3 + 7 * o)],
                t: 0,
                r: 0.22 + 0.42 * Math.random(),
              });
            }
            for (let n = 0; n < 5; n++) WAKE.dab(x + Math.cos(a0 + n * 0.3 - 0.6) * (r + 3), z + Math.sin(a0 + n * 0.3 - 0.6) * (r + 3), 6, 1); // prettier-ignore
            const d = Math.hypot(x - m.x, z - m.z);
            if (d < 260) SOUND.slap((1 - d / 260) * big);
          }
        }
      }
      // (one hears a wreck before one is alongside)
      if ((moan -= dt) < 0) {
        moan = 3.5 + Math.random() * 6;
        for (const q of wrecks()) {
          const d = Math.hypot(q.x - m.x, q.z - m.z);
          if (d < 190) SOUND.groan(1 - d / 190);
        }
      }
      for (let k = drops.length - 1; k >= 0; k--) {
        const q = drops[k];
        q.t += dt;
        q.v[1] -= 24 * dt;
        for (let j = 0; j < 3; j++) q.p[j] += q.v[j] * dt;
        if (q.p[1] < sea - 1) drops.splice(k, 1);
      }
    },
    scene: (s, out) => {
      const e = s.cam ? s.cam.eye : [A.st.me.x, 0, A.st.me.z],
        sea = H.isles.SEA,
        far = SWIM.under ? 260 : FAR;
      const L = [];
      for (const q of about) {
        if (Math.hypot(q.x - e[0], q.z - e[2]) > far) continue;
        const [a, b] = mesh(q.how),
          W = WRECKS[q.how],
          M = b3.trs([q.x, sea, q.z], q.yaw, q.k);
        if (!W) {
          L.push({ m: a, M });
          continue;
        }
        // (she works a little in the swell: slowly, she is heavy)
        const o = 0.012 * Math.sin(T * 0.5 + q.id);
        L.push({ m: b, M }, { m: a, M: b3.mm(M, b3.trs([0, W.tip[0] + 0.5 * Math.sin(T * 0.6 + q.id), 0], 0, 1, W.tip[1] + o * 0.6, W.tip[2] + o)) }); // prettier-ignore
      }
      if (SWIM.under)
        for (const q of sunk()) {
          if (Math.hypot(q.x - e[0], q.z - e[2]) > far) continue;
          if (!HULK.m) HULK.m = [done(HULK.aft), done(HULK.fore)];
          L.push(
            { m: HULK.m[0], M: b3.trs([q.x, q.y[0] + 6, q.z], q.yaw, 1, 0.09, 0.34) },
            { m: HULK.m[1], M: b3.trs([q.fore[0], q.y[1] + 5, q.fore[1]], q.yaw + 0.3, 1, -0.06, -0.5) },
          );
        }
      if (L.length) s.world = s.world.concat(L);
      for (const q of drops) out.dot(q.p, q.r * (1 + q.t * 0.4), FOAM, Math.min(0.72, 2.2 - q.t), FLAT);
    },
  };
})();
