// The workshop below: under the big nut on Loose End, at the foot of the thread. A place of its own (away.js), looked at from where its fourth wall would be, as the captain's cabin is (cabin.js). The way in is where the nut gave (LOOSE.gap in loose.js), once it has been given a turn; before that there is only a knocking.
// The story and its words are wingnut's ("The workshop below", 2026-12-30), and are left as they were written wherever they can be: shorter, and with "they" for Wingnut, as everywhere in the game. Three stools, three places at the bench, and the third is kept clear. Nothing here explains it, no button is offered there, and it is to stay that way.
// Kept in S.workshop: {come: how often, said, seen: {prints, arm, rope, drawer, hand}}. isles.js calls page, land.js nothing: the room is made as one goes in. Built on Chaz's side.
"use strict";
const WORKSHOP = (() => {
  const TAU = Math.PI * 2,
    { mix, mul, norm } = b3,
    HX = b3.hex,
    NAME = "The workshop below",
    R = 42, // the wall, all round but for the side one looks in from
    ROOM = 36, // how far from the middle one gets
    OPEN = 40, // (so far toward the lens the floor goes, and into the dark)
    PITCH = 6.6,
    BENCH = -30,
    STOOL = -21.5,
    PLACES = [-13, 0, 13], // at the bench. The third is nobody's to sit at
    LADDER = [-34, 6],
    ROPE = [-29, -13],
    CHEST = [30, -14],
    HOOK = [-6.6, 8.4, BENCH + 1.4], // where the lamp stands
    // the way they went, from the ladder to the middle of the bench
    WALK = [[-27, 6], [-12, 12], [-1, 6], [0, -15]], // prettier-ignore
    THINGS = ["prints", "arm", "rope", "drawer"];
  let H = null,
    A = null,
    T = 0,
    rest = null, // where one sits: {x, z}
    held = false, // whether I have the lamp
    lampAt = HOOK,
    lamp = null;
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
      N = 40,
      inside = (x, z) => [x, Math.min(z, OPEN)];
    for (let j = 0; j < 9; j++)
      for (let i = 0; i < N; i++) {
        const P = (a, q) => {
            const [x, z] = inside(Math.cos((a / N) * TAU) * ((R + 1) * q) / 9, Math.sin((a / N) * TAU) * ((R + 1) * q) / 9); // prettier-ignore
            return [x, 0, z];
          },
          front = (Math.sin(((i + 0.5) / N) * TAU) * ((R + 1) * (j + 0.5))) / 9,
          c = mix(mul(DUST, 0.88 + r() * 0.12), HX(0x141216), b3.smooth(16, 36, front));
        if (j) M.quad(P(i + 1, j), P(i + 1, j + 1), P(i, j + 1), P(i, j), c, 0, 0, [0, 1, 0]);
        else M.tri(P(0, 0), P(i + 1, 1), P(i, 1), c, 0, 0, [0, 1, 0]);
      }
    // the wall is the thread itself, going round and up into the dark
    const from = -0.62,
      to = Math.PI + 0.62,
      SEG = 44,
      ang = i => from + ((to - from) * i) / SEG,
      rim = (a, y, q) => [Math.cos(a) * q, y, -Math.sin(a) * q],
      rise = a => (a / TAU) * PITCH;
    for (let k = -1; k < 8; k++)
      for (let i = 0; i < SEG; i++) {
        const a = ang(i),
          b = ang(i + 1),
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
    for (let i = 0; i <= SEG; i++) M.stands.push([Math.cos(ang(i)) * R, -Math.sin(ang(i)) * R, 3.4]);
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
      const yaw = -0.95,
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
    return { env: Object.assign({}, t) };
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
    if (!S.seen[k] && (k !== "hand" || all())) {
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
    else if (all())
      card("On the rope, on the drawers, on the arm", "The handwriting", [
        "It's Wingnut's.",
        "Every Wingnut before this one went down the thread, left one thing finished for the next, and forgot.",
        "Nobody down here was ever lost. They were all early.",
      ], true); // prettier-ignore
    else
      card("On the rope, on the drawers, on the arm", "The handwriting", [
        "There's a label for everything, and all of them are in the same hand.",
      ], true); // prettier-ignore
    const b = el("button", "go", "Leave it as it was");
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
  const place = AWAY.add({
    id: "workshop",
    NAME,
    FOLK: {},
    mine,
    spot: [-22, 9],
    face: Math.PI * 0.75,
    view: [0, 0.3, 1],
    wide: 60,
    edge: ROOM,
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
      } else if (by(...ROPE, 14)) o.act = ["Look at the rope", () => look("rope")];
      else if (by(...CHEST, 17)) o.act = ["Look in the fourth drawer", () => look("drawer")];
      else if (Math.min(...Array.from({ length: STEPS + 1 }, (_, n) => { const q = along(n / STEPS); return Math.hypot(m.x - q[0], m.z - q[1]); })) < 7) o.act = ["Look at the footprints", () => look("prints")]; // prettier-ignore
      if (held) o.deck = ["Put the lamp down", putDown];
      else if (by(L[0], L[2], 15)) o.deck = ["Hold the lamp", take];
      return o;
    },
    tick: (dt, moved) => {
      T += dt;
      const m = A.st.me;
      if (!rest) {
        // (the thread is as good as a stair to whoever leans on it, and over its top there is nothing: so nobody gets that near)
        const d = Math.hypot(m.x, m.z);
        if (d > ROOM) [m.x, m.z] = [(m.x / d) * ROOM, (m.z / d) * ROOM];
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
      out.lamp([CHEST[0] - 6, 13, CHEST[1] + 7], 26, [0.75, 0.85, 1], 0.5);
      // dust, turning over in the light
      for (let k = 0; k < 26; k++) {
        const u = (k * 0.618 + T * 0.006 * (1 + (k % 3))) % 1,
          v = (k * 0.382 + T * 0.01) % 1;
        out.dot([(u * 2 - 1) * 30, 3 + v * 22, -20 + ((k * 0.27) % 1) * 34], 0.16, [1, 0.9, 0.7], 0.32 * Math.sin(v * Math.PI), { s: 1 }); // prettier-ignore
      }
    },
    eye: () => {
      const m = A.st.me,
        tall = innerWidth < innerHeight,
        k = tall ? 1.24 : 1,
        x = m.x * (tall ? 0.76 : 0.36);
      return {
        eye: [x * 0.8, 33, 70 * k],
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
