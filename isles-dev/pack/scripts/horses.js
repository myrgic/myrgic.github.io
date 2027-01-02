// Horses on the mainland: the wild ones, making friends with one, and riding. They are moved here and not by area.js: a horse has weight, wants room to turn, and goes at a walk, a trot, a canter or a gallop, each with its own order of feet (GAITS).
//   HORSES.start(h), .begin(), .end(), .tick(dt), .scene(s, out), .drive(dx, dz, run, dt), .eye(), .offer(o)   called by mainland.js
//   HORSES.place(), .seen(p, q), .follow(p, dt), .theirs(s, p)   for friends who are over: together.js
//   HORSES.on       the horse I sit on, or null; HORSES.all, every one there is; HORSES.own, those who know me
//   HORSES.step(b, {to, v, hard}, dt)     a moment of any of them: which way, how fast, and whether it is asked to stop hard
// A horse is a body like any other (A.being), with what belongs to this file in b.h. How it stands is said in b.how, which src/hd2dmon.js reads (gait, tilt, feet, legs, turns, bare). Who knows me is kept in S.mainland.horses: [{c: which coat, b: how well, 0 to 1}], and the one I ride in S.mainland.ride. The model: tools/blender/horse.py. Author: wingnut
"use strict";
MODELS.add(HD_HORSE);
const HORSES = (() => {
  const TAU = Math.PI * 2,
    SIZE = 25.4, // (to the tips of its ears; its back is as high as the eyes of whoever stands beside it)
    LEG = 10.44, // (from the hip to the ankle, as built)
    BACK = [0, 21.6, 0.5],
    { mix, add, sub, mul, norm } = b3,
    clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
    ease = (k, dt) => 1 - Math.exp(-dt * k),
    frac = v => v - Math.floor(v),
    smooth = v => v * v * (3 - 2 * v),
    rnd = (a, b) => a + Math.random() * (b - a),
    d2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z),
    at3 = (bl, fl, br, fr) => ({ legbl: bl, legfl: fl, legbr: br, legfr: fr });
  // ---- how it goes. at: when in a stride each foot is set down (1 less that). A walk has always a foot on the ground and four beats; a trot has two, corner and corner, and leaves it between them; a canter three; a gallop four, and then it flies
  const GAITS = [
    { at: at3(0, 0.75, 0.5, 0.25), duty: 0.64, stride: 0.45, lift: 0.8, knee: 1, droop: 0.9, bounce: 0.12, nod: 0.06, tail: 0.12, sway: 0.14, roll: 0.014, twist: 0.02, r: 0, hops: 2, rock: 0, rockAt: 0, hopAt: 0, lean: 0, lag: 0.7 }, // prettier-ignore
    { at: at3(0, 0.5, 0.5, 0), duty: 0.37, stride: 0.5, lift: 1.5, knee: 1.4, droop: 1, bounce: 0.8, nod: 0.015, tail: 0.05, sway: 0, roll: 0, twist: 0.015, r: 1, hops: 2, rock: 0, rockAt: 0, hopAt: 0, lean: 0, lag: 0.7 }, // prettier-ignore
    { at: at3(0.2, 0.95, 0.5, 0.2), duty: 0.3, stride: 0.64, lift: 1.7, knee: 1.55, droop: 1.1, bounce: 1.35, nod: 0, tail: 0.08, sway: 0, roll: 0, twist: 0, r: 1, hops: 1, rock: 0.095, rockAt: -0.05, hopAt: 0.05, lean: 0, lag: 0.8 }, // prettier-ignore
    { at: at3(0.38, 0, 0.5, 0.12), duty: 0.22, stride: 0.8, lift: 2.1, knee: 1.7, droop: 1.15, bounce: 1.1, nod: 0, tail: 0.06, sway: 0, roll: 0, twist: 0, r: 1, hops: 1, rock: 0.1, rockAt: -0.15, hopAt: 0.12, lean: 0.03, lag: 0.8 }, // prettier-ignore
  ];
  const PACE = [17, 44, 84, 134], // units a second; ten of them are a metre
    WALK = 0,
    TROT = 1,
    CANTER = 2,
    GALLOP = 3,
    DROP = 95, // how fast it comes down again
    LEAP = 47;
  const gaitAt = (g, lead) => {
    const i = Math.min(2, Math.floor(g)),
      t = g - i,
      a = GAITS[i],
      b = GAITS[i + 1],
      o = { at: {} };
    for (const k in a) if (k !== "at") o[k] = a[k] + (b[k] - a[k]) * t;
    o.hops = t > 0.5 ? b.hops : a.hops;
    o.beats = 2;
    // (from two bounces a stride to one: it lies low in between)
    if (a.hops !== b.hops) o.bounce *= Math.abs(2 * t - 1);
    for (const n in a.at) o.at[n] = a.at[n] + (frac(b.at[n] - a.at[n] + 0.5) - 0.5) * t;
    // (it leads with the leg on the inside of the bend: the same, in a mirror)
    if (lead < 0) o.at = at3(o.at.legbr, o.at.legfr, o.at.legbl, o.at.legfl);
    return o;
  };
  // ---- who there is. c: its coat, as [highlight, lit, middle, dark] for the letters of the model; quick, wind: how fast and how long; shy: how long it takes to trust anybody
  const sh = (...c) => c,
    SNOW = sh("#ffffff", "#f4eee6", "#d2cac4", "#a09694");
  const COATS = {
    ballast: { name: "Ballast", say: "Steady, patient, and heavier than she looks. Nothing has ever tipped over with Ballast in it.", quick: 1, wind: 1.1, shy: 0, c: {} }, // prettier-ignore
    bilge: { name: "Bilge", say: "Black as the inside of a hull. He hears everything.", quick: 1.06, wind: 0.95, shy: 1.3, c: { F: sh("#5c5664", "#3c3842", "#28242e", "#18141e"), P: "F", D: sh("#4a4450", "#302c36", "#201c26", "#141018"), M: sh("#3c3844", "#26222c", "#1a161e", "#100c14"), S: "D", T: SNOW, Z: "F" } }, // prettier-ignore
    teak: { name: "Teak", say: "A bay, as they're called. She has never seen one with water in it.", quick: 1.02, wind: 1.05, shy: 1, c: { F: sh("#b4683c", "#8e4a2a", "#6a3220", "#442018"), P: "F", D: sh("#4a3836", "#322628", "#221a1e", "#161014"), M: sh("#40343a", "#2a2026", "#1c161a", "#100c10"), S: "D", T: "D", Z: SNOW } }, // prettier-ignore
    dune: { name: "Dune", say: "The colour of the beach this used to be.", quick: 1, wind: 1, shy: 0.8, c: { F: sh("#f0c884", "#d8a45c", "#b07c44", "#785034"), P: "F", D: sh("#e0b070", "#c48c50", "#98683c", "#684630"), M: sh("#fffaf0", "#f4e6cc", "#d4bea0", "#a08c78"), S: SNOW, T: SNOW, Z: SNOW } }, // prettier-ignore
    flotsam: { name: "Flotsam", say: "Painted in two colours by somebody who ran out of both.", quick: 1, wind: 1, shy: 0.9, c: { F: sh("#ffffff", "#f2ebe2", "#cfc4be", "#9a8e90"), P: sh("#a8623c", "#824628", "#5e301e", "#3e2016"), D: SNOW, M: sh("#8a5a40", "#64402e", "#462c22", "#2e1e1a"), S: SNOW, T: SNOW, Z: SNOW } }, // prettier-ignore
    fogbank: { name: "Fogbank", say: "You never see her come. You only notice she's there.", quick: 1.03, wind: 1.1, shy: 1.2, c: { F: sh("#c4c8d2", "#9ca2b0", "#747a8a", "#4c5060"), P: sh("#b0b6c2", "#888e9e", "#646a7a", "#424656"), D: sh("#6a6e7e", "#4c505e", "#363946", "#242630"), M: sh("#e8ecf2", "#c6ccd6", "#989eac", "#686e7e"), S: "D", T: "D", Z: "F" } }, // prettier-ignore
    rope: { name: "Rope", say: "Plain, strong, and there when it's needed.", quick: 0.98, wind: 1.3, shy: 0.9, c: { F: sh("#d8b888", "#b8945e", "#8e6e46", "#604a34"), P: "F", D: sh("#54423c", "#3c2e2c", "#2a2022", "#1a1418"), M: sh("#4c3e3c", "#342a2c", "#241c20", "#161114"), S: "D", T: "D", Z: "F" } }, // prettier-ignore
    whitecap: { name: "Whitecap", say: "The last wave that didn't turn to stone. She went for a walk instead.", quick: 1.12, wind: 1.5, shy: 2, c: { F: sh("#ffffff", "#f2f6f8", "#c8d4de", "#90a0b4"), P: "F", D: sh("#e8f0f4", "#ccdae2", "#a0b2c2", "#708298"), M: sh("#c8fff0", "#84dcd0", "#4ea4a8", "#306c80"), S: "D", T: "D", Z: "F", H: sh("#8cc8c8", "#5c98a0", "#40707c", "#2c4c5c") } }, // prettier-ignore
  };
  // (and the one that runs beside me on the Tide Run: what I was the last time)
  const G1 = sh("#e4fbff", "#a8dcec", "#78b4d0", "#5890b8");
  COATS.tide = { name: "the tide", say: "", quick: 1, wind: 1, shy: 0, c: Object.fromEntries([..."FMDSTZPHLBYGN"].map(l => [l, G1])), ghost: true }; // prettier-ignore
  // where the wild ones are: [x, z, how far they wander, who. "+" is a foal, and as its mother]
  const WILD = [
    [880, 250, 90, ["teak", "flotsam", "teak+"]],
    [-430, 130, 90, ["dune", "rope"]],
    [480, -860, 110, ["bilge", "fogbank", "fogbank+"]],
    [1150, 1380, 110, ["whitecap"]],
  ];
  // and where those stand who know me, by the pier: the rail they are tied to, if anybody tied them
  const RAIL = { x: 92, z: 520, yaw: -0.5 };
  let H = null,
    A = null,
    T = 0,
    all = [],
    on = null, // whom I sit on
    up = 0, // how far I have got on, 0 to 1
    from = null, // where I got on from
    off = false, // I have asked to get down
    rec = null, // that one, as it is drawn
    seat = { y: 0, lean: 0, roll: 0 },
    wild = null, // while one tries to be rid of me: {t, tip, v, push}
    calls = 0, // until she comes
    push = 0, // for how long I have been pushing on
    was = false,
    bits = [], // what the hooves throw up
    cheer = 0;
  const S = () => {
    const q = MAINLAND.mine();
    if (!q.horses) ((q.horses = [{ c: "ballast", b: 0.1 }]), (q.ride = "ballast"));
    return q;
  };
  const known = c => S().horses.find(q => q.c === c),
    name = b => COATS[b.h.c].name,
    bond = b => (known(b.h.c) || { b: 0 }).b;
  // ---- the coats. Each is the same model with other colours
  const dress = () => {
    const D = MODELS.of("horse");
    if (!D || MODELS.soon("horse")) return false;
    for (const c in COATS) {
      if (MODELS.has("horse_" + c)) continue;
      const pal = D.pal.slice(),
        mats = D.mats.map(m => m.slice()),
        C = COATS[c].c;
      for (const l in C) {
        const i = D.mk.indexOf(l),
          p = typeof C[l] === "string" ? C[C[l]] : C[l];
        mats[i] = p.map(v => pal.push(v) - 1);
      }
      MODELS.like("horse_" + c, "horse", { pal, mats });
    }
    return true;
  };
  const ground = (x, z, y = 900) => A.high(x, z, y),
    fwd = a => [Math.sin(a), 0, Math.cos(a)];
  const born = (c, x, z, yaw, size = SIZE) => {
    const b = A.being("horse_" + c, x, z, size);
    if (!b) return null;
    b.y = ground(x, z);
    b.yaw = b.want = yaw;
    b.r = 4.4;
    b.low = -99;
    b.steed = true;
    b.h = { c, v: 0, w: 0, g: 0, k: 0, k0: Math.random(), pitch: 0, roll: 0, feet: at3(0, 0, 0, 0), air: 0, y: b.y, vy: 0, lead: 1, wind: 1, rear: 0, neck: 0, graze: 0, look: 0, slope: 0, pull: 0, rise: 0, fall: 0, flight: 0, land: 0, calm: 0, rest: rnd(0, 9), spot: [x, z], far: 30, goal: null, scared: 0, blink: 0 }; // prettier-ignore
    b.ph = b.h.k0 * TAU;
    all.push(b);
    A.st.herd.push(b);
    return b;
  };

  // ---- where it can go
  const DEEP = 8.5; // (to its belly, and no further)
  const clear = (b, x, z) => {
    const h = b.h,
      g = ground(x, z, h.y + 9),
      d = Math.hypot(x - b.x, z - b.z);
    if (Math.hypot(x, z) > A.st.edge - 20 || g < B3_ISLES.SEA - DEEP) return false;
    if (!h.air && (g - b.y > 2.5 + d * 1.05 || b.y - g > 5 + d * 0.8)) return false;
    return !A.blocked({ x: b.x, z: b.z, y: h.y, r: b.r, low: -99, id: b.id }, x, z);
  };
  // which way is open, as near as may be to where it is going; null: none. Straight on and only half as far is better than round about: that may be the edge of a path
  const SIDES = [0, 0.3, -0.3, 0.65, -0.65, 1.05, -1.05];
  const open = (b, yaw, l) => {
    const way = (q, l) => {
      const a = yaw + q * (b.h.w < 0 ? -1 : 1),
        at = l => clear(b, b.x + Math.sin(a) * l, b.z + Math.cos(a) * l);
      return at(l) && at(l * 0.5) && (l < 20 || at(10)) ? a : null;
    };
    for (const [from, to, k] of [
      [0, 3, 1],
      [0, 3, 0.45],
      [3, 7, 1],
      [3, 7, 0.45],
    ])
      // prettier-ignore
      for (const q of SIDES.slice(from, to)) {
        const a = way(q, Math.max(8, l * k));
        if (a !== null) return ((b.h.near = k < 1), a);
      }
    return null;
  };

  const leap = b => {
    const h = b.h;
    h.v = Math.max(h.v, 44);
    h.air = 0.01;
    h.y += 0.3;
    h.vy = LEAP * (0.82 + 0.18 * clamp(h.v / 90)) + clamp(h.rise || 0, 0, 24);
    h.jumps = (h.jumps || 0) + 1;
    snort(b, 0.5);
    if (b === on) SOUND.leather(0.4);
  };
  // ---- a moment of one of them
  const step = (b, q, dt) => {
    const h = b.h,
      k = b.k,
      young = b.size < SIZE * 0.8;
    let to = q.to,
      want = q.v || 0;
    h.stuck = h.near = false;
    // what is in the way is gone round before it gets there
    if (want > 2 && !h.air && to !== undefined) {
      const l = 9 + h.v * 0.34,
        a = open(b, Math.abs(A.turn(to - b.yaw)) < 0.9 ? to : b.yaw, l);
      if (a === null) {
        // (there is no way on. It stops, and says so)
        want = Math.min(want, 6);
        h.stuck = true;
        if (h.v > 60 && !(h.no > 0)) ((h.no = 2), snort(b, 1.3));
      } else {
        // (only so far to go that way: no faster than it can stop there)
        if (h.near) want = Math.min(want, 46);
        if (Math.abs(A.turn(to - b.yaw)) < 0.9) to = a;
      }
    }
    h.no = Math.max(0, (h.no || 0) - dt);
    // the hill: slower up it, and careful down
    if (want > PACE[0]) want = h.slope > 0 ? want / (1 + h.slope * 0.75) : want * clamp(1.25 + h.slope * 0.9, 0.45, 1);
    if (!h.air && b.y < B3_ISLES.SEA - 2.5) want = Math.min(want, PACE[1]);
    // round: the faster, the wider
    const d = to === undefined ? 0 : A.turn(to - b.yaw),
      most = h.air ? 0.25 : 2.9 / (1 + h.v * 0.013),
      pivot = Math.abs(d) > 1.9 && h.v > 14;
    if (pivot) want = Math.min(want, 12);
    const w = to === undefined ? 0 : clamp(d * 3.4, -most, most);
    h.w += (w - h.w) * ease(h.air ? 2 : 7, dt);
    b.yaw += h.w * dt;
    b.want = b.yaw;
    // faster and slower: it gathers itself, and it doesn't stop in one step
    if (!h.air) {
      const dv = want - h.v,
        a = dv > 0 ? (h.v < 30 ? 58 : h.v < 80 ? 36 : 24) : h.stuck ? 190 : q.hard || pivot || h.near ? 120 : 52;
      const was1 = h.v;
      h.v += clamp(dv, -a * dt, a * dt);
      h.pull = (h.pull || 0) + ((h.v - was1) / Math.max(dt, 0.001) / 100 - (h.pull || 0)) * ease(6, dt);
    }
    if (h.v < 0.3 && want < 0.3) h.v = 0;
    // on
    if (h.v > 0) {
      const l = h.v * dt,
        x = b.x + Math.sin(b.yaw) * l,
        z = b.z + Math.cos(b.yaw) * l;
      // (never over an edge, however slowly the ground goes away at first. And nobody goes through a fence)
      const falls = l => b.y - ground(b.x + Math.sin(b.yaw) * l, b.z + Math.cos(b.yaw) * l, h.y + 9);
      if (TIDERUN.bars(b.x, b.z, x, z, h.y)) {
        if (h.v > 30) snort(b, 1.2);
        h.v = 0;
        h.stuck = true;
      } else if (clear(b, x, z) && (h.air || (falls(13) < 14 && falls(32) < 34))) ((b.x = x), (b.z = z));
      else {
        const a = open(b, b.yaw, Math.max(4, l * 2));
        if (a !== null) {
          const s = l * Math.max(0.3, Math.cos(A.turn(a - b.yaw)));
          if (clear(b, b.x + Math.sin(a) * s, b.z + Math.cos(a) * s)) {
            b.x += Math.sin(a) * s;
            b.z += Math.cos(a) * s;
          }
          b.yaw += A.turn(a - b.yaw) * ease(5, dt);
        } else h.v *= Math.exp(-dt * 9);
      }
    }
    // a fence is no reason to stop: it takes off by itself, as soon as it should, whoever sits on it
    if (!h.air && want > 10 && h.land < 0.5) {
      const l = h.v * 0.33 + 6;
      if (TIDERUN.bars(b.x, b.z, b.x + Math.sin(b.yaw) * l, b.z + Math.cos(b.yaw) * l, h.y)) leap(b);
    }
    // up and down
    const g = ground(b.x, b.z, h.y + 9);
    if (h.air) {
      h.vy -= DROP * dt;
      h.y += h.vy * dt;
      h.air += dt;
      if (h.y <= g && h.vy < 20) {
        h.land = clamp(-h.vy / 60, 0.25, 1.2);
        h.air = 0;
        h.y = g;
        for (const n of ["legfl", "legfr", "legbl", "legbr"]) hoof(b, n, 1.1);
        if (h.vy < -75) h.v *= 0.6;
        h.vy = 0;
      }
    } else {
      const rise = (g - (h.g0 ?? g)) / Math.max(dt, 0.001),
        below = l => h.y - ground(b.x + Math.sin(b.yaw) * l, b.z + Math.cos(b.yaw) * l, h.y + 9);
      if (
        rise < (h.rise || 0) - 60 &&
        h.v > 62 &&
        below(h.v * 0.4) < 26 &&
        below(h.v * 0.7) < 34 &&
        below(h.v * 1.15) < 40
      ) {
        // (over the top of something at speed, and the ground goes away from under it)
        h.air = 0.01;
        h.vy = clamp((h.rise || 0) * 0.7, -20, 34);
      } else {
        h.rise = (h.rise || 0) + (clamp(rise, -150, 150) - (h.rise || 0)) * ease(9, dt);
        h.y += (g - h.y) * ease(26, dt);
      }
    }
    h.g0 = g;
    b.y = h.y;
    b.up = 0;
    // how the ground lies under it
    const near = d2(b, A.st.me) < 240,
      f = fwd(b.yaw),
      c = [f[2], 0, -f[0]],
      gy = (u, v) => ground(b.x + f[0] * u + c[0] * v, b.z + f[2] * u + c[2] * v, h.y + 8);
    const y1 = gy(6 * k, 0),
      y0 = gy(-7.5 * k, 0),
      s = clamp((y1 - y0) / (13.5 * k), -1.1, 1.1);
    h.slope = (h.slope || 0) + (s - (h.slope || 0)) * ease(8, dt);
    // ---- which gait that is, and how far on in its stride
    const i = h.v < 27 ? WALK : h.v < 62 ? TROT : h.v < 108 ? CANTER : GALLOP;
    if (h.g < 1.5 && i > 1) h.lead = h.w >= -0.05 ? 1 : -1;
    h.g += clamp(i - h.g, -dt * 3.6, dt * 3.6);
    const G = (h.gait = gaitAt(h.g, h.lead)),
      turning = Math.abs(h.w) > 0.25 && h.v < 12,
      amp = clamp(Math.max(h.v / 11, turning ? 0.55 : 0));
    b.amp += (amp - b.amp) * ease(9, dt);
    b.run = clamp(h.g / 3);
    const stride = (2 * LEG * Math.sin(Math.min(1.5, G.stride * Math.max(0.25, b.amp)))) / G.duty,
      f1 = Math.min(3, Math.max(h.v / (stride * k), turning ? 0.95 : 0)),
      k0 = h.k;
    if (!h.air) h.k += f1 * dt;
    b.ph = h.k * TAU;
    if (b.amp > 0.2 && !h.air)
      for (const n in G.at) if (Math.floor(h.k + G.at[n]) !== Math.floor(k0 + G.at[n])) hoof(b, n, 0.35 + 0.22 * h.g);
    // ---- and how it holds itself
    h.land = Math.max(0, (h.land || 0) - dt * 3.2);
    h.flight = (h.flight || 0) + ((h.air ? 1 : 0) - (h.flight || 0)) * ease(h.air ? 16 : 12, dt);
    h.rear = Math.max(0, h.rear - dt);
    const r = h.rear > 0 ? Math.sin(clamp((1.5 - h.rear) / 1.5) * Math.PI) ** 0.7 : 0,
      fall = h.air ? clamp(h.vy / LEAP, -1.2, 1) : 0;
    h.fall = (h.fall || 0) + (fall - (h.fall || 0)) * ease(14, dt);
    const buck = b === on && wild ? wild.kick : 0;
    const pitch = -Math.atan(h.slope) * (1 - h.flight) - h.fall * 0.42 * h.flight - r * 0.82 - clamp(h.pull || 0, -0.9, 0.5) * 0.09 + buck; // prettier-ignore
    h.pitch += (pitch - h.pitch) * ease(buck ? 20 : r ? 9 : 12, dt);
    h.roll += (clamp(-h.w * h.v * 0.0032, -0.26, 0.26) - h.roll) * ease(5, dt);
    for (const n in h.feet) {
      const u = n[3] === "f" ? 5.2 * k : -7.4 * k,
        v = n[4] === "l" ? 2 * k : -2 * k,
        y = near ? clamp((gy(u, v) - h.y) / k, -7, 7) : (h.slope * u) / k;
      h.feet[n] += ((h.flight > 0.3 ? 0 : y) - h.feet[n]) * ease(20, dt);
    }
    // (in the air the forelegs are folded up and the hind ones trail, and then they reach for the ground, one pair after the other)
    const a = h.flight,
      j = clamp(0.5 - h.fall * 0.5),
      fore = [mix([-0.5], [-0.95], smooth(clamp((j - 0.5) * 2)))[0], mix([0.34], [0.3], j)[0], 1.5 - 1.3 * j],
      hind = [mix([-0.95], [-0.62], smooth(clamp(j * 2)))[0], mix([-0.52], [0.06], smooth(j))[0], 1.1 - 0.9 * j],
      paw = Math.sin(T * 9) * 0.1,
      L = {};
    if (a > 0.01) {
      L.legfl = [a, 0, fore[0] + 0.05 * h.lead, fore[1] + 0.07 * h.lead, fore[2]];
      L.legfr = [a, 0, fore[0] - 0.05 * h.lead, fore[1] - 0.07 * h.lead, fore[2]];
      L.legbl = [a, 0, hind[0], hind[1] + 0.03, hind[2]];
      L.legbr = [a, 0, hind[0], hind[1] - 0.03, hind[2]];
    } else if (r > 0.02) {
      const q1 = clamp(r * 1.6);
      L.legfl = [q1, 0, -0.62 + paw, 0.42 - paw, 1.1];
      L.legfr = [q1, 0, -0.7 - paw, 0.32 + paw, 1.3];
    } else if (buck > 0.05) {
      const q1 = clamp(buck * 4);
      L.legbl = [q1, 0, -0.75, -0.72, 1.2];
      L.legbr = [q1, 0, -0.7, -0.66, 1.2];
    }
    // the neck: into the bend, out long at a gallop, up on the way to a stop, down in the grass
    const fast = clamp((h.v - 60) / 70);
    h.neck += (clamp(h.w * 0.34 + (to === undefined ? 0 : d * 0.12), -0.6, 0.6) + h.look - h.neck) * ease(4, dt);
    const gz = smooth(clamp(h.graze)),
      chew = gz * 0.05 * Math.sin(T * 5.2 + h.k0 * 9),
      nod = fast * 0.07 * Math.sin(b.ph + 1),
      lift = clamp(-(h.pull || 0), 0, 0.8) * 0.3 + r * 0.25;
    b.how = {
      gait: G,
      tilt: [h.pitch, h.roll, -0.9 * h.land - (r ? -3.2 * r : 0) - Math.abs(h.slope) * 0.7 + (buck ? 1.6 * Math.abs(buck) * 2 : 0) - gz * 0.9], // prettier-ignore
      feet: h.feet,
      legs: L,
      turns: {
        neck: [
          0.3 * fast -
            lift +
            2.02 * gz +
            nod +
            0.5 * h.slope * (1 - gz) * 0.5 -
            a * h.fall * 0.15 +
            (b === on && VIEW.how === "eyes" ? 0.24 : 0), // (out of my own eyes I see over it)

          h.neck * 0.6,
          0,
        ],
        head: [-0.16 * fast + lift * 0.9 - 0.8 * gz + chew - nod * 0.6, h.neck * 0.5, 0],
        // (ears: forward at what it looks at, flat when it is cross)
        earl: [h.scared > 0 || buck ? -0.7 : 0.12, 0, 0],
        earr: [h.scared > 0 || buck ? -0.7 : 0.12, 0, 0],
        // (+: up and out behind it)
        tail: [0.75 * clamp((h.v - 30) / 90) + a * 0.3 + r * 0.4, 0, 0],
      },
      bare: known(h.c) && !young ? null : ["saddle", "bridle"],
    };
  };
  // ---- a hoof comes down
  const hoof = (b, n, hard) => {
    const d = d2(b, A.st.me);
    if (d > 200) return;
    const k = b.k,
      u = n[3] === "f" ? 7.4 * k : -5.6 * k,
      v = n[4] === "l" ? 2 * k : -2 * k,
      f = fwd(b.yaw),
      x = b.x + f[0] * u + f[2] * v,
      z = b.z + f[2] * u - f[0] * v,
      y = ground(x, z, b.h.y + 8),
      wet = y < B3_ISLES.SEA - 0.2,
      P = MAINLAND.PLAN.pier,
      kind = wet ? "water" : z > P.z - 20 && z < 640 && Math.abs(x - P.x) < 20 && y > 150 && z < P.from + 6 ? "wood" : Math.abs(b.h.slope) > 0.55 ? "rock" : "turf"; // prettier-ignore
    const size = b.size / SIZE;
    SOUND.hoof(kind, hard, (b === on ? 1 : 0.75) * clamp(1 - d / 200) ** 1.5, size);
    if (!wet && hard < 0.55) return;
    const m = wet ? 7 : hard > 0.85 ? 4 : 2;
    for (let i = 0; i < m && bits.length < 260; i++) {
      const s = wet ? rnd(6, 20) : rnd(3, 12);
      const a = b.yaw + Math.PI + rnd(-1.3, 1.3);
      bits.push({
        p: [x, Math.max(y, wet ? B3_ISLES.SEA : y) + 0.4, z],
        v: [
          Math.sin(a) * s + f[0] * b.h.v * 0.15,
          wet ? rnd(9, 24) : rnd(1.5, 7),
          Math.cos(a) * s + f[2] * b.h.v * 0.15,
        ],
        t: 0,
        l: wet ? rnd(0.35, 0.7) : rnd(0.5, 1.3),
        w: wet ? 1 : 0,
      });
    }
  };
  const snort = (b, v = 1) => SOUND.snort(clamp(1 - d2(b, A.st.me) / 160) * v, b.size / SIZE),
    whinny = (b, v = 1) => SOUND.whinny(clamp(1.15 - d2(b, A.st.me) / 420) * v, SIZE / b.size);

  // ---- getting on, and off
  const clean = () => {
    const m = A.st.me;
    m.deck = m.astride = null;
    m.live = {};
    on = from = rec = wild = null;
    off = false;
    up = 0;
  };
  const mount = b => {
    const m = A.st.me;
    H.stow();
    on = b;
    up = 0;
    push = 0;
    was = true;
    from = [m.x, m.y, m.z, m.yaw];
    off = false;
    calls = 0;
    m.act = "";
    m.actK = 0;
    m.up = m.uv = 0;
    m.mv = null;
    Object.assign(b.h, { graze: 0, goal: null, look: 0, scared: 0 });
    if (known(b.h.c)) {
      if (S().ride !== b.h.c) ((S().ride = b.h.c), H.keep());
      if (!S().rode) {
        S().rode = 1;
        H.keep();
        H.log("Rode across the mainland on " + name(b) + ".");
        H.toast(
          HANDS.phone || document.body.classList.contains("touch")
            ? "Point where you want to go, and hurry to gallop. Jump jumps, and standing still it does something else."
            : "Point where you want to go. Run to gallop, jump to jump. Standing still, jump does something else.",
          name(b),
        );
      }
    } else {
      wild = { t: 0, tip: 0, v: 0, kick: 0, need: 5.5 + COATS[b.h.c].shy * 1.5 };
      whinny(b);
      H.toast("Lean against it, left and right, till the fight goes out of it.", "Hold on");
    }
    SOUND.leather(0.5);
  };
  const down = thrown => {
    const m = A.st.me,
      b = on,
      f = b.yaw;
    clean();
    for (const a of [1.57, -1.57, 3.1, 0]) {
      const x = b.x + Math.sin(f + a) * 9,
        z = b.z + Math.cos(f + a) * 9;
      if (a && (Math.abs(ground(x, z) - b.y) > 9 || A.blocked(Object.assign({}, m, { x: 1e6, z: 1e6, y: b.y }), x, z)))
        continue;
      m.x = x;
      m.z = z;
      break;
    }
    m.y = ground(m.x, m.z, b.y + 12);
    m.up = thrown ? 14 : 5;
    m.uv = thrown ? 20 : -3;
    m.yaw = m.want = f;
    m.mv = null;
    b.h.spot = [b.x, b.z];
    b.h.far = 26;
    b.h.rest = 3;
  };
  // where I sit, or am on my way to
  const sit = dt => {
    const m = A.st.me,
      b = on,
      h = b.h,
      g = h.g,
      trot = clamp(1 - Math.abs(g - 1) * 1.6) * b.amp,
      ride = clamp((g - 1.4) / 1.6);
    up = Math.min(1, up + dt * 2.1);
    rec = A.bodyOf(b);
    // (up and down with every other beat of a trot; over the withers at a gallop, off the saddle, and quiet; back when it stops)
    const e = ease(14, dt),
      post = trot * Math.max(0, Math.sin(b.ph + 0.7)) * 1.5,
      lean = 0.03 + trot * 0.12 + ride * 0.34 + h.flight * (0.18 + 0.25 * h.fall) - Math.min(0, h.pull || 0) * -0.3 - (h.rear > 0 ? -0.45 : 0) + h.pitch * -0.75 + (cheer > 0 ? 0.42 : 0) + (wild ? -wild.kick * 0.9 : 0); // prettier-ignore
    seat.y += (post + ride * 0.9 + h.flight * 0.8 - h.land * 0.9 - seat.y) * e;
    seat.lean += (clamp(lean, -0.5, 0.75) - seat.lean) * ease(9, dt);
    seat.roll += ((wild ? wild.tip * 0.5 : clamp(-h.w * h.v * 0.0035, -0.3, 0.3)) - seat.roll) * ease(6, dt);
    const M = b3Ride(rec, m.name, m.k),
      k = smooth(up);
    M[13] += seat.y * b.k;
    if (up < 1) {
      // (from beside it, in an arc)
      M[12] = from[0] + (M[12] - from[0]) * k;
      M[14] = from[2] + (M[14] - from[2]) * k;
      M[13] = from[1] + (M[13] - from[1]) * Math.min(1, k * 1.25) + Math.sin(k * Math.PI) * 4;
    }
    m.deck = M;
    m.astride = up > 0.35 ? [seat.lean, seat.roll] : null;
    m.x = b.x;
    m.z = b.z;
    m.y = b.y + 15;
    m.yaw = m.want = b.yaw;
    m.up = m.uv = m.amp = m.run = 0;
    m.act = "";
    m.actK = 0;
    m.look = undefined;
    // both hands on the reins, before the saddle and above the mane
    if (up > 0.7)
      for (const q of [1, -1]) {
        // (the right one comes off them for a pat on the neck, and is back soon)
        const pats = q < 0 && cheer > 0,
          p = pats ? b3.at(rec.M, bodyAt([-2.3, 22 + 1.1 * Math.abs(Math.sin(cheer * 7)), 7.6])) : hands(q);
        GRIP.to(m, q, p, clamp((up - 0.7) * 4));
      }
  };
  const hands = s => {
    const h = on.h,
      g = Math.sin(on.ph + 1) * 0.35 * clamp(h.g - 1);
    return b3.at(rec.M, bodyAt([s * 1.5, 25.1 + seat.y * 0.5, 5.0 + 1.3 * clamp(h.g - 2) + g]));
  };
  // a place on the body, or on any of its parts, as it is posed just now
  const partAt = (i, v) => {
    const w = rec.pose.L[i];
    return [0, 1, 2].map(a => w.m[a * 3] * v[0] + w.m[a * 3 + 1] * v[1] + w.m[a * 3 + 2] * v[2] + w.o[a]);
  };
  const bodyAt = v => partAt(0, v);

  // ---- riding
  const drive = (dx, dz, run, dt) => {
    if (!on) return false;
    const b = on,
      h = b.h,
      l = Math.min(1, Math.hypot(dx, dz)),
      go = l > 0.12 && up > 0.6,
      jump = A.keys.has("Space") || !!A.st.hop,
      C = COATS[h.c],
      wind = 12 * C.wind * (1 + 1.3 * bond(b));
    if (wild) {
      bucks(dx, dz, dt);
      if (on) sit(dt);
      return true;
    }
    push = go ? push + dt : 0;
    // as fast as it is asked: a gentle push is a walk; a long one a canter; and with wind in it, all it has
    let v = 0;
    if (off) v = 0;
    else if (go) {
      const hurry = run && !h.blown;
      v = (hurry ? PACE[3] : l < 0.55 ? PACE[0] : push > 1.1 || h.v > 60 ? PACE[2] : PACE[1]) * C.quick;
    }
    if (h.v > 104) h.wind = Math.max(0, h.wind - dt / wind);
    else h.wind = Math.min(1, h.wind + dt * (h.v > 62 ? 0.07 : 0.16));
    if (h.wind <= 0 && !h.blown) ((h.blown = true), snort(b, 1.2));
    if (h.blown && h.wind > 0.4) h.blown = false;
    const to = go && !off ? Math.atan2(dx, dz) : undefined,
      back = to !== undefined && Math.abs(A.turn(to - b.yaw)) > 2.4;
    // jump: over whatever there is. And standing still it rises
    if (jump && !was && up >= 1) {
      // (not where it would come down far below)
      const deep = l => b.y - ground(b.x + Math.sin(b.yaw) * l, b.z + Math.cos(b.yaw) * l, h.y + 9) > 46;
      if (h.v > 22 && !h.air && (deep(h.v * 0.75) || deep(h.v))) {
        h.v *= 0.5;
        snort(b, 1.3);
      } else if (h.v > 22 && !h.air) {
        leap(b);
      } else if (!h.air && h.v < 8 && !h.rear) {
        h.rear = 1.5;
        whinny(b, 0.9);
      }
    }
    was = jump;
    if (h.rear > 0) v = 0;
    // (left alone for a while, it has a bite to eat with somebody on its back)
    h.idle = go || h.air || h.rear ? 0 : (h.idle || 0) + dt;
    h.graze += ((h.idle > 9 && h.idle % 21 > 9 && h.v < 1 ? 1 : 0) - h.graze) * ease(2, dt);
    h.look = h.idle > 2 ? 0.3 * Math.sin(T * 0.31) * Math.sin(T * 0.17) : 0;
    const x = b.x,
      z = b.z;
    step(b, { to, v, hard: back || off }, dt);
    // (the way one has come together counts)
    const q = known(h.c),
      far = Math.hypot(b.x - x, b.z - z);
    if (q) {
      q.b = Math.min(1, q.b + far / 60000);
      q.far = Math.round(((q.far || 0) + far / 10) * 10) / 10;
    }
    if (off && h.v < 5 && !h.air) return (down(), true);
    sit(dt);
    if (T - A.touch() > 1.3 && !HEADSET.on && h.v > 6)
      A.st.yaw += A.turn(b.yaw + Math.PI - A.st.yaw) * ease(0.7 + h.v * 0.009, dt);
    return true;
  };
  // one that has never had anybody on its back
  const bucks = (dx, dz, dt) => {
    const b = on,
      h = b.h,
      w = wild,
      // (left and right, as the picture has them)
      side = clamp(dx * Math.cos(A.st.yaw) - dz * Math.sin(A.st.yaw), -1, 1);
    w.t += dt;
    const k = clamp(1.15 - w.t / w.need) * clamp(w.t * 2),
      p = w.t * 7.4;
    w.kick = Math.sin(p) * 0.42 * k;
    w.side = Math.sin(w.t * 1.7 + h.k0 * 6) + 0.6 * Math.sin(w.t * 2.9);
    // (gently to begin with: one has to find out first what there is to do)
    w.v += (w.side * 1.25 * k * clamp(w.t / 2.2) + w.tip * 1.1 - side * 3.4) * dt;
    w.v *= Math.exp(-dt * 1.3);
    w.tip += w.v * dt;
    if (Math.floor(p / Math.PI) !== Math.floor((p - dt * 7.4) / Math.PI))
      for (const n of ["legfl", "legbr"]) hoof(b, n, 1);
    step(b, { to: b.yaw + Math.sin(w.t * 1.3 + h.k0 * 9) * 1.4, v: 26 * k }, dt);
    if (Math.abs(w.tip) > 1 && up >= 1) {
      whinny(b);
      H.toast("It wasn't ready. Neither were you. Have another go, it hasn't gone far.", "Thrown");
      down(true);
      h.calm = 0.55;
      h.scared = 2.5;
      return;
    }
    if (w.t > w.need) {
      wild = null;
      h.calm = 1;
      cheer = 1.6;
      befriend(b);
    }
  };
  const befriend = b => {
    const q = COATS[b.h.c];
    S().horses.push({ c: b.h.c, b: 0.15 });
    S().ride = b.h.c;
    H.keep();
    SOUND.chime();
    snort(b);
    H.log("Made friends with a horse on the mainland. This one is called " + q.name + ".");
    H.toast(q.say + " Whistle, and you'll be heard.", q.name);
  };

  // ---- what they do by themselves
  const mind = (b, dt) => {
    const h = b.h,
      m = on || A.st.me,
      d = d2(b, A.st.me),
      mine = !!known(h.c) && b.size > SIZE * 0.8,
      fast = on ? on.h.v : mind.fast || 0,
      me = Math.atan2(A.st.me.x - b.x, A.st.me.z - b.z);
    h.scared = Math.max(0, h.scared - dt);
    h.rest -= dt;
    let to,
      v = 0,
      graze = 0;
    h.look = 0;
    if (calls > 0 && h.c === S().ride && mine) {
      // called: it comes, and stops beside me
      calls -= dt;
      if (d < 17) {
        calls = 0;
        snort(b);
        h.spot = [b.x, b.z];
        h.rest = 8;
      } else {
        to = me;
        // (no way to me from where it is: from somewhere else, then)
        h.lost = h.stuck || h.v < 6 ? (h.lost || 0) + dt : Math.max(0, (h.lost || 0) - dt);
        if (h.lost > 1.6) ((h.lost = 0), nearer(b, 70, 120));
        v = d > 120 ? PACE[3] : d > 50 ? PACE[2] : d > 28 ? PACE[1] : PACE[0];
      }
    } else if (!mine && h.scared > 0) {
      to = me + Math.PI + 0.5 * Math.sin(h.k0 * 20);
      v = PACE[3] * 0.85;
      h.calm = Math.max(0, h.calm - dt * 0.3);
    } else if (!mine && d < 95) {
      // somebody comes. Slowly is well and good; at a run it is not
      const shy = COATS[h.c].shy;
      if (fast > 30 && d < 42 + 20 * shy && h.calm < 0.95) {
        for (const q of all)
          if (q !== on && !known(q.h.c) && d2(q, b) < 130) ((q.h.scared = rnd(2.2, 3.6)), (q.h.goal = null));
        whinny(b, 0.8);
      } else {
        if (d < 48 && fast < 26) h.calm = Math.min(1, h.calm + (dt * (fast < 4 ? 0.2 : 0.07)) / (0.5 + shy));
        h.look = clamp(A.turn(me - b.yaw), -1.1, 1.1);
        // (not sure yet: a step away for every step nearer)
        if (d < 24 && h.calm < 0.4 && fast > 5) ((to = me + Math.PI * 0.8), (v = PACE[0]));
        else if (h.calm > 0.7 && d > 15 && d < 36 && fast < 3) ((to = me), (v = PACE[0] * 0.7));
        else graze = h.calm > 0.5 && fast < 3 && d > 20 ? 0.6 : 0;
      }
    } else if (h.goal) {
      to = Math.atan2(h.goal[0] - b.x, h.goal[1] - b.z);
      v = h.trot ? PACE[1] : PACE[0] * 0.8;
      if (Math.hypot(h.goal[0] - b.x, h.goal[1] - b.z) < 7 || h.stuck || (h.long -= dt) < 0)
        ((h.goal = null), (h.rest = rnd(5, 18)));
    } else if (h.rest < 0) {
      const a = Math.random() * TAU,
        // (a foal goes where its mother is, and not always at a walk)
        o = h.of || { x: h.spot[0], z: h.spot[1] },
        l = Math.sqrt(Math.random()) * (h.of ? 20 : h.far),
        x = o.x + Math.cos(a) * l,
        z = o.z + Math.sin(a) * l;
      h.rest = 3;
      if (ground(x, z) > B3_ISLES.SEA + 1 && Math.abs(ground(x, z) - b.y) < 24) {
        h.goal = [x, z];
        h.long = 14;
        h.trot = Math.random() < (h.of ? 0.6 : 0.08);
      }
      if (Math.random() < 0.2) snort(b, 0.6);
    } else graze = h.rest > 1.2 && Math.sin(h.k0 * 40 + T * 0.13) > -0.55 ? 1 : 0;
    h.graze += (graze - h.graze) * ease(v ? 5 : 1.7, dt);
    if (h.graze > 0.25 && v > 1) v = Math.min(v, 4);
    step(b, { to, v }, dt);
  };
  // I stand beside one and hold out a hand
  const hand = b => {
    const m = A.st.me,
      h = b.h;
    m.look = Math.atan2(b.x - m.x, b.z - m.z);
    const f = fwd(b.yaw),
      p = [b.x + f[0] * 8, b.y + 15.5, b.z + f[2] * 8],
      u = norm(sub(p, [m.x, m.y + m.size * 0.5, m.z]));
    GRIP.hold(m, 0, [m.x + u[0] * m.size * 0.42, m.y + m.size * 0.55, m.z + u[2] * m.size * 0.42], 1.5);
    const q = known(h.c);
    h.rest = Math.max(h.rest, 4);
    h.goal = null;
    if (q) {
      if (!(h.patted > T)) q.b = Math.min(1, q.b + 0.02);
      h.patted = T + 25;
      cheer = 0;
      for (let i = 0; i < 3; i++) H.heart?.(b);
      snort(b, 0.8);
    } else if (h.calm < 0.35) {
      h.calm = Math.max(0, h.calm - 0.05);
      h.goal = [b.x - f[0] * -14 * Math.sin(1), b.z + f[0] * 14];
      h.long = 3;
      H.toast("It isn't sure of you. Stand still for a while.");
    } else {
      h.calm = Math.min(1, h.calm + 0.3);
      snort(b, 0.9);
      if (h.calm >= 1) H.toast("It breathes into your hand. You could try.", "A wild horse");
    }
  };
  // (from where nobody looks, if it is too far off to be there soon or has found no way: a place from which there is one)
  const nearer = (b, l0, l1) => {
    const m = A.st.me;
    for (let i = 0; i < 60; i++) {
      const a = A.st.yaw + rnd(-0.9, 0.9) * (1 + i / 20),
        l = rnd(l0, l1) * (1 - i / 120),
        x = m.x + Math.sin(a) * l,
        z = m.z + Math.cos(a) * l,
        y = ground(x, z);
      if (y < B3_ISLES.SEA + 1 || Math.abs(y - m.y) > 50) continue;
      // (walked from there to me, in steps)
      const q = { x, z, y, r: b.r, h: { y, air: 0 } };
      let ok = true;
      for (let s = 12; ok && s < l - 12; s += 12) {
        const u = m.x + Math.sin(a) * (l - s),
          v = m.z + Math.cos(a) * (l - s);
        ok = clear(q, u, v);
        ((q.x = u), (q.z = v), (q.y = q.h.y = ground(u, v, q.y + 14)));
      }
      if (!ok) continue;
      Object.assign(b, { x, z, y, yaw: a + Math.PI, live: {} });
      Object.assign(b.h, { y, v: 60, air: 0, g0: y });
      return;
    }
  };
  const whistle = () => {
    const b = all.find(b => b.h.c === S().ride && b.size > SIZE * 0.8),
      m = A.st.me;
    if (!b) return;
    SOUND.fingers();
    calls = 22;
    b.h.goal = null;
    if (d2(b, m) > 260) nearer(b, 130, 210);
    setTimeout(() => AWAY.id === "mainland" && whinny(b), 700);
  };
  // what there is to do, for the buttons: o.act, and o.fish if nobody has taken it
  const offer = o => {
    if (on) {
      o.fish = o.deck = null;
      if (wild || up < 1) return ((o.act = null), true);
      o.act = off ? ["Whoa…", () => {}] : ["Get off", () => (off = true)];
      o.fish = TIDERUN.offer(on) || ["Pat " + name(on), pat];
      return true;
    }
    const m = A.st.me;
    if (m.up || m.deck) return false;
    const b = all.filter(b => b.size > SIZE * 0.8 && d2(b, m) < 16.5).sort((a, b) => d2(a, m) - d2(b, m))[0];
    if (b && !o.act) {
      const q = known(b.h.c);
      if (q || b.h.calm >= 1) o.act = Object.assign(["Get on", () => mount(b)], { on: b });
      if (!o.fish) o.fish = Object.assign([q ? "Pat " + name(b) : "Hold out a hand", () => hand(b)], { on: b });
    }
    const r = all.find(b => b.h.c === S().ride && known(b.h.c));
    if (!b && !o.fish && r && d2(r, m) > 32 && !(calls > 0)) o.fish = ["Whistle", whistle];
    return false;
  };
  const pat = () => {
    const q = known(on.h.c);
    if (!(on.h.patted > T) && q) q.b = Math.min(1, q.b + 0.02);
    on.h.patted = T + 25;
    cheer = 1.5;
    snort(on, 0.7);
  };
  const begin = () => {
    all = [];
    bits = [];
    if (on) clean();
    calls = 0;
    TIDERUN.begin();
  };
  // (as soon as the model is here)
  const gather = () => {
    if (all.length || !dress()) return;
    S().horses.forEach((q, i) => {
      if (!COATS[q.c]) return;
      const c = Math.cos(RAIL.yaw),
        s = Math.sin(RAIL.yaw),
        // (the one I ride stands first)
        n = q.c === S().ride ? 0 : i + 1,
        b = born(q.c, RAIL.x + c * n * 15, RAIL.z - s * n * 15 + 8, RAIL.yaw + Math.PI + rnd(-0.3, 0.3));
      if (b) b.h.far = 12;
    });
    for (const [x, z, w, L] of WILD) {
      let mare = null;
      L.forEach((c, i) => {
        const foal = c.endsWith("+"),
          n = c.replace("+", "");
        if (known(n) && !foal) return;
        const a = i * 2.3 + x,
          b = born(
            n,
            x + Math.cos(a) * 22,
            z + Math.sin(a) * 22,
            a * 3,
            foal ? SIZE * 0.56 : SIZE * (1 - 0.02 * (i % 3)),
          );
        if (!b) return;
        b.h.spot = [x, z];
        b.h.far = w;
        if (foal) b.h.of = mare || { x, z };
        else if (!mare) mare = b;
      });
    }
  };
  const tick = dt => {
    T += dt;
    gather();
    cheer = Math.max(0, cheer - dt);
    const m = A.st.me;
    for (const b of all) if (b !== on && d2(b, m) < 700) mind(b, dt);
    // (how fast I go. Whoever has just been put somewhere hasn't run there)
    const v = Math.hypot(m.x - (mind.x ?? m.x), m.z - (mind.z ?? m.z)) / Math.max(dt, 0.001);
    mind.fast = v > 200 ? 0 : (mind.fast || 0) + (v - (mind.fast || 0)) * ease(8, dt);
    mind.x = m.x;
    mind.z = m.z;
    for (const q of bits) {
      q.t += dt;
      q.v[1] -= (q.w ? 60 : 9) * dt;
      const k = Math.exp(-dt * (q.w ? 0.6 : 2.6));
      for (let a = 0; a < 3; a++) ((q.v[a] *= a === 1 && q.w ? 1 : k), (q.p[a] += q.v[a] * dt));
    }
    bits = bits.filter(q => q.t < q.l);
    TIDERUN.tick(dt, on && !wild && up >= 1 ? on : null);
    gauge();
  };
  // how much wind it has left: seen only while there is something to see
  let bar = null;
  const gauge = () => {
    // (a thumb has its jump button on a horse too)
    document.body.classList.toggle("riding", !!on && !wild);
    const v = on && !wild && (on.h.wind < 0.97 || on.h.v > 104);
    if (!bar) {
      if (!v) return;
      bar = document.createElement("div");
      bar.id = "windleft";
      bar.setAttribute("role", "img");
      bar.append(document.createElement("i"));
      document.body.append(bar);
    }
    bar.hidden = !v;
    if (!v) return;
    bar.ariaLabel = "Wind: " + Math.round(on.h.wind * 10) * 10 + " of 100";
    bar.classList.toggle("blown", !!on.h.blown);
    bar.firstChild.style.transform = "scaleX(" + on.h.wind.toFixed(3) + ")";
  };
  // ---- a strap: from one place to another
  let strap0 = null;
  const strap = (s, p, q, w) => {
    if (!strap0) {
      const M = new B3Mesh();
      M.box(0, -0.5, 0.5, 1, 1, 1, b3.hex(0x6a3c24), 0, 0);
      strap0 = A.R.mesh(M.data());
    }
    const d = sub(q, p),
      l = Math.hypot(...d) || 1e-3,
      z = mul(d, 1 / l),
      x = norm(b3.cross([0, 1, 0], z)),
      y = b3.cross(z, x);
    s.world.push({ m: strap0, M: new Float32Array([x[0] * w, x[1] * w, x[2] * w, 0, y[0] * w, y[1] * w, y[2] * w, 0, d[0], d[1], d[2], 0, p[0], p[1], p[2], 1]) }); // prettier-ignore
  };
  const reins = (s, r, h1, h2, sag) => {
    const i = r.pose.L.findIndex(q => q[0].startsWith("head")),
      w = r.pose.L[i];
    if (!w) return;
    const at = v => b3.at(r.M, [0, 1, 2].map(a => w.m[a * 3] * v[0] + w.m[a * 3 + 1] * v[1] + w.m[a * 3 + 2] * v[2] + w.o[a])); // prettier-ignore
    for (const [q, to] of [
      [1, h1],
      [-1, h2],
    ]) {
      // prettier-ignore
      const a = at([q * 1.5, 21.2, 18.5]);
      let p = a;
      for (let n = 1; n <= 4; n++) {
        const t = n / 4,
          c = add(mix(a, to, t), [0, -Math.sin(t * Math.PI) * sag, 0]);
        strap(s, p, c, 0.32);
        p = c;
      }
    }
  };
  const scene = (s, out) => {
    TIDERUN.scene(s, out, on);
    for (const q of bits) {
      const k = q.t / q.l;
      if (q.w) out.dot(q.p, 0.55 * (1 - k * 0.5), mix(s.env.fogC, [1, 1, 1], 0.6), 0.8 * (1 - k), { s: 0, add: 0 });
      else out.dot(q.p, 0.9 + k * 3.4, mix(s.env.fogC, [0.72, 0.62, 0.48], 0.6), 0.22 * (1 - k), { s: 0, add: 0 });
    }
    // (I hold the reins; and the horse that carries me is drawn as it was when I was put on it, or I would float)
    if (on && rec && up > 0.6) {
      const j = s.mons.findIndex(q => q.who === on.id);
      if (j >= 0) s.mons[j] = rec;
      const me = s.mons.find(q => q.who === A.st.me.id);
      const p = i => (me && !(cheer && i) ? DRAWN.hands(me, i) : hands(i ? -1 : 1));
      reins(s, rec, p(0), p(1), 1.6 * (1 - 0.6 * clamp(on.h.v / 120)));
    }
  };
  // ---- from where I see it: behind, low, and the faster the further back and the wider
  const view = { far: 54, fov: 0.84, y: 0 };
  const eye = () => {
    if (!on || VIEW.how === "eyes" || HEADSET.on) return null;
    const st = A.st,
      b = on,
      h = b.h,
      q = clamp((h.v - 40) / 95),
      e = clamp(st.pitch + 0.07, -0.25, 1.1),
      tall = A.cv.height > A.cv.width,
      far = (tall ? 76 : 50 + 9 * q) * clamp(st.zoom, 0.5, 2),
      dt = clamp(T - (view.t ?? T), 0, 0.1);
    view.t = T;
    view.fov += (0.86 + 0.2 * q - view.fov) * ease(2.5, dt);
    view.y = Math.abs(view.y - h.y) > 60 ? h.y : view.y + (h.y - view.y) * ease(h.air ? 5 : 9, dt);
    // (a little to the side it turns to, so that one sees round the bend)
    const c = [b.x, view.y + 21, b.z],
      p = add(c, [Math.sin(st.yaw) * Math.cos(e) * far, Math.sin(e) * far, Math.cos(st.yaw) * Math.cos(e) * far]),
      f = fwd(b.yaw);
    p[1] = Math.max(p[1], ground(p[0], p[2]) + 4);
    p[1] += 0.18 * Math.sin(b.ph) * clamp(h.g - 1);
    return { eye: p, to: add(c, [f[0] * 10 * q, -0.5, f[2] * 10 * q]), fov: view.fov, focus: far, see: true };
  };
  // ---- for friends who are over: which horse, where, and how it goes
  const r2 = v => Math.round(v * 100) / 100,
    KEYS = Object.keys(COATS).filter(c => !COATS[c].ghost);
  const place = () => {
    if (AWAY.id !== "mainland") return 0;
    const b = on || all.find(b => b.h.c === S().ride && known(b.h.c) && d2(b, A.st.me) < 200);
    if (!b) return 0;
    const h = b.h;
    return [KEYS.indexOf(h.c), r2(b.x), r2(b.y), r2(b.z), r2(b.yaw), r2(h.v), h.air ? r2(h.vy) : 0, h.air ? 1 : h.rear > 0 ? 2 : h.graze > 0.5 ? 3 : 0, b === on && up > 0.5 ? 1 : 0]; // prettier-ignore
  };
  const LIM = [[0, KEYS.length - 1], [-2400, 2400], [-60, 1200], [-2400, 2400], [-1e4, 1e4], [0, 200], [-400, 120], [0, 3], [0, 1]]; // prettier-ignore
  const seen = (p, q) => {
    if (!Array.isArray(q) || LIM.some(([a, c], i) => typeof q[i] !== "number" || !(q[i] >= a && q[i] <= c)) || q[0] % 1 || AWAY.id !== "mainland" || !dress()) { p.steed = null; return; } // prettier-ignore
    const n = KEYS[q[0]];
    if (!p.steed || p.steed.h.c !== n) {
      const was = all,
        herd = A.st.herd.length;
      p.steed = born(n, q[1], q[3], q[4]);
      // (it is theirs, and none of mine has to think of it)
      all = was.filter(b => b !== p.steed);
      A.st.herd.length = herd;
      p.steed.h.theirs = true;
    }
    p.steed.q = q;
  };
  const follow = (p, dt) => {
    const b = p.steed;
    if (!b) return;
    const q = b.q,
      h = b.h,
      k = ease(7, dt);
    if (Math.hypot(q[1] - b.x, q[3] - b.z) > 90) Object.assign(b, { x: q[1], z: q[3], yaw: q[4], live: {} });
    // (its own feet carry it: as fast as it goes over there, and a little nearer to where it is)
    h.graze += ((q[7] === 3 ? 1 : 0) - h.graze) * ease(2, dt);
    if (q[7] === 2 && !h.rear && !h.reared) ((h.rear = 1.5), (h.reared = true));
    if (q[7] !== 2) h.reared = false;
    if (q[7] === 1 && !h.air && !h.leapt) ((h.air = 0.01), (h.vy = Math.max(20, q[6])), (h.y += 0.3), (h.leapt = true));
    if (q[7] !== 1) h.leapt = false;
    h.v += (q[5] - h.v) * ease(8, dt);
    step(b, { to: q[4], v: q[5], hard: true }, dt);
    b.x += (q[1] + Math.sin(q[4]) * q[5] * 0.06 - b.x) * k;
    b.z += (q[3] + Math.cos(q[4]) * q[5] * 0.06 - b.z) * k;
    b.yaw += A.turn(q[4] - b.yaw) * k;
    b.how.bare = null;
    b.rider = q[8] && p.b ? Object.assign(b.rider && b.rider.name === p.b.name ? b.rider : { live: {} }, { name: p.b.name, size: p.b.size, K: p.b.K }) : null; // prettier-ignore
  };
  // true when it drew whoever rides it too
  const theirs = (s, p) => {
    const b = p.steed;
    if (!b || AWAY.id !== "mainland") return false;
    const rider = b.rider;
    b.v = b.h.v > 90 ? 45 : 0;
    b.air = 0;
    const r = A.bodyOf(b);
    s.mons.push(r);
    if (!rider) return false;
    const o = A.riderOf(b, r);
    s.mons.push(o);
    const c = i => b3.at(r.M, [i * 1.5, 25.1, 5.4]);
    reins(s, r, c(1), c(-1), 1.2);
    return true;
  };
  return {
    COATS,
    PACE,
    begin,
    end: () => {
      if (on) clean();
      all = [];
      bits = [];
      TIDERUN.begin();
      gauge();
    },
    tick,
    scene,
    drive,
    eye,
    offer,
    step,
    mount,
    down,
    whistle,
    place,
    seen,
    follow,
    theirs,
    start: h => {
      H = h;
      A = h.api;
      TIDERUN.start(h);
    },
    // one that belongs to nobody here, for whoever moves it themselves
    loose: (c, x, z, yaw) => {
      const was = all,
        n = A.st.herd.length;
      const b = born(c, x, z, yaw);
      all = was.filter(q => q !== b);
      A.st.herd.length = n;
      return b;
    },
    get on() {
      return on;
    },
    get all() {
      return all;
    },
    // (which way a wild one is throwing me, -1 to 1)
    get tip() {
      return wild ? wild.tip : 0;
    },
    get own() {
      return S().horses;
    },
  };
})();
