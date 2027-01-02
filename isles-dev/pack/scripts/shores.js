// How the land lies on the nine islands people live on, but for Hearth. Each is its own idea and has its own formulas, written in its pack (`ground` and `own` in builtin/ID/pack.json) and made into a table by lands.js; none is a round with something at the back (docs/ISLAND_STUDY.md, "No two alike"). All of it from the middle of the island, as [u: toward the water before its stage, v: across that].
// (What stands where on them, and the ways, is in each one's pack: builtin/ID/pack.json, PLAN in land2.js.)
//   s(u, v)       how far inside the shore, in units; below 0 out in the water
//   y(u, v, s, q) how high it is. q: {flat: as the island was before, noise}
//   ways    what is cut into the land: {p: [[u, v, height], ...], w, under, high}
//   planks  bridges: [[u, v], [u, v], half as wide]
//   grass(s, y, u, v)  0 to 1, how green it is there; berth: from where on the stage is looked for
// What each is built of besides (columns, bergs, crystals ...) is at the end: SHORES.dress. Author: wingnut.
"use strict";
const SHORES = (() => {
  const { sin, cos, hypot, max, min, abs, PI, floor } = Math,
    TAU = PI * 2,
    clamp = (v, a = 0, b = 1) => max(a, min(b, v)),
    sm = (a, b, v) => {
      const t = clamp((v - a) / (b - a));
      return t * t * (3 - 2 * t);
    },
    hash = (x, z) => {
      const s = sin(x * 127.1 + z * 311.7) * 43758.5453;
      return s - floor(s);
    },
    noise = (x, z) => {
      const i = floor(x),
        j = floor(z),
        u = x - i,
        v = z - j,
        a = u * u * (3 - 2 * u),
        b = v * v * (3 - 2 * v);
      return ((hash(i, j) * (1 - a) + hash(i + 1, j) * a) * (1 - b) + (hash(i, j + 1) * (1 - a) + hash(i + 1, j + 1) * a) * b) * 2 - 1; // prettier-ignore
    },
    rag = (u, v, k = 1) => k * (6 * noise(u / 42, v / 42) + 3 * noise(u / 16 + 4, v / 16)),
    // from the water over the sand to where grass begins; q < 0: down to the ground of the sea
    beach = q =>
      q > 0 ? 0.1 + 1.5 * sm(0, 20, q) + 1.9 * sm(16, 52, q) : max(-11, 0.13 * q - (q < -34 ? (-34 - q) * 0.2 : 0)),
    // rock that stands in the sea: nothing before it but water
    sheer = q => (q > 0 ? 0 : max(-11, 0.9 * q)),
    line = (u, v, L) => {
      let d = 1e9;
      for (let k = 1; k < L.length; k++) {
        const [p, q] = [L[k - 1], L[k]],
          a = q[0] - p[0],
          b = q[1] - p[1],
          t = clamp(((u - p[0]) * a + (v - p[1]) * b) / (a * a + b * b));
        d = min(d, hypot(u - p[0] - a * t, v - p[1] - b * t) - (p[2] || 0) - ((q[2] || 0) - (p[2] || 0)) * t);
      }
      return d;
    },
    round = (L, u, v) => max(...L.map(([a, b, r]) => r - hypot(u - a, v - b)));

  // the nine, {id: such a table}: they are written in their packs, as `ground` and `own`, and lands.js puts them here
  const ALL = {};

  // ---- from there to the island's own measure, x and z
  // (id: what it is called here; S: one of the tables above)
  const settle = (id, S) => {
    const dx = sin(S.dock),
      dz = cos(S.dock);
    S.id = id;
    S.at = ([u, v, ...r]) => [dx * u + dz * v, dz * u - dx * v, ...r];
    S.uv = (x, z) => [x * dx + z * dz, x * dz - z * dx];
    S.inside = (x, z) => S.s(...S.uv(x, z));
    if (S.islets) {
      const own = S.s;
      S.s = (u, v) => max(own.call(S, u, v), round(S.islets, u, v) + rag(u, v, 0.4));
      const high = S.y;
      S.y = (u, v, s, q) =>
        round(S.islets, u, v) > own.call(S, u, v)
          ? s > 0
            ? 0.6 + 1.6 * sm(0, 8, s)
            : sheer(s)
          : high.call(S, u, v, s, q);
    }
    return S;
  };
  const own = (id, S) => (ALL[id] = settle(id, S));

  // ---- the plan (land2.js), some of it as [u, v] and some as [x, z]: whatever is kept clear there has to be level
  const plan = PLAN => {
    for (const [id, S] of Object.entries(ALL))
      S.level = PLAN[id].clear.map(q => (PLAN[id].uv ? q : [...S.uv(q[0], q[1]), q[2]]));
  };

  // ---- lands that aren't the nine's: an island out of a pack names one (`lay`, made.js), and lies like that instead of in a round. It is written there as data (`ground`), and lands.js makes a table like those above of it, and besides:
  //   r, top   how far out it reaches, and how high it is; rock, blocks, look: the colour of its rock, how many worn blocks stand against its cliffs, and {leaf, tip, dots} of what grows there
  //   level    [[u, v, how far round], ...]: what has to be level; house: [u, v], where one stands if there is one
  //   clear    [[u, v, how far round], ...]: where nothing grows besides; built, the same: where nothing can be put down, because something stands there; streets: [[[u, v], ...], ...]: trodden ways, coloured like a path; climb: [[u, v], ...], if there is one: the way up to a house that stands on something, from its foot to the balcony and indoors (isles.js goes by it, and nothing is drawn); lamps: [[u, v], ...]
  //   wet      [[[u, v], ...], ...]: brooks and pools inland, along their middle: there the sea is looked for in small squares; still: 1 if no wave gets there
  //   lamp     {post, light: [colours in turn], tall}, if they aren't to look like ours
  //   dress(M, i, tools)  what is built there
  const LENT = {};
  const lend = (id, S) => {
    LENT[id] = settle(id, S);
    S.kept = [...S.level, ...(S.clear || []), ...(S.lamps || []).map(q => [...q, 3])];
  };
  // is there something at a place of such an island, or a way to it?
  const held = (S, x, z, w) => {
    const [u, v] = S.uv(x, z);
    return S.kept.some(q => hypot(u - q[0], v - q[1]) < q[2] + w) || S.streets.some(L => line(u, v, L) < 5 + w * 0.6);
  };
  // is there room to put something down: dry, level, and neither on a way nor in anything built?
  const free = (S, x, z, w) => {
    const [u, v] = S.uv(x, z),
      y = (u, v) => S.y(u, v, S.s(u, v), {}),
      h = y(u, v);
    return (
      S.s(u, v) > 12 &&
      h > 2 &&
      [[w, 0], [-w, 0], [0, w], [0, -w]].every(([a, b]) => abs(y(u + a, v + b) - h) < w * 0.35) &&
      ![...S.level, ...(S.built || []), ...(S.lamps || []).map(q => [...q, 2])].some(q => hypot(u - q[0], v - q[1]) < q[2] + w) &&
      !S.streets.some(L => line(u, v, L) < 5 + w)
    ); // prettier-ignore
  };

  // ---- what each is made of, besides rock and trees. {f: how high, block: a worn stone (oldland.js), K: colours and plants, r}
  const dress = (M, i, { f, block, K, r, lit, beam, trunk, rock, moss, off }) => {
    const { mul, mix, hex } = b3,
      S = i.lay || ALL[i.id],
      at = (u, v) => {
        const [x, z] = S.at([u, v]);
        return [i.x + x, i.z + z];
      },
      put = (u, v, a, b, h, yaw, lean, tone = 1, col = rock, sink = 4) => {
        const [x, z] = at(u, v);
        block(M, x, f(x, z) - sink, z, a, b, h + sink, yaw, lean, mul(col, (0.92 + r() * 0.2) * tone), moss, r);
      };
    for (const [u, v, a, b, h, yaw, lean] of S.great || []) put(u, v, a, b, h, yaw + S.dock, lean);
    if (S.dress) S.dress(M, i, { f, at, put, K, r, lit, beam, trunk, off, block, moss });
    // (the lamps along the ways of a lent one: those of ours are put up by land2.js)
    if (i.lay)
      (S.lamps || []).forEach(([u, v], k) => {
        const [x, z] = at(u, v),
          y = f(x, z),
          { post = 0x6a4a38, light = [0xffd890], tall = 15 } = S.lamp || {};
        if (!B3_MORE.POSTS.some(p => p[0] === x && p[1] === z)) B3_MORE.POSTS.push([x, z]);
        beam([x, y - 0.5, z], [x, y + tall, z], 0.5, 0.36, hex(post), 0, 6);
        M.ball(x, y + tall + 1, z, 1.35, 1.55, 1.35, hex(light[k % light.length]), { kind: 1.5, seg: 8, rows: 5 });
      });
    if (i.id === "ember") {
      // columns, six-sided, broken off at every height: one goes up them like stairs
      for (const [cu, cv, n, far] of [
        [96, 130, 74, 44],
        [-60, -146, 90, 50],
        [-176, 30, 64, 40],
        [150, -186, 46, 32],
      ]) {
        const w = 5.4;
        for (let k = 0; k < n * 3; k++) {
          const q = (k % 14) - 7,
            p = floor(k / 14) - 7,
            u = cu + (q + (p % 2) * 0.5) * w * 1.74,
            v = cv + p * w * 1.5,
            d = hypot(u - cu, v - cv) / far;
          if (d > 1) continue;
          const [x, z] = at(u, v),
            y = f(x, z);
          if (y < -7 || y > 26 || off(x - i.x, z - i.z) < 7) continue;
          const h = max(1.4, (1 - d) * 22 * (0.55 + 0.45 * hash(q, p)) + 2.6 * floor(3 * hash(p, q + 9))),
            n0 = M.stands.length,
            c = mul(hex(0x4c4450), 0.8 + 0.4 * hash(q + 3, p));
          M.lathe(x, z, [[w, y - 5], [w, y + h - 0.35], [w - 0.5, y + h], [0.05, y + h]], 6, t => mul(c, t > 0.6 ? 1.35 : 1), { flat: true, turn: S.dock }); // prettier-ignore
          M.stands.length = n0;
          M.stands.push([x, z, w * 0.9, y - 6, y + h]);
        }
      }
    }
    if (i.id === "frost") {
      // bergs: each on a shoal of its own, so that no boat goes through one
      const ice = hex(0xbfe2f6);
      for (const [u, v, w] of S.islets) {
        const n = 1 + (w > 14) + (w > 20);
        for (let k = 0; k < n; k++) {
          const a = r() * TAU;
          put(
            u + cos(a) * w * 0.35 * k,
            v + sin(a) * w * 0.35 * k,
            w * (0.62 - k * 0.14),
            w * (0.5 - k * 0.1),
            w * (1.5 + r() * 1.5) * (1 - k * 0.3),
            r() * TAU,
            0.08 + r() * 0.16,
            1.3,
            ice,
            9,
          );
        }
      }
      for (let k = 0; k < 34; k++) {
        const a = 1.1 + r() * 4.1,
          d = 196 + r() * 12;
        put(cos(a) * d, sin(a) * d, 9 + r() * 8, 7 + r() * 5, 30 + r() * 30, a + S.dock, -0.05, 1.2, ice, 14);
      }
    }
    if (i.id === "marsh") {
      // trees that stand in the water on their roots
      const bark = hex(0x5c4a38);
      for (let k = 0, n = 0; k < 900 && n < 44; k++) {
        const a = r() * TAU,
          d = 96 + r() * 128,
          [u, v] = [cos(a) * d, sin(a) * d],
          s = S.s(u, v);
        if (s > -3 || s < -40 || (abs(v) < 42 && u > 40) || S.planks.some(q => line(u, v, q.slice(0, 2)) < 11))
          continue;
        const [x, z] = at(u, v),
          t = 0.8 + r() * 0.6;
        if (M.things.some(q => q[3] > 0 && hypot(q[1] - x, q[2] - z) < 17)) continue;
        for (let q = 0; q < 6; q++) {
          const w = (q / 6) * TAU + r() * 0.4;
          beam(
            [x + cos(w) * 5.4 * t, -3, z + sin(w) * 5.4 * t],
            [x + cos(w) * 0.8, 5.6 * t, z + sin(w) * 0.8],
            0.42,
            0.62,
            mul(bark, 0.8 + r() * 0.3),
            0,
            5,
          );
        }
        K.leafy(M, x, z, t, mix(hex(0x5c7c34), hex(0x8ca444), r()), { y: 4.4 * t, leaves: 60, stilts: 1 });
        M.stands.push([x, z, 2.2]);
        n++;
      }
      // and what else grows where it is always wet
      for (const [u, v, h, w, c] of [
        [-128, 66, 58, 27, 0xc8583c],
        [-108, -108, 44, 22, 0xd89040],
        [-96, -92, 26, 13, 0xd89040],
        [92, 126, 50, 24, 0x9c5c9c],
        [-60, 146, 30, 15, 0xc8583c],
      ]) {
        const [x, z] = at(u, v),
          y = f(x, z) - 1,
          cap = hex(c);
        M.lathe(x, z, [[4.6, y], [3.2, y + h * 0.3], [2.6, y + h * 0.7], [3.4, y + h * 0.84]], 9, t => mul(hex(0xe8dcc0), 0.7 + 0.35 * t)); // prettier-ignore
        M.lathe(x, z, [[2, y + h * 0.8], [w * 0.7, y + h * 0.75], [w, y + h * 0.77], [w * 0.94, y + h * 0.86], [w * 0.66, y + h * 0.97], [w * 0.3, y + h * 1.03], [0.1, y + h * 1.05]], 14, t => (t < 0.3 ? hex(0xf0e4c8) : mul(cap, 0.8 + 0.35 * t))); // prettier-ignore
        for (let k = 0; k < 11; k++) {
          const a = k * 2.4,
            q = 0.2 + 0.62 * ((k * 0.37) % 1);
          M.ball(x + cos(a) * w * q, y + h * (1.03 - 0.2 * q * q), z + sin(a) * w * q, 1.9, 0.8, 1.9, hex(0xfff4dc), {
            seg: 7,
            rows: 4,
          });
        }
        M.stands.push([x, z, 4.4]);
      }
    }
    if (i.id === "high") {
      // walls along the edges of the fields: stones laid on one another by hand
      const c = hex(0xb8a88c),
        laid = new Set();
      for (let k = 0; k < S.steps.length; k++) {
        const a = S.steps[k][0];
        for (let v = -160; v < 160; v += 5.2) {
          let u = a + 60;
          const y1 = q => { const [x, z] = at(q, v); return f(x, z); }; // prettier-ignore
          while (u > a - 70 && y1(u - 4) - y1(u) < 4) u -= 2;
          if (u <= a - 70) continue;
          const [x, z] = at(u - 2, v),
            [x0, z0] = at(u + 2, v);
          if (off(x - i.x, z - i.z) < 5 || S.s(u, v) < 12) continue;
          // (two fields find the same edge between them, and its wall was there twice, stone in stone. The dice are thrown all the same: what comes after goes by them)
          if (laid.has(u + "," + v)) {
            for (let n = 0; n < 24; n++) r();
            continue;
          }
          laid.add(u + "," + v);
          const low = f(x0, z0),
            top = y1(u - 8);
          for (let j = 0; j < 4; j++) M.box(x0 + (r() - 0.5), low + ((top - low) * j) / 4 - 0.5, z0 + (r() - 0.5), 3.4 + r(), (top - low) / 4 + 0.5, 5 + r() * 0.6, mul(c, 0.72 + r() * 0.36), 0, 0, S.dock + 0.06 * (r() - 0.5) + 0); // prettier-ignore
        }
      }
      // rows of what is grown there
      for (const [u0, u1, v0, v1] of [
        [-146, -112, 40, 130],
        [-176, -152, -120, -30],
        [-84, -52, -150, -70],
        [6, 36, -150, -80],
        [-30, 30, 96, 104],
      ])
        for (let u = u0; u < u1; u += 6.4)
          for (let v = v0; v < v1; v += 3.6) {
            const [x, z] = at(u, v);
            if (off(x - i.x, z - i.z) < 4 || S.s(u, v) < 24) continue;
            M.tuft(x, z, 1.7 + r(), 5, hex(0x4c9440), { y: f(x, z), tip: hex(0xd8d860) });
          }
    }
    if (i.id === "lantern") {
      // light that has grown: the great ones along its back, small ones where they broke
      const C = [
        [0.42, 1.1, 1.25],
        [0.95, 0.55, 1.3],
        [0.45, 0.7, 1.35],
      ];
      for (const [u, v, h, n] of [
        [-184, 6, 74, 5],
        [-168, -70, 52, 4],
        [-160, 84, 0, 0],
        [-128, -152, 44, 4],
        [-96, 172, 48, 4],
        [-20, -190, 36, 3],
        [10, 188, 32, 3],
        [70, -176, 22, 3],
        [88, 170, 20, 3],
      ])
        for (let k = 0; k < n; k++) {
          const a = k * 2.4 + 0.5,
            d = k ? 7 + k * 2.6 : 0,
            [x, z] = at(u + cos(a) * d, v + sin(a) * d),
            y = f(x, z) - 2,
            q = h * (k ? 0.3 + 0.4 * r() : 1),
            w = 2 + q * 0.075,
            c = C[k % 3],
            lean = [cos(a) * (k ? 0.26 : 0.05), sin(a) * (k ? 0.26 : 0.05)];
          M.lathe(x, z, [[w * 0.8, y], [w, y + q * 0.34], [w * 0.86, y + q * 0.72], [0.05, y + q]], 6, t => c.map(m => m * (0.5 + 0.55 * t) * (lit ? 1.15 : 0.8)), { flat: true, kind: lit ? 1 : 5, lean: lean.map(m => -m), turn: a }); // prettier-ignore
          M.stands.push([x, z, w]);
        }
    }
  };
  return { ALL, LENT, own, lend, held, free, plan, dress, line, noise, rag, hash, sm, beach, sheer };
})();
