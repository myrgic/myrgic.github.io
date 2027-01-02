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
    CELL = 12,
    N = 440, // (cells from side to side)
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
    // what runs out of the lake, and the soft ground it ends in. Nowhere deeper than a knee: one wades through
    mire: { x: -700, z: 1400, r: 330 },
    // places that are one shape each: a tree on a rock in the middle of a white pan, mooring posts of stone, a breaker that has turned to stone, and the pools that steam
    crust: { x: 1150, z: 1450, r: 270 },
    posts: { x: 1660, z: 400, r: 250 },
    wave: { x: -1500, z: 690, r: 210 },
    kettles: { x: -1010, z: -1420, r: 120 },
    // which way from the middle of the plateau its stream goes over the edge
    falls: -1.69,
    brook: [[-600, 905], [-690, 930], [-752, 890]], // prettier-ignore
    river: [[-700, 230], [-610, 420], [-720, 610], [-800, 800], [-700, 980], [-720, 1180]], // prettier-ignore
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
      [640, 2010, 250, 130],
      [-960, 1640, 280, 112],
    ],
    // where a wood stands: [x, z, r, what of]
    woods: [
      [-620, -1180, 440, "tall"],
      [-1180, 250, 380, "fir"],
      [250, 1180, 260, "oak"],
      [420, 60, 260, "oak"],
      [-330, 420, 190, "oak"],
      [1020, 620, 310, "rust"],
      [1290, -330, 260, "rust"],
      [-1020, 820, 250, "oak"],
      [-700, 1400, 360, "wet"],
      [-1120, -1560, 250, "tall"],
      [420, -1250, 260, "fir"],
      [-260, 1880, 220, "fir"],
      [560, 1760, 300, "flat"],
      [-1180, 1500, 260, "flat"],
    ],
    // the roads: lists of places they go by
    roads: [
      [[610, 700], [640, 560], [520, 250], [300, 20], [120, -200], [60, -560], [150, -900]],
      [[300, 20], [560, 130], [820, 20]],
      [[120, -200], [-120, -180], [-380, -90]],
      [[60, -560], [420, -560], [800, -520], [1180, -760], [1330, -900]],
      [[640, 560], [900, 800], [860, 1180], [560, 1560], [20, 1730], [-400, 1560],],
      [[820, 20], [1090, 60], [1400, 300], [1600, 390]],
      [[860, 1180], [1000, 1330]],
      [[60, -560], [-300, -640], [-800, -620], [-1160, -690]],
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
  // the way up the Hat, that winds: [x, z, how high]
  const TRAIL = [
    [-1160, -690, 74],
    [-1330, -620, 150],
    [-1430, -750, 236],
    [-1345, -900, 318],
    [-1450, -1040, 402],
    [-1610, -1050, 474],
    [-1712, -940, 540],
    [-1660, -850, 596],
    [-1606, -892, 634],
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
  const ridged = (x, z) => 1 - Math.abs(2 * noise(x, z) - 1);
  // a hill: bent out of round, gentle on one side and in steps of rock on the other. calm: how little of the steps there is to be (a road goes by)
  const mound = (x, z, [cx, cz, r, h], calm) => {
    if (Math.abs(x - cx) > r * 1.6 || Math.abs(z - cz) > r * 1.6) return 0;
    const u = x - cx + (fbm(x / 170 + 11, z / 170) - 0.5) * r * 0.9,
      v = z - cz + (fbm(x / 170, z / 170 + 31) - 0.5) * r * 0.9,
      a = Math.atan2(u, v),
      d = (Math.hypot(u, v) / r) * (1 + 0.2 * Math.sin(a * 2 + cx) + 0.08 * Math.sin(a * 5 + cz));
    if (d >= 1) return 0;
    const t = 1 - d,
      dome = t * t * (3 - 2 * t) * 0.9 + 0.1 * t,
      // (which side the rock is on: another for each)
      side = sm(0, 0.65, Math.cos(a - hash(cx, cz) * TAU)) * (1 - calm),
      q = t * 2.7 + (noise(x / 48, z / 48) - 0.5) * 0.5,
      step = (Math.floor(q) + sm(0.02, 0.3, q - Math.floor(q))) / 2.7;
    return h * (dome + (Math.min(1, step) * sm(0, 0.12, t) - dome) * side * 0.85);
  };
  // a mountain: ridges that run down from it, and a second summit on its shoulder
  const peak = (x, z, [cx, cz, r, h]) => {
    const d0 = Math.hypot(x - cx, z - cz) / r;
    if (d0 >= 1.1) return 0;
    const w = r * 0.34 * sm(0.04, 0.45, d0),
      u = x - cx + (fbm(x / 210 + 5, z / 210) - 0.5) * w * 2,
      v = z - cz + (fbm(x / 210, z / 210 + 17) - 0.5) * w * 2,
      a = Math.atan2(u, v),
      d = Math.hypot(u, v) / r;
    if (d >= 1) return 0;
    const R = ridged(x / 150, z / 150) * 0.6 + ridged(x / 58 + 3, z / 58) * 0.4,
      k = sm(0.02, 0.22, d),
      one = (1 - d) ** 1.5 * (1 + k * (0.52 * (R - 0.62) + 0.13 * Math.sin(a * 3 + cx))),
      b = hash(cz, cx) * TAU,
      e = Math.hypot(u - Math.sin(b) * r * 0.3, v - Math.cos(b) * r * 0.3) / (r * 0.3),
      two = e < 1 ? 0.52 * (1 - e) ** 1.2 * (0.8 + 0.4 * R) + 0.1 : 0;
    return h * Math.max(one, two * sm(1, 0.7, d));
  };
  const h = (x, z) => {
    const d0 = Math.hypot(x, z);
    let y = 9 + 26 * fbm(x / 420 + 3, z / 420 + 7) + 5 * fbm(x / 90, z / 90);
    const way = road(x, z),
      calm = sm(85, 26, way);
    let up = 0;
    for (const q of PLAN.hills) up = Math.max(up, mound(x, z, q, calm));
    for (const q of PLAN.peaks) up = Math.max(up, peak(x, z, q));
    y = Math.max(y, y * (1 - 0.5 * sm(0, 60, up)) + up);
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
    // the river, in a dale of its own, and the mire: as much water as land, all of it hardly higher than the sea was
    const Q = PLAN.mire,
      wet = Math.hypot(x - Q.x, z - Q.z) / (Q.r * (1 + 0.16 * Math.sin(Math.atan2(x - Q.x, z - Q.z) * 3 + 2)));
    if (x > -1250 && x < -250 && z > 120) {
      const o =
        Math.min(along(x, z, PLAN.river)[0], along(x, z, PLAN.brook)[0] + 5) + 16 * (noise(x / 38, z / 38) - 0.5);
      if (o < 150) y = Math.min(y, SEA - 1.1 + 0.34 * Math.max(0, o - 15) + 0.004 * Math.max(0, o - 15) ** 2);
      if (wet < 1.35) {
        const soft = SEA + 9 * (fbm(x / 52 + 3, z / 52) - 0.47) + 0.8;
        y += (Math.max(SEA - 1.1, Math.min(SEA + 3.4, soft)) - y) * sm(1.35, 0.92, wet);
      }
    }
    // flat about what stands there
    const level = (p, r, to) => {
      const k = sm(r * 1.7, r, Math.hypot(x - p.x, z - p.z));
      if (k) y += (to - y) * k;
    };
    level(PLAN.tower, 90, 46);
    level(PLAN.ship, 110, 18);
    level(PLAN.garden, 200, 20 + 5 * fbm(x / 50, z / 50));
    level(PLAN.crust, 205, 12);
    level(PLAN.kettles, 92, 58 + 3 * noise(x / 40, z / 40));
    level(PLAN.posts, 150, 30 + 16 * sm(0.45, 0.6, noise(x / 90, z / 90)));
    // (a hollow, with what the wave has left in it)
    level(PLAN.wave, 130, 15 - 19 * sm(74, 30, Math.hypot(x - PLAN.wave.x - 20, z - PLAN.wave.z)));
    // and somebody's hollow, inside one of the hills: retreat.js
    y = RETREAT.lie(x, z, y);
    // the plateau, over all that
    const b = brow(x, z),
      P = PLAN.isle;
    if (b > -110) {
      const top =
        P.h + 10 * (fbm(x / 150, z / 150) - 0.5) + 34 * sm(330, 60, Math.hypot(x - P.x + 260, z - P.z - 260)) * (0.6 + 0.4 * fbm(x / 40, z / 40)); // prettier-ignore
      const edge = b + 20 * (fbm(x / 46, z / 46) - 0.5),
        // (half way down it stands out again, here more and there less: a ledge with room for a few trees)
        out = 34 * sm(0.4, 0.62, noise(x / 190 + 2, z / 190 + 4)) * sm(0.05, 0.16, Math.abs(Math.atan2(Math.sin(Math.atan2(x - P.x, z - P.z) - PLAN.falls), Math.cos(Math.atan2(x - P.x, z - P.z) - PLAN.falls)))); // prettier-ignore
      y = Math.max(
        y,
        y + (P.h * 0.52 + 12 * (noise(x / 70, z / 70) - 0.5) - y) * sm(-34 - out, -16 - out, edge) * sm(2, 12, out),
      );
      y += (Math.max(y, top) - y) * sm(-13, 5, edge);
      if (Math.hypot(x - PLAN.hall.x, z - PLAN.hall.z) < 170)
        y += (P.h - y) * sm(165, 105, Math.hypot(x - PLAN.hall.x, z - PLAN.hall.z));
    }
    // and the way down from it
    const [off, at] = along(x, z, RAMP);
    if (off < 46) y += (at - y) * sm(46, 17, off);
    // (and the way up the Hat, with room on top)
    if (x < -1050 && x > -1800 && z < -520 && z > -1160) {
      // (the mountain keeps back from it, or one would climb in a trench and see nothing: no higher beside it than so much for each step away)
      let most = 1e9;
      for (let i = 1; i < TRAIL.length; i++) {
        const [o, a] = along(x, z, [TRAIL[i - 1], TRAIL[i]]);
        most = Math.min(most, a + 0.6 * clamp(o - 15, 0, 62) + 2.1 * Math.max(0, o - 77));
      }
      y = Math.min(y, most + 0.25 * Math.max(0, y - most) * sm(40, 150, most - along(x, z, TRAIL)[1]));
      const [o2, a2] = along(x, z, TRAIL);
      if (o2 < 44) y += (a2 - y) * sm(44, 13, o2);
      const e = Math.hypot(x + 1606, z + 892);
      if (e < 52) y += (634 - y) * sm(52, 24, e);
    }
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

  // the pools that steam: [across, down, how wide]
  const KETTLES = [[0, 0, 24], [-44, 18, 14], [38, -26, 16], [30, 36, 12], [-26, -42, 13], [-64, -22, 9], [66, 14, 10], [4, 62, 9], [-46, 54, 8]]; // prettier-ignore
  // ---- what it is made of. Made in small steps, so that it can go on while the balloon is still rising
  const ROCK = HX(0xbcae9a),
    ROCK2 = HX(0x969088),
    SAND = HX(0xe6d3a0),
    PATH = HX(0xcdb083),
    SNOW = HX(0xf2f7ff),
    WOOD = HX(0x9a7250),
    STONE = HX(0xb9b09c),
    DARK = HX(0x4c9446),
    CORAL = [0xe88a94, 0xe8a878, 0xc890c8, 0xf0c8b8].map(HX),
    // the greens, by region: [in the sun, in a hollow]. What is not quite green any more still has to have more green than red in it, or no grass stands there (b3Green in src/b3dgl.js)
    GREENS = {
      mid: [HX(0x9cc456), HX(0x4f9a4c)],
      cold: [HX(0x7fb06a), HX(0x3c7c58)],
      gold: [HX(0xbcc25a), HX(0x80984a)],
      dry: [HX(0xc2c874), HX(0x92a658)],
    };
  // how much of each region a place belongs to
  const green = (x, z, lit) => {
    const n = (fbm(x / 240 + 9, z / 240) - 0.5) * 700,
      W = [
        ["cold", sm(-500, -1100, x * 0.8 + z * 0.5 + n)],
        ["gold", sm(620, 1050, x - Math.abs(z - 150) * 0.35 + n)],
        ["dry", sm(1250, 1650, z + Math.abs(x) * 0.12 + n * 0.6)],
      ];
    let c = mix(GREENS.mid[1], GREENS.mid[0], lit);
    for (const [k, w] of W) if (w > 0) c = mix(c, mix(GREENS[k][1], GREENS[k][0], lit), w);
    return c;
  };
  // rock, in bands as it was laid down, and another tone in each region
  const rocky = (x, y, z) => {
    const b = y / 11 + 1.6 * noise(x / 60, z / 60),
      k = Math.floor(b),
      c = mix(mix(ROCK, ROCK2, hash(k, 3) * 0.75), HX(0xc8a47c), 0.55 * sm(300, 1200, x + z * 0.2));
    return mul(mix(c, HX(0x8e98a6), 0.55 * sm(190, 420, y)), 0.9 + 0.2 * hash(k, 9) * sm(0, 0.2, b - k));
  };
  // (bend: how much the ground bulges there, 1, or is hollow, -1)
  const hue = (x, z, y, up, bend = 0) => {
    const P = PLAN,
      n = fbm(x / 130, z / 130),
      b = brow(x, z),
      w = Math.hypot(x - P.lake.x, z - P.lake.z);
    let c = green(x, z, clamp(0.46 + 0.5 * bend + 1.5 * (n - 0.5)));
    // (earth shows through, most of all where it bulges)
    c = mix(c, HX(0xc4b07c), 0.5 * sm(0.66, 0.78, fbm(x / 74 + 40, z / 74) + 0.08 * bend));
    if (w < P.lake.r * 1.35) c = mix(c, SAND, sm(P.lake.r * 1.35, P.lake.r * 1.1, w + 40 * n));
    const g = Math.hypot(x - P.garden.x, z - P.garden.z);
    if (g < P.garden.r) c = mix(c, mix(SAND, HX(0xf0c8c0), 0.5), sm(P.garden.r, P.garden.r * 0.7, g + 50 * n));
    const r = Math.min(road(x, z), along(x, z, RAMP)[0] + 4, along(x, z, TRAIL)[0] + 5, along(x, z, [[P.pier.x, P.pier.from], [20, 760], [P.hall.x, P.hall.z]])[0]); // prettier-ignore
    if (r < 20) c = mix(c, PATH, sm(19, 9, r + 7 * n));
    const near = (p, r0, r1) => sm(r0, r1, Math.hypot(x - p.x, z - p.z) + 60 * (n - 0.5));
    if (RETREAT.far(x, z) < 110) c = mix(c, HX(0x6cae4e), 0.7);
    // (salt, cracked into plates)
    const salt = near(P.crust, P.crust.r, P.crust.r * 0.86);
    if (salt) c = mix(c, mul(HX(0xfffaf2), 1.42), salt);
    const red = near(P.wave, P.wave.r * 1.15, P.wave.r * 0.8);
    if (red) c = mix(c, mix(HX(0xc8875c), HX(0xe0b080), n), red * 0.9);
    const dust = near(P.posts, P.posts.r, P.posts.r * 0.7);
    if (dust) c = mix(c, mix(HX(0xd0a878), HX(0xb0b060), sm(0.5, 0.62, n)), dust * 0.85);
    if (near(P.kettles, P.kettles.r, P.kettles.r * 0.75)) c = mix(c, mix(HX(0xece4d0), HX(0xd8c090), n), near(P.kettles, P.kettles.r, P.kettles.r * 0.75)); // prettier-ignore
    // (by the water the grass is fat and dark, and under it is mud)
    const M1 = P.mire,
      by = Math.min(along(x, z, P.river)[0] - 20, Math.hypot(x - M1.x, z - M1.z) - M1.r);
    if (by < 60 && z > 200) {
      c = mix(c, HX(0x5c9a44), 0.75 * sm(60, 0, by));
      c = mix(c, HX(0x8c7a54), sm(SEA + 1.3, SEA - 0.2, y));
    }
    const snow = b < -20 || b > 30 ? sm(235, 330, y + 130 * (n - 0.5) + 30 * bend) : 0;
    if (up < 0.86) c = mix(c, rocky(x, y, z), sm(0.86, 0.76, up));
    // (it lies where it is flat enough, and blows off the steep)
    return mix(c, SNOW, snow * Math.max(sm(0.4, 0.58, up), sm(330, 480, y) * sm(0.2, 0.4, up)));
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
        z = j * CELL - HALF,
        y = corner(i, j),
        q = (u, v) => corner(Math.max(0, Math.min(N, i + u)), Math.max(0, Math.min(N, j + v))),
        bend = clamp((y - (q(4, 0) + q(-4, 0) + q(0, 4) + q(0, -4)) / 4) / 9, -1, 1);
      return [[x, y, z], n, hue(x, z, y, n[1], bend)];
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
              k = 0.9 + 0.2 * hash(A0[0][0] + C0[0][0], B0[0][2]);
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
    for (const [x0, z0, x1, z1, e] of [
      [L.x - 560, L.z - 560, L.x + 560, L.z + 380, 20],
      [-1130, L.z + 380, -260, 1860, 10],
      [PLAN.wave.x - 80, PLAN.wave.z - 90, PLAN.wave.x + 110, PLAN.wave.z + 90, 10],
      [RETREAT.C.x - 30, RETREAT.C.z - 70, RETREAT.C.x + 100, RETREAT.C.z + 60, 10],
    ]) {
      // prettier-ignore
      for (let x = x0; x < x1; x += e) {
        for (let z = z0; z < z1; z += e) {
          const P = [[x, z + e], [x + e, z + e], [x + e, z], [x, z]], // prettier-ignore
            D = P.map(p => SEA - ground(...p));
          if (Math.max(...D, SEA - ground(x + e / 2, z + e / 2)) < 0.05) continue;
          M.quad(...P.map(p => [p[0], SEA, p[1]]), wat, 3, D.map(d => 2 + clamp(d * (e > 10 ? 2.2 : 46), 0, 60)), [0, 1, 0]); // prettier-ignore
        }
        if (e === 10 && x % 200 < 10) yield;
      }
    }
    yield;
    const box = (x, y, z, w, hi, d, c, kind = 0, yaw = 0) => M.box(x, y, z, w, hi, d, c, kind, 0, yaw),
      wall = (x, y, z, rad, hi) => solid.push([x, z, rad, y - 4, y + hi]);
    // blocks of worn stone, as those the isles are built of. lean: how far it is tipped, toward what it stands against
    const worn = (x, y, z, a, b, hi, yaw, lean = 0.08, tone) => {
      OLDLAND.block(
        M,
        x,
        y,
        z,
        a,
        b,
        hi,
        yaw,
        lean,
        tone || mix(rocky(x, y + hi * 0.5, z), HX(0xecdcb8), 0.2 + 0.3 * r()),
        green(x, z, 0.5),
        r,
      );
      if (a > 2.2) wall(x, y, z, Math.min(17, Math.min(a, b) * 0.9), hi * 0.86);
    };
    const block = (x, z, w, hi, c) => {
      // (not where the ground goes from under it: one hung in the air beside the waterfall)
      const L = [ground(x - w, z), ground(x + w, z), ground(x, z - w), ground(x, z + w)];
      if (Math.max(...L) - Math.min(...L) > w * 1.7 + 4) return;
      worn(
        x,
        ground(x, z) - w * 0.3,
        z,
        w * (0.8 + 0.4 * r()),
        w * (0.6 + 0.4 * r()),
        hi,
        r() * TAU,
        (r() - 0.3) * 0.5,
        c,
      );
    };
    // ---- trees: those of the isles, in the colours of where they stand
    const LEAF = {
      oak: [0x5ea646, 0x86b84c, 0x4a9448, 0xa4c050],
      rust: [0xe0662c, 0xd8442c, 0xf0a030, 0xe8c040, 0xc83a3a],
      flat: [0xa2b052, 0xb8b04a, 0x86a24a],
    };
    const thin = HANDS.phone ? 0.4 : 1;
    const oak = (x, z, s, kind = "oak") => {
      const y = ground(x, z),
        L = LEAF[kind],
        c = mix(HX(L[(r() * L.length) | 0]), HX(L[(r() * L.length) | 0]), r() * 0.5);
      K.leafy(M, x, z, s, c, {
        y: y - 0.6,
        leaves: Math.round(54 * thin),
        bark: HX(kind === "rust" ? 0x6a5044 : 0x7a5a3c),
      });
      wall(x, y, z, 1.6 * s, 11 * s);
    };
    const fir = (x, z, s) => {
      const y = ground(x, z);
      K.pine(M, x, z, s, mix(HX(0x2f7050), HX(0x4c8c50), r()), {
        y: y - 0.6,
        leaves: Math.round(13 * thin),
        snow: y > 250,
      });
      wall(x, y, z, 1.3 * s, 14 * s);
    };
    // on dry land: a stem that goes this way and that, and crowns as flat as tables
    const flat = (x, z, s) => {
      const y = ground(x, z),
        q = r() * TAU,
        bark = HX(0x8a6a4c),
        c = mix(HX(LEAF.flat[(r() * 3) | 0]), HX(0xd0c060), r() * 0.3);
      M.lathe(x, z, [[1.5 * s, y - 1], [0.9 * s, y + 5 * s], [0.7 * s, y + 10 * s]], 6, bark, { lean: [Math.cos(q) * 0.16, Math.sin(q) * 0.16], flat: true, cap: false }); // prettier-ignore
      const tx = x + Math.cos(q) * 1.7 * s,
        tz = z + Math.sin(q) * 1.7 * s;
      for (let i = 0; i < 3; i++) {
        const a = q + i * 2.1 + r(),
          d = (i ? 4.6 : 1) * s,
          X = tx + Math.cos(a) * d,
          Z = tz + Math.sin(a) * d,
          Y = y + (i ? 10 + i * 0.9 : 13.4) * s,
          w = (i ? 5 : 6.6) * s;
        M.sides(
          [
            [tx - 0.4 * s, y + 9 * s, tz],
            [tx + 0.4 * s, y + 9 * s, tz],
            [X + 0.2 * s, Y, Z],
            [X - 0.2 * s, Y, Z],
          ],
          bark,
          mul(bark, 0.8),
        );
        M.ball(X, Y, Z, w, w * 0.24, w, k => mul(c, 0.56 + 0.58 * k), {
          seg: 9,
          rows: 4,
          jag: 0.12,
          flat: true,
          kind: 2,
          num: 0.12,
        });
      }
      wall(x, y, z, 1.3 * s, 10 * s);
    };
    // giants: a stem as thick as a hut, bare for a long way up. Some are dead, and stand all the same
    const tall = (x, z, s) => {
      if (r() < 0.55) return fir(x, z, s * 1.2);
      const y = ground(x, z),
        h1 = 78 + r() * 52,
        w = 3.4 + r() * 2,
        bark = mix(HX(0x8a5236), HX(0x6c4634), r()),
        dead = r() < 0.16,
        c = mix(HX(0x2c6a4c), HX(0x447e4a), r()),
        q = r() * TAU;
      M.lathe(x, z, [[w * 1.9, y - 2], [w * 1.15, y + 5], [w, y + 16], [w * 0.55, y + h1 * 0.75], [0.3, y + h1]], 8, k => mul(dead ? HX(0xa09a90) : bark, 0.78 + 0.3 * k), { jag: 0.07, flat: true, cap: false }); // prettier-ignore
      for (let i = 0; i < (dead ? 9 : 5); i++) {
        // (dead boughs low down, where no light comes)
        const a = q + i * 2.4,
          Y = y + h1 * (0.3 + (dead ? 0.07 : 0.045) * i),
          l = (dead ? 8 : 6) * (0.6 + r() * 0.7),
          A = [x + Math.cos(a) * w * 0.6, Y, z + Math.sin(a) * w * 0.6],
          B = [x + Math.cos(a) * (w + l), Y + l * 0.12, z + Math.sin(a) * (w + l)];
        M.sides([A, add(A, [0, 1.1, 0]), B], mul(HX(0x8c8478), 0.9), mul(HX(0x8c8478), 0.7));
      }
      if (!dead)
        for (let i = 0; i < 7; i++) {
          const Y = y + h1 * (0.46 + i * 0.077),
            W = (15 - i * 1.75) * (0.85 + r() * 0.3);
          M.lathe(x + (r() - 0.5) * 2, z + (r() - 0.5) * 2, [[W, Y - 2], [W * 0.5, Y + 5], [0.3, Y + 14]], 9, k => mul(c, 0.62 + i * 0.05 + k * 0.3), { flat: true, jag: 0.16, turn: i, kind: 2, num: 0.07, cap: false }); // prettier-ignore
          M.lathe(
            x,
            z,
            [
              [0.3, Y + 2],
              [W, Y - 2],
            ],
            9,
            mul(c, 0.42),
            { flat: true, turn: i, kind: 2, num: 0.07, cap: false },
          );
        }
      wall(x, y, z, w * 1.3, h1 * 0.6);
    };
    // in the mire: on legs of its own roots, with moss hanging from it
    const wetter = (x, z, s) => {
      const y = Math.max(ground(x, z), SEA - 1),
        bark = HX(0x6e5c48),
        c = mix(HX(0x5c8a3c), HX(0x86a046), r());
      for (let i = 0; i < 6; i++) {
        const a = i * 1.047 + r() * 0.5,
          d = (4.4 + r() * 2) * s,
          A = [x + Math.cos(a) * d, y - 1.5, z + Math.sin(a) * d],
          B = [x + Math.cos(a) * 0.7 * s, y + 5.4 * s, z + Math.sin(a) * 0.7 * s],
          e = [-Math.sin(a) * 0.55 * s, 0, Math.cos(a) * 0.55 * s];
        M.sides([sub(A, e), add(A, e), add(B, e), sub(B, e)], bark, mul(bark, 0.7));
      }
      K.leafy(M, x, z, s, c, { y: y + 2.6 * s, leaves: Math.round(40 * thin), bark });
      for (let i = 0; i < 9; i++) {
        const a = r() * TAU,
          d = (4 + r() * 4.5) * s,
          Y = y + (11 + r() * 3) * s,
          l = (4 + r() * 6) * s,
          X = x + Math.cos(a) * d,
          Z = z + Math.sin(a) * d,
          e = 0.5 + r() * 0.5;
        M.sides([[X - e, Y, Z], [X + e, Y, Z], [X + e * 0.3, Y - l, Z], [X - e * 0.3, Y - l, Z]], mul(c, 0.8), mul(c, 0.6), { kind: 2, num: [0, 0, 0.5, 0.5] }); // prettier-ignore
      }
      wall(x, y, z, 1.7 * s, 12 * s);
    };
    // a fern: fronds that rise and fall over. And a stem that has come down, with moss on it: one can walk along it
    const fern = (x, z, s, c) => {
      const y = ground(x, z) - 0.1,
        q = r() * TAU;
      for (let i = 0; i < 7; i++) {
        const a = q + i * 0.9,
          C = Math.cos(a),
          D = Math.sin(a),
          l = s * (0.8 + r() * 0.5),
          P = (d, h1, e) => [x + C * d * l - D * e * l, y + h1 * l, z + D * d * l + C * e * l],
          t = mul(c, 0.8 + 0.35 * r());
        M.quad(P(0.1, 0.1, -0.06), P(0.1, 0.1, 0.06), P(1.5, 2, 0.5), P(1.5, 2, -0.5), [mul(t, 0.6), mul(t, 0.6), t, t], 2, [0, 0, 0.25, 0.25], [0, 1, 0]); // prettier-ignore
        M.tri(P(1.5, 2, -0.5), P(1.5, 2, 0.5), P(3.3, 1.2, 0), mul(t, 1.12), 2, [0.25, 0.25, 0.5], [0, 1, 0]);
      }
    };
    const log = (x, z, l, w) => {
      const a = r() * TAU,
        C = Math.cos(a),
        D = Math.sin(a),
        E1 = [ground(x - C * l, z - D * l), ground(x + C * l, z + D * l)],
        n = 9,
        c = HX(0x7c5a42),
        P = (i, e) => {
          const t = (i / n) * TAU + Math.PI / n,
            k = w * (e ? 0.8 : 1);
          return [
            x + (e ? C : -C) * l - D * Math.cos(t) * k,
            E1[e] + k * 0.75 + Math.sin(t) * k,
            z + (e ? D : -D) * l + C * Math.cos(t) * k,
          ];
        };
      if (Math.abs(E1[0] - E1[1]) > l * 0.5) return;
      for (let i = 0; i < n; i++) {
        const up = Math.sin(((i + 0.5) / n) * TAU + Math.PI / n);
        M.quad(
          P(i, 0),
          P(i + 1, 0),
          P(i + 1, 1),
          P(i, 1),
          mix(mul(c, 0.8 + 0.2 * up), HX(0x6c9a48), 0.7 * sm(0.5, 0.95, up)),
        );
        for (const e of [0, 1]) M.tri([x + (e ? C : -C) * l, E1[e] + w * 0.75, z + (e ? D : -D) * l], P(e ? i : i + 1, e), P(e ? i + 1 : i, e), HX(0xc09a6c)); // prettier-ignore
      }
    };
    const TREES = { tall, wet: wetter, oak, fir, flat, rust: (x, z, s) => oak(x, z, s, "rust") };
    // may something grow there: not on a road, in the water, on a cliff, or where something stands
    const KEEP = [
      [PLAN.hall.x, PLAN.hall.z, 130],
      [PLAN.pier.x, 470, 90],
      [PLAN.tower.x, PLAN.tower.z, 95],
      [RETREAT.C.x, RETREAT.C.z, 118],
      ...RETREAT.CLEFT.map(q => [q[0], q[1], 24]),
      [PLAN.ship.x, PLAN.ship.z, 120],
      [PLAN.garden.x, PLAN.garden.z, PLAN.garden.r],
      [PLAN.crust.x, PLAN.crust.z, PLAN.crust.r],
      [PLAN.posts.x, PLAN.posts.z, 190],
      [PLAN.wave.x, PLAN.wave.z, 190],
      [PLAN.kettles.x, PLAN.kettles.z, 112],
      ...LIGHTS.map(q => [q.x, q.z, 30]),
    ];
    // (and nothing stands in the way of those who ride the Tide Run)
    const LANE = [...TIDERUN.GATES, TIDERUN.GATES[0]],
      lane = (x, z) => along(x, z, LANE)[0];
    const grows = (x, z, w = 14) => {
      const y = ground(x, z);
      if (y < SEA + 5 || Math.hypot(x, z) > R + 60) return false;
      if (KEEP.some(q => Math.hypot(x - q[0], z - q[1]) < q[2])) return false;
      if (road(x, z) < w + 6 || along(x, z, RAMP)[0] < w + 12 || along(x, z, TRAIL)[0] < w + 8 || lane(x, z) < w + 12) return false; // prettier-ignore
      if (Math.abs(ground(x + 9, z) - ground(x - 9, z)) > 12 || Math.abs(ground(x, z + 9) - ground(x, z - 9)) > 12)
        return false;
      return along(x, z, [[PLAN.pier.x, 430], [20, 760], [PLAN.hall.x, PLAN.hall.z]])[0] > w + 4; // prettier-ignore
    };
    const few = HANDS.phone ? 0.55 : 1;
    for (const [x0, z0, w, what] of PLAN.woods) {
      const n = Math.round(w * w * (what === "wet" ? 0.0013 : what === "tall" ? 0.0017 : 0.0023) * few);
      for (let k = 0; k < n; k++) {
        const a = r() * TAU,
          d = Math.sqrt(r()) * w,
          x = x0 + Math.cos(a) * d,
          z = z0 + Math.sin(a) * d,
          // (a few old ones stand over the others)
          s = 1.5 + r() * 1.1 + (r() < 0.14 ? 1.1 : 0);
        // (clearings, and a ragged edge)
        if (
          fbm(x / 62, z / 62) < 0.45 + 0.22 * (d / w) ** 2 ||
          !(what === "wet" ? ground(x, z) > SEA - 0.7 && road(x, z) > 20 && Math.hypot(x, z) < R : grows(x, z))
        )
          continue;
        TREES[what](x, z, what === "fir" ? s * 1.25 : s);
        if (k % 40 === 39) yield;
      }
      yield;
    }
    // ---- what grows under them: ferns in crowds, and here and there a stem that has come down
    for (const [x0, z0, w, what] of PLAN.woods) {
      if (what === "flat") continue;
      const dark = what === "tall" ? 1 : what === "wet" ? 0.9 : 0.35,
        c = what === "rust" ? HX(0xb89a48) : what === "wet" ? HX(0x6aa04a) : HX(0x4f9a50);
      for (let k = 0; k < w * 1.1 * dark * few; k++) {
        const a = r() * TAU,
          d = Math.sqrt(r()) * w,
          X = x0 + Math.cos(a) * d,
          Z = z0 + Math.sin(a) * d;
        for (let i = 0; i < 5; i++) {
          const x = X + (r() - 0.5) * 17,
            z = Z + (r() - 0.5) * 17;
          if (
            road(x, z) < 15 ||
            ground(x, z) < SEA + 0.3 ||
            KEEP.some(q => Math.hypot(x - q[0], z - q[1]) < q[2] * 0.86)
          )
            continue;
          if (Math.abs(ground(x + 5, z) - ground(x - 5, z)) < 7) fern(x, z, 1.5 + r() * 1.5, c);
        }
        if (
          k % 36 === 0 &&
          dark > 0.5 &&
          road(X, Z) > 50 &&
          !KEEP.some(q => Math.hypot(X - q[0], Z - q[1]) < q[2] + 34)
        )
          log(X, Z, 17 + r() * 16, 3 + r() * 2);
        if (k % 60 === 59) yield;
      }
    }
    // ---- along the river and in the mire: reeds, cattails, and pads on the water with a flower here and there
    for (let k = 0; k < 2300 * few; k++) {
      const inM = r() < 0.6,
        t = r() * (PLAN.river.length - 1),
        q = Math.floor(t),
        A = PLAN.river[q],
        B = PLAN.river[q + 1],
        a = r() * TAU,
        d = Math.sqrt(r()) * PLAN.mire.r * 1.1,
        x = inM ? PLAN.mire.x + Math.cos(a) * d : A[0] + (B[0] - A[0]) * (t - q) + (r() - 0.5) * 74,
        z = inM ? PLAN.mire.z + Math.sin(a) * d : A[1] + (B[1] - A[1]) * (t - q) + (r() - 0.5) * 74,
        y = ground(x, z);
      if (road(x, z) < 12 || lane(x, z) < 20) continue;
      if (y < SEA - 0.55) {
        if (noise(x / 30, z / 30) < 0.5) continue;
        const w = 1.3 + r() * 2.2,
          c = mix(HX(0x5a9a48), HX(0x9cb84c), r());
        // (a round leaf, with a piece out of it)
        for (let i = 0; i < 7; i++) M.tri([x, SEA + 0.16, z], [x + Math.cos(a + (i + 1) * 0.8) * w, SEA + 0.2, z + Math.sin(a + (i + 1) * 0.8) * w], [x + Math.cos(a + i * 0.8) * w, SEA + 0.2, z + Math.sin(a + i * 0.8) * w], mul(c, 0.9 + 0.1 * (i % 2)), 2, 0.05, [0, 1, 0]); // prettier-ignore
        if (r() < 0.12) for (let i = 0; i < 6; i++) M.tri([x, SEA + 0.3, z], [x + Math.cos(i * 1.05 + 0.5) * 0.9, SEA + 1.2, z + Math.sin(i * 1.05 + 0.5) * 0.9], [x + Math.cos(i * 1.05) * 0.9, SEA + 1.2, z + Math.sin(i * 1.05) * 0.9], HX(i % 2 ? 0xffd8e8 : 0xf8a0c4), 2, 0.05, [0, 1, 0]); // prettier-ignore
      } else if (y < SEA + 2.6) {
        M.tuft(x, z, 5 + r() * 5, 7, HX(0x6c8e3e), {
          y: Math.max(y, SEA - 0.6) - 0.3,
          w: 0.5,
          spread: 2.2,
          tip: HX(0xb4b860),
        });
        if (r() < 0.4)
          for (let i = 0; i < 3; i++) {
            const X = x + (r() - 0.5) * 3,
              Z = z + (r() - 0.5) * 3,
              h1 = 6 + r() * 3;
            M.lathe(
              X,
              Z,
              [
                [0.12, y],
                [0.1, y + h1],
              ],
              4,
              HX(0x8aa04a),
              { kind: 2, num: 0.1, cap: false },
            );
            M.lathe(
              X,
              Z,
              [
                [0.42, y + h1 - 1.6],
                [0.42, y + h1 + 0.6],
                [0.05, y + h1 + 1.5],
              ],
              5,
              HX(0x7a4a2c),
              { kind: 2, num: 0.15 },
            );
          }
      }
      if (k % 90 === 89) yield;
    }
    // and clumps between them, a few trees to each, with nothing round about
    for (let k = 0; k < 190 * few; k++) {
      const a = r() * TAU,
        d = Math.sqrt(r()) * (R - 60),
        x0 = Math.cos(a) * d,
        z0 = Math.sin(a) * d,
        n = 2 + ((r() * 5) | 0);
      for (let i = 0; i < n; i++) {
        // (one large one, and the others close about it)
        const x = x0 + (i ? (r() - 0.5) * 62 : 0),
          z = z0 + (i ? (r() - 0.5) * 62 : 0);
        // (which kind: by where it is)
        if (grows(x, z)) TREES[(ground(x, z) > 130 && brow(x, z) < 0) || x * 0.8 + z * 0.5 < -900 ? "fir" : z > 1450 ? "flat" : x > 900 ? "rust" : "oak"](x, z, i ? 1.3 + r() * 1.2 : 2.1 + r() * 1.1); // prettier-ignore
      }
      if (k % 12 === 11) yield;
    }
    // ---- the cliffs of the plateau: blocks as large as houses, a row of them for each tier, and what has come down at the foot
    {
      const P = PLAN.isle;
      let a = 0,
        k = 0;
      while (a < TAU) {
        let d = P.r * 0.6;
        while (brow(P.x + Math.sin(a) * d, P.z + Math.cos(a) * d) > 0) d += 3;
        const at = o => [P.x + Math.sin(a) * (d + o), P.z + Math.cos(a) * (d + o)],
          // (a broad one, then a few narrow ones)
          w = k % 4 === 0 ? 20 + r() * 9 : 8 + r() * 9,
          // (where the stream goes over, and before the pier, the rock keeps back)
          pier =
            Math.abs(a - TAU - PLAN.falls) < 0.06 || (Math.abs(at(0)[0] - P.x - PLAN.pier.x) < 60 && at(0)[1] < P.z);
        // (where the ground falls away: the brow, and the ledge under it, if there is one)
        for (let o = -14, was = ground(...at(-22)); o < 92; o += 4) {
          const y = ground(...at(o)),
            p = at(o + 3);
          if (was - y > 9 && along(...p, RAMP)[0] > 30) {
            let foot = y;
            for (let q = o; q < o + 26; q += 5) foot = Math.min(foot, ground(...at(q)));
            const hi = was - foot + (r() - 0.72) * 30;
            if (hi > 16 && !(pier && (o < 20 || Math.abs(a - TAU - PLAN.falls) < 0.06))) {
              worn(p[0], foot - 5, p[1], w, 9 + r() * 7, hi + 5, a + (r() - 0.5) * 0.3, 0.05 + 0.06 * r());
              // (a lower one before it)
              if (r() < 0.55)
                worn(
                  ...[at(o + 13 + r() * 6)].map(q => [q[0], foot - 5, q[1]])[0],
                  w * 0.7,
                  7 + r() * 5,
                  hi * (0.35 + 0.3 * r()),
                  a + (r() - 0.5) * 0.7,
                  0.1,
                );
            }
            o += 20;
            was = ground(...at(o));
          } else was = y;
        }
        // (boulders, where it comes down to the grass)
        if (r() < 0.75) {
          const p = at(64 + r() * 50);
          if (along(...p, RAMP)[0] > 40 && ground(...p) < 75) block(p[0], p[1], 5 + r() * r() * 15, 6 + r() * 14);
        }
        a += (w * 1.45) / d;
        if (++k % 6 === 0) yield;
      }
    }
    // ---- and wherever else the ground is steep, rock stands out of it
    for (let j = 6; j < N - 6; j += 2) {
      for (let i = 6; i < N - 6; i += 2) {
        const x = (i + r() * 1.6) * CELL - HALF,
          z = (j + r() * 1.6) * CELL - HALF,
          d = Math.hypot(x, z);
        if (d > 1960 || brow(x, z) > -130 || RETREAT.far(x, z) < 128 || RETREAT.way(x, z)[0] < 36) continue;
        // (a mountain is made of its own ridges: there only a few, and large)
        const high = PLAN.peaks.some(q => Math.hypot(x - q[0], z - q[1]) < q[2]);
        const gx = (ground(x + 9, z) - ground(x - 9, z)) / 18,
          gz = (ground(x, z + 9) - ground(x, z - 9)) / 18,
          g = Math.hypot(gx, gz);
        if (
          g < 0.95 ||
          r() > (high ? 0.035 : 0.3) ||
          road(x, z) < 30 ||
          lane(x, z) < 30 ||
          along(x, z, TRAIL)[0] < 32 ||
          along(x, z, RAMP)[0] < 40
        )
          continue;
        const w = (high ? 15 : 10) + r() * 12;
        // (with its broad side out of the slope, and its foot well in it)
        worn(
          x + (gx / g) * w * 0.35,
          ground(x, z) - w * 0.8,
          z + (gz / g) * w * 0.35,
          w,
          w * 0.6,
          w * (1.3 + r() * 1.5),
          Math.atan2(-gx, -gz) + (r() - 0.5) * 0.4,
          0.3,
        );
      }
      if (j % 8 === 0) yield;
    }
    // ---- along the way up the Hat: stones at its edge, and a few firs that hold on
    for (let i = 1; i < TRAIL.length; i++) {
      const [ax, az] = TRAIL[i - 1],
        [bx, bz] = TRAIL[i],
        l = Math.hypot(bx - ax, bz - az);
      for (let t = 12; t < l; t += 15 + r() * 12)
        for (const q of [-1, 1]) {
          const o = 20 + r() * 12,
            x = ax + ((bx - ax) * t) / l + (q * o * (bz - az)) / l,
            z = az + ((bz - az) * t) / l - (q * o * (bx - ax)) / l;
          if (along(x, z, TRAIL)[0] < 17 || r() < 0.25) continue;
          const y = ground(x, z),
            w = 4 + r() * r() * 11;
          if (r() < 0.16 && y < 430) fir(x, z, 1.1 + r());
          else {
            worn(x, y - w * 0.5, z, w, w * 0.7, w * (1 + r() * 1.3), r() * TAU, (r() - 0.3) * 0.4);
            if (r() < 0.5) block(x + w * 1.2, z + w * 0.4, w * 0.5, w * 0.6);
          }
        }
      yield;
    }
    // ---- rocks by themselves, in threes, aslant and half sunk
    for (let k = 0; k < 230; k++) {
      const a = r() * TAU,
        d = Math.sqrt(r()) * R,
        x = Math.cos(a) * d,
        z = Math.sin(a) * d;
      if (!grows(x, z, 20)) continue;
      const w = 4 + r() * r() * 13,
        q = r() * TAU;
      // (a slab that has tipped over, and what it leans on)
      worn(x, ground(x, z) - w * 0.35, z, w * 1.25, w * 0.55, w * (0.9 + r() * 0.5), q, 0.75);
      block(x + w * (1.1 + r() * 0.4), z + w * 0.3, w * 0.55, w * 0.6);
      if (r() < 0.6) block(x - w * 0.5, z + w * 1.2, w * 0.4, w * 0.45);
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
    {
      const X = 800,
        Z = -520,
        y = Math.min(ground(X, Z - 46), ground(X, Z + 46)) - 6;
      for (const q of [-1, 1])
        for (let i = 0; i < 4; i++)
          worn(X + (r() - 0.5) * 5, y + i * 23, Z + q * (47 - i * i * 1.6), 13 - i * 0.6, 14 - i * 0.5, 27, 0.2 * (r() - 0.5), q * 0.1); // prettier-ignore
      for (let i = -2; i < 3; i++)
        worn(X + (r() - 0.5) * 3, y + 90 - i * i * 2.4, Z + i * 15, 12, 10.5, 20, 0.1 * i, 0);
      worn(X + 1, y + 108, Z - 9, 9, 8, 11, 0.5, 0);
      solid.splice(-6, 6);
    }
    // a stem or a root: a pipe through these places, thinner toward its end
    const tube = (P, w0, w1, c, m = 7) => {
      let was = null,
        side = null;
      P.forEach((p, i) => {
        const d = norm(sub(P[Math.min(P.length - 1, i + 1)], P[Math.max(0, i - 1)])),
          // (turned no more than the pipe itself turns, or it would be wrung like a cloth)
          u = (side = norm(side ? sub(side, mul(d, b3.dot(side, d))) : b3.cross(d, Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]))),
          v = b3.cross(u, d),
          w = w0 + ((w1 - w0) * i) / (P.length - 1),
          R1 = Array.from({ length: m }, (_, k) => add(p, add(mul(u, Math.cos((k / m) * TAU) * w), mul(v, Math.sin((k / m) * TAU) * w)))); // prettier-ignore
        if (was)
          for (let k = 0; k < m; k++) {
            const q = (k + 1) % m,
              n = norm(b3.cross(sub(was[q], was[k]), sub(R1[k], was[k]))),
              o = b3.dot(n, sub(was[k], P[i - 1])) < 0;
            M.quad(
              ...(o ? [was[q], was[k], R1[k], R1[q]] : [was[k], was[q], R1[q], R1[k]]),
              mul(c, 0.82 + 0.26 * hash(k, i)),
            );
          }
        was = R1;
      });
    };
    RETREAT.build(M, { ground, worn, block, fern, tall, solid, r, LIT });
    yield;
    // ---- Hold Fast: a tree that got hold of a rock when the water went, and has not let go
    {
      const { x, z } = PLAN.crust,
        y = 12,
        bark = HX(0x7c5c46);
      for (const [u, v, a, hi] of [
        [0, 0, 27, 46],
        [-26, 10, 22, 36],
        [24, 13, 21, 38],
        [8, -24, 23, 34],
        [-20, -22, 19, 27],
        [40, -6, 15, 22],
        [-44, -4, 14, 19],
        [14, 36, 16, 20],
        [-16, 36, 13, 15],
        [44, 24, 10, 11],
        [-40, 26, 9, 9],
      ])
        // prettier-ignore
        worn(x + u, y - 4, z + v, a, a * 0.8, hi + 4, r() * TAU, (r() - 0.5) * 0.2);
      const B = [x - 2, y + 43, z + 2];
      // (bent by a wind that came from the sea)
      tube([[0, -6, 0], [0, 2, 0], [3, 9, -1], [9, 17, -3], [16, 25, -4], [21, 34, -5], [23, 43, -4], [21, 52, -1], [17, 60, 2]].map(q => add(B, q)), 9.5, 4.5, bark, 10); // prettier-ignore
      for (let i = 0; i < 12; i++) {
        const a = i * 0.524 + r() * 0.3,
          P = [B];
        // (over the edge and down, wherever the rock is)
        for (let k = 1; k < 7; k++) {
          const d = 7 + k * 9.5,
            b = a + 0.22 * Math.sin(k * 1.7 + i),
            drop = [41, 39, 33, 24, 13, 3, -3][k];
          P.push([x + Math.cos(b) * d, y + drop + 3 * Math.sin(k * 2 + i), z + Math.sin(b) * d]);
        }
        tube(P, 4.8, 1.1, mul(bark, 0.9 + 0.2 * r()), 7);
      }
      const T1 = add(B, [20, 52, 0]),
        c = HX(0x6f9440);
      const L = [[18, 70, 2, 27], [-14, 74, 14, 22], [50, 73, -10, 23], [26, 90, 10, 22], [4, 66, -26, 20], [46, 62, 22, 19], [-32, 62, -6, 16], [74, 62, -4, 15], [20, 102, -8, 15], [-8, 88, -6, 17], [52, 88, 6, 16]]; // prettier-ignore
      for (const [u, v, w, q] of L) {
        const at = add(B, [u, v, w]);
        tube([T1, mix(T1, at, 0.55), at], 2.6, 0.8, bark, 5);
        M.ball(at[0], at[1], at[2], q, q * 0.58, q, k => mul(mix(c, HX(0xa8b04c), r() * 0.3), 0.52 + 0.62 * k), { seg: 11, rows: 6, jag: 0.16, flat: true, kind: 2, num: 0.1 }); // prettier-ignore
        for (let k = 0; k < 84 * thin; k++) {
          const a = r() * TAU,
            e = r() * 1.5 - 0.5,
            p = add(at, [Math.cos(a) * Math.cos(e) * q, Math.sin(e) * q * 0.58, Math.sin(a) * Math.cos(e) * q]),
            l = 2 + r() * 2.4;
          M.tri(p, add(p, [Math.cos(a) * l, -0.9 * l, Math.sin(a) * l]), add(p, [Math.cos(a + 1.2) * l * 0.8, -0.2 * l, Math.sin(a + 1.2) * l * 0.8]), mul(c, 0.7 + 0.6 * r()), 2, [0.1, 0.3, 0.2], norm([Math.cos(a), 0.7, Math.sin(a)])); // prettier-ignore
        }
      }
      // (it dried in plates, and stands up a little where two of them meet)
      const Z0 = 15;
      for (let a = -17; a < 18; a++)
        for (let b = -19; b < 20; b++) {
          const at = (u, v) => {
            const X = x + (u + v * 0.5) * Z0 * 1.732,
              Z = z + v * Z0 * 1.5;
            return [X + (hash(u * 3 + 1, v) - 0.5) * 7, Z + (hash(u, v * 5 + 2) - 0.5) * 7];
          };
          // (the corner that three plates share, and the two next to it)
          const mid = (p, q, o) => [(p[0] + q[0] + o[0]) / 3, (p[1] + q[1] + o[1]) / 3],
            A = mid(at(a, b), at(a + 1, b), at(a, b + 1));
          for (const B of [
            mid(at(a + 1, b), at(a, b + 1), at(a + 1, b + 1)),
            mid(at(a, b), at(a, b + 1), at(a - 1, b + 1)),
            mid(at(a, b), at(a + 1, b), at(a + 1, b - 1)),
          ]) {
            // prettier-ignore
            const d = Math.hypot(A[0] - x, A[1] - z);
            if (d < 62 || d > 244) continue;
            const l = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1,
              e = [((A[1] - B[1]) / l) * 0.5, 0, ((B[0] - A[0]) / l) * 0.5],
              P = p => [p[0], ground(...p) + 0.16, p[1]];
            M.quad(add(P(A), e), add(P(B), e), sub(P(B), e), sub(P(A), e), HX(0xffffff), 0, 0, [0, 1, 0]);
          }
        }
    }
    yield;
    // ---- the Bollards: what ships were made fast to. Nobody has seen the ships
    for (let k = 0; k < 15; k++) {
      const a = k * 2.4 + 0.6,
        d = 24 + Math.sqrt(k / 15) * 170,
        x = PLAN.posts.x + Math.cos(a) * d,
        z = PLAN.posts.z + Math.sin(a) * d;
      if (road(x, z) < 22) continue;
      const y = ground(x, z),
        hi = (k % 4 === 0 ? 74 : 30) + r() * 26,
        w = 4.5 + hi * 0.075,
        tone = q => mul(mix(HX(0xd8b088), HX(0xb87850), hash(Math.floor(q * 9), k)), 0.86 + 0.16 * q);
      M.lathe(x, z, [[w * 2, y - 3], [w * 1.5, y + hi * 0.12], [w * 1.1, y + hi * 0.3], [w * 0.82, y + hi * 0.55], [w * 0.7, y + hi * 0.74], [w * 0.95, y + hi * 0.88], [w * 1.25, y + hi * 0.95]], 9, tone, { jag: 0.12, flat: true }); // prettier-ignore
      // (worn by a rope, all the way round)
      M.lathe(x, z, [[w * 0.8, y + hi * 0.68], [w * 0.95, y + hi * 0.7], [w * 0.95, y + hi * 0.715], [w * 0.8, y + hi * 0.735]], 9, HX(0x8a6a50), { cap: false }); // prettier-ignore
      worn(x + (r() - 0.5) * w * 0.5, y + hi * 0.93, z + (r() - 0.5) * w * 0.5, w * 2.3, w * 1.9, w * 1.5, r() * TAU, (r() - 0.5) * 0.14, HX(0xc89468)); // prettier-ignore
      solid.pop();
      wall(x, y, z, Math.min(17, w * 1.25), hi * 0.8);
      if (r() < 0.7) block(x + w * 3, z + w * 2, 5 + r() * 6, 5 + r() * 7, HX(0xc89468));
    }
    yield;
    // ---- the Last Wave: it came in, and did not go out again
    {
      const { x, z } = PLAN.wave;
      for (let k = 0; k < 42; k++) {
        const row = k % 3,
          t = (Math.floor(k / 3) / 13) * 2 - 1,
          // (three crests, one behind the other, each bent round the pool)
          a = Math.PI + t * 1.25 + (r() - 0.5) * 0.08,
          d = 78 + row * 46 + 10 * r(),
          X = x + 20 + Math.cos(a) * d,
          Z = z + Math.sin(a) * d * 1.05,
          hi = (row === 0 ? 46 : row === 1 ? 88 : 62) * (1 - 0.45 * t * t) * (0.75 + 0.5 * r());
        worn(X, ground(X, Z) - 9, Z, 15 + r() * 9, 6.5 + r() * 4, hi, Math.PI / 2 - a + (r() - 0.5) * 0.25, 0.5 + 0.22 * r(), mix(HX(0xc06a42), HX(0xdc9a68), r())); // prettier-ignore
      }
      // (and what it threw up)
      for (let k = 0; k < 16; k++) {
        const a = r() * TAU,
          d = 62 + r() * 120;
        block(
          x + 20 + Math.cos(a) * d,
          z + Math.sin(a) * d,
          4 + r() * 7,
          5 + r() * 8,
          mix(HX(0xc06a42), HX(0xdc9a68), r()),
        );
      }
    }
    yield;
    // ---- the Kettles: pools with rings of colour round them
    for (const [k, [u, v, w]] of KETTLES.entries()) {
      const x = PLAN.kettles.x + u,
        z = PLAN.kettles.z + v,
        y =
          Math.max(
            ...[0, 1, 2, 3, 4, 5].map(i => ground(x + Math.cos(i * 1.05) * w, z + Math.sin(i * 1.05) * w)),
            ground(x, z),
          ) + 0.5;
      const rings = [[1.22, -1.6, 0xf4ecd8], [1.06, 0.3, 0xfaf4e4], [0.98, 0.1, 0xd87838], [0.86, 0.05, 0xf0b040], [0.72, 0, 0xc8d058], [0.56, -0.05, 0x58c8a0], [0.3, -0.1, 0x2898b8], [0, -0.12, 0x1c7ca8]]; // prettier-ignore
      for (let j = 0; j + 1 < rings.length; j++)
        for (let i = 0; i < 20; i++) {
          const P = (q, e) => {
            const a = (e / 20) * TAU,
              l = rings[q][0] * w * (1 + 0.09 * Math.sin(a * 3 + k) + 0.05 * Math.sin(a * 5 + k * 2));
            return [x + Math.cos(a) * l, y + rings[q][1], z + Math.sin(a) * l];
          };
          M.quad(P(j, i + 1), P(j, i), P(j + 1, i), P(j + 1, i + 1), [HX(rings[j][2]), HX(rings[j][2]), HX(rings[j + 1][2]), HX(rings[j + 1][2])], 0, 0, [0, 1, 0]); // prettier-ignore
        }
    }
    yield;
    // ---- the Overflow: a spring by the hall, that runs to the brow and over it
    {
      const P = PLAN.isle,
        d = [Math.sin(PLAN.falls), Math.cos(PLAN.falls)],
        q = [d[1], -d[0]],
        W = 9;
      let lip = P.r * 0.6;
      while (brow(P.x + d[0] * lip, P.z + d[1] * lip) > 2) lip += 2;
      const at = (o, u = 0) => [P.x + d[0] * (lip + o) + q[0] * u, P.z + d[1] * (lip + o) + q[1] * u],
        top = ground(...at(-14)) + 1.2;
      let far = 10;
      while (far < 110 && ground(...at(far)) > 42) far += 3;
      const foot = Math.max(SEA, ground(...at(far + 6))) + 0.5,
        high1 = top - foot;
      for (const [part, out] of [[1, 0]]) {
        // prettier-ignore
        const p = (t, u) => {
          const [X, Z] = at(-6 + (far + 12) * Math.sqrt(t) * 0.55 + (far + 12) * 0.45 * t + out, u * W);
          return [X, top - high1 * t * t, Z];
        };
        for (let i = 0; i < 14; i++)
          for (let j = 0; j < 6; j++) {
            const T = [i / 14, i / 14, (i + 1) / 14, (i + 1) / 14],
              U = [(j + 1) / 3 - 1, j / 3 - 1, j / 3 - 1, (j + 1) / 3 - 1];
            M.quad(...T.map((t, k) => p(t, U[k])), T.map((t, k) => [U[k], high1 * t * t, t]), 9, part + W / 100, norm([d[0], 0.3, d[1]])); // prettier-ignore
          }
      }
      for (let i = 0; i < 26; i++) {
        const c = (k, u) => [u, -(k * 9), 0],
          p = (k, u) => {
            const [X, Z] = at(-6 - k * 9, u * W * (1 - k * 0.02) + 13 * Math.sin(k * 0.42) * sm(0, 5, k));
            return [X, ground(X, Z) + 0.5, Z];
          };
        for (const [u, v] of [[-1, 0], [0, 1]]) M.quad(p(i, u), p(i, v), p(i + 1, v), p(i + 1, u), [c(i, u), c(i, v), c(i + 1, v), c(i + 1, u)], 9, 4 + W / 100, [0, 1, 0]); // prettier-ignore
        if (i % 2 && i > 2) for (const u of [-1.35, 1.35]) { const [X, , Z] = p(i, u); if (r() < 0.7 && ground(X, Z) > top - 9 && brow(X, Z) > 14) block(X, Z, 1.6 + r() * 2, 2 + r() * 2); } // prettier-ignore
      }
      const F = at(far + 8),
        R1 = W * 2.6;
      for (let k = 0; k < 20; k++)
        for (let e = 0; e < 4; e++) {
          const c = (i, l) => [Math.cos((i / 20) * TAU) * R1 * l, Math.sin((i / 20) * TAU) * R1 * l, 0],
            Q = [c(k, e / 4), c(k + 1, e / 4), c(k + 1, (e + 1) / 4), c(k, (e + 1) / 4)];
          M.quad(...Q.map(v => [F[0] + v[0], Math.max(foot, ground(F[0] + v[0], F[1] + v[1]) + 0.4), F[1] + v[1]]), Q, 9, 3 + W / 100, [0, 1, 0]); // prettier-ignore
        }
      for (let k = 0; k < 9; k++) {
        const a = r() * TAU;
        block(F[0] + Math.cos(a) * (22 + r() * 12), F[1] + Math.sin(a) * (22 + r() * 12), 4 + r() * 6, 5 + r() * 7);
      }
      SPRAY.p = [F[0], foot, F[1]];
    }
    yield;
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
    // ---- what lies beyond, and is never come to: two rows of mountains, one behind the other
    for (const [d, lo, more, seed] of [
      [2980, 190, 420, 4],
      [3560, 330, 620, 9],
    ]) {
      const n = 260,
        top = i => {
          const a = (i / n) * TAU,
            // (here a long flat one, there a jagged row)
            j = ridged(a * 5 + seed, seed) * 0.5 + ridged(a * 17, seed * 3) * 0.3 + ridged(a * 41, seed) * 0.2,
            f = sm(0.45, 0.6, noise(a * 2.2 + seed, 7)),
            south = 0.3 + 0.7 * sm(0.9, 0.2, Math.cos(a));
          return (lo + more * (f * 0.72 + (1 - f) * j)) * south;
        },
        P = (i, k) => [
          Math.sin((i / n) * TAU) * (d + k * 130),
          k ? top(i % n) : -40,
          Math.cos((i / n) * TAU) * (d + k * 130),
        ];
      for (let i = 0; i < n; i++) {
        const c = mul(HX(0xa9bccb), 0.95 + 0.1 * hash(Math.floor(i / 4), seed));
        M.quad(P(i + 1, 0), P(i, 0), P(i, 1), P(i + 1, 1), [mul(c, 0.9), mul(c, 0.9), c, c]);
      }
    }
    return {
      solid,
      env: K.env(t, {
        isles: [[1e6, 1e6, 1, 0]], // (there has to be one, or the water has no foam)
        wat: HX(0x1f7fb0),
        wat2: HX(0x4cbccc),
        fog: [140, 3500, 0.93, 0],
        far: 4100,
      }),
      amb: "none",
    };
  };
  const SPRAY = { p: null }; // (where the stream comes down)
  // some of it ahead of time
  let ahead = null;
  const make = ms => {
    if (ahead && ahead.out) return true;
    if (!ahead) {
      const M = new B3Mesh();
      M.B = new Float32Array(HANDS.phone ? 30e6 : 56e6);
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
    ["trex", 1, 62, 160, 1830, 240],
    ["flamingo", 6, 15, -640, 1290, 90],
    ["frog", 4, 5, -760, 1480, 70],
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
      // (those of the mire go where it is wet)
      if (ground(x, z) > SEA + (b.home[1] > 1200 && b.home[0] < -500 ? -0.8 : 4) && Math.abs(ground(x, z) - b.y) < 40) b.goal = [x, z]; // prettier-ignore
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
    const jump = A.keys.has("Space") || !!A.st.hop;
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
    if (near(RETREAT.C, 96)) return "Vroku's Retreat";
    if (near(PLAN.tower, 190)) return "The Long Wait";
    if (near(PLAN.ship, 200)) return "The Good Intention";
    if (near(PLAN.garden, PLAN.garden.r)) return "The Garden";
    if (near(PLAN.lake, PLAN.lake.r * 1.15)) return "What's Left";
    if (PLAN.peaks.some(q => Math.hypot(m.x - q[0], m.z - q[1]) < q[2] * 0.72)) return "Hat and Coat";
    for (const [k, n] of [["crust", "Hold Fast"], ["posts", "The Bollards"], ["wave", "The Last Wave"], ["kettles", "The Kettles"]]) if (near(PLAN[k], PLAN[k].r)) return n; // prettier-ignore
    if (Math.hypot(m.x - PLAN.mire.x, m.z - PLAN.mire.z) < PLAN.mire.r) return "Low Tide";
    const w = PLAN.woods.find(q => Math.hypot(m.x - q[0], m.z - q[1]) < q[2] * 0.85);
    return w ? { fir: "The Dark Green", oak: "The Light Green", rust: "The Rust", flat: "The Flats", tall: "The Tall Ones", wet: "Low Tide" }[w[3]] : "The Old Sea Floor"; // prettier-ignore
  };
  const offer = () => {
    if (BALLOON.on) return BALLOON.offer();
    if (fly) return { act: ["Let go", fold] };
    if (HORSES.on) {
      const o = {};
      HORSES.offer(o);
      return o;
    }
    const m = A.st.me,
      o = {},
      q = LIGHTS.find(q => !lit(q.id) && Math.hypot(m.x - q.x, m.z - q.z) < 17),
      b = AWAY.who();
    if (high() > 16 && m.up > 8) o.act = ["Open the sail", unfold];
    else if (q) o.act = ["Light it", () => light(q)];
    else if (BALLOON.near()) o.act = ["Fly back to the isles", BALLOON.back];
    else if (b) o.act = Object.assign(["Talk to " + FOLK[b.name].name, () => AWAY.talk(b) && AWAY.tell(b, H.fresh(FOLK[b.name].say))], { on: b }); // prettier-ignore
    RETREAT.offer(o);
    HORSES.offer(o);
    // (there is no need of a name for it: whoever stands by deep water can fish)
    if (!o.fish && !RETREAT.rest && FISHING.water(m, [0, 0.8, -0.8, 1.6, -1.6, 2.4, -2.4, 3.1].map(k => m.yaw + k))) o.fish = ["Fish", FISHING.fishing]; // prettier-ignore
    return o;
  };
  const tick = dt => {
    T += dt;
    BALLOON.tick(dt);
    RETREAT.tick(dt);
    HORSES.tick(dt);
    const m = A.st.me;
    if (!beasts.length && (told -= dt) < 0) {
      told = 1;
      gather();
    }
    for (const b of beasts) if (Math.hypot(b.x - m.x, b.z - m.z) < 900) roam(b, dt);
    if (fly || BALLOON.on || HORSES.on) {
      if (HORSES.on) sub1 = WHERE();
      return;
    }
    const jump = A.keys.has("Space") || !!A.st.hop;
    if (jump && !tick.was && m.up > 8 && high() > 16 && m.uv < 12) unfold();
    tick.was = jump;
    const w = WHERE();
    if (w !== sub1) sub1 = w;
  };
  const HULL = { o: { kind: "galleon", x: PLAN.ship.x, z: PLAN.ship.z, yaw: 0.5, v: 26, tr: 0, look: {}, live: {} }, ready: false }; // prettier-ignore
  const scene = (s, out) => {
    const e = s.cam ? s.cam.eye : [A.st.me.x, 40, A.st.me.z],
      dark = H.dark ? H.dark() : false;
    s.env = Object.assign({}, s.env, { isles: [[1e6, 1e6, 1, 0]] });
    // the clouds of the isles, above the peaks
    if (KNOBS.clouds() && s.env.flow) {
      CLOUDS.scene(s, 0.12);
      if (s.clouds) s.clouds.list = s.clouds.list.filter(q => q[6] !== 4 && q[6] !== 7).map(q => [q[0], q[1] + 390, q[2], ...q.slice(3)]); // prettier-ignore
    }
    const F = s.env.flow,
      sky = F ? F.dome.slice(6, 9) : s.env.fogC;
    // the haze is of the colour of the sky above it, and begins early: each ridge is bluer than the one before
    s.env = Object.assign({}, s.env, { fogC: mix(s.env.fogC, sky, 0.5), fog: [140, 3500, 0.93, 0], far: 4100 });
    // (below the sky it is the haze, and where the sky begins it is a little paler than that: a far ridge stands out before it, and there is no line along the horizon)
    if (F) {
      const d = F.dome.slice();
      for (let i = 0; i < 3; i++) ((d[i] = s.env.fogC[i]), (d[i + 3] = s.env.fogC[i] * 0.5 + d[i + 3] * 0.5));
      s.env.flow = Object.assign({}, F, { dome: d });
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
    // and over the mire and the river, low down
    for (let i = 0; i < 26; i++) {
      const a = i * 2.4 + T * 0.006,
        d = PLAN.mire.r * Math.sqrt((i % 19) / 19),
        q = PLAN.river[i % PLAN.river.length],
        x = i < 18 ? PLAN.mire.x + Math.cos(a) * d : q[0] + 20 * Math.sin(i),
        z = i < 18 ? PLAN.mire.z + Math.sin(a) * d : q[1] + 20 * Math.cos(i),
        far = Math.hypot(x - e[0], z - e[2]);
      if (far < 60 || far > 1700) continue;
      out.dot(
        [x, SEA + 7 + 2 * Math.sin(T * 0.2 + i), z],
        30 + 9 * Math.sin(i * 2.3),
        s.env.fogC,
        0.13 * sm(60, 240, far),
        { s: 0, add: 0 },
      );
    }
    // steam over the pools, and spray where the stream comes down
    for (const [i, [u, v, w]] of KETTLES.entries()) {
      const x = PLAN.kettles.x + u,
        z = PLAN.kettles.z + v,
        far = Math.hypot(x - e[0], z - e[2]);
      if (far > 1500) continue;
      for (let k = 0; k < (far < 500 ? 4 : 2); k++) {
        const q = (T * 0.09 + k * 0.27 + i * 0.37) % 1;
        out.dot([x + 5 * Math.sin(q * 5 + i), 60 + q * (34 + w), z + 4 * Math.cos(q * 4 + i)], w * (0.4 + q * 0.9), mix(s.env.fogC, [1, 1, 1], 0.5), 0.26 * Math.sin(q * Math.PI), { s: 0, add: 0 }); // prettier-ignore
      }
    }
    if (SPRAY.p && Math.hypot(SPRAY.p[0] - e[0], SPRAY.p[2] - e[2]) < 1300)
      for (let k = 0; k < 9; k++) {
        const q = (T * 0.3 + k / 9) % 1;
        out.dot([SPRAY.p[0] + 11 * Math.sin(k * 2.4), SPRAY.p[1] + 2 + q * 20, SPRAY.p[2] + 11 * Math.cos(k * 2.4)], 7 + q * 12, mix(s.env.fogC, [1, 1, 1], 0.6), 0.24 * (1 - q), { s: 0, add: 0 }); // prettier-ignore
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
    RETREAT.scene(s, out);
    HORSES.scene(s, out);
    BALLOON.scene(s, out);
  };
  const drive = (dx, dz, run, dt) => {
    if (BALLOON.on) return BALLOON.drive(dx, dz, run, dt);
    if (!fly) return HORSES.drive(dx, dz, run, dt) || RETREAT.drive(dx, dz, dt);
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
        RETREAT.start(q);
        HORSES.start(q);
      },
      begin: first => {
        clear();
        // (a list of its own: those who are talked to are another one, away.js)
        A.st.herd = A.st.herd.slice();
        for (const q of HERDS) MODELS.want(q[0]);
        MODELS.want("galleon");
        RETREAT.begin();
        MODELS.want("horse");
        HORSES.begin();
        if (first) H.log("Flew to the mainland in a balloon.");
      },
      end: () => {
        HORSES.end();
        clear();
      },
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
      // is it deep enough to fish there? And what bites is what bites off Pinewood
      fish: (x, z) => ground(x, z) < SEA - 1.2,
      bites: "pine",
      own: () => false,
      offer,
      tick,
      scene,
      drive,
      eye: () => (BALLOON.on ? BALLOON.eye() : fly ? behind() : HORSES.eye()),
    }),
    { PLAN, LIGHTS, HERDS, make, brow, light, all, unfold }, // prettier-ignore
  );
})();
