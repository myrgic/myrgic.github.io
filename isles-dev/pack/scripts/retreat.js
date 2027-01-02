// Vroku's retreat on the mainland: a hollow inside a hill, with one cleft that goes into it. No road leads there and nobody is told of it. A pond, a cabin of logs, a landing stage to fish from, and a fire with something to smoke beside it. All there is to be seen of it from outside is a thread of smoke.
//   RETREAT.lie(x, z, y)   the ground there, in place of y; for mainland.js, which makes the land
//   RETREAT.build(M, {...})   what stands there, into the same mesh
//   RETREAT.offer(o), .drive(dx, dz, dt), .tick(dt), .scene(s, out), .begin()   what one does there
// Its measures are a person's: Vroku is 17 high, and if that is 1.75 m then a metre is 9.7. So a door is 21 by 10, a table 7.3, a seat 4.5, a bed 20 by 11, a step 1.7. Everything here is said in those (m). Author: wingnut
"use strict";
const RETREAT = (() => {
  const HX = b3.hex,
    { mix, mul, add, sub } = b3,
    TAU = Math.PI * 2,
    SEA = B3_ISLES.SEA,
    m = 9.7, // one metre
    C = { x: 620, z: -1500, r: 92 },
    F = SEA + 0.35 * m, // the floor of the hollow: as high over the water as a bank is
    POND = [34, -6, 40],
    // the way in: [x, z, how high]
    CLEFT = [
      [574, -1430, F],
      [530, -1402, F + 3],
      [520, -1352, F + 8],
      [474, -1322, F + 15],
      [436, -1258, F + 24],
    ],
    CABIN = { x: C.x - 48, z: C.z - 29, yaw: 1.35, w: 2.4 * m, d: 2 * m, y: F + 0.18 * m, tall: 2.45 * m },
    FIRE = [C.x + 2, C.z + 52],
    clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
    sm = (a, b, v) => {
      const t = clamp((v - a) / (b - a));
      return t * t * (3 - 2 * t);
    },
    hash = (a, b) => {
      const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
      return s - Math.floor(s);
    };
  let H = null,
    A = null,
    T = 0,
    rest = null, // what one sits or lies on
    inside = 0, // how far the roof is off: 0 to 1
    pull = null, // {t}: a pull at the hookah
    puffs = [];
  // from the middle of the cabin, [across, toward the door], to the land
  const at = (u, v) => [
    CABIN.x + Math.cos(CABIN.yaw) * u + Math.sin(CABIN.yaw) * v,
    CABIN.z - Math.sin(CABIN.yaw) * u + Math.cos(CABIN.yaw) * v,
  ];
  const back = (x, z) => {
    const a = x - CABIN.x,
      b = z - CABIN.z;
    return [Math.cos(CABIN.yaw) * a - Math.sin(CABIN.yaw) * b, Math.sin(CABIN.yaw) * a + Math.cos(CABIN.yaw) * b];
  };
  const way = (x, z) => {
    let best = 1e9,
      y = 0;
    for (let i = 1; i < CLEFT.length; i++) {
      const [ax, az, ay] = CLEFT[i - 1],
        [bx, bz, by] = CLEFT[i],
        u = clamp(((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2)),
        d = Math.hypot(x - ax - (bx - ax) * u, z - az - (bz - az) * u);
      if (d < best) ((best = d), (y = ay + (by - ay) * u));
    }
    return [best, y];
  };
  const far = (x, z) => Math.hypot(x - C.x, z - C.z);
  const lie = (x, z, y) => {
    const d = far(x, z);
    if (d > 300) return y;
    // (rock all round, higher than anybody can climb or see over)
    y = Math.max(y, (F + 88 + 26 * hash(Math.floor(x / 36), Math.floor(z / 36))) * sm(100, 132, d) * sm(270, 176, d));
    y += (F - y) * sm(126, 97, d);
    const p =
      Math.hypot(x - C.x - POND[0], z - C.z - POND[1]) +
      4 * Math.sin(Math.atan2(x - C.x - POND[0], z - C.z - POND[1]) * 3);
    if (p < POND[2] + 2) y = Math.min(y, F - 1.1 * m * sm(POND[2] + 2, POND[2] - 20, p));
    const [o, h] = way(x, z);
    return y + (h - y) * sm(26, 11, o);
  };

  const build = (M, { ground, worn, block, fern, tall, solid, r, LIT }) => {
    const B = CABIN,
      LOG = HX(0x9a6c46),
      DARK = HX(0x5e4430),
      PALE = HX(0xd0a878),
      BLUE = HX(0x3f86c8),
      STONE = HX(0xa8a094),
      // (a box by its middle, its foot and its size, in the measure of the cabin)
      box = (u, y, v, w, h, d, c, kind = 0) => {
        const [x, z] = at(u, v);
        M.box(x, y, z, w, h, d, c, kind, 0, B.yaw);
      },
      stand = (u, v, rad, y0, y1) => solid.push([...at(u, v), rad, y0, y1]),
      tone = (c, a, b) => mul(c, 0.84 + 0.26 * hash(a, b));
    // ---- the cabin. Its floor, a step up, and the porch before it
    const y = B.y,
      porch = 1.75 * m;
    for (let i = 0; i < 24; i++) {
      const u = -B.w + ((i + 0.5) / 24) * B.w * 2;
      box(u, y - 1, porch / 2, (B.w * 2) / 24 - 0.12, 1, B.d * 2 + porch, tone(PALE, i, 2));
    }
    box(0, F - 2, porch / 2, B.w * 2 - 1, y - F + 1, B.d * 2 + porch - 1, DARK);
    for (const [u, v, w, d] of [[0, B.d + porch + 1.5, 1.6 * m, 3]]) box(u, F - 1, v, w, 1 + 0.09 * m, d, tone(PALE, 3, 3)); // prettier-ignore
    // its walls, log on log, with holes in them: [from, to, sill, lintel] along the wall
    const WALL = 2,
      logs = 10,
      H1 = B.tall / logs;
    const wall = (a, b, holes, side) => {
      // side: [along u?, where the other way]
      for (let k = 0; k < logs; k++) {
        const y0 = y + k * H1;
        let L = [[a - 1.6, b + 1.6]];
        for (const [p, q, lo, hi] of holes)
          if (y0 + H1 * 0.5 > y + lo && y0 + H1 * 0.5 < y + hi)
            L = L.flatMap(([c, d]) =>
              q <= c || p >= d
                ? [[c, d]]
                : [
                    [c, p],
                    [q, d],
                  ].filter(s => s[1] - s[0] > 0.4),
            );
        for (const [c, d] of L) {
          const mid = (c + d) / 2,
            len = d - c;
          if (side[0]) box(mid, y0, side[1], len, H1 - 0.1, WALL, tone(LOG, k, Math.round(side[1])));
          else box(side[1], y0, mid, WALL, H1 - 0.1, len, tone(LOG, k + 0.5, Math.round(side[1])));
        }
      }
      for (let t = a; t <= b; t += 2.2)
        if (!holes.some(([p, q, lo]) => lo < 1 && t > p - 0.4 && t < q + 0.4))
          stand(...(side[0] ? [t, side[1]] : [side[1], t]), 1.3, y - 1, y + B.tall);
    };
    const DOOR = [-0.5 * m, 0.5 * m, 0, 2.15 * m],
      pane = [0.95 * m, 1.95 * m];
    wall(-B.w, B.w, [DOOR, [0.95 * m, 1.85 * m, ...pane], [-1.85 * m, -0.95 * m, ...pane]], [true, B.d]);
    wall(-B.w, B.w, [[-0.5 * m, 0.5 * m, ...pane]], [true, -B.d]);
    wall(-B.d, B.d, [[-0.3 * m, 0.7 * m, ...pane]], [false, B.w]);
    wall(-B.d, B.d, [], [false, -B.w]);
    // frames, and light in the windows
    const frame = (u, v, w, lo, hi, along) => {
      const put = (o, y0, a, h) =>
        along ? box(u + o, y + y0, v, a, h, WALL + 0.7, DARK) : box(u, y + y0, v + o, WALL + 0.7, h, a, DARK);
      put(-w / 2, lo, 0.8, hi - lo);
      put(w / 2, lo, 0.8, hi - lo);
      put(0, hi, w + 1.6, 0.9);
      if (lo > 1) {
        put(0, lo - 0.6, w + 2.2, 0.7);
        put(0, (lo + hi) / 2, w, 0.4);
        put(0, lo, 0.4, hi - lo);
        const c = HX(0xffdc98);
        if (along) box(u, y + lo, v, w, hi - lo, 0.3, c, LIT ? 1.25 : 5);
        else box(u, y + lo, v, 0.3, hi - lo, w, c, LIT ? 1.25 : 5);
      }
    };
    frame(0, B.d, m, 0, 2.15 * m, true);
    for (const q of [-1, 1]) frame(q * 1.4 * m, B.d, 0.9 * m, ...pane, true);
    frame(0, -B.d, m, ...pane, true);
    frame(B.w, 0.2 * m, m, ...pane, false);
    // (the door stands open, against the wall)
    for (let i = 0; i < 5; i++) box(-0.55 * m - 0.95 - i * 1.85, y, B.d + 1.5, 1.75, 2.08 * m, 0.55, tone(BLUE, i, 7));
    for (const h of [0.35, 1.6]) box(-1.02 * m, y + h * m, B.d + 1.9, 0.9 * m, 0.9, 0.4, DARK);
    // the roof: from a ridge over the middle down to the back, and further down in front, over the porch
    const top = y + B.tall + 1.35 * m,
      eave = [
        [-B.d - 0.45 * m, y + B.tall - 0.6],
        [B.d + porch + 0.35 * m, y + 2.3 * m],
      ],
      half = B.w + 0.45 * m;
    for (const [v1, y1] of eave) {
      const rows = v1 < 0 ? 7 : 11;
      for (let k = 0; k < rows; k++)
        for (let i = 0; i < 12; i++) {
          const a = k / rows,
            b = (k + 1.25) / rows,
            u0 = -half + (i / 12) * half * 2,
            u1 = u0 + half / 6 - 0.15,
            P = (u, t, e) => {
              const [x, z] = at(u, v1 * t);
              return [x, top + (y1 - top) * t + e, z];
            },
            c = tone(
              mix(HX(0x6c5a4c), HX(0x5f8a4c), hash(i + k * 3, 11) > 0.72 ? 0.6 : 0.06),
              i,
              k + (v1 < 0 ? 40 : 0),
            ),
            Q = [P(u0, b, 0.15), P(u1, b, 0.15), P(u1, a, 0.55), P(u0, a, 0.55)];
          M.sides(v1 > 0 ? Q : Q.reverse(), c, mul(DARK, 0.8), { gap: 0.3 });
        }
    }
    box(0, top, 0, half * 2, 1.2, 1.8, DARK);
    // the gables, boarded
    for (const q of [-1, 1])
      for (let i = 0; i < 16; i++) {
        const v = -B.d + ((i + 0.5) / 16) * B.d * 2,
          e = v < 0 ? eave[0] : eave[1],
          h = top + (e[1] - top) * (v / e[0]) - (y + B.tall) - 0.3;
        if (h > 0.3) box(q * B.w, y + B.tall, v, 1.2, h, (B.d * 2) / 16 - 0.1, tone(PALE, i, q + 5));
      }
    // posts and a rail. One leans on that at the height of one's hip
    for (const u of [-B.w + 0.8, -0.85 * m, 0.85 * m, B.w - 0.8]) {
      const v = B.d + porch - 1.2;
      box(u, y, v, 1.5, top + (eave[1][1] - top) * (v / eave[1][0]) - y - 0.3, 1.5, DARK);
      stand(u, v, 1.1, y - 1, y + 22);
    }
    for (const q of [-1, 1]) {
      const a = 0.85 * m,
        b = B.w - 0.8,
        v = B.d + porch - 1.2;
      box((q * (a + b)) / 2, y + 0.95 * m, v, b - a, 0.8, 1.1, LOG);
      box((q * (a + b)) / 2, y + 0.45 * m, v, b - a, 0.5, 0.6, LOG);
      for (let t = a; t < b; t += 2.2) stand(q * t, v, 1, y - 1, y + 0.9 * m);
      box(q * (B.w - 0.8), y + 0.95 * m, B.d + porch / 2, 1.1, 0.8, porch - 2, LOG);
      for (let t = 2; t < porch; t += 2.4) stand(q * (B.w - 0.8), B.d + t, 1, y - 1, y + 0.9 * m);
    }
    // the chimney, outside on the back
    for (let k = 0; k < 16; k++)
      box(
        -B.w * 0.5 + (hash(k, 1) - 0.5) * 0.5,
        F - 1 + k * 2.7,
        -B.d - 3.4,
        0.95 * m - k * 0.16,
        2.6,
        0.6 * m,
        tone(STONE, k, 21),
      );
    // ---- indoors. A bed: two metres by one and a bit
    const bx = B.w - 0.62 * m - 1,
      bz = -B.d + 1.06 * m + 1;
    box(bx, y, bz, 1.12 * m, 0.3 * m, 2.06 * m, DARK);
    box(bx, y + 0.3 * m, bz, 1.06 * m, 0.17 * m, 2 * m, HX(0xf0e8dc));
    box(bx, y + 0.46 * m, bz + 0.35 * m, 1.12 * m, 0.07 * m, 1.34 * m, BLUE);
    box(bx, y + 0.46 * m, bz + 0.95 * m, 1.14 * m, 0.09 * m, 0.16 * m, HX(0xf4f0e8));
    box(bx, y + 0.47 * m, bz - 0.76 * m, 0.72 * m, 0.12 * m, 0.4 * m, HX(0xffffff));
    box(bx, y, bz - 1.03 * m, 1.12 * m, 0.85 * m, 0.7, DARK);
    for (const q of [-0.5, 0.5]) stand(bx, bz + q * m, 5.2, y - 1, y + 5);
    // a table with a chair at it, and on it a mug, a lamp and a tin of hooks
    const tx = -0.9 * m,
      tz = 0.75 * m;
    box(tx, y + 0.7 * m, tz, 1.1 * m, 0.5, 0.7 * m, PALE);
    for (const a of [-1, 1])
      for (const b of [-1, 1]) box(tx + a * 0.48 * m, y, tz + b * 0.28 * m, 0.7, 0.7 * m, 0.7, DARK);
    stand(tx, tz, 4, y - 1, y + 7);
    const cz = tz - 0.75 * m;
    box(tx, y + 0.42 * m, cz, 0.44 * m, 0.4, 0.44 * m, PALE);
    for (const a of [-1, 1]) for (const b of [-1, 1]) box(tx + a * 1.8, y, cz + b * 1.8, 0.5, 0.42 * m, 0.5, DARK);
    for (const a of [-1, 1]) box(tx + a * 1.8, y + 0.42 * m, cz - 1.9, 0.5, 0.48 * m, 0.5, DARK);
    for (const h of [0.62, 0.8]) box(tx, y + h * m, cz - 1.9, 0.44 * m, 0.7, 0.4, PALE);
    const on = (u, v) => at(tx + u, tz + v),
      mug = on(2.6, 1),
      lamp = on(-3, 0.6);
    M.lathe(
      mug[0],
      mug[1],
      [
        [0.42, y + 0.75 * m],
        [0.44, y + 0.75 * m + 1],
      ],
      8,
      BLUE,
    );
    M.lathe(
      lamp[0],
      lamp[1],
      [
        [0.8, y + 0.75 * m],
        [0.6, y + 0.75 * m + 0.5],
      ],
      8,
      HX(0xb88840),
    );
    M.ball(lamp[0], y + 0.75 * m + 1.5, lamp[1], 0.62, 0.95, 0.62, HX(0xffe0a0), {
      seg: 7,
      rows: 5,
      kind: LIT ? 1.5 : 5,
    });
    box(tx + 0.4, y + 0.75 * m, tz - 1.6, 1.5, 0.5, 1, HX(0x9aa4a8));
    // the stove, and its pipe up through the roof
    const sx = -B.w * 0.5,
      sz = -B.d + 0.5 * m;
    box(sx, y, sz, 0.9 * m, 0.25, 0.9 * m, STONE);
    box(sx, y + 0.12 * m, sz, 0.62 * m, 0.66 * m, 0.52 * m, HX(0x3a3c40));
    box(sx, y + 0.28 * m, sz + 0.27 * m, 0.34 * m, 0.26 * m, 0.3, HX(0xff9a40), LIT ? 1.5 : 5);
    for (let k = 0; k < 9; k++) box(sx, y + 0.78 * m + k * 2.1, sz - 0.6, 1.2, 2.05, 1.2, HX(0x46484c));
    stand(sx, sz, 4.2, y - 1, y + 8);
    // a rug, a shelf with books, and rods on two pegs
    const rug = at(0.1 * m, 0.1 * m);
    for (const [k, [w, c]] of [
      [0.95 * m, HX(0x28507c)],
      [0.78 * m, HX(0xf0e4cc)],
      [0.62 * m, BLUE],
      [0.3 * m, HX(0xf2b84a)],
    ].entries())
      // prettier-ignore
      M.lathe(rug[0], rug[1], [[w, y + 0.03 + k * 0.03], [w - 0.1, y + 0.1 + k * 0.03]], 16, c);
    box(-B.w + 1.9, y + 1.5 * m, 0.2 * m, 1.8, 0.4, 1.5 * m, PALE);
    for (let i = 0; i < 9; i++)
      box(-B.w + 1.9, y + 1.5 * m + 0.4, -0.42 * m + i * 1.05, 1.5, 1.9 + hash(i, 4) * 0.8, 0.8, [0xb84a3c, 0x3f86c8, 0xe0b048, 0x5a8a54, 0xe8e0d0].map(HX)[i % 5]); // prettier-ignore
    for (const q of [0, 1]) {
      const [x0, z0] = at(-B.w * 0.1, -B.d + 1.3),
        [x1, z1] = at(B.w * 0.5, -B.d + 1.3),
        h = y + (2.1 + q * 0.14) * m;
      M.sides(
        [
          [x0, h, z0],
          [x1, h + 1.2, z1],
          [x1, h + 1.35, z1],
          [x0, h + 0.3, z0],
        ],
        HX(0x8a5a34),
        HX(0x8a5a34),
      );
    }
    // ---- the landing stage, in a line with the door
    const v0 = B.d + porch + 0.9 * m,
      v1 = v0 + 4.1 * m,
      deck = SEA + 0.4 * m,
      W = 1.5 * m;
    for (let v = v0; v < v1; v += 2.1)
      box((hash(v, 2) - 0.5) * 0.3, deck - 0.5, v, W + hash(v, 3) * 0.6, 0.5, 2, tone(PALE, v, 6));
    {
      // (and whole beneath: nobody goes through a gap)
      const P = (u, v) => {
        const [x, z] = at(u, v);
        return [x, deck - 0.08, z];
      };
      M.quad(P(-W / 2, v1 - 1), P(W / 2, v1 - 1), P(W / 2, v0 - 1), P(-W / 2, v0 - 1), DARK, 0, 0, [0, 1, 0]);
    }
    for (let v = v0 + 0.8 * m; v < v1; v += 1.05 * m)
      for (const q of [-1, 1]) {
        const last = v + 1.05 * m >= v1;
        box(q * (W / 2 + 0.2), SEA - 1.1 * m, v, 1.3, deck - SEA + 1.1 * m + (last ? 0.75 * m : 0.25), 1.3, DARK);
        if (last) stand(q * (W / 2 + 0.2), v, 0.9, deck - 2, deck + 7);
      }
    // (a bucket, a rod that leans, and a lantern for the evenings)
    const q1 = at(-W / 2 + 1.6, v1 - 0.9 * m),
      q2 = at(W / 2 + 0.2, v0 + 0.8 * m + Math.floor((v1 - v0 - 0.8 * m) / (1.05 * m)) * 1.05 * m);
    M.lathe(
      q1[0],
      q1[1],
      [
        [1.1, deck],
        [1.45, deck + 0.28 * m],
        [1.35, deck + 0.28 * m],
      ],
      9,
      HX(0x8aa0a8),
    );
    M.lathe(
      q1[0],
      q1[1],
      [
        [1.3, deck + 0.2 * m],
        [0.01, deck + 0.2 * m + 0.02],
      ],
      9,
      HX(0x3f7f9c),
    );
    M.ball(q2[0], deck + 0.75 * m + 1.2, q2[1], 0.75, 1, 0.75, HX(0xffd890), { seg: 7, rows: 5, kind: LIT ? 1.5 : 5 });
    LAMPS[0] = [q2[0], deck + 0.75 * m + 1.2, q2[1]];
    LAMPS[1] = [...at(0, 0)].flatMap((v, i) => (i ? [y + 1.9 * m, v] : [v]));
    LAMPS[2] = [...at(0.75 * m, B.d + 0.5 * m)].flatMap((v, i) => (i ? [y + 1.9 * m, v] : [v]));
    box(0.75 * m, y + 1.78 * m, B.d + 1.9, 0.9, 1.6, 0.9, HX(0xffd890), LIT ? 1.5 : 5);
    // ---- the place to smoke: a ring of stones with a fire in it, and a rug for the hookah
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * TAU;
      M.rock(
        FIRE[0] + Math.cos(a) * 0.62 * m,
        FIRE[1] + Math.sin(a) * 0.62 * m,
        1.7 + hash(i, 8) * 0.7,
        2.2,
        tone(STONE, i, 9),
        { y: F - 0.3 },
      );
    }
    for (let i = 0; i < 4; i++)
      M.box(FIRE[0], F + 0.3 + i * 0.5, FIRE[1], 0.85 * m, 0.75, 0.9, tone(DARK, i, 5), 0, 0, i * 0.8);
    solid.push([FIRE[0], FIRE[1], 5, F - 1, F + 3]);
    const hk = HOOKAH();
    for (const [k, [w, c]] of [
      [0.8 * m, HX(0x8c3a4c)],
      [0.68 * m, HX(0xe8c070)],
      [0.56 * m, HX(0x5a2c58)],
    ].entries())
      // prettier-ignore
      M.lathe(hk[0], hk[2], [[w, F + 0.05 + k * 0.03], [w - 0.1, F + 0.12 + k * 0.03]], 14, c);
    // (split wood, stacked against the wall)
    for (let j = 0; j < 4; j++)
      for (let i = 0; i < 9 - j; i++) {
        const [x, z] = at(B.w + 3.4, -B.d + 3 + j * 0.9 + i * 1.95);
        M.box(x, F + j * 1.6, z, 0.42 * m, 1.5, 1.8, tone(mix(LOG, PALE, 0.4), i, j + 30), 0, 0, B.yaw);
      }
    for (let t = 0; t < 18; t += 4) stand(B.w + 3.4, -B.d + 4 + t, 2.4, F - 1, F + 6);
    // ---- what grows: round the foot of the walls, and thick before the cleft, so that one walks by it
    for (let k = 0; k < 120; k++) {
      const a = k * 2.4,
        d = 62 + Math.sqrt(hash(k, 1)) * 38,
        x = C.x + Math.cos(a) * d,
        z = C.z + Math.sin(a) * d;
      if (
        way(x, z)[0] > 13 &&
        Math.hypot(...back(x, z)) > 5.4 * m &&
        Math.hypot(x - FIRE[0], z - FIRE[1]) > 32 &&
        ground(x, z) < F + 7 &&
        ground(x, z) > SEA + 1
      )
        fern(x, z, 1.5 + hash(k, 2) * 1.3, HX(0x4f9a50));
    }
    for (let i = 1; i < CLEFT.length; i++)
      for (let t = 0; t < 1; t += 0.12)
        for (const q of [-1, 1]) {
          const [ax, az] = CLEFT[i - 1],
            [bx, bz] = CLEFT[i],
            l = Math.hypot(bx - ax, bz - az),
            x = ax + (bx - ax) * t + (q * 12.5 * (bz - az)) / l,
            z = az + (bz - az) * t - (q * 12.5 * (bx - ax)) / l;
          if (way(x, z)[0] > 9) fern(x, z, 1.7 + hash(i, t * 9) * 1.2, HX(0x478c4c));
        }
    const [ex, ez] = CLEFT[CLEFT.length - 1];
    for (const [u, v, s] of [[-26, 22, 2], [25, 30, 2.3], [-44, -6, 2.2], [40, 4, 1.9], [6, 48, 2.4], [-16, 62, 1.8], [44, 56, 2.1]]) tall(ex + u, ez + v, s); // prettier-ignore
    // (two stones that lean together over the way in)
    for (const q of [-1, 1])
      worn(ex + 12 + q * 17, ground(ex + 12, ez - 22) - 3, ez - 22 + q * 8, 9, 8, 40, 0.5 + Math.PI / 2, q * 0.28);
  };
  const LAMPS = [];
  const HOOKAH = () => [FIRE[0] - 1.35 * m, F + 0.15, FIRE[1] + 0.35 * m];

  // ---- what there is to sit on: the isles' own things, in the size they have there
  const begin = () => {
    rest = pull = null;
    puffs = [];
    inside = 0;
    placed = false;
    for (const n of THINGS) MODELS.want(n);
  };
  const THINGS = ["w_bench", "w_deckchair", "w_hammock", "w_gramophone", "s_hookah"];
  let placed = false; // (as soon as their shapes are there)
  const furnish = () => {
    if (placed || THINGS.some(n => MODELS.want(n))) return;
    placed = true;
    const set = (n, [x, z], size, yaw) => {
      const p = A.setUp(n, x, z, size, yaw);
      if (p) ((p.fixed = 1), (p.seat = n !== "w_gramophone"));
    };
    set("w_bench", at(1.45 * m, CABIN.d + 0.42 * m), 0.95, CABIN.yaw);
    const look = (x, z) => Math.atan2(FIRE[0] - x, FIRE[1] - z);
    for (const [u, v] of [
      [-1.5, 1.35],
      [0.25, 1.75],
      [1.75, 0.8],
    ]) {
      const p = [FIRE[0] + u * m, FIRE[1] + v * m];
      set("w_deckchair", p, 1, look(...p));
    }
    set("w_hammock", [C.x + 62, C.z + 50], 1.15, 0.6);
    set("w_gramophone", at(-CABIN.w + 0.5 * m, CABIN.d - 0.55 * m), 0.68, CABIN.yaw + 2.6);
    // (the picture has a list of its own of what stands about, made when one came)
    A.replant();
  };
  const near = (x, z, d) => Math.hypot(A.st.me.x - x, A.st.me.z - z) < d;
  const offer = o => {
    const me = A.st.me,
      h = HOOKAH();
    if (far(me.x, me.z) > 130) return;
    if (near(h[0], h[2], 2.6 * m) && !pull) o.fish = ["Take a pull", draw];
    if (rest) return void (o.act = null);
    const p = A.st.props.filter(p => p.seat && Math.hypot(p.x - me.x, p.z - me.z) < 10).sort((a, b) => Math.hypot(a.x - me.x, a.z - me.z) - Math.hypot(b.x - me.x, b.z - me.z))[0]; // prettier-ignore
    if (p)
      o.act = [
        p.name === "w_hammock" ? "Lie in the hammock" : p.name === "w_deckchair" ? "Lie back" : "Sit down",
        () => sit(p),
      ];
  };
  const sit = p => {
    const me = A.st.me,
      q = USES.SEATS[p.name].slice().sort((a, b) => gap(p, a) - gap(p, b))[0];
    USES.seated(me, p, q);
    rest = { p, t: 0 };
    SOUND.tap?.();
  };
  const gap = (p, q) => Math.hypot(...USES.spot(p, q[0], q[1]).map((v, i) => v - [A.st.me.x, A.st.me.z][i]));
  const draw = () => {
    pull = { t: 0, out: 0 };
    for (let i = 0; i < 6; i++) setTimeout(() => SOUND.plop?.(HOOKAH()[0], HOOKAH()[2], 0.4), i * 150);
    if (!rest) A.strike(A.st.me, "think");
  };
  // true while one sits
  const drive = (dx, dz, dt) => {
    if (!rest) return false;
    const me = A.st.me;
    rest.t += dt;
    if (rest.t > 0.3 && (Math.hypot(dx, dz) > 0.12 || A.keys.has("Space"))) {
      rest = null;
      me.stop = true;
      me.y = A.high(me.x, me.z, me.y + 3);
      return false;
    }
    A.go(me, 0, 0, false, dt);
    return true;
  };
  const indoors = () => {
    const [u, v] = back(A.st.me.x, A.st.me.z);
    return Math.abs(u) < CABIN.w - 0.6 && v < CABIN.d - 0.4 && v > -CABIN.d;
  };
  const tick = dt => {
    T += dt;
    furnish();
    const me = A.st.me;
    inside += ((indoors() && me.up < 8 ? 1 : 0) - inside) * (1 - Math.exp(-dt * 7));
    if (pull) {
      pull.t += dt;
      // (in, and held, and out again)
      while (pull.t > 1.5 && pull.out < 13 && pull.t > 1.5 + pull.out * 0.09) {
        const f = [Math.sin(me.yaw), Math.cos(me.yaw)],
          j = () => Math.random() - 0.5;
        // (whoever lies back has their mouth lower, and further behind)
        const up = rest ? (rest.p.name === "w_hammock" ? 0.3 : rest.p.name === "w_bench" ? 0.5 : 0.4) : 0.66,
          on = rest ? 0.08 : 0.16;
        puffs.push({
          p: [me.x + f[0] * me.size * on, me.y + me.size * up, me.z + f[1] * me.size * on],
          v: [f[0] * (8 + j() * 5) + j() * 3, 1.4 + j() * 1.6, f[1] * (8 + j() * 5) + j() * 3],
          t: 0,
          l: 3.4 + Math.random() * 2,
          r: 0.55,
        });
        pull.out++;
      }
      if (pull.t > 3.4) pull = null;
    }
    for (const q of puffs) {
      q.t += dt;
      const k = Math.exp(-dt * 1.1);
      q.v = [q.v[0] * k, q.v[1] * k + dt * 1.1, q.v[2] * k];
      q.p = add(q.p, mul(q.v, dt));
    }
    puffs = puffs.filter(q => q.t < q.l);
  };
  const scene = (s, out) => {
    const e = s.cam ? s.cam.eye : [A.st.me.x, 30, A.st.me.z],
      d = Math.hypot(e[0] - C.x, e[2] - C.z),
      dark = H.dark ? H.dark() : false;
    // the thread of smoke: the one thing that gives it away
    if (d < 1700) {
      const [x, z] = at(-CABIN.w * 0.5, -CABIN.d - 3.4);
      for (let k = 0; k < 16; k++) {
        const q = (T * 0.045 + k / 16) % 1;
        out.dot([x + 16 * q * Math.sin(q * 5 + T * 0.1) + 22 * q, F + 42 + q * 130, z + 9 * q * Math.cos(q * 4)], 2 + q * 11, mix(s.env.fogC, [0.92, 0.92, 0.95], 0.5), 0.3 * (1 - q) * Math.min(1, q * 9), { s: 0, add: 0 }); // prettier-ignore
      }
    }
    if (d > 420) return;
    // the fire
    for (let k = 0; k < 9; k++) {
      const q = (T * 1.3 + k * 0.37) % 1;
      out.dot([FIRE[0] + Math.sin(k * 2.4) * 1.3, F + 1.6 + q * 5.5, FIRE[1] + Math.cos(k * 2.4) * 1.3], 1.9 * (1 - q * 0.7), mix([1.5, 1.05, 0.4], [1.3, 0.35, 0.1], q), 0.85 * (1 - q), { s: 0, add: 1 }); // prettier-ignore
    }
    out.lamp([FIRE[0], F + 5, FIRE[1]], 44, [1.5, 0.85, 0.4], (dark ? 0.9 : 0.25) * (0.92 + 0.08 * Math.sin(T * 9)));
    if (dark) for (const q of LAMPS) out.lamp(q, 34, [1.4, 1, 0.55], 0.7);
    else if (inside > 0.3) out.lamp(LAMPS[1], 30, [1.2, 0.95, 0.6], 0.5);
    // the hookah: as high as a knee
    if (!MODELS.want("s_hookah")) {
      const h = HOOKAH(),
        K = A.kindOf("s_hookah"),
        k = (0.62 * m) / K.hi;
      s.mons.push(DRAWN.thing("retreat-hookah", "s_hookah", A.b3.trs(h, 0.7, [k, k, k])));
      if (pull && pull.t < 1.4) out.dot([h[0], h[1] + 0.64 * m, h[2]], 0.7, [1.6, 0.5, 0.15], 0.9, { s: 0, add: 1 });
    }
    for (const q of puffs) {
      const k = q.t / q.l;
      // (no lighter than the air about it)
      out.dot(
        q.p,
        q.r + k * 4.6,
        mix(s.env.fogC, [0.9, 0.91, 0.94], 0.25 + 0.45 * (s.env.day ?? 1)),
        0.15 * (1 - k) * Math.min(1, q.t * 5),
        { s: 0, add: 0 },
      );
    }
    // (indoors the roof is off, and the near walls are down to the knee, as in the houses on the isles)
    if (inside > 0.01)
      s.cut = {
        c: [CABIN.x, CABIN.z, Math.cos(CABIN.yaw), Math.sin(CABIN.yaw)],
        a: [CABIN.w - 1, CABIN.d - 1, CABIN.w + 6, CABIN.d + 2.4 * m],
        b: [CABIN.y, CABIN.tall, inside, 0],
        d: 0.5 * m,
      };
  };
  return {
    C,
    F,
    POND,
    CABIN,
    FIRE,
    CLEFT,
    at,
    way,
    far,
    lie,
    build,
    begin,
    offer,
    drive,
    tick,
    scene,
    indoors,
    start: h => {
      H = h;
      A = h.api;
    },
    get rest() {
      return rest;
    },
  };
})();
