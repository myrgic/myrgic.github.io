// The Mainland: a land away from the isles, far larger than all of them, that one goes to by balloon (balloon.js). The sea used to be here and has gone: the plateau was an island once, a pier goes out over nothing, a lighthouse stands inland and a galleon in a meadow. Why it lies as it does: docs/MAINLAND_STUDY.md.
//   PLAN below is the map. Move a place there, and the hills, the roads and the woods make room for it. x goes east, z south
//   MAINLAND.h(x, z)        how high the ground is; MAINLAND.make(ms) makes some of it ahead of time, for as long as that (true: all there is)
// It is a place like the others (away.js): made by B3_ARENAS.A.mainland, walked on by its own triangles. Its hours are those of the isles. Five lights are to be lit, one at each place; they are kept in S.mainland.lit. Whoever steps off something high and presses jump again hangs on a sail. Author: wingnut
"use strict";
const MAINLAND = (() => {
  const TAU = Math.PI * 2,
    HX = b3.hex,
    { mix, mul, add, sub, norm } = b3,
    NAME = "The Mainland",
    SEA = B3_ISLES.SEA,
    R = 2400, // how far one can walk from the middle
    CELL = 15,
    N = 352, // (cells from side to side)
    HALF = (N * CELL) / 2,
    clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
    sm = (a, b, v) => {
      const t = clamp((v - a) / (b - a));
      return t * t * (3 - 2 * t);
    };
  const PLAN = {
    // the plateau: its middle, how far it reaches, how high it stands
    isle: { x: 0, z: 980, r: 560, h: 158 },
    // where the balloon lies, at the end of the pier that goes out over nothing
    pier: { x: 40, z: 372, from: 452 },
    hall: { x: -150, z: 1010 },
    tower: { x: 180, z: -960, h: 330, r: 30 },
    ship: { x: 860, z: -60 },
    lake: { x: -760, z: -120, r: 400 },
    garden: { x: 1400, z: -980, r: 380 },
    // [x, z, how wide, how high]: the great ones with snow on them, and then those that only hide what is behind
    peaks: [
      [-1620, -900, 880, 640],
      [-1780, -190, 640, 430],
    ],
    hills: [
      [-250, -420, 250, 118],
      [330, -330, 230, 92],
      [560, 420, 210, 84],
      [-420, -860, 240, 128],
      [700, -760, 280, 142],
      [1260, 200, 330, 150],
      [1080, -480, 220, 96],
      [-1050, 560, 330, 136],
      [620, -1480, 380, 170],
      [-560, -1560, 420, 190],
      [1700, -260, 300, 128],
      [1120, 1020, 320, 120],
      [-1260, 1180, 360, 140],
      [60, -1640, 240, 110],
      [-150, 40, 170, 60],
      // (behind the plateau)
      [-330, 1960, 260, 120],
      [330, 1940, 230, 88],
      [880, 1560, 330, 148],
      [-960, 1640, 280, 112],
    ],
    // where a wood stands: [x, z, r, what of]
    woods: [
      [-620, -1180, 420, "fir"],
      [-1180, 250, 380, "fir"],
      [250, 1180, 260, "oak"],
      [420, 60, 260, "oak"],
      [-330, 420, 190, "oak"],
      [1020, 620, 300, "oak"],
      [1250, -300, 230, "oak"],
      [-900, 900, 300, "oak"],
      [420, -1250, 260, "fir"],
      [-640, 1760, 260, "fir"],
      [560, 1760, 240, "oak"],
    ],
    // the roads: lists of places they go by
    roads: [
      [[610, 700], [640, 560], [520, 250], [300, 20], [120, -200], [60, -560], [150, -900]],
      [[300, 20], [560, 130], [820, 20]],
      [[120, -200], [-120, -180], [-380, -90]],
      [[60, -560], [420, -560], [800, -520], [1180, -760], [1330, -900]],
      [[640, 560], [900, 800], [860, 1180], [560, 1560], [20, 1730], [-440, 1660], [-800, 1380]],
      [[60, -560], [-300, -640], [-800, -620], [-1180, -700], [-1420, -820]],
    ], // prettier-ignore
  };
  // the way down from the plateau on foot, along its cliff: [x, z, how high]
  const RAMP = [
    [330, 800, 158],
    [470, 800, 154],
    [600, 880, 116],
    [690, 1010, 72],
    [760, 860, 38],
    [700, 740, 20],
    [610, 690, 15],
  ];
  // the five lights, and what is said of them
  const LIGHTS = [
    { id: "isle", name: "The First Isle", x: PLAN.hall.x + 62, z: PLAN.hall.z - 48, say: "It was an island once. Nobody has told it otherwise." }, // prettier-ignore
    { id: "ship", name: "The Good Intention", x: PLAN.ship.x - 44, z: PLAN.ship.z + 30, say: "She only came in to wait for the tide." }, // prettier-ignore
    { id: "lake", name: "What's Left", x: PLAN.lake.x + 30, z: PLAN.lake.z - 20, say: "All there is of the sea. It still has waves, out of habit." }, // prettier-ignore
    { id: "garden", name: "The Garden", x: PLAN.garden.x - 30, z: PLAN.garden.z + 40, say: "Something lived in every one of these. They moved out and left the doors open." }, // prettier-ignore
    { id: "peak", name: "Hat and Coat", x: PLAN.peaks[0][0] + 14, z: PLAN.peaks[0][1] + 10, say: "The Hat. From up here you can see why everybody left by balloon." }, // prettier-ignore
  ];
  const FOLK = {
    tortoise: {
      name: "the Harbourmaster",
      tall: 15,
      at: [PLAN.pier.x + 24, 500],
      to: [PLAN.pier.x, PLAN.pier.z],
      meet: "Welcome to the harbour! You've come at low tide. It has been low tide for some time. Mind the edge of the pier, the water is a little further down than you're used to.",
      say: [
        "I've kept the log every day. 'No sea.' Somebody has to write it down.",
        "Five harbour lights, and not one of them lit. What will the ships think? When there are ships.",
        "That lighthouse has never once run aground. I call that a record.",
        "Off the edge with a sail is quicker. I take the ramp. I left on Tuesday, last time.",
        "The galleon? She has a berth here. She's late, that's all.",
        "They say the sea is where you come from now. Is it well? Does it ask after us?",
        "If you see the tide, tell it I held its place.",
      ],
    },
    capybara: {
      name: "somebody by the lake",
      tall: 12,
      at: [PLAN.lake.x + 372, PLAN.lake.z + 70],
      to: [PLAN.lake.x, PLAN.lake.z],
      meet: "...",
      say: ["...", "It's warm on this side.", "...", "Nobody's in a hurry here. I checked."],
    },
  };
  let H = null,
    A = null,
    T = 0,
    sub1 = "",
    beasts = [],
    fly = null, // the sail, while one hangs on it
    told = 0;

  // ---- how the land lies
  const hash = (x, z) => {
      const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
      return s - Math.floor(s);
    },
    noise = (x, z) => {
      const a = Math.floor(x),
        b = Math.floor(z),
        u = sm(0, 1, x - a),
        v = sm(0, 1, z - b);
      return (
        (hash(a, b) * (1 - u) + hash(a + 1, b) * u) * (1 - v) + (hash(a, b + 1) * (1 - u) + hash(a + 1, b + 1) * u) * v
      );
    },
    fbm = (x, z) => noise(x, z) * 0.55 + noise(x * 2.1 + 5, z * 2.1) * 0.29 + noise(x * 4.3, z * 4.3 + 9) * 0.16;
  // how far a place is from a line, how far along it that is (0 to 1), and how high the line is there
  const along = (x, z, L) => {
    let best = 1e9,
      y = 0;
    for (let i = 1; i < L.length; i++) {
      const [ax, az, ay] = L[i - 1],
        [bx, bz, by] = L[i],
        u = clamp(((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2)),
        d = Math.hypot(x - ax - (bx - ax) * u, z - az - (bz - az) * u);
      if (d < best) ((best = d), (y = (ay || 0) + ((by || 0) - (ay || 0)) * u));
    }
    return [best, y];
  };
  const road = (x, z) => Math.min(...PLAN.roads.map(L => along(x, z, L)[0]));
  // how far inside the plateau's brow (less than 0: outside). An island's outline: a bay in the north where the piers are, an arm in the west
  const brow = (x, z) => {
    const P = PLAN.isle,
      a = Math.atan2(x - P.x, z - P.z);
    return (
      P.r * (1 + 0.09 * Math.sin(a * 2 + 0.6) + 0.06 * Math.sin(a * 3 + 2.1) + 0.03 * Math.sin(a * 7)) -
      Math.hypot(x - P.x, z - P.z)
    );
  };
  const cone = (x, z, [cx, cz, r, h], k = 1) => {
    const d = Math.hypot(x - cx, z - cz) / r;
    if (d >= 1) return 0;
    const a = Math.atan2(x - cx, z - cz),
      // (ridges that run down from the top)
      rib = 1 - 0.2 * k * Math.abs(Math.sin(a * 2.5 + cx)) * sm(0, 0.35, d);
    return h * (1 - d) ** 1.25 * rib * (1 + 0.1 * k * (fbm(x / 60, z / 60) - 0.5) * sm(0.03, 0.3, d));
  };
  const h = (x, z) => {
    const d0 = Math.hypot(x, z);
    let y = 9 + 26 * fbm(x / 420 + 3, z / 420 + 7) + 5 * fbm(x / 90, z / 90);
    for (const q of PLAN.hills) y = Math.max(y, y * 0.55 + cone(x, z, q, 0.8));
    for (const q of PLAN.peaks) y = Math.max(y, y * 0.4 + cone(x, z, q));
    // the rim: mountains all round it, lower in the south, where the sea went
    const rim =
      sm(1980, 2560, d0) * (150 + 330 * fbm(x / 260 + 1, z / 260)) * (0.25 + 0.75 * sm(0.75, -0.2, z / (d0 || 1)));
    y += rim;
    // the lake, with an islet in it and the way out to that
    const L = PLAN.lake,
      w = Math.hypot(x - L.x, z - L.z) / (L.r * (1 + 0.14 * Math.sin(Math.atan2(x - L.x, z - L.z) * 3 + 1)));
    if (w < 1.25) y = y * sm(0.86, 1.25, w) + (SEA + 2.5 - 26 * sm(1.02, 0.55, w)) * (1 - sm(0.86, 1.25, w));
    const islet = Math.hypot(x - L.x - 20, z - L.z + 10);
    if (islet < 110) y = Math.max(y, SEA + 11 - 30 * sm(44, 110, islet));
    const bar = along(x, z, [[L.x + 20, L.z - 10], [L.x + 200, L.z + 60], [L.x + 430, L.z + 60]])[0]; // prettier-ignore
    if (w < 1.1) y = Math.max(y, SEA + 3.2 - 18 * sm(9, 34, bar));
    // flat about what stands there
    const level = (p, r, to) => {
      const k = sm(r * 1.7, r, Math.hypot(x - p.x, z - p.z));
      if (k) y += (to - y) * k;
    };
    level(PLAN.tower, 90, 46);
    level(PLAN.ship, 110, 18);
    level(PLAN.garden, 200, 20 + 5 * fbm(x / 50, z / 50));
    // the plateau, over all that
    const b = brow(x, z),
      P = PLAN.isle;
    if (b > -60) {
      const top =
        P.h + 10 * (fbm(x / 150, z / 150) - 0.5) + 34 * sm(330, 60, Math.hypot(x - P.x + 260, z - P.z - 260)) * (0.6 + 0.4 * fbm(x / 40, z / 40)); // prettier-ignore
      const edge = b + 16 * (fbm(x / 46, z / 46) - 0.5);
      y += (Math.max(y, top) - y) * sm(-20, 8, edge);
      if (Math.hypot(x - PLAN.hall.x, z - PLAN.hall.z) < 170)
        y += (P.h - y) * sm(165, 105, Math.hypot(x - PLAN.hall.x, z - PLAN.hall.z));
    }
    // and the way down from it
    const [off, at] = along(x, z, RAMP);
    if (off < 46) y += (at - y) * sm(46, 17, off);
    return y;
  };
  // the same as it is built: from corner to corner of the cells, as one walks on it
  let HS = null;
  const corner = (i, j) => HS[j * (N + 1) + i];
  const ground = (x, z) => {
    if (!HS) return h(x, z);
    const u = clamp((x + HALF) / CELL, 0, N - 0.001),
      v = clamp((z + HALF) / CELL, 0, N - 0.001),
      i = Math.floor(u),
      j = Math.floor(v),
      a = u - i,
      b = v - j;
    // (each cell is cut from its south-west to its north-east, as M.quad cuts it)
    const nw = corner(i, j),
      ne = corner(i + 1, j),
      sw = corner(i, j + 1),
      se = corner(i + 1, j + 1);
    return a + b > 1 ? se + (1 - a) * (sw - se) + (1 - b) * (ne - se) : nw + a * (ne - nw) + b * (sw - nw);
  };

  // ---- what it is made of. Made in small steps, so that it can go on while the balloon is still rising
  const GRASS = HX(0x6cb14a),
    GRASS2 = HX(0x93bd52),
    DARK = HX(0x4c9446),
    ROCK = HX(0x8d8578),
    ROCK2 = HX(0x6f6a68),
    SAND = HX(0xe6d3a0),
    PATH = HX(0xcdb083),
    SNOW = HX(0xf2f7ff),
    WOOD = HX(0x9a7250),
    STONE = HX(0xb9b09c),
    CORAL = [0xe88a94, 0xe8a878, 0xc890c8, 0xf0c8b8].map(HX);
  const hue = (x, z, y, up) => {
    const P = PLAN,
      n = fbm(x / 130, z / 130),
      b = brow(x, z),
      w = Math.hypot(x - P.lake.x, z - P.lake.z);
    let c = mix(GRASS, n > 0.5 ? GRASS2 : DARK, Math.abs(n - 0.5) * 2.4);
    if (w < P.lake.r * 1.35) c = mix(c, SAND, sm(P.lake.r * 1.35, P.lake.r * 1.1, w + 40 * n));
    const g = Math.hypot(x - P.garden.x, z - P.garden.z);
    if (g < P.garden.r) c = mix(c, mix(SAND, HX(0xf0c8c0), 0.5), sm(P.garden.r, P.garden.r * 0.7, g + 50 * n));
    const r = Math.min(road(x, z), along(x, z, RAMP)[0] + 4, along(x, z, [[P.pier.x, P.pier.from], [20, 760], [P.hall.x, P.hall.z]])[0]); // prettier-ignore
    if (r < 20) c = mix(c, PATH, sm(19, 9, r + 7 * n));
    if (b < -20 || b > 30) c = mix(c, SNOW, sm(250, 330, y + 70 * n));
    if (up < 0.84) c = mix(c, mix(ROCK, ROCK2, clamp(n * 1.4 - 0.2)), sm(0.84, 0.72, up));
    return c;
  };
  const steps = function* (M, t) {
    const r = b3.rnd(20270102),
      solid = [],
      K = B3_ARENAS.K,
      LIT = t.flow || t.stars;
    K.sky(M, t, { clouds: 12, seed: 27, stars: 720 });
    yield;
    // how high every corner is
    const S1 = N + 1,
      E = new Float32Array(S1 * S1);
    for (let j = 0; j < S1; j++) {
      for (let i = 0; i < S1; i++) E[j * S1 + i] = h(i * CELL - HALF, j * CELL - HALF);
      if (j % 4 === 3) yield;
    }
    HS = E;
    // its ground, with the light and the colour of each corner
    const at = (i, j) => {
      const a = corner(Math.max(0, i - 1), j) - corner(Math.min(N, i + 1), j),
        c = corner(i, Math.max(0, j - 1)) - corner(i, Math.min(N, j + 1)),
        n = norm([a, 2 * CELL, c]),
        x = i * CELL - HALF,
        z = j * CELL - HALF;
      return [[x, corner(i, j), z], n, hue(x, z, corner(i, j), n[1])];
    };
    let row = Array.from({ length: S1 }, (_, i) => at(i, 0));
    for (let j = 0; j < N; j++) {
      const next = Array.from({ length: S1 }, (_, i) => at(i, j + 1));
      for (let i = 0; i < N; i++) {
        const x = (i + 0.5) * CELL - HALF,
          z = (j + 0.5) * CELL - HALF;
        if (Math.hypot(x, z) > HALF - 20) continue;
        const Q = [next[i], next[i + 1], row[i + 1], row[i]],
          [a, b, c, d] = Q;
        // (on a cliff each face by itself, for it is rock; on grass all of it runs together)
        const steep = Math.min(...Q.map(q => q[1][1])) < 0.7,
          f = (A0, B0, C0) => {
            const n = norm(b3.cross(sub(B0[0], A0[0]), sub(C0[0], A0[0]))),
              k = 0.84 + 0.26 * hash(A0[0][0] + C0[0][0], B0[0][2]);
            if (steep)
              M.tri(A0[0], B0[0], C0[0], [A0, B0, C0].map(q => mul(q[2], k)), 6, 0, n); // prettier-ignore
            else M.tri(A0[0], B0[0], C0[0], [A0[2], B0[2], C0[2]], 6, 0, [A0[1], B0[1], C0[1]]);
          };
        f(a, b, c);
        f(a, c, d);
      }
      row = next;
      if (j % 4 === 3) yield;
    }
    // the lake
    const L = PLAN.lake,
      wat = HX(0x3f9fc8);
    for (let x = L.x - 560; x < L.x + 560; x += 20) {
      for (let z = L.z - 560; z < L.z + 560; z += 20) {
        const P = [[x, z + 20], [x + 20, z + 20], [x + 20, z], [x, z]], // prettier-ignore
          D = P.map(p => SEA - ground(...p));
        if (Math.max(...D) < 0.2) continue;
        M.quad(...P.map(p => [p[0], SEA, p[1]]), wat, 3, D.map(d => 2 + clamp(d * 2.2, 0, 60)), [0, 1, 0]); // prettier-ignore
      }
    }
    yield;
    const box = (x, y, z, w, hi, d, c, kind = 0, yaw = 0) => M.box(x, y, z, w, hi, d, c, kind, 0, yaw),
      wall = (x, y, z, rad, hi) => solid.push([x, z, rad, y - 4, y + hi]);
    // blocks of worn stone, leaning together
    const block = (x, z, w, hi, c = ROCK) => {
      const y = ground(x, z);
      M.rock(x, z, w, hi, mix(c, ROCK2, r() * 0.5), { y: y - 1 });
      if (w > 2.2) wall(x, y, z, Math.min(17, w * 0.86), hi * 0.8);
    };
    // ---- trees: cheap ones, for there are thousands, and seen from a mile off
    const oak = (x, z, s) => {
      const y = ground(x, z),
        c = mix(HX(0x4f9a40), HX(0x8cb84a), r() * 0.8),
        q = r() * TAU;
      M.lathe(x, z, [[1.7 * s, y - 2], [1.05 * s, y + 5 * s], [0.8 * s, y + 11 * s]], 5, mul(HX(0x7a5636), 0.9), { cap: false }); // prettier-ignore
      for (const [u, v, k] of [[0, 15.5, 6.6], [4.4, 12, 4.9], [-4.1, 12.6, 5.1]]) // prettier-ignore
        M.ball(x + Math.cos(q) * u * s, y + v * s, z + Math.sin(q) * u * s, k * s, k * 0.74 * s, k * s, (a, i) => mul(c, 0.6 + 0.52 * a + 0.07 * (((i * 31) % 5) / 5)), { seg: 7, rows: 4, jag: 0.1, flat: true, kind: 2, num: 0.14 }); // prettier-ignore
      wall(x, y, z, 1.6 * s, 11 * s);
    };
    const fir = (x, z, s) => {
      const y = ground(x, z),
        c = mix(HX(0x2f6e48), HX(0x4a8a50), r()),
        snow = sm(200, 300, y);
      M.lathe(
        x,
        z,
        [
          [1.2 * s, y - 2],
          [0.8 * s, y + 6 * s],
        ],
        5,
        HX(0x6b4a32),
        { cap: false },
      );
      for (let i = 0; i < 4; i++)
        M.lathe(x, z, [[(6.2 - i * 1.25) * s, y + (4.5 + i * 4.2) * s], [(2.7 - i * 0.6) * s, y + (8 + i * 4.2) * s], [0.1, y + (11.4 + i * 4.2) * s]], 7, k => mix(mul(c, 0.7 + i * 0.08 + k * 0.2), SNOW, snow * (0.35 + 0.5 * k)), { flat: true, jag: 0.1, turn: i, kind: 2, num: 0.1, cap: false }); // prettier-ignore
      wall(x, y, z, 1.3 * s, 14 * s);
    };
    // may something grow there: not on a road, in the water, on a cliff, or where something stands
    const KEEP = [
      [PLAN.hall.x, PLAN.hall.z, 130],
      [PLAN.pier.x, 470, 90],
      [PLAN.tower.x, PLAN.tower.z, 95],
      [PLAN.ship.x, PLAN.ship.z, 120],
      [PLAN.garden.x, PLAN.garden.z, PLAN.garden.r],
      ...LIGHTS.map(q => [q.x, q.z, 30]),
    ];
    const grows = (x, z, w = 14) => {
      const y = ground(x, z);
      if (y < SEA + 5 || Math.hypot(x, z) > R + 60) return false;
      if (KEEP.some(q => Math.hypot(x - q[0], z - q[1]) < q[2])) return false;
      if (road(x, z) < w + 6 || along(x, z, RAMP)[0] < w + 12) return false;
      if (Math.abs(ground(x + 9, z) - ground(x - 9, z)) > 12 || Math.abs(ground(x, z + 9) - ground(x, z - 9)) > 12)
        return false;
      return along(x, z, [[PLAN.pier.x, 430], [20, 760], [PLAN.hall.x, PLAN.hall.z]])[0] > w + 4; // prettier-ignore
    };
    const few = HANDS.phone ? 0.55 : 1;
    for (const [x0, z0, w, what] of PLAN.woods) {
      const n = Math.round(w * w * 0.0021 * few);
      for (let k = 0; k < n; k++) {
        const a = r() * TAU,
          d = Math.sqrt(r()) * w,
          x = x0 + Math.cos(a) * d,
          z = z0 + Math.sin(a) * d,
          s = (what === "fir" ? 2.1 : 1.8) + r() * 1.5;
        // (clearings, and a ragged edge)
        if (fbm(x / 70, z / 70) < 0.4 + 0.25 * (d / w) ** 2 || !grows(x, z)) continue;
        (what === "fir" ? fir : oak)(x, z, s);
        if (k % 40 === 39) yield;
      }
      yield;
    }
    // and clumps between them, a few trees to each, with nothing round about
    for (let k = 0; k < 190 * few; k++) {
      const a = r() * TAU,
        d = Math.sqrt(r()) * (R - 60),
        x0 = Math.cos(a) * d,
        z0 = Math.sin(a) * d,
        n = 2 + ((r() * 5) | 0);
      for (let i = 0; i < n; i++) {
        const x = x0 + (r() - 0.5) * 75,
          z = z0 + (r() - 0.5) * 75;
        if (grows(x, z)) (ground(x, z) > 130 && brow(x, z) < 0 ? fir : oak)(x, z, 1.6 + r() * 1.5);
      }
      if (k % 12 === 11) yield;
    }
    // ---- rocks: about the foot of the cliffs, along the brow, and by themselves in threes
    for (let k = 0; k < 150; k++) {
      const a = (k / 150) * TAU + r() * 0.03,
        P = PLAN.isle;
      let d = P.r * 0.7;
      while (brow(P.x + Math.sin(a) * d, P.z + Math.cos(a) * d) > 0) d += 4;
      for (const [o, w] of [
        [26 + r() * 26, 7 + r() * 10],
        [-9 - r() * 8, 3.5 + r() * 4],
      ]) {
        // prettier-ignore
        const x = P.x + Math.sin(a) * (d + o),
          z = P.z + Math.cos(a) * (d + o);
        if (along(x, z, RAMP)[0] < 34 || Math.abs(x - PLAN.pier.x) < 46 || r() < 0.25) continue;
        block(x, z, w, w * (1 + r()));
      }
      if (k % 20 === 19) yield;
    }
    for (let k = 0; k < 230; k++) {
      const a = r() * TAU,
        d = Math.sqrt(r()) * R,
        x = Math.cos(a) * d,
        z = Math.sin(a) * d;
      if (!grows(x, z, 20)) continue;
      const w = 4 + r() * r() * 15;
      block(x, z, w, w * (0.8 + r() * 0.8));
      block(x + w * (1.1 + r() * 0.4), z + w * 0.3, w * 0.55, w * 0.6);
      if (r() < 0.5) block(x - w * 0.5, z + w * 1.2, w * 0.36, w * 0.4);
      if (k % 30 === 29) yield;
    }
    // ---- flowers and bushes, in beds
    for (let k = 0; k < 150 * few; k++) {
      const a = r() * TAU,
        d = Math.sqrt(r()) * 1900,
        x0 = Math.cos(a) * d,
        z0 = Math.sin(a) * d,
        c = HX([0xfff0f4, 0xffd94a, 0xe86a8a, 0x8a9af0, 0xff9a5a][(r() * 5) | 0]);
      for (let i = 0; i < 16; i++) {
        const x = x0 + (r() - 0.5) * 46,
          z = z0 + (r() - 0.5) * 46;
        if (grows(x, z, 4) && ground(x, z) < 210) K.flower(M, x, z, c, ground(x, z));
      }
      if (grows(x0, z0)) K.bush(M, x0, z0, 1.3 + r(), DARK, { y: ground(x0, z0) });
      if (k % 20 === 19) yield;
    }
    // ---- the piers, that go out over nothing
    const pier = (x, z0, z1, w) => {
      const y = PLAN.isle.h + 1;
      // (whole beneath the boards: where a gap between two of them fell on a corner of the ground's own squares, one went through)
      M.quad([x - w / 2, y - 0.12, z0], [x + w / 2, y - 0.12, z0], [x + w / 2, y - 0.12, z1], [x - w / 2, y - 0.12, z1], mul(WOOD, 0.4), 0, 0, [0, 1, 0]); // prettier-ignore
      for (let z = z0; z > z1; z -= 4)
        box(x + (r() - 0.5) * 0.5, y - 1, z - 2, w + r() * 2, 1, 3.8, mul(WOOD, 0.84 + r() * 0.26));
      for (let z = z0 - 6; z > z1; z -= 26)
        for (const q of [-1, 1]) {
          const X = x + q * (w / 2 - 0.6),
            g = ground(X, z);
          box(X, g - 2, z, 2.4, y - g + 8, 2.4, mul(WOOD, 0.66));
          solid.push([X, z, 1.4, y - 3, y + 7]);
          // (stays, or it would never have held)
          if (y - g > 40) for (let k = y - 30; k > g + 10; k -= 42) box(x, k, z, w, 2, 1.6, mul(WOOD, 0.58));
        }
    };
    pier(PLAN.pier.x, PLAN.pier.from + 34, PLAN.pier.z + 16, 22);
    pier(PLAN.pier.x - 130, 490, 420, 15);
    pier(PLAN.pier.x + 150, 520, 462, 15);
    const lamp = (x, y, z) => {
      box(x, y, z, 0.9, 11, 0.9, mul(WOOD, 0.55));
      M.ball(x, y + 12, z, 1.5, 1.7, 1.5, HX(0xffd890), { seg: 7, rows: 4, kind: LIT ? 1.5 : 5 });
      solid.push([x, z, 1, y - 1, y + 12]);
    };
    for (const z of [455, 420, 394]) lamp(PLAN.pier.x + 9.5, PLAN.isle.h + 1, z);
    yield;
    // ---- the old harbour hall: what is left of its walls, and a tower that broke
    {
      const { x, z } = PLAN.hall,
        y = PLAN.isle.h - 1;
      for (let i = -6; i < 7; i++)
        for (let j = -4; j < 5; j++)
          if (r() > 0.16) box(x + i * 11, y - 0.6, z + j * 11, 10.6, 1.7, 10.6, mul(STONE, 0.72 + r() * 0.2));
      // a wall of it, laid stone by stone: from a to b, as high as top says at each place, with windows left out of it
      const COURSE = 5.2;
      const laid = (ax, az, bx, bz, top, hole = () => false, thick = 5) => {
        const l = Math.hypot(bx - ax, bz - az),
          yaw = -Math.atan2(bz - az, bx - ax),
          n = Math.round(l / 9);
        for (let k = 0; k * COURSE < 100; k++)
          for (let i = 0; i <= n; i++) {
            // (each course half a stone further on)
            const u = (i + (k % 2 ? 0.5 : 0)) / n;
            if (u > 1 || (k + 0.5) * COURSE > top(u) + (hash(i + ax, k + bz) - 0.5) * 7 || hole(u * l, (k + 0.5) * COURSE)) continue; // prettier-ignore
            const c = mul(
              mix(STONE, HX(0x8f9a78), 0.5 * hash(k, i + bx) * sm(5, 0, k)),
              0.78 + 0.28 * hash(i + bx, k * 3),
            );
            box(x + ax + (bx - ax) * u, y + k * COURSE, z + az + (bz - az) * u, l / n - 0.25, COURSE - 0.2, thick + hash(i, k) * 0.8, c, 0, yaw); // prettier-ignore
          }
        for (let d = 2; d < l; d += 5)
          if (!hole(d, 4))
            wall(x + ax + ((bx - ax) * d) / l, y, z + az + ((bz - az) * d) / l, thick / 2 + 1, top(d / l));
      };
      // (pointed windows, one in each bay)
      const bays = (d, v) => {
        const u = Math.abs((((d % 24) + 24) % 24) - 12);
        return v > 12 && v < 32 && u < 4.6 * Math.min(1, (34 - v) / 9);
      };
      const ruin = (a, b, n) => u => mix([a], [b], u)[0] * (0.62 + 0.55 * noise(u * 7 + n, n));
      laid(-71, -50, 73, -50, ruin(58, 14, 3), bays);
      laid(-71, 50, 73, 50, ruin(64, 24, 8), bays);
      // the front of it, with a door, and a round window over that
      laid(-71, -50, -71, 50, u => 74 - 46 * Math.abs(u - 0.5), (d, v) => (Math.abs(d - 50) < 11 && v < 25 - Math.abs(d - 50) * 0.5) || Math.hypot(d - 50, v - 46) < 10, 6); // prettier-ignore
      laid(73, -50, 73, -22, ruin(22, 9, 5));
      // (pillars down the middle, and not one of them whole)
      for (const q of [-1, 1])
        for (let i = 0; i < 5; i++) {
          const k = [40, 16, 27, 9, 20][(i + (q > 0 ? 2 : 0)) % 5];
          M.lathe(x - 46 + i * 25, z + q * 22, [[4.4, y], [4.4, y + 2.4], [3.2, y + 3.4], [3, y + k]], 9, mul(STONE, 1.04), { flat: true }); // prettier-ignore
          wall(x - 46 + i * 25, y, z + q * 22, 3.4, k);
        }
      // the tower that broke: a ring of stones, highest in the west
      for (let k = 0; k < 24; k++)
        for (let i = 0; i < 12; i++) {
          const a = ((i + (k % 2) / 2) / 12) * TAU;
          if (k * 5.4 > 74 - 44 * Math.cos(a + 0.5) + 14 * (hash(i, 7) - 0.5)) continue;
          if (Math.cos(a) > 0.9 && k < 5) continue;
          if (k % 6 === 3 && i % 3 === 0) continue;
          box(x - 102 + Math.cos(a) * 24, y + k * 5.4, z + Math.sin(a) * 24, 6, 5.2, 12.3, mul(STONE, 0.78 + 0.26 * hash(i, k)), 0, -a); // prettier-ignore
          if (k < 2) wall(x - 102 + Math.cos(a) * 24, y, z + Math.sin(a) * 24, 5.6, 40);
        }
      for (let i = 0; i < 16; i++)
        block(x + 30 + (r() - 0.5) * 190, z + (r() - 0.5) * 150, 2.5 + r() * 3.5, 3 + r() * 4, STONE);
    }
    yield;
    // ---- the lighthouse. A way winds up round it, wide enough for three, all the way to the lamp
    {
      const { x, z, h: hi, r: rad } = PLAN.tower,
        y = 46,
        wide = u => rad * (1 - 0.34 * u);
      const RED = HX(0xc85448),
        PALE = HX(0xf2ead8);
      for (let i = 0; i < 9; i++) {
        const a = i / 9,
          b = (i + 1) / 9;
        M.lathe(x, z, [[wide(a), y - 3 + a * hi], [wide(b), y - 3 + b * hi]], 16, k => mul(i % 2 ? PALE : RED, 0.9 + 0.1 * k), { cap: false }); // prettier-ignore
      }
      for (let k = 0; k < 9; k++) {
        const a = k / 9;
        // (thick things are in the way no further out than 18 from their middle: so it is a ring of them)
        for (let i = 0; i < 8; i++) {
          const q = (i / 8) * TAU,
            d = wide(a) - 15;
          solid.push([x + Math.cos(q) * d, z + Math.sin(q) * d, 15.2, y + a * hi - 6, y + (a + 1 / 9) * hi]);
        }
      }
      const turns = 5,
        n = 260,
        on = i => {
          const u = i / n,
            a = u * turns * TAU + Math.PI / 2;
          return [a, y + 0.5 + u * (hi - 2), wide(u)];
        };
      for (let i = 0; i < n; i++) {
        const [a, ya, wa] = on(i),
          [b, yb, wb] = on(i + 1),
          P = (t, d, k) => [x + Math.cos(t) * d, k, z + Math.sin(t) * d],
          c = mul(WOOD, 0.84 + 0.22 * hash(i, 3));
        M.quad(P(a, wa - 1, ya), P(b, wb - 1, yb), P(b, wb + 13, yb), P(a, wa + 13, ya), c, 0, 0, [0, 1, 0]);
        M.quad(P(a, wa + 13, ya - 1.6), P(b, wb + 13, yb - 1.6), P(b, wb - 1, yb - 1.6), P(a, wa - 1, ya - 1.6), mul(c, 0.5), 0, 0, [0, -1, 0]); // prettier-ignore
        M.sides([P(a, wa + 13, ya - 1.6), P(b, wb + 13, yb - 1.6), P(b, wb + 13, yb), P(a, wa + 13, ya)], mul(c, 0.7), mul(c, 0.6)); // prettier-ignore
        if (i % 5 === 0) {
          const p = P(a, wa + 12.4, ya);
          box(p[0], ya - 1, p[2], 0.8, 7, 0.8, mul(WOOD, 0.6));
          const e = P(b, wb - 2, yb - 9);
          M.sides([P(a, wa + 11, ya - 1.7), P(a, wa - 1, ya - 1.7), P(a, wa - 1, ya - 12), e], mul(WOOD, 0.55), mul(WOOD, 0.5)); // prettier-ignore
        }
      }
      const top = y + hi;
      M.lathe(
        x,
        z,
        [
          [wide(1), top - 6],
          [wide(1) + 15, top - 2],
          [wide(1) + 15, top],
        ],
        20,
        mul(WOOD, 0.9),
      );
      M.lathe(
        x,
        z,
        [
          [9, top],
          [9, top + 4],
        ],
        12,
        PALE,
      );
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU;
        box(x + Math.cos(a) * 8.4, top + 4, z + Math.sin(a) * 8.4, 1, 17, 1, HX(0x4a4038));
      }
      M.ball(x, top + 12, z, 4.6, 6.4, 4.6, HX(0xfff0c0), { seg: 9, rows: 6, kind: LIT ? 1.5 : 5 });
      M.lathe(
        x,
        z,
        [
          [12, top + 21],
          [7, top + 28],
          [0.4, top + 38],
        ],
        12,
        RED,
      );
      solid.push([x, z, 9.6, top - 2, top + 30]);
      // (its keeper's shed, with nobody in it)
      box(x - 62, y - 1, z + 30, 24, 15, 18, PALE);
      M.quad([x - 76, y + 13, z + 41], [x - 48, y + 13, z + 41], [x - 48, y + 23, z + 30], [x - 76, y + 23, z + 30], RED); // prettier-ignore
      M.quad([x - 48, y + 13, z + 19], [x - 76, y + 13, z + 19], [x - 76, y + 23, z + 30], [x - 48, y + 23, z + 30], mul(RED, 0.8)); // prettier-ignore
      for (const u of [-70, -62, -54]) for (const v of [25, 35]) wall(x + u, y, z + v, 6, 20);
    }
    // (the galleon's sides: she herself is drawn with what moves)
    for (let k = -5; k < 6; k++)
      wall(PLAN.ship.x + Math.sin(0.5) * k * 10, 18, PLAN.ship.z + Math.cos(0.5) * k * 10, 13 - Math.abs(k) * 0.9, 40);
    yield;
    // ---- the garden: coral turned to stone
    {
      const G = PLAN.garden;
      const limb = (p, d, l, w, c, n) => {
        const q = add(p, mul(d, l)),
          s = norm(b3.cross(d, [0.3, 0.2, 1])),
          u = b3.cross(s, d),
          ring = (o, e) => Array.from({ length: 6 }, (_, i) => add(o, add(mul(s, Math.cos((i / 6) * TAU) * e), mul(u, Math.sin((i / 6) * TAU) * e)))), // prettier-ignore
          a = ring(p, w),
          b = ring(q, w * 0.7),
          k = mix(c, HX(0xfff4ec), n > 2 ? 0 : 0.35);
        for (let i = 0; i < 6; i++) M.quad(a[(i + 1) % 6], a[i], b[i], b[(i + 1) % 6], mul(k, 0.82 + 0.05 * i));
        if (n <= 0) return void M.ball(q[0], q[1], q[2], w * 1.1, w * 1.1, w * 1.1, k, { seg: 6, rows: 4, flat: true });
        const m = n > 2 ? 3 : 2;
        for (let i = 0; i < m; i++) {
          const a1 = (i / m) * TAU + r() * 2;
          limb(sub(q, mul(d, w * 0.5)), norm(add(mul(d, 0.95), [Math.cos(a1) * 0.75, 0.25, Math.sin(a1) * 0.75])), l * (0.62 + r() * 0.2), w * 0.68, c, n - 1); // prettier-ignore
        }
      };
      for (let k = 0; k < 64; k++) {
        const a = k * 2.4 + r() * 0.5,
          d = 50 + Math.sqrt(k / 64) * (G.r - 70),
          x = G.x + Math.cos(a) * d,
          z = G.z + Math.sin(a) * d,
          s = 0.45 + r() * r() * 1.1 + (k % 9 === 0 ? 0.7 : 0),
          y = ground(x, z);
        if (road(x, z) < 26 || LIGHTS.some(q => Math.hypot(q.x - x, q.z - z) < 30)) continue;
        if (k % 3 === 1) {
          // (a plate on a stalk, as broad as a house: one can jump up on the low ones)
          const hi = 9 + r() * 34;
          M.lathe(x, z, [[5 * s + 2, y - 3], [3 * s + 1, y + hi * 0.7], [16 * s + 5, y + hi], [15 * s + 5, y + hi + 2.4]], 11, k1 => mul(CORAL[k % 4], 0.72 + 0.34 * k1), { flat: true, jag: 0.06 }); // prettier-ignore
          wall(x, y, z, 4 * s + 2, hi * 0.8);
        } else {
          limb([x, y - 4, z], norm([(r() - 0.5) * 0.3, 1, (r() - 0.5) * 0.3]), 34 * s, 6.4 * s, CORAL[k % 4], 3);
          wall(x, y, z, 6 * s, 30 * s);
        }
        if (k % 6 === 5) yield;
      }
    }
    // ---- an arch across the road to the garden
    for (const [u, v, w, hi] of [
      [-46, 0, 17, 62],
      [-42, 7, 12, 40],
      [44, 2, 16, 70],
      [50, -8, 12, 44],
    ])
      // prettier-ignore
      block(800 + u * 0.35, -520 + u + v, w, hi * 1.5);
    for (let i = -3; i < 4; i++)
      M.rock(800 + i * 4.4, -520 + i * 14, 12, 21, mix(ROCK, ROCK2, r() * 0.6), { y: ground(800, -560) + 88 - i * i * 1.5 }); // prettier-ignore
    // ---- where the five lights stand
    for (const q of LIGHTS) {
      const y = ground(q.x, q.z);
      M.lathe(
        q.x,
        q.z,
        [
          [9, y - 3],
          [8.4, y + 1.1],
          [6.4, y + 1.1],
          [6, y + 2.2],
        ],
        10,
        mul(STONE, 0.95),
        { flat: true },
      );
      M.lathe(
        q.x,
        q.z,
        [
          [2.2, y + 2],
          [1.3, y + 5],
          [1.1, y + 17],
          [3.4, y + 18.4],
          [3.4, y + 19.4],
        ],
        8,
        HX(0x54605c),
      );
      for (let i = 0; i < 4; i++)
        box(q.x + Math.cos(i * 1.571 + 0.785) * 2.8, y + 19, q.z + Math.sin(i * 1.571 + 0.785) * 2.8, 0.5, 6, 0.5, HX(0x54605c)); // prettier-ignore
      M.lathe(
        q.x,
        q.z,
        [
          [4, y + 25],
          [0.3, y + 29],
        ],
        8,
        HX(0x54605c),
      );
      wall(q.x, y, q.z, 2.4, 26);
    }
    return {
      solid,
      env: K.env(t, {
        isles: [[1e6, 1e6, 1, 0]], // (there has to be one, or the water has no foam)
        wat: HX(0x1f7fb0),
        wat2: HX(0x4cbccc),
        fog: [330, 3300, 0.95, 0],
        far: 3900,
      }),
      amb: "none",
    };
  };
  // some of it ahead of time
  let ahead = null;
  const make = ms => {
    if (ahead && ahead.out) return true;
    if (!ahead) {
      const M = new B3Mesh();
      M.B = new Float32Array(HANDS.phone ? 9e6 : 16e6);
      M.seed = b3.rnd(7);
      M.props = [];
      M.kit = null;
      ahead = { M, go: steps(M, B3_ARENAS.TOD.flow), out: null };
    }
    const end = performance.now() + ms;
    while (performance.now() < end) {
      const q = ahead.go.next();
      if (q.done) {
        ahead.out = q.value;
        return true;
      }
    }
    return false;
  };
  B3_ARENAS.A.mainland = M => {
    make(1e9);
    const { M: P, out } = ahead;
    ahead = null;
    // (what was made already is taken as it is, and nothing of it is copied)
    Object.assign(M, { B: P.B, n: P.n, V: null, things: P.things, ends: P.ends, lands: [] });
    M.stands = out.solid;
    return out;
  };

  // ---- what one has done there
  const mine = () => H.S.mainland || (H.S.mainland = {}),
    lit = id => (mine().lit || []).includes(id),
    all = () => LIGHTS.every(q => lit(q.id));
  const light = q => {
    const S = mine();
    (S.lit || (S.lit = [])).push(q.id);
    H.keep();
    A.strike(A.st.me, "cheer");
    SOUND.chime();
    H.log("Lit the harbour light at " + q.name.replace(/^The /, "the ") + ".");
    const n = LIGHTS.length - S.lit.length;
    H.toast(q.say + (n ? " " + n + (n > 1 ? " more lights are dark." : " more light is dark.") : ""), q.name);
    if (!n) {
      SOUND.toll();
      setTimeout(() => {
        if (!AWAY.on || AWAY.id !== "mainland") return;
        H.toast("All five burn. And over there, miles from any water, the great lamp turns. Somebody will see it.", "The Long Wait"); // prettier-ignore
        H.log("All five harbour lights burn, and the lighthouse on the mainland turns again.");
        H.wish("The Long Wait");
      }, 5200);
    }
  };

  // ---- the herds. They go their own way, and nobody is asked anything
  const HERDS = [
    ["brachiosaurus", 3, 92, -230, -260, 240],
    ["elephant", 4, 40, 560, -260, 190],
    ["stag", 5, 21, 330, 1000, 150],
    ["triceratops", 3, 34, 1000, 330, 170],
    ["capybara", 4, 11, -400, 60, 60],
    ["stegosaurus", 2, 40, 200, -640, 150],
    // (one, by itself, behind the plateau. It is no more dangerous than the others, and nobody is told)
    ["trex", 1, 62, 60, 1800, 260],
  ];
  const gather = () => {
    beasts = [];
    for (const [n, many, tall, x0, z0, w] of HERDS) {
      if (MODELS.want(n)) continue;
      for (let i = 0; i < many; i++) {
        const a = i * 2.4,
          x = x0 + Math.cos(a) * (18 + i * tall * 0.8),
          z = z0 + Math.sin(a) * (18 + i * tall * 0.8),
          b = A.being(n, x, z, tall * (i ? 0.78 + 0.1 * (i % 3) : 1));
        if (!b) continue;
        Object.assign(b, {
          y: ground(x, z),
          home: [x0, z0],
          far: w,
          rest: Math.random() * 9,
          yaw: a,
          want: a,
          goal: null,
        });
        beasts.push(b);
        A.st.herd.push(b);
      }
    }
    return beasts.length > 0;
  };
  const roam = (b, dt) => {
    const d = Math.hypot(b.x - A.st.me.x, b.z - A.st.me.z);
    A.settle(b, dt);
    b.rest -= dt;
    if (b.goal) {
      const x = b.goal[0] - b.x,
        z = b.goal[1] - b.z;
      // (whoever is that large is walked round, and doesn't walk over anybody)
      if (Math.hypot(x, z) > 4 && !b.stuck && d > b.r + 12) return A.go(b, x, z, false, dt);
      b.goal = null;
      b.stuck = false;
      b.rest = 4 + Math.random() * 14;
    }
    A.go(b, 0, 0, false, dt);
    if (b.rest < 0) {
      b.rest = 3;
      const a = Math.random() * TAU,
        l = Math.random() * b.far,
        x = b.home[0] + Math.cos(a) * l,
        z = b.home[1] + Math.sin(a) * l;
      if (ground(x, z) > SEA + 4 && Math.abs(ground(x, z) - b.y) < 40) b.goal = [x, z];
    }
  };

  // ---- the sail: off something high, and jump pressed again in the air
  const high = () => A.st.me.y + A.st.me.up - ground(A.st.me.x, A.st.me.z);
  const unfold = () => {
    const m = A.st.me;
    fly = { y: m.y + m.up, v: 34, yaw: m.yaw, roll: 0, k: 0, sink: 4, held: true };
    m.act = "";
    m.actK = 0;
    SOUND.whoosh?.();
    if (!mine().sail) {
      mine().sail = 1;
      H.keep();
      H.toast("Steer where you like. Run to dive, and press jump again to let go.", "On a sail");
    }
  };
  const fold = () => {
    const m = A.st.me;
    m.deck = null;
    m.y = A.high(m.x, m.z, fly.y + 3);
    m.up = Math.max(0, fly.y - m.y);
    m.uv = m.up > 1 ? -6 : 0;
    m.yaw = m.want = fly.yaw;
    fly = null;
  };
  const glide = (dx, dz, run, dt) => {
    const m = A.st.me,
      on = Math.hypot(dx, dz) > 0.12,
      e = k => 1 - Math.exp(-dt * k);
    fly.k = Math.min(1, fly.k + dt * 3.4);
    const d = on ? A.turn(Math.atan2(dx, dz) - fly.yaw) : 0;
    fly.roll += (clamp(d, -1, 1) * 0.5 - fly.roll) * e(3.4);
    fly.yaw += fly.roll * 2.6 * dt;
    fly.v += ((run && on ? 92 : 58) - fly.v) * e(0.9);
    // (the wind comes up the side of a hill)
    const x = m.x + Math.sin(fly.yaw) * fly.v * dt,
      z = m.z + Math.cos(fly.yaw) * fly.v * dt,
      rise = clamp((ground(x + Math.sin(fly.yaw) * 40, z + Math.cos(fly.yaw) * 40) - ground(x, z)) * 0.16, 0, 7);
    fly.sink += ((run && on ? 24 : 8.5) - rise - fly.sink) * e(1.6);
    fly.y -= fly.sink * dt;
    const g = A.high(x, z, fly.y + 2);
    if (
      Math.hypot(x, z) > R - 12 ||
      A.blocked(Object.assign({}, m, { y: fly.y, low: -99 }), x, z) ||
      ground(x, z) > fly.y + 1
    ) {
      // (against something: he comes round)
      fly.yaw += dt * 3;
      fly.v *= Math.exp(-dt * 3);
      fly.y = Math.max(fly.y, ground(m.x, m.z) + 0.4);
    } else ((m.x = x), (m.z = z));
    if (T - A.touch() > 1.4 && VIEW.how !== "eyes")
      A.st.yaw += A.turn(fly.yaw + Math.PI - A.st.yaw) * (1 - Math.exp(-dt * 0.9));
    m.y = fly.y;
    m.up = 0;
    m.uv = 0;
    m.amp = 0;
    m.yaw = m.want = fly.yaw;
    m.deck = A.b3.trs([m.x, fly.y, m.z], fly.yaw, [m.k, m.k, m.k], 0.28 + (run && on ? 0.22 : 0), -fly.roll * 0.7);
    const jump = A.keys.has("Space");
    if (!jump) fly.held = false;
    // (over the lake he lets himself be carried on: nobody can stand there)
    if (fly.y < g + 0.6 || (jump && !fly.held)) fold();
  };
  // the camera on a sail: behind and a little above, and it comes round by itself when nobody turns it
  const behind = () => {
    if (VIEW.how === "eyes") return null;
    const m = A.st.me,
      st = A.st,
      e = clamp(st.pitch + 0.06, -0.25, 1),
      far = (A.cv.height > A.cv.width ? 74 : 56) * clamp(st.zoom, 0.6, 1.8),
      c = [m.x, fly.y + 13, m.z],
      p = add(c, [Math.sin(st.yaw) * Math.cos(e) * far, Math.sin(e) * far, Math.cos(st.yaw) * Math.cos(e) * far]);
    p[1] = Math.max(p[1], ground(p[0], p[2]) + 4);
    // (the faster, the wider)
    return { eye: p, to: add(c, [0, 6, 0]), fov: 0.84 + 0.16 * clamp((fly.v - 50) / 42), focus: far };
  };
  let cloth = null;
  const sail = () => {
    if (cloth) return cloth;
    const M = new B3Mesh(),
      C = [HX(0xf2b84a), HX(0xe8604a), HX(0xf6efdc)],
      n = 10,
      P = (i, k) => {
        const u = (i / n) * 2 - 1;
        return [u * 15, 21 - u * u * 6.5 - k * 1.2, 3.4 - k * 8.6 * (1 - 0.3 * u * u)];
      };
    for (let i = 0; i < n; i++)
      M.sides([P(i, 0), P(i + 1, 0), P(i + 1, 1), P(i, 1)], C[i % 3], mul(C[i % 3], 0.7), { kind: 2, num: 0.1 });
    for (const i of [0, 3, 7, n])
      for (const k of [0, 1]) {
        const a = P(i, k),
          b = [Math.sign(a[0]) * 2.6, 12.6, 1];
        M.sides([a, add(a, [0.22, 0, 0]), add(b, [0.22, 0, 0]), b], HX(0x6a5a48), HX(0x6a5a48));
      }
    return (cloth = A.R.mesh(M.data()));
  };

  // ---- where one is
  const WHERE = () => {
    const m = A.st.me,
      near = (p, r) => Math.hypot(m.x - p.x, m.z - p.z) < r;
    if (brow(m.x, m.z) > -6) return near(PLAN.hall, 130) ? "The Harbour Hall" : "The First Isle";
    if (near(PLAN.tower, 190)) return "The Long Wait";
    if (near(PLAN.ship, 200)) return "The Good Intention";
    if (near(PLAN.garden, PLAN.garden.r)) return "The Garden";
    if (near(PLAN.lake, PLAN.lake.r * 1.15)) return "What's Left";
    if (PLAN.peaks.some(q => Math.hypot(m.x - q[0], m.z - q[1]) < q[2] * 0.72)) return "Hat and Coat";
    const w = PLAN.woods.find(q => Math.hypot(m.x - q[0], m.z - q[1]) < q[2] * 0.85);
    return w ? (w[3] === "fir" ? "The Dark Green" : "The Light Green") : "The Old Sea Floor";
  };
  const offer = () => {
    if (BALLOON.on) return BALLOON.offer();
    if (fly) return { act: ["Let go", fold] };
    const m = A.st.me,
      o = {},
      q = LIGHTS.find(q => !lit(q.id) && Math.hypot(m.x - q.x, m.z - q.z) < 17),
      b = AWAY.who();
    if (high() > 16 && m.up > 8) o.act = ["Open the sail", unfold];
    else if (q) o.act = ["Light it", () => light(q)];
    else if (BALLOON.near()) o.act = ["Fly back to the isles", BALLOON.back];
    else if (b) o.act = Object.assign(["Talk to " + FOLK[b.name].name, () => AWAY.talk(b) && AWAY.tell(b, H.fresh(FOLK[b.name].say))], { on: b }); // prettier-ignore
    return o;
  };
  const tick = dt => {
    T += dt;
    BALLOON.tick(dt);
    const m = A.st.me;
    if (!beasts.length && (told -= dt) < 0) {
      told = 1;
      gather();
    }
    for (const b of beasts) if (Math.hypot(b.x - m.x, b.z - m.z) < 900) roam(b, dt);
    if (fly || BALLOON.on) return;
    const jump = A.keys.has("Space");
    if (jump && !tick.was && m.up > 8 && high() > 16 && m.uv < 12) unfold();
    tick.was = jump;
    const w = WHERE();
    if (w !== sub1) sub1 = w;
  };
  const HULL = { o: { kind: "galleon", x: PLAN.ship.x, z: PLAN.ship.z, yaw: 0.5, v: 26, tr: 0, look: {}, live: {} }, ready: false }; // prettier-ignore
  const scene = (s, out) => {
    const e = s.cam ? s.cam.eye : [A.st.me.x, 40, A.st.me.z],
      dark = H.dark ? H.dark() : false;
    s.env = Object.assign({}, s.env, { isles: [[1e6, 1e6, 1, 0]], fog: [330, 3300, 0.99, 0], far: 3900 });
    // (where the sky begins it is as pale as what is far away, or there is a line all along the horizon)
    if (s.env.flow) {
      const d = s.env.flow.dome.slice();
      for (let i = 0; i < 3; i++) ((d[i + 3] = d[i]), (d[i + 6] = d[i] + (d[i + 6] - d[i]) * 0.5));
      s.env.flow = Object.assign({}, s.env.flow, { dome: d });
    }
    s.lawn = (x, z, y) => Math.abs(ground(x, z) - y) < 1.5;
    s.lawnBy = [A.st.me.x, A.st.me.y, A.st.me.z];
    s.world = s.world.slice();
    // mist along the foot of the cliffs, that never quite keeps still
    const P = PLAN.isle;
    for (let i = 0; i < 90; i++) {
      const a = (i / 90) * TAU + 0.02 * Math.sin(T * 0.05 + i),
        d = P.r * 1.1 + 46 * Math.sin(i * 5.1),
        x = P.x + Math.sin(a) * d,
        z = P.z + Math.cos(a) * d,
        far = Math.hypot(x - e[0], z - e[2]);
      if (far < 160 || far > 2600) continue;
      const y = ground(x, z) + 9 + 4 * Math.sin(T * 0.12 + i * 2);
      if (y > 90) continue;
      // (whoever is close sees through it)
      out.dot([x, y, z], 40 + 12 * Math.sin(i * 3.3), s.env.fogC, 0.15 * sm(160, 620, far), { s: 0, k: 1, add: 0 });
    }
    // the galleon, as upright as on the day the water left. Her sails are still set
    if (HULL.ready || (HULL.ready = !MODELS.want("galleon"))) {
      const t = Object.assign(DRAWN.vessel("aground", HULL.o), { far: 2600 }),
        M = Float32Array.from(t.M);
      M[13] += ground(HULL.o.x, HULL.o.z) - SEA + 3;
      t.M = M;
      s.mons.push(t);
    }
    // the five, and the great one when they all burn
    for (const q of LIGHTS) {
      const y = ground(q.x, q.z) + 22.5,
        d = Math.hypot(q.x - e[0], q.z - e[2]);
      if (!lit(q.id)) continue;
      const b = 0.9 + 0.1 * Math.sin(T * 7 + q.x);
      out.dot([q.x, y, q.z], 2.4 + d * 0.004, [1.3, 1, 0.55], b, { s: 1, add: 1 });
      out.dot([q.x, y, q.z], 12 + d * 0.02, [1, 0.72, 0.34], 0.5 * b, { s: 0, add: 1 });
      if (d < 300) out.lamp([q.x, y, q.z], 70, [1.5, 1.05, 0.5], dark ? 1 : 0.4);
    }
    if (all()) {
      const { x, z } = PLAN.tower,
        p = [x, 46 + PLAN.tower.h + 12, z],
        a = T * 0.5;
      out.dot(p, 34, [1.2, 1, 0.66], 0.8, { s: 0, add: 1 });
      // (a beam to either side, wide and faint about a narrow bright one)
      for (const q of [0, Math.PI])
        for (const [l, w, k] of [
          [620, 30, 0.1],
          [470, 15, 0.16],
          [300, 6, 0.3],
        ]) {
          // prettier-ignore
          const to = [x + Math.cos(a + q) * l, p[1] - l * 0.06, z + Math.sin(a + q) * l];
          out.line(
            [x + Math.cos(a + q) * 8, p[1], z + Math.sin(a + q) * 8],
            to,
            w,
            [1, 0.88, 0.6],
            k * (dark ? 1 : 0.3),
          );
        }
    }
    if (fly) {
      // (as large as whoever hangs on it, and not as their model is: those are made in all sizes)
      const k = (A.st.me.size / 15) * (0.3 + 0.7 * fly.k);
      s.world.push({ m: sail(), M: A.b3.trs([A.st.me.x, fly.y, A.st.me.z], fly.yaw, [k, k, k], 0.1, -fly.roll) });
    }
    BALLOON.scene(s, out);
  };
  const drive = (dx, dz, run, dt) => {
    if (BALLOON.on) return BALLOON.drive(dx, dz, run, dt);
    if (!fly) return false;
    glide(dx, dz, run, dt);
    return true;
  };
  const clear = () => {
    fly = null;
    beasts = [];
    A.st.me.deck = null;
  };
  return Object.assign(
    AWAY.add({
      id: "mainland",
      NAME,
      FOLK,
      mine,
      spot: [PLAN.pier.x, PLAN.pier.from + 30],
      face: Math.PI,
      view: [0, 0.16, 1.2],
      wide: Math.ceil(HALF / 1.5),
      edge: R,
      tall: 900,
      hours: true, // (the day goes on here as on the isles)
      start: q => {
        H = q;
        A = q.api;
      },
      begin: first => {
        clear();
        // (a list of its own: those who are talked to are another one, away.js)
        A.st.herd = A.st.herd.slice();
        for (const q of HERDS) MODELS.want(q[0]);
        MODELS.want("galleon");
        if (first) H.log("Flew to the mainland in a balloon.");
      },
      end: clear,
      get showing() {
        return false;
      },
      // (here, and not below: what is copied into an object is copied once, and stays as it was then)
      get fly() {
        return fly;
      },
      sub: WHERE,
      dry: (x, z) => ground(x, z) > SEA + 1.5,
      // (one flies there. Whoever follows a friend is simply there)
      at: () => BALLOON.near() && "Climb into the balloon",
      fetch: () => BALLOON.out(),
      door: () => {},
      h: ground,
      raw: ground,
      sail,
      own: () => false,
      offer,
      tick,
      scene,
      drive,
      eye: () => (BALLOON.on ? BALLOON.eye() : fly ? behind() : null),
    }),
    { PLAN, LIGHTS, HERDS, make, brow, light, all, unfold }, // prettier-ignore
  );
})();
