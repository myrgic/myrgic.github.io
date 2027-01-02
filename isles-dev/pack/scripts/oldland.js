// The lost isles: the three beyond the chart that the old ones called up. How their land lies (docs/ISLAND_STUDY.md says why it lies so): cliffs, ledges cut into them, tunnels with rock over them, natural bridges, falls. What stands on them and what it wants is lost.js. land.js asks for the height of a place and has this draw it. Author: wingnut.
// An island here is a table: base(x, z) the lie of the land before anybody walked on it; ways: {p: [[x, z, height], ...], w: half as wide as it is, under: [from, to] where along it (by its corners) there is rock overhead, high: how high the roof is}. A way cuts into a cliff or fills a hollow, so one can always walk along it. All places are from the middle of the island, z toward Hearth Isle.
"use strict";
const OLDLAND = (() => {
  const TAU = Math.PI * 2,
    CELL = 4,
    clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
    { mix, mul } = b3,
    { sm, hash, noise } = SHORES,
    rough = (x, z) => noise(x / 34, z / 34) * 0.65 + noise(x / 13 + 7, z / 13) * 0.35,
    // round about a middle: so far out, at such an angle (0: toward Hearth Isle, a quarter turn: toward +x)
    P = (a, r, y) => [Math.sin(a) * r, Math.cos(a) * r, y],
    // along a ledge from one angle to another, rising evenly
    winding = (a0, a1, r0, r1, y0, y1, n = Math.ceil(Math.abs(a1 - a0) * 6)) =>
      Array.from({ length: n + 1 }, (_, k) => P(a0 + ((a1 - a0) * k) / n, r0 + ((r1 - r0) * k) / n, y0 + ((y1 - y0) * k) / n)); // prettier-ignore

  const GROWS_MORE = {};
  // (the crown's fall: from where it lands on into the bay)
  const FALL = [P(4.35, 82, 0), P(4.35, 58, 0)];
  const LAND = {
    // ---- a ring of cliffs with the sea inside it. The breach is toward Hearth Isle, and a boat goes in
    crown: {
      r: 238,
      rock: 0xb9a68c,
      green: 0x7cb45c,
      base: (x, z) => {
        const r = Math.hypot(x, z),
          a = Math.atan2(x, z),
          k = 1 + 0.05 * Math.sin(a * 2 + 0.6) + 0.035 * Math.sin(a * 5 + 1) + 0.02 * Math.sin(a * 9),
          n = rough(x, z),
          shore = 236 * k,
          apron = 5 + 3.5 * n + 5 * sm(shore - 6, shore - 42, r),
          rim = 60 + 12 * Math.sin(a * 2 + 2.4) + 7 * Math.sin(a * 3 + 0.5) + 5 * n,
          ring = sm(97 + 5 * n, 109 + 5 * n, r) * sm(199 + 7 * n, 183 + 7 * n, r),
          floor = r < 97 ? -10 + 13.5 * sm(62 + 7 * n, 82 + 6 * n, r) + 1.5 * n * sm(74, 90, r) : apron;
        let y = r > shore - 14 ? -11 + (apron + 11) * sm(shore + 34, shore - 14, r) : floor + (rim - floor) * ring;
        // (what the three steps in the middle stand on: no boat goes over it)
        y = Math.max(y, -11 + 7.6 * sm(30, 25, r));
        // (where the fall comes down: a pool to wade in, open to the bay. It came down on dry sand)
        if (y > -1.5) y += (-1.5 - y) * sm(13, 8, near(x, z, FALL)[0]);
        // (the breach, and the crack at the back)
        const b = z > 40 ? sm(38 + 5 * n, 25 + 4 * n, Math.abs(x + 6 * Math.sin(z / 30))) : 0;
        y += (-10 - y) * b;
        const [u, v] = [x * Math.cos(2.75) - z * Math.sin(2.75), x * Math.sin(2.75) + z * Math.cos(2.75)],
          c = v > 90 && v < 214 ? sm(13, 8, Math.abs(u + 7 * Math.sin(v / 17))) : 0;
        return y + (3.4 - y) * c;
      },
      ways: [
        // from the stage round the outside, up a ledge, and in through the rock
        { p: [P(0.8, 214, 4.5), P(0.95, 206, 6), ...winding(1.08, 2.12, 199, 192, 8, 31)], w: 7 },
        { p: [P(2.12, 192, 31), P(2.2, 168, 31.5), P(2.16, 140, 32), P(2.2, 106, 32)], w: 8, under: [0.35, 2.75], high: 21 }, // prettier-ignore
        // round the inside, from the inner beach by the crack to where the tunnel comes out, and on to the crown
        { p: [P(3.5, 90, 4), ...winding(3.72, 5.0, 101, 103, 7, 32)], w: 7 },
        { p: winding(5.0, 5.5, 103, 106, 32, 42), w: 7 },
        { p: [P(5.5, 106, 42), P(5.62, 124, 48), P(5.62, 146, 55)], w: 8 },
        // along the crown
        { p: winding(5.62, 6.0, 146, 148, 55, 61), w: 9 },
        { p: winding(5.62, 3.1, 146, 146, 55, 63), w: 8 },
        { p: winding(3.1, 0.42, 146, 148, 63, 60), w: 8 },
        // from the tunnel's mouth round to the other ledge, over the fall
        { p: winding(2.2, 3.05, 105, 104, 32, 26), w: 7 },
        { p: winding(3.05, 3.72, 104, 100, 26, 7), w: 7 },
        // a room in the rock, off the inner beach
        { p: [P(1.3, 84, 3.4), P(1.3, 98, 3.8), P(1.3, 112, 4), P(1.3, 152, 4.2)], w: 11, under: [1.1, 3], high: 26 },
      ],
      // rock from crown to crown, over the breach
      spans: [{ from: [...P(0.42, 148, 60)], to: [...P(-0.283, 148, 61)], w: 11, thick: 13, bow: 6 }],
      falls: [{ at: P(4.35, 107, 52), to: P(4.35, 82, 0), w: 9 }],
    },
    // ---- two peaks, a bridge of rock from the one to the other, a river between them, and an ear
    ears: {
      r: 205,
      rock: 0x9c9aa4,
      green: 0x5ca86c,
      base: (x, z) => {
        const r = Math.hypot(x, z),
          a = Math.atan2(x, z),
          k = 1 + 0.09 * Math.sin(a * 2 + 2) + 0.05 * Math.sin(a * 3) + 0.025 * Math.sin(a * 7),
          n = rough(x, z),
          shore = 196 * k,
          p = Math.hypot(x + 72, z + 44) + 9 * n,
          q = Math.hypot(x - 78, z + 18) + 8 * n;
        let y =
          5 +
          4.5 * n +
          6 * sm(shore, shore - 60, r) +
          9 * sm(0.15, 0.5, noise(x / 62 + 3, z / 62)) * sm(shore, shore - 40, r);
        // the high one in two steps, the low one in one
        y = Math.max(y, 11 + 23 * sm(78, 66, p) + 40 * sm(49, 36, p));
        y = Math.max(y, 9 + 49 * sm(58, 44, q));
        // the river, from under the fall to the sea in the west... and out between them to the south
        const m = 4 + 12 * Math.sin(z / 38) + (z > 60 ? (z - 60) * 0.1 : 0),
          w = z > -40 ? sm(17 + 3 * n, 9, Math.abs(x - m)) : sm(24, 13, Math.hypot(x - 4 - 12 * Math.sin(-40 / 38), z + 40)); // prettier-ignore
        y += (-3.2 - 7 * sm(110, 190, z) - y) * w;
        // the ear: a bowl in the foot of the low one, open to the empty sea
        const e = Math.hypot(x - 104, z - 74);
        if (e < 52) y += (4 + 17 * (e / 40) ** 2 - y) * sm(48, 40, e);
        return y + (-11 - y) * sm(shore - 12, shore + 30, r);
      },
      ways: [
        // from the stage along the river, and a ford
        { p: [[-46, 166, 5], [-40, 120, 6.5], [-30, 72, 9], [-34, 34, 11]], w: 7 }, // prettier-ignore
        { p: [[-30, 72, 7], [-8, 66, 2.6], [14, 62, 1.4], [32, 60, 3.4], [58, 66, 8]], w: 6 }, // prettier-ignore
        // once and a half round the high one
        { p: spiral([-72, -44], 0.75, -4.4, 76, 58, 11, 34), w: 7 },
        { p: [...spiral([-72, -44], -4.4, -4.9, 58, 45, 34, 37), ...spiral([-72, -44], -4.9, -8.4, 44, 41, 38, 66), at([-72, -44], -8.6, 24, 73)], w: 6.5 }, // prettier-ignore
        // up the low one, by the ear
        { p: [[58, 66, 8], [66, 52, 11], ...spiral([78, -18], -0.2, 2.6, 57, 53, 14, 47), at([78, -18], 2.8, 30, 57)], w: 7 }, // prettier-ignore
        // in behind the fall, and out on the ledge
        { p: [[-6, -46, 2], [-26, -52, 4], [-52, -48, 8], [-74, -40, 10], [-96, -34, 13], [-122, -36, 18], [-146, -52, 21.8]], w: 9, under: [0.4, 5.1], high: 22 }, // prettier-ignore
        // and the room off it
        {
          p: [
            [-74, -40, 10],
            [-78, -58, 10],
            [-84, -84, 10],
          ],
          w: 11,
          under: [0, 2],
          high: 25,
        },
        // to the cove under the ear, and up into it
        {
          p: [
            [58, 66, 8],
            [82, 84, 6],
            [104, 74, 4],
            [128, 96, 5],
            [150, 112, 3],
          ],
          w: 7,
        },
      ],
      spans: [{ from: [-40, -50, 66], to: [46, -30, 57], w: 9, thick: 12, bow: 5 }],
      falls: [{ at: [-23, -47, 62], to: [2, -42, -2], w: 12 }],
    },
    // ---- a stair out of the sea to whoever sits at the top; behind it the cliff, and a cove nobody sees from the front
    stair: {
      r: 215,
      rock: 0xc2a27c,
      green: 0x94b458,
      base: (x, z) => {
        const r = Math.hypot(x * 1.08, z),
          a = Math.atan2(x, z),
          k = 1 + 0.06 * Math.sin(a * 2 + 1.2) + 0.05 * Math.sin(a * 3 + 2) + 0.025 * Math.sin(a * 8),
          n = rough(x, z),
          shore = 206 * k,
          // (four broad steps, each with its edge)
          s = z + 16 * n + 0.0011 * x * x,
          t = 5 + 9 * sm(98, 88, s) + 13 * sm(38, 26, s) + 15 * sm(-26, -40, s) + 18 * sm(-88, -103, s),
          // (at the back it all falls into the sea at once)
          back = -168 + 9 * n;
        let y = t + 2.2 * n;
        y += (-11 - y) * sm(shore - (z > 40 ? 34 : 14), shore + (z > 40 ? 34 : 10), r);
        if (z < -100) y += (-11 - y) * sm(back + 6, back - 6, z);
        // the bay on the one side, where the street went under
        const b = Math.hypot(x - 168, z - 96);
        y += (-2.5 - y) * sm(66, 46, b); // (one can wade there)
        // the cove in the cliff
        const c = Math.hypot(x + 74, z + 170);
        if (c < 52) y += (-1 + 5 * sm(-176, -152, z) - y) * sm(44, 34, c);
        return y;
      },
      ways: [
        // the stair: out of the water, and up. It is broken between the third step and the fourth
        { p: [[0, 206, -5], [0, 176, 3], [0, 104, 7], [0, 84, 16], [0, 44, 17], [0, 20, 29], [0, -14, 30]], w: 13 }, // prettier-ignore
        {
          p: [
            [0, -74, 47],
            [0, -96, 57],
            [0, -140, 64],
          ],
          w: 13,
        },
        // what is left of the way round: along the channel that brought the water
        { p: [[0, -6, 30], [-44, -2, 30], [-88, -10, 31], [-112, -36, 37], [-104, -66, 46], [-60, -74, 47], [0, -74, 47]], w: 7 }, // prettier-ignore
        // from the stage to the stair, and to the bay
        {
          p: [
            [-96, 176, 4],
            [-60, 150, 5],
            [0, 140, 5.4],
            [70, 132, 5],
            [118, 112, 4],
          ],
          w: 7,
        },
        // up from the bay by the back streets
        {
          p: [
            [118, 112, 4],
            [128, 70, 9],
            [112, 40, 17],
            [70, 34, 18],
            [0, 44, 17],
          ],
          w: 7,
        },
        // the cove: down from the side, round under the cliff, and up through the rock
        { p: [[-112, -36, 37], [-150, -52, 33], [-164, -92, 20], [-146, -128, 8], [-112, -148, 3], [-74, -156, 2.6]], w: 6.5 }, // prettier-ignore
        { p: [[-74, -152, 3], [-66, -132, 8], [-42, -120, 17], [-12, -119, 26], [16, -113, 34], [32, -94, 41], [30, -76, 47], [0, -74, 47]], w: 8.5, under: [0.3, 4.75], high: 20 }, // prettier-ignore
        // and the room off it
        {
          p: [
            [-66, -132, 8],
            [-80, -121, 8.4],
            [-112, -98, 9],
          ],
          w: 11,
          under: [0, 2],
          high: 25,
        },
      ],
      spans: [],
      falls: [{ at: [-86, -8, 31], to: [-92, 26, 15], w: 5 }],
    },

    // (our ten come out of their packs: below, where it says what grows)
  };
  // (round a middle of its own)
  function at([x, z], a, r, y) {
    return [x + Math.sin(a) * r, z + Math.cos(a) * r, y];
  }
  function spiral(c, a0, a1, r0, r1, y0, y1) {
    const n = Math.ceil(Math.abs(a1 - a0) * 5);
    return Array.from({ length: n + 1 }, (_, k) => at(c, a0 + ((a1 - a0) * k) / n, r0 + ((r1 - r0) * k) / n, y0 + ((y1 - y0) * k) / n)); // prettier-ignore
  }

  // ---- the lie of the land, worked out once for every corner of a net and read from it: what one stands on is what is drawn
  const box = W => {
    const a = W.p.map(p => p[0]),
      b = W.p.map(p => p[1]),
      m = W.w + 16;
    return [Math.min(...a) - m, Math.min(...b) - m, Math.max(...a) + m, Math.max(...b) + m];
  };
  const near = (x, z, L) => {
    // the nearest place on a line: [how far off, how far along it (by its corners), how high it is there]
    let far = 1e18,
      at = 0,
      y = 0;
    for (let k = 1; k < L.length; k++) {
      const p = L[k - 1],
        q = L[k],
        u = q[0] - p[0],
        v = q[1] - p[1],
        t = clamp(((x - p[0]) * u + (z - p[1]) * v) / (u * u + v * v || 1)),
        e = x - p[0] - u * t,
        f = z - p[1] - v * t,
        d = e * e + f * f;
      if (d < far) ((far = d), (at = k - 1 + t), (y = p[2] + (q[2] - p[2]) * t));
    }
    return [Math.sqrt(far), at, y];
  };
  // The three lost ones were drawn at a size one crosses in ten seconds, and stood like models of islands. They are as large now as what they are taken from: k times as wide, v times as high, and what one walks on wider by more than that. Low land is let out flat, for that is a beach (docs/ISLAND_STUDY.md, "How large")
  const BIG = { k: 2.2, v: 1.6, cell: 8, way: 1.8, high: 1.5, thing: 1.6 },
    lift = y => (y <= 0 ? y * 1.25 : y * (0.8 + (BIG.v - 0.8) * sm(3, 14, y)));
  for (const id of ["crown", "ears", "stair"]) {
    const I = LAND[id],
      { k, way, high } = BIG,
      base = I.base,
      to = ([x, z, y]) => [x * k, z * k, lift(y)];
    I.big = BIG;
    I.cell = BIG.cell;
    I.r = Math.round(I.r * k);
    I.base = (x, z) => {
      const y = lift(base(x / k, z / k));
      return y + 1.7 * noise(x / 23, z / 23) * sm(5, 12, y);
    };
    for (const W of I.ways) {
      W.p = W.p.map(to);
      W.w *= way;
      if (W.high) W.high *= high;
    }
    I.spans = I.spans.map(q => Object.assign({}, q, { from: to(q.from), to: to(q.to), w: q.w * way, thick: q.thick * 2.1, bow: q.bow * 1.6 })); // prettier-ignore
    I.falls = I.falls.map(q => Object.assign({}, q, { at: to(q.at), to: to(q.to), w: q.w * 2 }));
  }
  // The nine others lie as SHORES.ALL says, each in its own way
  // (I: what is known of it besides, k: how much larger it is than it was, as far as what stood on it goes)
  const shaped = (id, I, N, k) => {
    const line = L => L.map(N.at),
      raw = (u, v, flat, s = N.s(u, v)) => N.y(u, v, s, { flat });
    I.core0 = I.core / k;
    I.reach = I.r * 1.62;
    I.cell = 5;
    I.shape = N;
    I.worn = !!N.worn;
    I.blocks = N.blocks || 0;
    I.lush = !!N.lush;
    // (what has to be level is as high as its middle is)
    const even = N.uneven ? [] : N.level.map(q => [...q, null]);
    I.base = (x, z, flat) => {
      const [u, v] = N.uv(x, z);
      let y = raw(u, v, flat(x, z), (I.deep = N.s(u, v)));
      for (const q of even) {
        const d = Math.hypot(u - q[0], v - q[1]);
        if (d > q[2] + 7) continue;
        if (q[3] === null) q[3] = Math.max(2.4, raw(q[0], q[1], 3));
        if (y > -6 || d < q[2] * 0.7) y += (q[3] - y) * sm(q[2] + 7, q[2] - 2, d);
      }
      return y;
    };
    I.ways = N.ways.map(W => Object.assign({}, W, { p: line(W.p) }));
    I.spans = (N.spans || []).map(q => Object.assign({}, q, { from: N.at(q.from), to: N.at(q.to) }));
    I.falls = (N.falls || []).map(q => Object.assign({}, q, { at: N.at(q.at), to: N.at(q.to) }));
    Object.assign(GROWS_MORE, { [id]: N.grow });
    GROWS[id] = N.look;
    return (LAND[id] = I);
  };
  // An island out of a pack that lies like one of SHORES.LENT. id: the island's; the land is made once, and again only if it is to lie like another one
  const lay = (id, N) => {
    if (LAND[id] && LAND[id].shape === N) return LAND[id];
    for (const m of [nets, shores]) m.delete(id);
    flat.set(id, () => 0);
    return shaped(id, { r: N.r, core: N.r, rock: N.rock, green: N.green }, N, 1);
  };
  // (what land.js tells of those that were there before: how they lay, and how far out a place is)
  const flat = new Map(),
    out = new Map();
  const askew = (i, j, c = 4) => [(hash(i + 0.3, j) - 0.5) * 0.675 * c, (hash(i, j + 0.7) - 0.5) * 0.675 * c],
    nets = new Map();
  const net = id => {
    let N = nets.get(id);
    if (N) return N;
    // (one that was kept from another page of the tests: `lent` in stream.js)
    const K = globalThis.navigator && navigator.webdriver && globalThis.ISLES_KEEPS,
      from = K && (LAND[id].shape || {}).brought,
      had = K && K.net(id, null, from && JSON.stringify(from));
    if (had) {
      nets.set(id, (N = { ...had, I: LAND[id] }));
      return N;
    }
    const I = LAND[id],
      CELL = I.cell || 4,
      fat = CELL / 4,
      far = Math.ceil((I.reach || I.r * 1.3) / CELL),
      n = far * 2 + 1,
      raw = new Float32Array(n * n),
      y = new Float32Array(n * n),
      trod = new Float32Array(n * n),
      deep = I.shape ? new Float32Array(n * n) : null,
      bend = (i, j) => (I.edge !== undefined && (j - far) * CELL >= I.edge - CELL ? [0, 0] : askew(i, j, CELL));
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        // (its corners not quite in rows, or every cliff would be a saw. Beside a map they are where its corners are)
        const [ox, oz] = bend(i, j),
          x = (i - far) * CELL + ox,
          z = (j - far) * CELL + oz,
          k = j * n + i;
        if (I.edge !== undefined && z >= I.edge) {
          raw[k] = y[k] = Math.max(-11, flat.get(id)(x, z));
          continue;
        }
        const h = (raw[k] = Math.max(-11, I.base(x, z, flat.get(id), out.get(id) ? out.get(id)(x, z) : 0)));
        if (I.shape) deep[k] = I.deep;
        // (the nearest way has the most to say; where two meet they agree. Where one goes over the rock another goes under, it shapes the top of that rock and not the floor below)
        const Q = [];
        for (const W of I.ways) {
          // (most of an island is nowhere near most of its ways)
          const B = W.box || (W.box = box(W));
          if (x < B[0] || z < B[1] || x > B[2] || z > B[3]) continue;
          const q = near(x, z, W.p),
            e = sm(W.w + 7 * fat, W.w - 0.5, q[0]);
          if (e) Q.push({ y: q[2], e, v: e * e * (1 + 3 * sm(W.w, 0, q[0])), roof: W.under && q[1] >= W.under[0] - 0.15 && q[1] <= W.under[1] + 0.15 ? q[2] + W.high * 0.6 : 0 }); // prettier-ignore
        }
        const lid = Math.max(0, ...Q.map(q => q.roof)),
          lay = (from, L) => {
            let s = 0,
              w = 0,
              on = 0;
            for (const q of L) {
              s += q.v * q.y;
              w += q.v;
              on = Math.max(on, q.e);
            }
            return w ? [from + (s / w - from) * on, on] : [from, 0];
          };
        [y[k], trod[k]] = lay(h, lid ? Q.filter(q => q.y < lid) : Q);
        // (what the roofs are made of: the hill with every way on it but the ones below, or there would be a step where a roof begins)
        raw[k] = lay(
          h,
          Q.filter(q => !q.roof && q.y >= lid),
        )[0];
      }
    // Where a corner stands: a little off its row, and then, at the top and the foot of a cliff, drawn into line with its neighbours on the same edge. Cut along the squares alone every edge would be a saw
    const off = new Float32Array(n * n * 2);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) off.set(bend(i, j), (j * n + i) * 2);
    {
      const E = [],
        around = [1, n + 1, n, n - 1, -1, -n - 1, -n, -n + 1];
      for (let j = 1; j < n - 1; j++)
        for (let i = 1; i < n - 1; i++) {
          const k = j * n + i;
          if (y[k] > -9 && around.some(d => Math.abs(y[k + d] - y[k]) > 5.5 * fat)) E.push(k);
        }
      const is = new Set(E),
        X = k => (k % n) * CELL + off[k * 2],
        Z = k => Math.floor(k / n) * CELL + off[k * 2 + 1];
      const L = E.map(k => [
        k,
        around.map(d => k + d).filter(q => is.has(q) && Math.abs(y[q] - y[k]) < 2.6 * fat),
      ]).filter(q => q[1].length > 1);
      for (let t = 0; t < 5; t++) {
        const to = L.map(([k, Q]) => [
          Q.reduce((s, q) => s + X(q), 0) / Q.length - X(k),
          Q.reduce((s, q) => s + Z(q), 0) / Q.length - Z(k),
        ]);
        L.forEach(([k], m) => {
          // (but not on a way: that is to stay as wide as it is)
          if (trod[k] > 0.35 || (I.edge !== undefined && Z(k) >= I.edge - CELL)) return;
          const most = 1.75 * fat;
          off[k * 2] = Math.max(-most, Math.min(most, off[k * 2] + to[m][0] * 0.55));
          off[k * 2 + 1] = Math.max(-most, Math.min(most, off[k * 2 + 1] + to[m][1] * 0.55));
        });
      }
    }
    N = { I, CELL, deep, far, n, raw, y, trod, off };
    nets.set(id, N);
    if (K) K.net(id, { CELL, deep, far, n, raw, y, trod, off });
    return N;
  };
  const read = (N, A, x, z) => {
    const u = x / N.CELL + N.far,
      v = z / N.CELL + N.far,
      i = Math.floor(u),
      j = Math.floor(v);
    if (i < 0 || j < 0 || i >= N.n - 1 || j >= N.n - 1) return -11;
    const a = u - i,
      b = v - j,
      k = j * N.n + i;
    // (as the two triangles of a square lie: cut from the near left to the far right)
    return a > b
      ? A[k] + (A[k + 1] - A[k]) * a + (A[k + N.n + 1] - A[k + 1]) * b
      : A[k] + (A[k + N.n] - A[k]) * b + (A[k + N.n + 1] - A[k + N.n]) * a;
  };
  const h = (id, x, z) => read(net(id), net(id).y, x, z),
    // as it was before anybody cut a way through it: how high the rock is over a tunnel
    over = (id, x, z) => read(net(id), net(id).raw, x, z);

  // the two triangles that a square of the net is drawn as. It is cut between the two corners that are nearer to one height: along the cliff, not across it. On gentle ground always the same way, as `read` has it
  const halves = ({ n, y, CELL }, a, b) => {
    const k = b * n + a,
      Y = [y[k], y[k + 1], y[k + n + 1], y[k + n]],
      tall = Math.max(...Y) - Math.min(...Y) > (3 * CELL) / 4,
      [A, B, C, D] = [[a, b], [a + 1, b], [a + 1, b + 1], [a, b + 1]]; // prettier-ignore
    return tall && Math.abs(Y[1] - Y[3]) < Math.abs(Y[0] - Y[2]) ? [[A, D, B], [B, D, C]] : [[A, C, B], [A, D, C]]; // prettier-ignore
  };
  // how high the ground is as it is drawn, for what lies close on it (lava): `h` is as much as a step off, for the corners of the net don't stand in rows
  const drawn = (id, x, z) => {
    const N = net(id),
      { n, y, off, far, CELL } = N,
      a0 = Math.floor(x / CELL) + far,
      b0 = Math.floor(z / CELL) + far;
    let top = -99;
    for (let b = Math.max(0, b0 - 1); b < Math.min(n - 1, b0 + 2); b++)
      for (let a = Math.max(0, a0 - 1); a < Math.min(n - 1, a0 + 2); a++)
        for (const t of halves(N, a, b)) {
          const [P, Q, R] = t.map(([i, j]) => {
              const k = j * n + i;
              return [(i - far) * CELL + off[k * 2], y[k], (j - far) * CELL + off[k * 2 + 1]];
            }),
            d = (Q[2] - R[2]) * (P[0] - R[0]) + (R[0] - Q[0]) * (P[2] - R[2]);
          if (!d) continue;
          const u = ((Q[2] - R[2]) * (x - R[0]) + (R[0] - Q[0]) * (z - R[2])) / d,
            v = ((R[2] - P[2]) * (x - R[0]) + (P[0] - R[0]) * (z - R[2])) / d;
          if (Math.min(u, v, 1 - u - v) >= -1e-6) top = Math.max(top, u * P[1] + v * Q[1] + (1 - u - v) * R[1]);
        }
    return top > -99 ? top : h(id, x, z);
  };

  // how far off the land is over the water, up to 90: for the foam, and for how blue it is
  const shores = new Map();
  const shore = (id, x, z) => {
    const N = net(id),
      { n, y, CELL } = N;
    let D = shores.get(id);
    if (!D) {
      D = new Float32Array(n * n).fill(90);
      for (let k = 0; k < n * n; k++) if (y[k] > -1.6) D[k] = 0;
      const go = (k, q, w) => (D[k] = Math.min(D[k], D[q] + w * CELL));
      for (let b = 1; b < n; b++) for (let a = 1; a < n - 1; a++) { const k = b * n + a; go(k, k - 1, 1); go(k, k - n, 1); go(k, k - n - 1, 1.41); go(k, k - n + 1, 1.41); } // prettier-ignore
      for (let b = n - 2; b >= 0; b--) for (let a = n - 2; a > 0; a--) { const k = b * n + a; go(k, k + 1, 1); go(k, k + n, 1); go(k, k + n + 1, 1.41); go(k, k + n - 1, 1.41); } // prettier-ignore
      shores.set(id, D);
    }
    const f = Math.ceil((N.I.reach || N.I.r * 1.3) / CELL) * CELL - 1,
      u = clamp(x, -f, f),
      v = clamp(z, -f, f);
    return Math.min(90, read(N, D, u, v) + Math.hypot(x - u, z - v));
  };

  // ---- what grows there. K: the kinds of land.js, one: (x, z) of the world -> whether something may stand there
  const GROWS = {
    crown: { palm: 42, leafy: 30, pine: 0, bush: 60, tuft: 300, flower: 120, leaf: [0x3f9a4c, 0x74c04c], tip: 0xd8e880, dots: [0xff8a6c, 0xffd860] }, // prettier-ignore
    ears: { palm: 0, leafy: 24, pine: 54, bush: 50, tuft: 300, flower: 90, leaf: [0x3a8c5c, 0x5cb47c], tip: 0xa8e0a0, dots: [0xb8a0ff, 0xffffff] }, // prettier-ignore
    stair: { palm: 32, leafy: 22, pine: 14, bush: 55, tuft: 320, flower: 120, leaf: [0x8aa83c, 0xb8c850], tip: 0xf0e08c, dots: [0xff9c5c, 0xfff0a0] }, // prettier-ignore
  };
  // Hearth's hill, which stands on its map: north of `edge` this is the ground, and south of it the map is (`own.hill` in its pack, and map.json beside that)
  for (const { id, own } of HOMES)
    if (own && own.hill) {
      LAND[id] = LANDS.hill(id, own.hill);
      GROWS[id] = LAND[id].grows;
    }
  for (const [id, N] of Object.entries(SHORES.ALL)) shaped(id, { r: N.r, core: N.core, rock: N.rock, ice: N.ice, glow: N.glow }, N, PLAN.K); // prettier-ignore
  // One worn block of stone: nearly a box, with every edge gone round. (x, y, z): the middle of its foot; a, b: half as wide and as deep as it is; h: how high; yaw, and how far it leans back
  const block = (M, x, y, z, a, b, h, yaw, lean, tone, moss, r) => {
    const U = 10,
      V = 6,
      s0 = r() * 99,
      cy = Math.cos(yaw),
      sy = Math.sin(yaw),
      // (cut down from a square: a power of a ball. The higher, the sharper its edges)
      pw = 3.2 + r() * 1.8,
      Q = [];
    for (let j = 0; j <= V; j++)
      for (let i = 0; i < U; i++) {
        const t = -0.42 * Math.PI + (j / V) * 0.92 * Math.PI,
          p = ((i + (j % 2) * 0.25) / U) * TAU,
          d = [Math.cos(t) * Math.cos(p), Math.sin(t), Math.cos(t) * Math.sin(p)],
          l = (Math.abs(d[0]) ** pw + Math.abs(d[1]) ** pw + Math.abs(d[2]) ** pw) ** (-1 / pw),
          n = 1 + 0.13 * noise(d[0] * 1.7 + s0, d[2] * 1.7 + d[1] * 1.3),
          q = d.map(v => v * l * n),
          up = (q[1] * 0.5 + 0.5) * h,
          // (its top falls off to one side, and it is narrower there)
          thin = 1 - 0.16 * (up / h),
          u = q[0] * a * thin,
          v = q[2] * b * thin - lean * up;
        Q.push([x + cy * u + sy * v, y + up + q[0] * h * 0.07 * Math.sin(s0), z - sy * u + cy * v]);
      }
    const F = [],
      N = Q.map(() => [0, 0, 0]),
      add = (i, j, k) => {
        const n = b3.cross(b3.sub(Q[j], Q[i]), b3.sub(Q[k], Q[i]));
        for (const q of [i, j, k]) for (let m = 0; m < 3; m++) N[q][m] += n[m];
        F.push([i, j, k]);
      };
    for (let j = 0; j < V; j++)
      for (let i = 0; i < U; i++) {
        const o = j * U + i,
          e = j * U + ((i + 1) % U);
        add(o, o + U, e);
        add(e, o + U, e + U);
      }
    for (let i = 1; i + 1 < U; i++) add(V * U, V * U + i + 1, V * U + i);
    const mid = [x, y + h * 0.5, z],
      n = N.map((q, k) => {
        const m = b3.norm(q);
        return b3.dot(m, b3.sub(Q[k], mid)) < 0 ? mul(m, -1) : m;
      }),
      // (light where it is worn: along the edges, and on top)
      col = Q.map((q, k) => {
        const up = (q[1] - y) / h,
          e = Math.max(...n[k].map(Math.abs)),
          c = mul(tone, 0.72 + 0.26 * up + 0.3 * sm(0.93, 0.68, e) + 0.1 * noise(q[0] / 9, q[2] / 9 + q[1] / 9));
        return mix(c, moss, 0.62 * sm(0.72, 0.95, n[k][1]) * sm(0.55, 0.9, up) * sm(3, 9, q[1]));
      });
    M.thing(x, z, Math.min(29, Math.max(a, b)));
    for (const f of F) M.tri(...f.map(q => Q[q]), f.map(q => col[q]), 0, 0, f.map(q => n[q])); // prettier-ignore
    // (round it one goes along it, on top one stands on it)
    const reach = Math.min(a, b) * 0.86,
      long = Math.max(a, b) - Math.min(a, b);
    for (const e of long > 3 ? [-1, 0, 1] : [0]) {
      const u = a > b ? long * 0.85 * e : 0,
        v = a > b ? 0 : long * 0.85 * e;
      M.stands.push([x + cy * u + sy * v, z - sy * u + cy * v, reach, y - 4, y + h * 0.93]);
    }
  };
  // The large ones are made of such blocks: they stand against every cliff, some over its edge, and lie where they came to rest on the beach and in the shallows
  const crags = (M, i, clear) => {
    const I = LAND[i.id],
      N = net(i.id),
      r = b3.rnd(i.id.length * 131 + 9),
      rock = b3.hex(I.rock),
      moss = mul(b3.hex(I.green || i.land), 0.92),
      H0 = (x, z) => read(N, N.y, x, z),
      way = (x, z, w) => I.ways.some(W => near(x, z, W.p)[0] < W.w + w),
      dock = (x, z) => {
        const u = x * i.dx + z * i.dz,
          v = x * i.dz - z * i.dx;
        return u > I.r * 0.5 && Math.abs(v) < 34;
      },
      falls = (x, z, w) => I.falls.some(q => near(x, z, [q.at, q.to])[0] < q.w * 1.5 + w),
      L = [],
      put = (x, z, a, b, h, yaw, lean, y, dark = 1) => {
        L.push([x, z, Math.max(a, b), y]);
        block(M, i.x + x, y, i.z + z, a, b, h, yaw, lean, mul(rock, (0.9 + r() * 0.3) * dark), moss, r);
      };
    for (const [x, z, a, b, h, yaw, lean, y] of I.stones || [])
      put(x, z, a, b, h, yaw, lean, Math.min(H0(x, z), 6) + y);
    for (let tries = 0, n = 0; tries < 26000 && n < (I.blocks || 400); tries++) {
      const g = r() * TAU,
        d = Math.sqrt(r()) * I.r,
        x = Math.sin(g) * d,
        z = Math.cos(g) * d,
        gx = H0(x + 11, z) - H0(x - 11, z),
        gz = H0(x, z + 11) - H0(x, z - 11),
        l = Math.hypot(gx, gz);
      if (l < 16) continue;
      const ux = gx / l,
        uz = gz / l,
        top = H0(x + ux * 17, z + uz * 17),
        foot = H0(x - ux * 13, z - uz * 13),
        tall = top - foot;
      if (tall < 16 || foot < -9) continue;
      // (one upon another where it is high: some begin half way up)
      const here = H0(x, z),
        upper = tall > 34 && here > foot + 12 && here < top - 12 && r() < 0.6,
        low = upper ? here - 6 : foot - 5,
        left = top - low,
        a = Math.min(30, 8 + left * (0.13 + r() * 0.24)),
        b = a * (0.5 + r() * 0.3),
        h = left * (r() < 0.3 ? 1.02 + r() * 0.12 : 0.45 + r() * 0.5);
      // (it leans on the rock with its back: so far out that no way under it is any narrower)
      const k = upper ? 3 : -1.5,
        cx = x + ux * k,
        cz = z + uz * k;
      if (way(cx, cz, a * 0.8 + 2) || falls(cx, cz, a) || dock(cx, cz)) continue;
      if (
        L.some(q => Math.hypot(q[0] - cx, q[1] - cz) < (q[2] + a) * (Math.abs(q[3] - low) > 14 ? 0.3 : 0.6)) ||
        !clear(cx, cz, 3, a * 0.7)
      )
        continue;
      put(cx, cz, a, b, h, Math.atan2(-ux, -uz) + (r() - 0.5) * 0.5, 0.1 + r() * 0.12, low);
      n++;
    }
    if (!I.big) return;
    // where they fell: some large, and small ones round them
    for (let tries = 0, n = 0; tries < 900 && n < 17; tries++) {
      const g = r() * TAU;
      let d = I.r * 1.15;
      while (d > 40 && H0(Math.sin(g) * d, Math.cos(g) * d) < 0.5) d -= 5;
      d += (r() - 0.45) * 60;
      const x = Math.sin(g) * d,
        z = Math.cos(g) * d;
      if (way(x, z, 30) || dock(x, z) || L.some(q => Math.hypot(q[0] - x, q[1] - z) < q[2] + 46) || !clear(x, z, 3, 12))
        continue;
      const y = H0(x, z);
      if (y < -8 || y > 9) continue;
      const a = 9 + r() * 11;
      put(x, z, a, a * (0.6 + r() * 0.3), a * (0.9 + r() * 0.8), r() * TAU, (r() - 0.5) * 0.3, y - 3);
      for (let k = 0; k < 5; k++) {
        const w = r() * TAU,
          q = a * (1.1 + r() * 1.3),
          b = 2 + r() * 5,
          u = x + Math.sin(w) * q,
          v = z + Math.cos(w) * q;
        if (way(u, v, 8) || dock(u, v)) continue;
        put(u, v, b, b * (0.6 + r() * 0.4), b * (0.8 + r() * 0.5), r() * TAU, 0, H0(u, v) - 1.4);
      }
      n++;
    }
  };
  // where the falls come down, for the mist over them: {p, how wide, which way, how tall}
  const FOOT = [];
  const dress = (M, i, { K, trunk, clear }) => {
    if (LAND[i.id].big || LAND[i.id].blocks) crags(M, i, clear);
    const I0 = LAND[i.id],
      big = I0.big ? 1.3 : 1,
      G = I0.shape
        ? Object.assign({ palm: 0, leafy: 0, pine: 0, bush: 0, tuft: 0, flower: 0 }, ...["leaf", "tip", "dots", "bare"].map(q => ({ [q]: GROWS[i.id][q] })), GROWS_MORE[i.id]) // prettier-ignore
        : I0.big
          ? Object.assign({}, GROWS[i.id], ...[["palm", 1.9], ["leafy", 1.7], ["pine", 1.9], ["bush", 1.6], ["tuft", 2.4], ["flower", 2.4]].map(([q, n]) => ({ [q]: Math.round(GROWS[i.id][q] * n) }))) // prettier-ignore
          : GROWS[i.id],
      r = b3.rnd(i.id.length * 97 + 5),
      hex = b3.hex,
      hue = () => mix(hex(G.leaf[0]), hex(G.leaf[1]), r()),
      // so many of a kind, wherever the ground is level enough, no way goes and nothing else is in the way
      put = (n, w, level, low, fn) => {
        for (let k = 0, tries = 0; k < n && tries < n * 14; tries++) {
          const a = r() * TAU,
            d = Math.sqrt(r()) * i.r * (I0.shape ? 1.42 : 1.02),
            x = Math.sin(a) * d,
            z = Math.cos(a) * d,
            y = h(i.id, x, z);
          // (on an island that was there before, only on what is new of it)
          if (I0.core && I0.edge === undefined && !I0.shape && d < I0.core * 0.9 && y < 24) continue;
          // (an arm lies low, and has its trees all the same)
          if (
            y < (I0.shape ? Math.min(low, 2.55) : low) ||
            read(net(i.id), net(i.id).trod, x, z) > (w > 2 ? 0.02 : 0.4)
          )
            continue;
          // (in the large ones together, with open ground between: a wood, a clearing, a wood)
          if (
            (I0.big || I0.lush) &&
            w > 1.5 &&
            noise(x / 74 + 9, z / 74 + 4) < (i.id === "palm" ? -0.42 : w > 4 ? 0.12 : -0.05)
          )
            continue;
          const e = Math.max(3, w);
          if (Math.hypot(h(i.id, x + e, z) - h(i.id, x - e, z), h(i.id, x, z + e) - h(i.id, x, z - e)) / (2 * e) > level || !clear(x, z, w)) continue; // prettier-ignore
          const n0 = M.stands.length;
          const ok = fn(i.x + x, i.z + z, y, x, z);
          M.stands.length = n0;
          if (ok !== false) k++;
        }
      };
    put(G.palm, 5, 0.55, 2.6, (x, z, y) => (y > 9 && r() < 0.7 ? false : K.palm(M, x, z, (0.95 + r() * 0.55) * big, { y }) === false ? false : trunk(x, z, 0.95))); // prettier-ignore
    put(G.pine, I0.core ? 4 : 6, I0.core ? 0.75 : 0.5, I0.core ? 3.4 : 6, (x, z, y) => (K.pine(M, x, z, (0.85 + r() * 0.6) * big, G.bare ? hex(0xe0ecf6) : mix(hex(0x2c7450), hex(0x4c9a60), r()), { y, leaves: 9 }) === false ? false : trunk(x, z, 1))); // prettier-ignore
    put(G.leafy, 6, 0.5, 6, (x, z, y) => (K.leafy(M, x, z, (0.75 + r() * 0.5) * big, hue(), { y, leaves: 48 }) === false ? false : trunk(x, z, 1.2))); // prettier-ignore
    put(G.bush, 2.4, 0.9, 4.4, (x, z, y) => K.bush(M, x, z, 0.55 + r() * 0.55, hue(), { y, leaves: 16, dots: r() < 0.35 ? hex(G.dots[(r() * 2) | 0]) : null })); // prettier-ignore
    // (leaves as high as whoever walks among them, some of them red)
    if (I0.big || I0.lush)
      put(I0.big ? 150 : 46, 2, 0.8, 5, (x, z, y) => {
        const red = r() < 0.22,
          n = 7 + ((r() * 4) | 0),
          l = 7 + r() * 8,
          c0 = red ? mix(hex(0xa8283c), hex(0xd8503c), r()) : mul(hue(), 0.85),
          turn = r() * TAU;
        // (its leaves reach far further than its foot: nothing that stands there, and no way, lies under them)
        if (!clear(x - i.x, z - i.z, Math.max(3, l * 1.2))) return false;
        M.thing(x, z, l * 0.7);
        for (let k = 0; k < n; k++) {
          const a = turn + (k / n) * TAU + r() * 0.3,
            [s, c] = [Math.sin(a), Math.cos(a)],
            up = 0.75 + r() * 0.5,
            at = (t, w) => [
              x + s * l * 0.85 * t + c * w,
              y - 0.3 + l * up * (1.5 * t - 1.05 * t * t),
              z + c * l * 0.85 * t - s * w,
            ];
          // (from stem to tip: how far along, how wide. Folded along the middle, its edges up, and the rib in there paler)
          const W = [
              [0, 0.1],
              [0.4, 1.05],
              [0.72, 0.84],
              [1, 0.02],
            ],
            rib = mix(c0, red ? [1, 0.75, 0.55] : [0.85, 0.95, 0.5], 0.4);
          for (let q = 0; q + 1 < W.length; q++) {
            const [t0, w0] = W[q],
              [t1, w1] = W[q + 1],
              shade = 0.78 + 0.09 * q + 0.06 * (k % 2),
              side = (t, w, e) => {
                const p = at(t, e * w * l * 0.15);
                p[1] += w * l * 0.055;
                return p;
              };
            for (const e of [1, -1]) {
              const P = [at(t0, 0), side(t0, w0, e), side(t1, w1, e), at(t1, 0)];
              M.sides(e > 0 ? P : P.reverse(), mul(c0, shade * (e > 0 ? 1.08 : 0.92)), mul(c0, shade * 0.66), {
                kind: 0,
              });
            }
            const u = 0.02 * l * (1 - t0 * 0.75),
              v = 0.02 * l * (1 - t1 * 0.75),
              lift = p => ((p[1] += 0.1), p);
            M.quad(lift(at(t0, -u)), lift(at(t0, u)), lift(at(t1, v)), lift(at(t1, -v)), rib, 0);
          }
        }
      });
    put(G.flower, 1, 0.8, 5, (x, z, y) => K.flower(M, x, z, hex(G.dots[(r() * 2) | 0]), y));
    put(G.tuft, 1, 1, 4.6, (x, z, y) =>
      M.tuft(x, z, 1.5 + r() * 2.2, 4, mul(hex(G.leaf[0]), 0.9), { y, tip: hex(G.tip) }),
    );
    // creepers down the cliffs, from the edge as far as they have got
    const N = net(i.id);
    let hung = 0;
    for (let tries = 0; tries < 5200 && hung < (G.bare ? 0 : I0.core ? 46 : 130); tries++) {
      const x = (r() * 2 - 1) * i.r,
        z = (r() * 2 - 1) * i.r,
        y = h(i.id, x, z);
      if (y < 16) continue;
      const a = r() * TAU,
        d = [Math.sin(a), Math.cos(a)],
        low = h(i.id, x + d[0] * 5, z + d[1] * 5);
      // (not down into a tunnel, through its roof)
      if (LAND[i.id].ways.some(W => W.under && near(x, z, W.p)[0] < W.w + 14)) continue;
      if (y - low < 12 || y - h(i.id, x - d[0] * 4, z - d[1] * 4) > 3) continue;
      hung++;
      const len = 5 + r() * Math.min(18, y - low - 3),
        c = mul(hue(), 0.8);
      for (let q = 0; q < 3; q++) {
        const s = (q - 1) * (1 + r()),
          px = i.x + x + d[0] * 1.2 + d[1] * s,
          pz = i.z + z + d[1] * 1.2 - d[0] * s,
          l = len * (0.6 + r() * 0.5);
        for (let m = 0; m < 4; m++) {
          const y0 = y + 0.4 - (l * m) / 4,
            y1 = y + 0.4 - (l * (m + 1)) / 4,
            // (it lies on the rock: out as far as that comes)
            o = v => { let t = 0; while (t < 5 && h(i.id, x + d[0] * (1.2 + t), z + d[1] * (1.2 + t)) > v) t += 0.5; return t + 0.5; }, // prettier-ignore
            a0 = o(y0),
            a1 = o(y1),
            w = 0.8 * (1 - m * 0.16);
          M.quad([px + d[0] * a0 - d[1] * w, y0, pz + d[1] * a0 + d[0] * w], [px + d[0] * a0 + d[1] * w, y0, pz + d[1] * a0 - d[0] * w], [px + d[0] * a1 + d[1] * w * 0.8, y1, pz + d[1] * a1 - d[0] * w * 0.8], [px + d[0] * a1 - d[1] * w * 0.8, y1, pz + d[1] * a1 + d[0] * w * 0.8], mul(c, 1 - m * 0.08), 2, 0.1, [d[0], 0.3, d[1]]); // prettier-ignore
        }
      }
    }
    // (light that has grown along a passage)
    if (I0.glow)
      for (const W of I0.ways)
        if (W.under)
          for (const [x, z, y, way, k] of walk(W.p, 7))
            for (const e of [1, -1]) {
              if (r() < 0.25 || k < W.under[0] || k > W.under[1]) continue;
              const o = W.w * (0.8 + r() * 0.3) * e;
              K.crystal(M, i.x + x - way[1] * o, i.z + z + way[0] * o, 0.5 + r() * 0.8, I0.glow[(r() * I0.glow.length) | 0], { y: y - 0.3, kind: 1, n: 3 }); // prettier-ignore
            }
    // The falls. How the water looks and moves is the shader's (src/b3dgl.js, kind 9), which is told what each corner is: how far across, how far it has fallen, and which part of it: 1 the sheet, 2 loose strands before it, 3 the pool it churns up, 4 the brook that feeds it. The part and a hundredth of the width are one number
    FOOT.splice(0, FOOT.length, ...FOOT.filter(q => q.id !== i.id));
    for (const F of LAND[i.id].falls) {
      const f = (x, z) => h(i.id, x - i.x, z - i.z);
      const [a, b] = [F.at, F.to],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
        d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l],
        s = [-d[1], d[0]],
        tall = a[2] - b[2],
        DOWN = 24,
        ACROSS = 8,
        // (over the lip in a curve, as whatever is thrown falls: out evenly, down faster and faster)
        p = (t, u, out = 0) => {
          const along = l * 0.94 * t + out + (1 - u * u) * 1.1 * t,
            w = F.w * (1 - 0.1 * t + 0.16 * t * t);
          const X = i.x + a[0] + d[0] * along + s[0] * u * w,
            Z = i.z + a[1] + d[1] * along + s[1] * u * w;
          // (where the rock stands out it runs down over that)
          return [X, Math.max(a[2] + 0.3 - tall * t * t, Math.min(f(X, Z), a[2]) + 0.7), Z];
        },
        sheet = (part, u0, u1, n, out) => {
          for (let k = 0; k < DOWN; k++)
            for (let m = 0; m < n; m++) {
              const T = [(k + 1) / DOWN, (k + 1) / DOWN, k / DOWN, k / DOWN],
                U = [m, m + 1, m + 1, m].map(q => u0 + ((u1 - u0) * q) / n),
                up = 0.9 * (1 - T[0]) ** 3;
              M.quad(...T.map((t, q) => p(t, U[q], out * Math.min(1, t * 3))), T.map((t, q) => [U[q], tall * t * t, t]), 9, part + F.w / 100, b3.norm([d[0], 0.15 + up, d[1]])); // prettier-ignore
            }
        };
      sheet(1, -1, 1, ACROSS, 0);
      sheet(2, -0.92, 0.92, ACROSS, 1.7);
      // (the brook lies on the rock behind the lip, and comes from under it)
      for (let k = 0; k < 6; k++) {
        const at = (q, u) => {
            const x = a[0] - d[0] * q * 2.6 + s[0] * u * F.w * (1 - q * 0.075),
              z = a[1] - d[1] * q * 2.6 + s[1] * u * F.w * (1 - q * 0.075);
            return [i.x + x, Math.max(a[2] + 0.3, q ? Math.min(f(i.x + x, i.z + z), a[2] + 2.4) + 0.35 : 0), i.z + z];
          },
          c = (q, u) => [u, -q * 2.6, 0];
        for (const [u, v] of [[-1, 0], [0, 1]]) M.quad(at(k, u), at(k, v), at(k + 1, v), at(k + 1, u), [c(k, u), c(k, v), c(k + 1, v), c(k + 1, u)], 9, 4 + F.w / 100, [0, 1, 0]); // prettier-ignore
      }
      // where it comes down
      const foot = p(1, 0),
        R = F.w * 2.5,
        y = Math.max(b[2], -0.2) + 0.55;
      for (let k = 0; k < 24; k++) {
        const c = q => [Math.cos((q / 24) * TAU) * R, Math.sin((q / 24) * TAU) * R],
          [A, B] = [c(k), c(k + 1)],
          at = ([u, v]) => [
            foot[0] + u,
            Math.max(y, Math.min(f(foot[0] + u, foot[2] + v) + 0.35, y + 1.6)),
            foot[2] + v,
          ];
        // (in rings: it may come down on a beach, and lies on that then)
        for (let e = 0; e < 5; e++) {
          const on = (q, t) => [q[0] * t, q[1] * t],
            [a0, b0, a1, b1] = [on(A, e / 5), on(B, e / 5), on(A, (e + 1) / 5), on(B, (e + 1) / 5)];
          M.quad(
            at(a0),
            at(b0),
            at(b1),
            at(a1),
            [a0, b0, b1, a1].map(q => [...q, 0]),
            9,
            3 + F.w / 100,
            [0, 1, 0],
          );
        }
      }
      for (let k = 0; k < 5; k++) {
        const u = (k / 4) * 2 - 1,
          x = foot[0] + s[0] * u * F.w * 1.15 + (r() - 0.7) * 5 * d[0],
          z = foot[2] + s[1] * u * F.w * 1.15 + (r() - 0.7) * 5 * d[1];
        M.rock(x, z, 1.6 + r() * 1.5, 2.2 + r() * 1.6, mul(hex(I0.rock), 0.62), { y: y - 1.2, kit: false });
      }
      FOOT.push({ id: i.id, p: [foot[0], y, foot[2]], w: F.w, d, tall });
    }
  };

  // ---- drawing it. K: colours of the hour, M: the mesh, i: the island as land.js has it
  const draw = (M, i, { sand, paint, num }) => {
    const N = net(i.id),
      { I, far, n, y, trod, CELL } = N,
      hex = b3.hex,
      rock = hex(I.rock),
      green = hex(I.green || 0x7cb45c),
      path = mix(sand, hex(0xb09468), 0.6),
      X = k => i.x + (k - far) * CELL,
      Z = k => i.z + (k - far) * CELL,
      at = (a, b) => [X(a) + N.off[(b * n + a) * 2], y[b * n + a], Z(b) + N.off[(b * n + a) * 2 + 1]],
      slope = (a, b) => {
        const g = (p, q) => y[clamp(q, 0, n - 1) * n + clamp(p, 0, n - 1)];
        return b3.norm([g(a - 1, b) - g(a + 1, b), 2 * CELL, g(a, b - 1) - g(a, b + 1)]);
      },
      // layers in the rock, each its own shade, a little crooked
      layer = (x, h, z) => {
        if (I.big || I.worn) {
          // (one stone, worn: lighter toward its top, streaked from above, with moss where it is damp)
          const q =
            0.8 + 0.16 * noise(x / 46, z / 46 + h / 60) + 0.1 * noise((x + z) / 9, h / 40) + 0.16 * sm(10, 90, h);
          return mix(mul(rock, q), green, 0.3 * sm(0.25, 0.8, noise(x / 31 + 5, z / 31 + h / 25)) * sm(70, 20, h));
        }
        const s = h + 2.2 * noise(x / 19, z / 19),
          t = Math.floor(s / 5.2);
        return mul(rock, (I.ice || 1) * (0.72 + 0.34 * hash(t, 3) + 0.05 * noise(x / 5, z / 5 + h / 5)));
      },
      soft = (a, b) => tint((a - far) * CELL, (b - far) * CELL, y[b * n + a], trod[b * n + a]),
      tint = (x, z, h, v) => {
        const wet = h < 0.6;
        if (paint) {
          const q = paint(i.x + x, i.z + z, h);
          return mix(q, mul(mix(path, q, 0.45), Math.max(1, q[2] / 0.75)), I.ice ? 0 : v * 0.6);
        }
        let c = mix(wet ? mul(sand, 0.76) : sand, green, sm(3.4, 6.4, h + 1.6 * noise(x / 17, z / 17)));
        if (h > 6) c = mul(c, 0.94 + 0.12 * noise(x / 23 + 3, z / 23));
        c = mix(c, path, v * 0.72 * sm(3, 5, h));
        return h < -3 ? mul(c, 0.68) : c;
      };
    // One face of rock. A tall one is laid in courses, each a little in or out of the one below, or it would be one long splinter. Where an edge is cut follows from its two ends alone, so that the face beside it is cut in the same places
    let bank = 0;
    const cuts = (p, q) => {
        const n = Math.floor(Math.abs(p[1] - q[1]) / (I.big ? 19 : I.worn ? 13 : 5.4));
        if (n < 1) return [p, q];
        const [a, b] = p[1] < q[1] ? [p, q] : [q, p],
          L = [a];
        for (let k = 1; k <= n; k++) {
          const t = (k + 0.34 * (hash(a[0] * 3.1 + k, b[2] * 2.3) - 0.5)) / (n + 1),
            c = [0, 1, 2].map(m => a[m] + (b[m] - a[m]) * t),
            // (all that lie at about the same height and near one another go the same way: courses, not crumbs)
            s = Math.floor((c[1] + 2.2 * noise(c[0] / 19, c[2] / 19)) / 5.4),
            w = I.big
              ? 5 * noise(c[0] / 27, c[2] / 27 + k * 3)
              : 1.5 * (hash(s, 7) - 0.5) + 1.5 * noise(c[0] / 7, c[2] / 7 + s * 3),
            g = Math.hypot(c[0] - i.x, c[2] - i.z) || 1;
          L.push([c[0] + ((c[0] - i.x) / g) * w, c[1], c[2] + ((c[2] - i.z) / g) * w]);
        }
        L.push(b);
        return p[1] < q[1] ? L : L.reverse();
      },
      stone = (a, b, c, toward) => {
        let m = b3.cross(b3.sub(b, a), b3.sub(c, a));
        if (Math.hypot(...m) < 1e-4) return;
        m = b3.norm(m);
        const v = [0, 1, 2].map(k => (a[k] + b[k] + c[k]) / 3),
          low = Math.min(a[1], b[1], c[1]) < 0 ? 0.7 : 1;
        M.tri(
          a,
          b,
          c,
          // (a low bank is of what lies on top of it, damp, and not bare rock)
          bank > 0.01
            ? mix(
                mul(layer(...v), low),
                mul(tint(v[0] - i.x, v[2] - i.z, Math.max(1, v[1]), 0), low < 1 ? 0.62 : 0.8),
                bank,
              )
            : mul(layer(...v), low),
          0,
          0,
          b3.dot(m, toward) < 0 ? mul(m, -1) : m,
        );
      },
      wall = p => {
        bank = sm(6.4, 4.2, Math.max(p[0][1], p[1][1], p[2][1]));
        let m = b3.norm(b3.cross(b3.sub(p[1], p[0]), b3.sub(p[2], p[0])));
        if (m[1] < 0) m = mul(m, -1);
        // (from the corner between its two longest sides down to the third)
        const l = k => Math.abs(p[(k + 1) % 3][1] - p[(k + 2) % 3][1]),
          k = l(0) <= l(1) && l(0) <= l(2) ? 0 : l(1) <= l(2) ? 1 : 2,
          P = cuts(p[k], p[(k + 1) % 3]),
          Q = cuts(p[k], p[(k + 2) % 3]),
          F = cuts(p[(k + 1) % 3], p[(k + 2) % 3]);
        let a = 1,
          b = 1;
        stone(P[0], P[1], Q[1], m);
        while (a < P.length - 1 || b < Q.length - 1) {
          // (the side that hangs back goes on; the very last strip is cut toward the third side)
          const first = b >= Q.length - 1 || (a < P.length - 1 && (a + 1) / P.length <= (b + 1) / Q.length);
          if (first) (stone(P[a], P[a + 1], Q[b], m), a++);
          else (stone(P[a], Q[b + 1], Q[b], m), b++);
        }
        for (let f = 1; f + 1 < F.length; f++) stone(F[0], F[f], F[f + 1], m);
      };
    const steep = p => Math.abs(b3.norm(b3.cross(b3.sub(p[1], p[0]), b3.sub(p[2], p[0])))[1]);
    const tri = (T, rocky) => {
      const p = T.map(q => at(...q));
      if (Math.max(...p.map(q => q[1])) < -10.6) return;
      // (what is too steep to walk is bare rock, each face by itself; the rest is ground, and round)
      if (rocky) return wall(p);
      const g = T.map(q =>
        num ? num(X(q[0]), Z(q[1])) : y[q[1] * n + q[0]] > 5.2 && trod[q[1] * n + q[0]] < 0.5 ? 0 : 1,
      );
      M.tri(
        ...p,
        T.map(q => soft(...q)),
        6,
        num ? g[0] : Math.round((g[0] + g[1] + g[2]) / 3),
        T.map(q => slope(...q)),
      );
    };
    // (which squares are rock. One all by itself is none: it would lie on the ground like a slab that somebody has lost)
    const stands = new Float32Array(n * n);
    for (let b = 0; b < n - 1; b++)
      for (let a = 0; a < n - 1; a++)
        stands[b * n + a] = halves(N, a, b).reduce((v, t) => v + steep(t.map(q => at(...q))) / 2, 0);
    const alone = (a, b) => {
      let k = 0;
      for (let v = -1; v < 2; v++)
        for (let u = -1; u < 2; u++)
          if (
            (u || v) &&
            a + u >= 0 &&
            b + v >= 0 &&
            a + u < n - 1 &&
            b + v < n - 1 &&
            stands[(b + v) * n + a + u] < 0.7
          )
            k++;
      return k < 2 && stands[b * n + a] > 0.45;
    };
    for (let b = 0; b < n - 1; b++)
      for (let a = 0; a < n - 1; a++) {
        if (I.edge !== undefined && (b + 0.5 - far) * CELL > I.edge) continue;
        const two = halves(N, a, b),
          S = two.map(t => steep(t.map(q => at(...q)))),
          // (both halves are the same, rock or ground, unless one lies level and the other stands)
          single = alone(a, b),
          both = !single && (S[0] + S[1]) / 2 < 0.7,
          apart = !single && Math.abs(S[0] - S[1]) > 0.42;
        two.forEach((t, k) => {
          // (and no tongue of grass hangs down a wall)
          const L = t.map(([u, v]) => y[v * n + u]);
          tri(
            t,
            (apart ? S[k] < 0.7 : both) ||
              (!single && S[k] < 0.87 && Math.max(...L) - Math.min(...L) > (3.4 * CELL) / 4),
          );
        });
      }
    // (what lies level on top of a tunnel or a bridge is ground like the ground beside it, or one sees a slab laid on the grass)
    const turf = (q, o) => {
      const v = [0, 1, 2].map(k => (q[0][k] + q[1][k] + q[2][k] + q[3][k]) / 4),
        C = q.map(p => tint(p[0] - i.x, p[2] - i.z, p[1], 0)),
        g = num ? num(v[0], v[2]) : v[1] > 5.2 ? 0 : 1;
      M.tri(q[0], q[1], q[2], [C[0], C[1], C[2]], 6, g, o);
      M.tri(q[0], q[2], q[3], [C[0], C[2], C[3]], 6, g, o);
    };
    for (const W of I.ways) if (W.under) roof(M, i, N, W, layer, turf);
    for (const S of I.spans) span(M, i, S, layer, turf);
  };
  // so many places along a line, evenly: [x, z, height, the way it goes, how far along by its corners]
  const walk = (L, step) => {
    const out = [];
    for (let k = 1; k < L.length; k++) {
      const [a, b, y0] = L[k - 1],
        [c, d, y1] = L[k],
        l = Math.hypot(c - a, d - b),
        m = Math.max(1, Math.round(l / step));
      for (let j = k === 1 ? 0 : 1; j <= m; j++) {
        const t = j / m;
        out.push([a + (c - a) * t, b + (d - b) * t, y0 + (y1 - y0) * t, [(c - a) / l, (d - b) / l], k - 1 + t]);
      }
    }
    return out;
  };
  // the rock over a tunnel: outside as the hill was, inside a vault from wall to wall
  const roof = (M, i, N, W, layer, turf) => {
    // (and only where the hill is higher than the vault)
    const S = walk(W.p, 4).filter(q => q[4] >= W.under[0] && q[4] <= W.under[1] && read(N, N.raw, q[0], q[1]) > q[2] + W.high * 0.72), // prettier-ignore
      ACROSS = 10,
      half = W.w + (9 * N.CELL) / 4;
    // (a vault higher than the hill all the way: the way lies open, and there is nothing to put over it)
    if (S.length < 2) return;
    const R = S.map((q, k) => {
      const p = S[Math.max(0, k - 1)],
        r = S[Math.min(S.length - 1, k + 1)],
        d = Math.hypot(r[0] - p[0], r[1] - p[1]) || 1,
        s = [-(r[1] - p[1]) / d, (r[0] - p[0]) / d]; // (to its left)
      return Array.from({ length: ACROSS + 1 }, (_, m) => {
        const u = (m / ACROSS) * 2 - 1,
          x = q[0] + s[0] * u * half,
          z = q[1] + s[1] * u * half,
          // (where another passage opens into this one, or a room, the higher of the two vaults: or this one's side would hang before it like a curtain)
          up = Math.max(...N.I.ways.map(O => {
              if (!O.under) return -99;
              const [far, at, y] = near(x, z, O.p),
                wall = far / (O.w + N.CELL);
              if (wall >= 1 || at < O.under[0] - 0.02 || at > O.under[1] + 0.02) return O === W ? q[2] - 2 : -99;
              return y - 2 + (O.high + 2) * Math.sqrt(1 - wall ** 3);
            })) + 1.3 * noise(x / 6, z / 6), // prettier-ignore
          // (where the hill is lower than the vault the rock goes over it in a bow, as thick as a crust, and not as a slab; and down into the ground at its sides)
          foot = read(N, N.y, x, z),
          low = Math.abs(u) > 0.99 && up < q[2] + 2 ? Math.min(up, foot - 2) : up,
          top = Math.max(read(N, N.raw, x, z), up + 4 + 1.2 * noise(x / 9 + 3, z / 9));
        return { x: i.x + x, z: i.z + z, up: Math.min(low, top - 3), top };
      });
    });
    const face = (a, b, c, d, shade, out) => {
      const m = b3.norm(b3.cross(b3.sub(b, a), b3.sub(d, a))),
        v = [0, 1, 2].map(k => (a[k] + b[k] + c[k] + d[k]) / 4);
      const o = b3.dot(m, out) < 0 ? mul(m, -1) : m;
      if (o[1] > 0.87) return turf([a, b, c, d], o);
      M.quad(a, b, c, d, mul(layer(...v), shade), 0, 0, o);
    };
    const T = q => [q.x, q.top, q.z],
      U = q => [q.x, q.up, q.z];
    for (let k = 0; k + 1 < R.length; k++)
      for (let m = 0; m < ACROSS; m++) {
        const [a, b, c, d] = [R[k][m], R[k][m + 1], R[k + 1][m + 1], R[k + 1][m]];
        face(T(a), T(b), T(c), T(d), 1, [0, 1, 0]);
        face(U(a), U(d), U(c), U(b), 0.5, [0, -1, 0]);
      }
    // (and its two long sides, from the vault up as well: where the hill falls away beside it one saw in under it, black)
    for (let k = 0; k + 1 < R.length; k++)
      for (const m of [0, ACROSS]) {
        const [a, d, o] = [R[k][m], R[k + 1][m], R[k][m ? ACROSS - 1 : 1]];
        face(U(a), U(d), T(d), T(a), 0.9, [a.x - o.x, 0, a.z - o.z]);
      }
    // its two mouths: from the vault up to the top of the rock
    for (const k of [0, R.length - 1]) {
      const w = S[k][3],
        o = k ? [w[0], 0, w[1]] : [-w[0], 0, -w[1]];
      for (let m = 0; m < ACROSS; m++) face(U(R[k][m]), U(R[k][m + 1]), T(R[k][m + 1]), T(R[k][m]), 0.95, o);
    }
  };
  // a bridge that nobody built: from one place to another, thick in the middle, thicker at its ends, level enough on top to walk
  const span = (M, i, { from, to, w, thick, bow }, layer, turf) => {
    const n = Math.max(6, Math.round(Math.hypot(to[0] - from[0], to[1] - from[1]) / 5)),
      l = Math.hypot(to[0] - from[0], to[1] - from[1]),
      d = [(to[0] - from[0]) / l, (to[1] - from[1]) / l],
      s = [-d[1], d[0]],
      R = Array.from({ length: n + 1 }, (_, k) => {
        // (it reaches a little into the rock at either end)
        const t = -0.09 + (k / n) * 1.18,
          e = Math.abs(t * 2 - 1),
          y = from[2] + (to[2] - from[2]) * clamp(t) + bow * Math.sin(clamp(t) * Math.PI) - 0.15,
          x = from[0] + (to[0] - from[0]) * t,
          z = from[1] + (to[1] - from[1]) * t,
          hw = w * (0.82 + 0.4 * e * e) + 1.2 * noise(x / 9, z / 9),
          deep = thick * (0.55 + 1.3 * e ** 3);
        return [
          [-1, 0],
          [-0.55, 0.5],
          [0, 0.7],
          [0.55, 0.4],
          [1, 0],
          [0.8, -0.55],
          [0, -1],
          [-0.8, -0.6],
        ].map(([u, v], m) => [
          // prettier-ignore
          i.x + x + s[0] * u * hw + 0.6 * noise(k * 1.7, m),
          y + (v >= 0 ? v - 0.6 : v * deep),
          i.z + z + s[1] * u * hw,
        ]);
      });
    for (let k = 0; k < n; k++)
      for (let m = 0; m < 8; m++) {
        const e = (m + 1) % 8,
          q = [R[k][m], R[k][e], R[k + 1][e], R[k + 1][m]],
          c = [0, 1, 2].map(a => (q[0][a] + q[1][a] + q[2][a] + q[3][a]) / 4),
          mid = [0, 1, 2].map(a => (R[k][0][a] + R[k][4][a] + R[k + 1][6][a]) / 3);
        let o = b3.norm(b3.cross(b3.sub(q[1], q[0]), b3.sub(q[3], q[0])));
        if (b3.dot(o, b3.sub(c, mid)) < 0) o = mul(o, -1);
        if (m < 4) turf(q, o);
        else M.quad(...q, mul(layer(...c), 0.86), 0, 0, o);
      }
  };
  return {
    LAND,
    FOOT,
    // an island that was there before: its ground as it was, and how far out a place is
    lay,
    before: (id, f, o) => (flat.set(id, f), out.set(id, o)),
    h,
    drawn,
    over,
    shore,
    dress,
    draw,
    block,
    walk,
    near,
    BIG,
    // how far inside the shore a place is, on those of shores.js
    inside: (id, x, z) => read(net(id), net(id).deep, x, z),
    noise,
    // how far from the nearest way
    off: (id, x, z) => Math.min(1e9, ...LAND[id].ways.map(W => near(x, z, W.p)[0] - W.w)),
    // whether a place is on a way, and how steep the land is there (for what grows)
    trod: (id, x, z) => read(net(id), net(id).trod, x, z),
    steep: (id, x, z) => {
      const e = 3;
      return Math.hypot(h(id, x + e, z) - h(id, x - e, z), h(id, x, z + e) - h(id, x, z - e)) / (2 * e);
    },
  };
})();
