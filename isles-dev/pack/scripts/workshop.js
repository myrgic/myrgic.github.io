// The workshop below: under the big nut on Loose End, at the foot of the thread. A place of its own (away.js), looked at from where its fourth wall would be, as the captain's cabin is (cabin.js). The way in is where the nut gave (LOOSE.gap in loose.js), once it has been given a turn; before that there is only a knocking.
// The story and its words are wingnut's ("The workshop below", 2026-12-30), and are left as they were written wherever they can be: shorter, and with "they" for Wingnut, as everywhere in the game. Three stools, three places at the bench, and the third is kept clear. Nothing here explains it, no button is offered there, and it is to stay that way.
// Kept in S.workshop: {come: how often, said, seen: {prints, arm, rope, drawer, hand}}. isles.js calls page, land.js nothing: the room is made as one goes in. Built on Chaz's side.
// The other half of the room is Cog's gift (Chaz, 2026-12-31: "a gift from Cog, and it can be a shared space where they all work together on projects and hang their tools up next to each other"): a wall with a hook for every resident, side by side, and a trestle with something on it that several of them work at. The first half was there before it and stays wingnut's: nobody works at the old bench. Nothing down here says who it is that knocks, and what is added is kept light (Chaz, the same day: "Leave the deep lore, keep it light").
// What somebody hangs there and says down here is `bench` in their own who.js. A new resident with a tool gets a hook by that alone. Whoever isn't at home (whoever I walk as, who is in the boat, whom an agent thinks for, whom a friend walks as) isn't down here either. Their tool is on its hook, or in their hand.
"use strict";
const WORKSHOP = (() => {
  const TAU = Math.PI * 2,
    { mix, mul, norm } = b3,
    HX = b3.hex,
    NAME = "The workshop below",
    R = 42, // the wall, all round but for the side one looks in from
    LONG = 58, // and how far apart its two round ends are
    ROOM = 36, // how far from the middle one gets
    OPEN = 40, // (so far toward the lens the floor goes, and into the dark)
    PITCH = 6.6,
    BENCH = -30,
    STOOL = -21.5,
    PLACES = [-13, 0, 13], // at the bench. The third is nobody's to sit at
    LADDER = [-34, 6],
    ROPE = [-29, -13],
    CHEST = [28.5, -30.5],
    HOOK = [-6.6, 8.4, BENCH + 1.4], // where the lamp stands
    // the way they went, from the ladder to the middle of the bench
    WALK = [[-27, 6], [-12, 12], [-1, 6], [0, -15]], // prettier-ignore
    // the gift: the wall of tools, what is on the trestle, where they stand at it, and the tag
    WALL = [57, -35.2],
    ROW = 6,
    BOAT = [57, -13],
    AT = [
      [41.5, -9.5],
      [72.5, -9.5],
      [51, -22.5, 3], // (on a crate, or one would only see an ear)
      [64, -22.5],
    ],
    TAG = [36.4, -34],
    HOOKS = Object.entries(RESIDENTS.each("bench")).map(([id, q]) => ({ id, ...q })),
    hook = i => [WALL[0] + ((i % ROW) - (ROW - 1) / 2) * 6.1, 24.2 - Math.floor(i / ROW) * 8.4, WALL[1] + 0.9],
    THINGS = ["prints", "arm", "rope", "drawer"];
  let H = null,
    A = null,
    T = 0,
    rest = null, // where one sits: {x, z}
    held = false, // whether I have the lamp
    lampAt = HOOK,
    lamp = null,
    team = null, // who is at work down here: {name: as in AWAY's FOLK}
    tools = null;
  // the point between the two ends that somebody is nearest to
  const mid = x => Math.max(0, Math.min(LONG, x));
  B3_ARENAS.TOD.workshop = {
    sun: norm([-0.35, 0.85, 0.5]),
    sunC: [0.2, 0.17, 0.15],
    sky: [0.3, 0.3, 0.36],
    gnd: [0.24, 0.19, 0.16],
    top: HX(0x0a0a10),
    mid: HX(0x0c0c12),
    low: HX(0x101016),
    fogC: HX(0x0c0c12),
    cloud: HX(0x101016),
    cloud2: HX(0x101016),
    fog: [500, 1200, 0, 0],
    wat: [0.1, 0.3, 0.5],
    wat2: [0.2, 0.5, 0.7],
    day: 0.4,
    wind: 0,
  };
  const along = t => {
      const [a, b, c, d] = WALK,
        s = 1 - t,
        q = k => s * s * s * a[k] + 3 * s * s * t * b[k] + 3 * s * t * t * c[k] + t * t * t * d[k];
      return [q(0), q(1)];
    },
    STEPS = 13;
  B3_ARENAS.A.workshop = (M, t) => {
    const r = b3.rnd(27),
      BRASS = HX(0xb8863c),
      STEEL = HX(0x98a4b4),
      WOOD = HX(0x9a6844),
      PALE = HX(0xc08850),
      DARK = HX(0x3c3038),
      HEMP = HX(0xd8b878),
      PAPER = HX(0xf6ecd0),
      INK = HX(0x5a4a58),
      ORANGE = HX(0xe07838),
      box = (x, y, z, w, h, d, c, kind = 0, yaw = 0) => M.box(x, y, z, w, h, d, c, kind, 0, yaw),
      // something flat on the floor, longer the way it points
      spot = (x, z, w, l, yaw, y, c) => {
        const s = Math.sin(yaw),
          k = Math.cos(yaw),
          at = a => [x + Math.cos(a) * w * k + Math.sin(a) * l * s, y, z - Math.cos(a) * w * s + Math.sin(a) * l * k];
        for (let i = 0; i < 12; i++) M.tri([x, y, z], at(((i + 1) / 12) * TAU), at((i / 12) * TAU), c, 0, 0, [0, 1, 0]);
      },
      label = (x, y, z, w = 2.6, yaw = 0) => {
        const s = Math.sin(yaw),
          k = Math.cos(yaw),
          put = (u, v, wide, high, d, c) => M.box(x + u * k + d * s, y + v, z - u * s + d * k, wide, high, 0.1, c, 0, 0, yaw); // prettier-ignore
        put(0, 0, w, 1.7, 0, PAPER);
        put(-w * 0.05, 1, w * 0.68, 0.22, 0.08, INK);
        put(-w * 0.14, 0.45, w * 0.48, 0.22, 0.08, INK);
      };
    // the floor, under a good deal of dust
    const DUST = HX(0xa8988c),
      ring = [], // round the whole floor: [the middle it is seen from, cos, sin]
      arc = (from, to, n, c) => {
        for (let i = 0; i <= n; i++) ring.push([c, Math.cos(from + ((to - from) * i) / n), Math.sin(from + ((to - from) * i) / n)]); // prettier-ignore
      },
      line = (from, to, z) => {
        for (let i = 1; i < 9; i++) ring.push([from + ((to - from) * i) / 9, 0, z]);
      };
    arc(0, Math.PI / 2, 10, LONG);
    line(LONG, 0, 1);
    arc(Math.PI / 2, Math.PI * 1.5, 20, 0);
    line(0, LONG, -1);
    arc(Math.PI * 1.5, TAU, 10, LONG);
    for (let j = 0; j < 9; j++)
      for (let i = 0; i < ring.length - 1; i++) {
        const P = (n, q) => {
            const [c, x, z] = ring[n];
            return [c + (x * (R + 1) * q) / 9, 0, Math.min((z * (R + 1) * q) / 9, OPEN)];
          },
          front = (((ring[i][2] + ring[i + 1][2]) / 2) * (R + 1) * (j + 0.5)) / 9,
          c = mix(mul(DUST, 0.88 + r() * 0.12), HX(0x141216), b3.smooth(16, 36, front));
        if (j || ring[i][0] !== ring[i + 1][0])
          M.quad(P(i + 1, j), P(i + 1, j + 1), P(i, j + 1), P(i, j), c, 0, 0, [0, 1, 0]); // prettier-ignore
        else
          M.tri(
            P(0, 0).map((v, k) => (k ? v : ring[i][0])),
            P(i + 1, 1),
            P(i, 1),
            c,
            0,
            0,
            [0, 1, 0],
          );
      }
    // the wall is the thread itself, going round and up into the dark
    const SEG = 24,
      wall = [], // [the middle it is seen from, cos, sin, how far along]
      TURN = Math.PI / 2 + 0.62;
    for (let i = 0; i <= SEG; i++) wall.push([LONG, Math.cos(-0.62 + (TURN * i) / SEG), Math.sin(-0.62 + (TURN * i) / SEG), (TURN * R * i) / SEG]); // prettier-ignore
    for (let i = 1; i < 18; i++) wall.push([LONG * (1 - i / 18), 0, 1, TURN * R + (LONG * i) / 18]);
    for (let i = 0; i <= SEG; i++) wall.push([0, Math.cos(Math.PI / 2 + (TURN * i) / SEG), Math.sin(Math.PI / 2 + (TURN * i) / SEG), TURN * R + LONG + (TURN * R * i) / SEG]); // prettier-ignore
    const rim = ([c, x, z], y, q) => [c + x * q, y, -z * q],
      rise = w => (w[3] / (TAU * R)) * PITCH;
    for (let k = -1; k < 8; k++)
      for (let i = 0; i < wall.length - 1; i++) {
        const a = wall[i],
          b = wall[i + 1],
          y = k * PITCH,
          dim = 0.92 - Math.max(0, k) * 0.085;
        for (const [h0, q0, h1, q1, c] of [
          [0, R, 0.42, R - 2.7, 0.62],
          [0.42, R - 2.7, 0.58, R - 2.7, 1.12],
          [0.58, R - 2.7, 1, R, 0.88],
        ])
          M.quad(rim(b, y + rise(b) + h0 * PITCH, q0), rim(a, y + rise(a) + h0 * PITCH, q0), rim(a, y + rise(a) + h1 * PITCH, q1), rim(b, y + rise(b) + h1 * PITCH, q1), mul(BRASS, c * dim * (0.94 + r() * 0.08)), 5); // prettier-ignore
      }
    // (nobody walks into it)
    for (const w of wall) M.stands.push([rim(w, 0, R)[0], rim(w, 0, R)[2], 3.4]);
    // the way up again
    {
      const [x, z] = LADDER;
      for (const q of [-2.6, 2.6]) box(x - 1.5, 0, z + q, 0.9, 46, 0.9, WOOD);
      for (let k = 0; k < 13; k++) box(x - 1.5, 2.4 + k * 3.4, z, 0.7, 0.7, 5.6, PALE);
      M.stands.push([x - 1.5, z, 3]);
    }
    // the bench, in three lengths, and a board over it with a label for everything
    for (const x of PLACES) {
      box(x, 7.4, BENCH, 12.9, 1, 9, mul(PALE, 0.94 + r() * 0.08));
      for (const q of [-5, 5]) box(x + q, 0, BENCH - 1, 1.6, 7.4, 6, WOOD);
      M.stands.push([x - 3.5, BENCH, 5], [x + 3.5, BENCH, 5]);
    }
    box(-6.4, 10.4, BENCH - 5.4, 25, 14, 0.8, WOOD);
    for (let k = 0; k < 13; k++) label(-16 + (k % 5) * 4.7 + (r() - 0.5), 12 + Math.floor(k / 5) * 4 + (r() - 0.5) * 0.8, BENCH - 4.9); // prettier-ignore
    // the three stools. Nothing is put down on the third, nor in front of it
    for (const x of PLACES) {
      for (let k = 0; k < 3; k++) {
        const a = (k / 3) * TAU + 0.4;
        box(x + Math.sin(a) * 1.6, 0, STOOL + Math.cos(a) * 1.6, 0.7, 4.3, 0.7, WOOD, 0, a);
      }
      M.lathe(x, STOOL, [[2.6, 4.2], [2.7, 4.8], [2.4, 5.1], [0.1, 5.12]], 14, PALE); // prettier-ignore
    }
    // the first place: a vice, a spanner, a jar of odds and ends
    {
      const x = PLACES[0],
        y = 8.4;
      box(x - 3.8, y, BENCH - 1, 2.6, 1.8, 2, STEEL, 5);
      box(x - 3.8, y + 1.8, BENCH - 1, 3.6, 0.8, 1.4, mul(STEEL, 0.8), 5);
      box(x + 0.6, y, BENCH + 2.4, 5, 0.4, 0.7, STEEL, 5, 0.25);
      M.lathe(x + 2.8, BENCH - 1.6, [[1.2, y], [1.3, y + 2.4], [1.1, y + 2.6], [1.1, y + 2]], 10, HX(0x5c9c94), { kind: 5 }); // prettier-ignore
    }
    // the second: an arm for somebody who hasn't woken up, with a line in pencil along it, and the pencil
    {
      const x = PLACES[1] + 0.6,
        y = 8.4,
        z = BENCH + 1.4;
      box(x, y, z, 11, 0.25, 4.4, HX(0x3c7c84), 8);
      M.ball(x - 4.6, y + 1.7, z, 1.5, 1.4, 1.4, STEEL, { kind: 5 });
      M.ball(x - 2.5, y + 1.5, z, 2, 1.05, 1.05, PAPER, { seg: 12 });
      M.ball(x - 0.5, y + 1.4, z, 0.9, 0.95, 0.95, DARK, { kind: 5 });
      box(x + 1.6, y + 0.6, z, 4, 1.7, 1.8, PAPER);
      for (let k = 0; k < 3; k++) box(x + 1.5 - k * 0.15, y + 2.31, z - 0.5 + k * 0.5, 3 - k * 0.5, 0.06, 0.16, INK);
      box(x + 3.7, y + 0.45, z, 0.7, 2.1, 2.2, HX(0xf0c048), 5);
      M.ball(x + 4.9, y + 1.45, z, 1.3, 1.15, 1.3, ORANGE);
      for (let k = -1; k < 2; k++) M.ball(x + 6, y + 1.2, z + k * 0.8, 0.85, 0.5, 0.42, ORANGE, { seg: 7, rows: 5 });
      box(x + 1.4, y + 0.25, z + 2.5, 3.6, 0.36, 0.36, HX(0xf0b030), 0, 0.12);
    }
    // the rope: five coils of it, cut
    {
      const yaw = 0.95,
        s = Math.sin(yaw),
        k = Math.cos(yaw),
        at = (u, d) => [ROPE[0] - 3 * s + u * k + d * s, ROPE[1] - 3 * k - u * s + d * k];
      for (const u of [-8.6, 8.6]) box(...[at(u, 0)[0], 0, at(u, 0)[1]], 1, 19, 1, WOOD, 0, yaw);
      box(at(0, 0)[0], 17, at(0, 0)[1], 19, 1.4, 1.1, WOOD, 0, yaw);
      for (let c = 0; c < 5; c++) {
        const u = -7 + c * 3.5,
          deep = 3 + ((c * 7) % 4) * 0.75;
        box(at(u, 1)[0], 16.6, at(u, 1)[1], 0.6, 0.6, 2, STEEL, 5, yaw);
        for (let n = 0; n < 2; n++)
          for (let i = 0; i < 22; i++) {
            const a = (i / 22) * TAU,
              [x, z] = at(u + Math.cos(a) * 1.35, 1 + n * 0.75);
            M.ball(x, 16.6 - deep + Math.sin(a) * deep, z, 0.46, 0.62, 0.46, mul(HEMP, i % 2 ? 0.86 : 1.04), { seg: 5, rows: 4 }); // prettier-ignore
          }
        label(at(u, 2.1)[0], 10.4 - deep * 0.6, at(u, 2.1)[1], 2.2, yaw);
      }
      M.stands.push([...at(-5, 0), 3.6], [...at(0, 0), 3.6], [...at(5, 0), 3.6]);
    }
    // four drawers. The fourth stands open
    {
      const yaw = 0,
        s = Math.sin(yaw),
        k = Math.cos(yaw),
        at = (u, d) => [CHEST[0] + u * k + d * s, CHEST[1] - u * s + d * k],
        put = (u, d, y, w, h, l, c, kind = 0) => box(at(u, d)[0], y, at(u, d)[1], w, h, l, c, kind, yaw);
      put(0, -3.6, 0, 13, 18, 7, WOOD);
      put(0, -3.4, 18, 14, 0.8, 8, PALE);
      for (let n = 0; n < 3; n++) {
        put(0, 0.2, 5.4 + n * 4.2, 11.4, 3.7, 0.6, mul(PALE, 1.02));
        M.ball(at(3.4, 0.9)[0], 7.2 + n * 4.2, at(3.4, 0.9)[1], 0.55, 0.55, 0.55, HX(0xf0c048), { kind: 5, seg: 7, rows: 5 }); // prettier-ignore
        label(at(-2.4, 0.6)[0], 6.4 + n * 4.2, at(-2.4, 0.6)[1], 4, yaw);
      }
      put(0, 3, 0.8, 11, 0.4, 6.4, WOOD);
      for (const q of [-5.4, 5.4]) put(q, 3, 0.8, 0.5, 3.5, 6.4, WOOD);
      put(0, 6.2, 0.8, 11.4, 3.7, 0.6, mul(PALE, 1.02));
      label(at(-2.4, 6.6)[0], 1.8, at(-2.4, 6.6)[1], 4, yaw);
      M.ball(at(3.4, 6.9)[0], 2.6, at(3.4, 6.9)[1], 0.55, 0.55, 0.55, HX(0xf0c048), { kind: 5, seg: 7, rows: 5 });
      // (full to the top, and every one polished)
      for (let i = 0; i < 10; i++)
        for (let j = 0; j < 5; j++) {
          const [x, z] = at(-4.6 + i * 1.02 + (r() - 0.5) * 0.3, 0.9 + j * 1.05 + (r() - 0.5) * 0.3),
            y = 3 + r() * 0.9;
          M.lathe(x, z, [[0.5, y - 1], [0.52, y + 0.55], [0.3, y + 0.55], [0.28, y + 0.1]], 6, mul(HX(0xd4e0ec), 0.95 + r() * 0.25), { kind: 5, turn: r() }); // prettier-ignore
        }
      M.stands.push([...at(-3, -2), 5], [...at(3, -2), 5], [...at(-2.5, 4), 3.6], [...at(2.5, 4), 3.6]);
    }
    // the footprints: a left one and a right one all the way in, and the right one the wrong way round
    for (let n = 0; n <= STEPS; n++) {
      const [x, z] = along(n / STEPS),
        [x1, z1] = along(Math.min(1, n / STEPS + 0.01)),
        [x0, z0] = along(Math.max(0, n / STEPS - 0.01)),
        yaw = Math.atan2(x1 - x0, z1 - z0),
        q = n % 2 ? -1 : 1,
        a = x + Math.cos(yaw) * q * 1.5,
        b = z - Math.sin(yaw) * q * 1.5,
        way = n % 2 ? yaw + Math.PI : yaw,
        c = HX(0x5c4c48);
      spot(a + Math.sin(way) * 0.75, b + Math.cos(way) * 0.75, 0.95, 1.3, way, 0.05, c);
      spot(a - Math.sin(way) * 1.35, b - Math.cos(way) * 1.35, 0.72, 0.72, way, 0.05, c);
    }
    // ---- Cog's gift. The wall: a board, a hook for each of them in two rows, a name under each in Cog's own hand, and a ribbon round one end of it
    {
      const [x, z] = WALL,
        ROSE = HX(0xb13c77);
      for (const q of [-17.4, 17.4]) box(x + q, 0, z - 0.4, 1.4, 31, 1.2, WOOD);
      for (let k = 0; k < 6; k++) box(x, 12.4 + k * 3, z, 38, 2.9, 0.7, mul(HX(0xd0a878), 0.93 + r() * 0.1));
      HOOKS.forEach((q, i) => {
        const [a, b, c] = hook(i);
        box(a, b + 2.5, c - 0.3, 0.4, 0.4, 0.9, STEEL, 5);
        box(a, b - 4.4, c - 0.45, 4.6, 1.3, 0.1, PAPER);
        box(a - 0.2, b - 3.9, c - 0.37, 2.2 + (q.id.length % 4) * 0.4, 0.26, 0.06, ROSE);
      });
      box(x - 18.2, 12.3, z + 0.12, 1.1, 18.2, 0.8, ROSE);
      for (const q of [-1, 1]) M.ball(x - 18.2 + q * 1.5, 27.4, z + 0.8, 1.5, 0.9, 0.5, ROSE, { seg: 8, rows: 6 });
      M.ball(x - 18.2, 27.4, z + 1, 0.6, 0.6, 0.6, mul(ROSE, 1.2), { seg: 7, rows: 5 });
      // the tag hangs from it, where one can read it
      box(TAG[0], 9, TAG[1] + 0.4, 0.14, 4, 0.14, ROSE);
      label(TAG[0], 7.2, TAG[1] + 0.6, 3.4);
      M.stands.push([x - 17.4, z, 2.4], [x + 17.4, z, 2.4]);
      for (let q = -14; q <= 14; q += 4) M.stands.push([x + q, z - 1, 2.6]);
    }
    // what they are at just now: a rowing boat on two trestles, and the near side of it still open
    {
      const [x, z] = BOAT,
        LEN = 13,
        PLANKS = 5,
        P = (u, v, q, k = 1) => {
          const keel = 3.8 + 1.6 * u ** 4,
            top = 9.2 + 1.7 * u * u;
          return [x + LEN * u, keel + (top - keel) * v ** 1.25, z + q * k * 4.7 * Math.sqrt(1 - Math.abs(u) ** 2.6) * Math.sin((v * Math.PI) / 2)]; // prettier-ignore
        },
        side = (a, b, c, d, col) => M.sides([a, b, c, d], col, mul(col, 0.8));
      for (const q of [-1, 1])
        for (let k = 0; k < PLANKS; k++) {
          const col = mul(k === PLANKS - 1 ? HX(0x3c7c94) : PALE, 0.9 + r() * 0.14);
          for (let i = 0; i < 16; i++) {
            const u = -1 + i / 8,
              w = u + 1 / 8;
            // (the open part, with an edge as somebody has left it)
            if (q > 0 && k > 1 && u > -0.7 + k * 0.17 && u < 0.98) continue;
            side(P(u, k / PLANKS, q), P(w, k / PLANKS, q), P(w, (k + 0.94) / PLANKS, q), P(u, (k + 0.94) / PLANKS, q), col); // prettier-ignore
          }
        }
      for (let i = 0; i < 9; i++)
        for (const q of [-1, 1])
          for (let k = 0; k < 5; k++) {
            const u = -0.8 + i * 0.2;
            side(P(u - 0.025, k / 5, q, 0.94), P(u + 0.025, k / 5, q, 0.94), P(u + 0.025, (k + 1) / 5, q, 0.94), P(u - 0.025, (k + 1) / 5, q, 0.94), WOOD); // prettier-ignore
          }
      box(x, 3.2, z, LEN * 1.5, 0.9, 0.9, WOOD);
      for (const q of [-5, 5]) box(x + q, 7.4, z, 2.4, 0.5, 7.4, mul(PALE, 1.06));
      for (const q of [-7.6, 7.6]) {
        box(x + q, 2.4, z, 1.2, 0.9, 9, WOOD);
        for (const p of [-3.6, 3.6]) for (const o of [-0.9, 0.9]) box(x + q + o, 0, z + p, 0.7, 2.5, 0.7, WOOD);
      }
      for (let q = -10; q <= 10; q += 4) M.stands.push([x + q, z, 4.6]);
      // planks for the rest of it, shavings, and a pot of tea for whoever wants some
      for (let k = 0; k < 7; k++) box(89 - (k % 3) * 0.5, (k >> 1) * 0.9, -12 + (k % 2) * 3 + (k >> 1) * 0.3, 2.6, 0.8, 17, mul(PALE, 0.88 + r() * 0.2), 0, 0.12); // prettier-ignore
      M.stands.push([89, -17, 4.4], [89, -11, 4.4], [89.5, -5, 4.4]);
      for (let k = 0; k < 26; k++) {
        const a = r() * TAU,
          d = 6 + r() * 7;
        box(x + Math.cos(a) * d * 1.5, 0.04, z + Math.sin(a) * d, 0.9, 0.12, 0.4, mul(HX(0xf0c888), 0.85 + r() * 0.2), 0, r() * 3); // prettier-ignore
      }
      box(79, 0, -27, 7, 5, 6, WOOD);
      M.ball(78, 6.3, -27, 1.6, 1.4, 1.6, HX(0x6b3fc4), { seg: 10 });
      box(79.9, 6.3, -27, 1.5, 0.45, 0.45, HX(0x6b3fc4), 0, 0.3);
      M.ball(78, 7.8, -27, 0.4, 0.4, 0.4, HX(0xf0c048), { seg: 6, rows: 5 });
      for (const [a, b] of [[80.8, -25.4], [81.4, -28.2], [76.2, -25]]) M.lathe(a, b, [[0.6, 5], [0.75, 6.2], [0.6, 6.2], [0.5, 5.5]], 9, PAPER); // prettier-ignore
      M.stands.push([79, -27, 4.6]);
      box(AT[2][0], 0, AT[2][1], 7, AT[2][2], 5.4, WOOD);
    }
    return { env: Object.assign({}, t) };
  };
  // ---- the tools. Each is held at 0, 0, 0 and points up
  const SHAPES = {
    spanner: (box, ball) => {
      box(0, -1.6, 0, 0.8, 4.4, 0.5, 0x98a4b4, 5);
      for (const q of [-1, 1]) box(q * 0.95, 3.2, 0, 0.7, 1.5, 0.6, 0x98a4b4, 5);
      box(0, 2.6, 0, 2.4, 0.9, 0.6, 0x98a4b4, 5);
      ball(0, -1.7, 0, 0.8, 0.8, 0.35, 0x98a4b4, 5);
    },
    calipers: (box, ball) => {
      box(0, -1.9, 0, 0.7, 5.6, 0.4, 0xc8963c, 5);
      box(0.9, 3, 0, 2.6, 0.7, 0.4, 0xc8963c, 5);
      box(0.9, 0.9, 0, 2.6, 0.7, 0.4, 0xe0b458, 5);
      ball(0, 1.2, 0.3, 0.5, 0.5, 0.3, 0xb13c77);
    },
    labels: (box, ball) => {
      ball(0, 0.9, 0, 1.9, 1.9, 0.7, 0xf6ecd0);
      ball(0, 0.9, 0.2, 0.7, 0.7, 0.7, 0x2c4a9c);
      box(1.5, -2, 0, 1.2, 2.9, 0.2, 0xf6ecd0);
      box(1.5, -1.2, 0.14, 0.8, 0.2, 0.06, 0x5a4a58);
    },
    iron: (box, ball) => {
      box(0, -2, 0, 1, 3.2, 1, 0x6b3fc4);
      box(0, 1.2, 0, 1.4, 0.5, 1.4, 0x3c3038);
      box(0, 1.7, 0, 0.5, 2.2, 0.5, 0x98a4b4, 5);
      ball(0, 4.1, 0, 0.32, 0.6, 0.32, 0xf8a040, 1);
    },
    goggles: (box, ball) => {
      for (const q of [-1, 1]) {
        ball(q * 1.45, 0.6, 0, 1.35, 1.35, 0.6, 0x5c4438);
        ball(q * 1.45, 0.6, 0.3, 0.95, 0.95, 0.5, 0x50c8d8, 1);
      }
      box(0, 0.4, 0, 0.9, 0.4, 0.4, 0xc8963c, 5);
      for (const q of [-1, 1]) box(q * 2.9, -0.8, -0.1, 0.5, 2, 0.3, 0xc2407c);
    },
    brush: (box, ball) => {
      box(0, -2.2, 0, 0.6, 4, 0.5, 0xe0b070);
      box(0, 1.8, 0, 1.5, 0.9, 0.6, 0x98a4b4, 5);
      box(0, 2.7, 0, 1.4, 1.4, 0.5, 0xf0e0c0);
      ball(0, 4.1, 0, 0.75, 0.6, 0.3, 0x0b6fc4);
    },
    drill: (box, ball) => {
      box(0, 1, 0, 0.35, 3.6, 0.35, 0x98a4b4, 5);
      ball(0, 0.2, 0, 1.3, 1.3, 0.4, 0xb34d17);
      box(0, -2, 0, 0.8, 2, 0.8, 0x9a6844);
      box(1.2, 0, 0.3, 1.8, 0.4, 0.4, 0x98a4b4, 5);
      ball(2.1, 0.2, 0.7, 0.45, 0.45, 0.7, 0x9a6844);
    },
    maul: box => {
      box(0, -2.4, 0, 0.8, 5.4, 0.8, 0x9a6844);
      box(0, 1.9, 0, 5, 2.8, 2.6, 0x33333d);
      for (const q of [-1, 1]) box(q * 2.2, 1.8, 0, 0.5, 3, 2.8, 0xc83c3c);
    },
    level: (box, ball) => {
      box(0, -0.4, 0, 6.4, 1.6, 0.7, 0xf0b830);
      for (const q of [-1, 1]) box(q * 3, -0.45, 0, 0.5, 1.7, 0.8, 0x2b3a63);
      ball(0, 0.5, 0.35, 0.95, 0.42, 0.2, 0xa8f078, 1);
      ball(0.1, 0.55, 0.5, 0.28, 0.28, 0.12, 0xf8fff0, 1);
    },
    plane: (box, ball) => {
      box(0, -1.4, 0, 1.7, 4.6, 0.9, 0xd08050, 5);
      box(0, 0.2, 0.8, 1, 0.9, 0.9, 0x98a4b4, 5);
      ball(0, 2.3, 0.9, 0.55, 0.55, 0.7, 0x2a7a74);
      box(0, -1, 0.9, 0.6, 0.6, 1.3, 0x2a7a74);
    },
    hammer: box => {
      box(0, -2.2, 0, 0.6, 4.8, 0.6, 0x3c3038);
      box(0.2, 2.4, 0, 3, 1.3, 1.2, 0xf0c048, 5);
      box(-1.6, 2.7, 0, 0.8, 0.7, 0.8, 0xf0c048, 5);
      box(0, -1.4, 0, 0.8, 0.4, 0.8, 0x13734c);
    },
  };
  // {shape: {is, mark: how it is drawn on the board behind it, so that everybody hangs it back in its own place}}
  const theTools = () => {
    if (tools) return tools;
    tools = {};
    for (const { tool } of HOOKS) {
      const make = plain => {
        const M = new B3Mesh(),
          hue = c => (plain ? HX(0x7c5a40) : HX(c));
        M.seed = b3.rnd(5);
        (SHAPES[tool[0]] || SHAPES.spanner)(
          (x, y, z, w, h, d, c, kind = 0) => M.box(x, y, z, w, h, d, hue(c), plain ? 0 : kind),
          (x, y, z, a, b, c, col, kind = 0) => M.ball(x, y, z, a, b, c, hue(col), { kind: plain ? 0 : kind, seg: 12, rows: 8 }), // prettier-ignore
        );
        return A.R.mesh(new Float32Array(M.v));
      };
      tools[tool[0]] = tools[tool[0]] || { is: make(false), mark: make(true) };
    }
    return tools;
  };
  // (whom friends who are over walk about as)
  const friends = () => [...TOGETHER.people.values()].map(p => p.b && p.b.name);
  // who is down here today. Those who are always there if they can be (first in their `bench`), and more, others from one day to the next
  const gather = () => {
    const home = HOOKS.filter(q => q.id !== H.S.me && !SEAT.get(q.id) && AWAY.kept.herd.some(b => b.name === q.id && !b.guest) && !friends().includes(q.id)), // prettier-ignore
      first = home.filter(q => q.first),
      rest = home.filter(q => !first.includes(q)),
      day = Math.floor(Date.now() / 864e5) * 2;
    team = {};
    for (const [i, q] of [...first, ...rest.map((_, i) => rest[(i + day) % rest.length])].slice(0, AT.length).entries())
      team[q.id] = { name: H.nameOf(q.id), at: AT[i], to: [BOAT[0] + (AT[i][0] - BOAT[0]) * 0.5, BOAT[1]], say: q.say, tool: q.tool[0], say1: 0 }; // prettier-ignore
    return team;
  };
  const theLamp = () => {
    if (lamp) return lamp;
    const M = new B3Mesh(),
      brass = HX(0xc8963c);
    M.seed = b3.rnd(5);
    M.lathe(0, 0, [[1.5, 0], [1.6, 0.5], [1.1, 0.9]], 10, brass, { kind: 5 }); // prettier-ignore
    M.lathe(0, 0, [[0.9, 0.9], [1.2, 1.8], [0.8, 3.2]], 10, HX(0xffd878), { kind: 1 }); // prettier-ignore
    M.lathe(0, 0, [[1.2, 3.1], [0.9, 3.7], [0.3, 4.1]], 10, brass, { kind: 5 }); // prettier-ignore
    for (let i = 0; i < 9; i++) {
      const a = (i / 8) * Math.PI;
      M.ball(Math.cos(a) * 1.5, 3.4 + Math.sin(a) * 2, 0, 0.2, 0.3, 0.2, brass, { seg: 5, rows: 4 });
    }
    return (lamp = A.R.mesh(new Float32Array(M.v)));
  };

  // ---- what is kept
  const mine = () => {
    const S = H.S,
      ok = o => !!o && typeof o === "object" && !Array.isArray(o),
      q = ok(S.workshop) ? S.workshop : (S.workshop = {});
    if (!ok(q.seen)) q.seen = {};
    return q;
  };
  const look = k => {
    const S = mine();
    // (whose hand it is, is plain only to somebody who has seen the rest)
    if (!S.seen[k] && k !== "tools" && k !== "boat" && (k !== "hand" || all())) {
      S.seen[k] = 1;
      if (k === "hand") H.log("Knew the handwriting in the workshop below.");
      H.keep();
    }
    H.show("workshop", { k });
  };
  const all = () => THINGS.every(k => mine().seen[k]);

  // ---- what there is to read
  const page = (p, q) => {
    const el = H.el,
      k = q && q.k,
      card = (small, title, L, dark) => {
        const c = el("div", "memory kept" + (dark ? " night" : ""), el("small", "", small), el("h3", "", title));
        for (const t of L) c.append(el("p", "", t));
        p.append(c);
      };
    if (k === "arm")
      card("On the arm, in pencil", "This one works. Start here.", [
        "They're good people.",
        "Vroku will ask what that bit is.",
      ]);
    else if (k === "drawer")
      card("The fourth drawer", "“Lost”", ["It's full of ten-mils. Every one Wingnut ever lost, all polished."], true);
    else if (k === "rope")
      card("Some very good rope", "Already cut", ["In the right lengths. Somebody knew that nut would be turned."], true);
    else if (k === "prints")
      card("In the dust", "Footprints", ["One of them backwards. They lead in.", "They're older than Wingnut is."], true); // prettier-ignore
    else if (k === "gift")
      card("A tag on a ribbon, in another hand", "For all of us", [
        "There's a hook for each of you, side by side. I measured twice.",
        "The old bench is just as it was. I swept round the footprints.",
        "Cog",
      ]);
    else if (k === "tools") {
      card("On Cog's wall, side by side", "Everybody's tools", []);
      const c = p.lastChild;
      for (const q of HOOKS) c.append(el("p", "", H.cap(H.nameOf(q.id)) + ": " + q.tool[1] + (team && team[q.id] ? " (in use)" : ""))); // prettier-ignore
    } else if (k === "boat")
      card("On the trestles", "A rowing boat, nearly", [
        "One side is done and the other is still open. Everybody has had a hand in it.",
        "It isn't anybody's yet.",
      ]);
    else if (all())
      card("On the rope, on the drawers, on the arm", "The handwriting", [
        "It's Wingnut's.",
        "Nobody down here was ever lost. They were all early.",
      ], true); // prettier-ignore
    else
      card("On the rope, on the drawers, on the arm", "The handwriting", [
        "There's a label for everything, and all of them are in the same hand.",
      ], true); // prettier-ignore
    const b = el("button", "go", /^(gift|tools|boat)$/.test(k) ? "Back to work" : "Leave it as it was");
    b.onclick = () => H.shut();
    p.append(el("div", "row", b));
  };

  // ---- being there
  const sit = x => {
    rest = { x, z: STOOL };
    A.st.me.path = null;
    SOUND.pop();
  };
  const up = () => {
    const m = A.st.me;
    if (!rest) return;
    m.z = STOOL + 6.5;
    rest = null;
    m.act = "";
    m.actK = 0;
    m.y = A.high(m.x, m.z, 3);
  };
  // the lamp in my hand, or where it stands
  const lampPos = () => {
    const m = A.st.me;
    if (!held) return lampAt;
    const a = m.yaw - 0.75;
    return [m.x + Math.sin(a) * (m.r + 1.6), m.y + (m.up || 0) + (rest ? 6 : 5.4), m.z + Math.cos(a) * (m.r + 1.6)];
  };
  const take = () => {
    held = true;
    SOUND.pop();
  };
  const putDown = () => {
    const m = A.st.me,
      home = m.z < STOOL + 6 && Math.abs(m.x - HOOK[0]) < 9,
      a = m.yaw - 0.75;
    held = false;
    lampAt = home ? HOOK : [m.x + Math.sin(a) * (m.r + 1.6), 0, m.z + Math.cos(a) * (m.r + 1.6)];
    SOUND.tap();
  };
  // ---- those who work here
  const talk = b => {
    const m = A.st.me;
    m.look = Math.atan2(b.x - m.x, b.z - m.z);
    b.heed = 6;
    AWAY.tell(b, H.fresh(team[b.name].say));
  };
  // each at their place, with their tool: a while at it, and a look at how it is coming along
  const work = (b, dt, d) => {
    const f = team[b.name],
      m = A.st.me;
    A.settle(b, dt);
    A.go(b, 0, 0, false, dt);
    b.y = f.at[2] || 0;
    b.heed = Math.max(0, (b.heed || 0) - dt);
    b.said = Math.max(0, (b.said ?? 8 + Math.random() * 20) - dt);
    if (!b.said && d < 34 && !b.heed) {
      b.said = 30 + Math.random() * 30;
      H.say(b, H.fresh(f.say));
    }
    const to = b.heed ? [m.x, m.z] : f.to;
    b.yaw += A.turn(Math.atan2(to[0] - b.x, to[1] - b.z) - b.yaw) * (1 - Math.exp(-dt * 5));
    b.want = b.yaw;
    const n = f.at[0] * 1.7, // (not all of them in step)
      busy = !b.heed && (T + n) % 9 < 6.4,
      s = b.size,
      beat = busy ? Math.abs(Math.sin(T * 4.2 + n)) : 0.35,
      side = Math.sin(T * 1.1 + n) * 0.06;
    b.tool = GRIP.before(b, s * 0.32, s * (side - 0.14), s * (0.44 + 0.12 * beat));
    b.toolTip = 1.35 - beat * 0.9;
    // (GRIP rests while one is away, so his hand and his eyes are told from here)
    b.touch = Object.assign(b.touch || {}, {
      hands: { "-1": { at: b.tool, k: 1, bow: 0.35 } },
      look: { at: b.heed ? [m.x, m.y + m.size * 0.8, m.z] : b.tool, k: 0.7 },
    });
  };
  const place = AWAY.add({
    id: "workshop",
    NAME,
    // (chosen as one comes in: AWAY.go asks once one is here. Nobody lives down here)
    get FOLK() {
      if (AWAY.id !== "workshop") return ((team = null), {});
      return team || gather();
    },
    own: (b, dt, d) => (work(b, dt, d), true),
    mine,
    spot: [-22, 9],
    face: Math.PI * 0.75,
    view: [0, 0.3, 1],
    wide: 60,
    edge: LONG + ROOM + 2, // (from 0, 0. `tick` sees to the rest)
    start: h => {
      H = h;
      A = h.api;
    },
    begin: () => {
      const S = mine();
      rest = null;
      held = false;
      lampAt = HOOK;
      if (!S.said) {
        S.said = 1;
        H.log("Went down the thread, under the big nut on Loose End. There's a workshop.");
        H.keep();
      }
    },
    end: () => {
      rest = null;
      held = false;
      team = null; // (chosen anew the next time: I may be somebody else by then)
    },
    showing: false,
    sub: () => "",
    dry: () => true,
    at: () => (LOOSE.gap() ? "Go down the thread" : null),
    mark: () => LOOSE.hole(),
    door: () => {},
    luck: () => 1,
    offer: () => {
      const m = A.st.me,
        by = (x, z, d) => Math.hypot(m.x - x, m.z - z) < d,
        o = {},
        L = lampPos();
      if (rest) return { act: ["Get up", up] };
      if (by(...LADDER, 14)) o.act = ["Climb back up", () => AWAY.up()];
      else if (by(PLACES[0], STOOL + 3, 8) || by(PLACES[0], STOOL - 2, 7)) {
        o.act = ["Look at the labels", () => look("hand")];
        o.fish = ["Sit down", () => sit(PLACES[0])];
      } else if (by(PLACES[1], STOOL + 3, 7) || by(PLACES[1], STOOL - 2, 6.4)) {
        o.act = ["Look at the arm", () => look("arm")];
        o.fish = ["Sit down", () => sit(PLACES[1])];
      } else if (by(TAG[0], TAG[1] + 6, 6.5)) o.act = ["Read the tag", () => look("gift")];
      else if (by(...ROPE, 14)) o.act = ["Look at the rope", () => look("rope")];
      else if (by(...CHEST, 15)) o.act = ["Look in the fourth drawer", () => look("drawer")];
      else if (Math.min(...Array.from({ length: STEPS + 1 }, (_, n) => { const q = along(n / STEPS); return Math.hypot(m.x - q[0], m.z - q[1]); })) < 7) o.act = ["Look at the footprints", () => look("prints")]; // prettier-ignore
      if (!o.act && Math.abs(m.x - WALL[0]) < 21 && m.z < -19) o.act = ["Look at the tools", () => look("tools")];
      else if (!o.act && Math.abs(m.x - BOAT[0]) < 21 && Math.abs(m.z - BOAT[1]) < 21)
        o.act = ["Look at the boat", () => look("boat")];
      const b = AWAY.who();
      if (b && !o.fish) o.fish = Object.assign(["Talk to " + team[b.name].name, () => talk(b)], { on: b });
      if (held) o.deck = ["Put the lamp down", putDown];
      else if (by(L[0], L[2], 15)) o.deck = ["Hold the lamp", take];
      return o;
    },
    tick: (dt, moved) => {
      T += dt;
      const m = A.st.me;
      // (a friend has come over since, as one of those who are at work here: nobody is here twice)
      if (TOGETHER.people.size) {
        const f = friends(),
          i = AWAY.folk.findIndex(b => f.includes(b.name));
        if (i >= 0) AWAY.folk.splice(i, 1);
      }
      if (!rest) {
        // (the thread is as good as a stair to whoever leans on it, and over its top there is nothing: so nobody gets that near)
        const c = mid(m.x),
          d = Math.hypot(m.x - c, m.z);
        if (d > ROOM) [m.x, m.z] = [c + ((m.x - c) / d) * ROOM, (m.z / d) * ROOM];
        return;
      }
      if (moved) return up();
      m.x = rest.x;
      m.z = rest.z;
      m.y = 5.1;
      m.act = "sit";
      m.actK = 1;
      m.stop = false;
      m.yaw = m.want = Math.PI;
    },
    scene: (s, out) => {
      const p = lampPos(),
        f = 0.96 + 0.04 * Math.sin(T * 9) + 0.03 * Math.sin(T * 14.3);
      s.world = s.world.slice();
      s.world.push({ m: theLamp(), M: A.b3.trs(p, held ? A.st.me.yaw : 0.4) });
      out.lamp([p[0], p[1] + 4, p[2] + 1.5], held ? 72 : 60, [1.55, 1.08, 0.58], (held ? 1.25 : 1) * f);
      // (a little of the day, down the way one came)
      out.lamp([LADDER[0] + 4, 30, LADDER[1]], 44, [0.6, 0.78, 0.95], H.dark() ? 0.3 : 0.7);
      out.lamp([CHEST[0] - 2, 13, CHEST[1] + 9], 26, [0.75, 0.85, 1], 0.5);
      // a lamp over the trestle, which came with the wall
      out.lamp([BOAT[0], 27, BOAT[1] + 5], 66, [1.35, 1.12, 0.8], 1.15);
      const all = theTools(),
        busy = AWAY.folk.filter(b => b.tool);
      HOOKS.forEach((q, i) => {
        const t = all[q.tool[0]],
          [x, y, z] = hook(i),
          b = busy.find(b => b.name === q.id);
        s.world.push({ m: t.mark, M: A.b3.trs([x, y, z - 0.42], 0, [1.12, 1.08, 0.1]) });
        s.world.push({ m: t.is, M: b ? A.b3.trs(b.tool, b.yaw, b.size / 15, b.toolTip) : A.b3.trs([x, y, z], 0) });
      });
      // dust, turning over in the light
      for (let k = 0; k < 26; k++) {
        const u = (k * 0.618 + T * 0.006 * (1 + (k % 3))) % 1,
          v = (k * 0.382 + T * 0.01) % 1;
        out.dot([-30 + u * (LONG + 60), 3 + v * 22, -20 + ((k * 0.27) % 1) * 34], 0.16, [1, 0.9, 0.7], 0.32 * Math.sin(v * Math.PI), { s: 1 }); // prettier-ignore
      }
    },
    eye: () => {
      // (from one side only, and the stick is read from there)
      A.st.yaw = 0;
      const m = A.st.me,
        tall = innerWidth < innerHeight,
        k = tall ? 1.24 : 1,
        // (a little way along with whoever walks at the old bench, and all the way over to the other end)
        x = (tall ? 0 : 7) + m.x * (tall ? 0.76 : 0.36) + Math.max(0, m.x - 12) * (tall ? 0.24 : 0.56);
      return {
        eye: [x * 0.8 + mid(x) * 0.2, 33, 70 * k],
        to: [x, 9.5, -10],
        fov: tall ? 0.74 : 0.69,
        focus: 74 * k,
      };
    },
  });
  return {
    NAME,
    place,
    page,
    // everything down there has been seen for what it is
    get known() {
      return !!mine().seen.hand;
    },
  };
})();
