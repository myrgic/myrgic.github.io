// What the ground on the isles does under whoever walks on it, as the engine asks for it at every step (area/area.js): what one walks through, what is hollow, how deep one wades and where that ends, and where one goes under.
//   FOOTING.soft(name)            walked through: a cushion, a flower, whatever is no higher than a knee
//   FOOTING.hollow(p, b, x, z)    may b be at x, z though p stands there: a table one sits at, a house one is in. FOOTING.within(p, b): is b in it
//   FOOTING.open(x, z), .plunge(b, there, way)      water to dive into, and somebody does
//   FOOTING.under(x, z), .low(b), .drag(b), .raw(x, z), .lid(b, x, z, y)      below a landing stage; how deep one still stands; how the water holds one back; the height of the land itself; the rock over a cave
//   FOOTING.room(x, z)            dry, and nothing in the way: somebody could stand there
// For isles.js: FOOTING.start({A}).
"use strict";
const FOOTING = (() => {
  const I = B3_ISLES,
    SEA = I.SEA;
  let H;
  // (what is put out and is soft, or no higher than a knee, is walked through)
  const SOFT = new Set([
    "log",
    "w_picnic",
    "flower",
    "shrub",
    "obj_cushion",
    "obj_ball",
    "fs_stool",
    "vase",
    "balloons",
    "bonsai",
    "pot_palm",
    "signw",
  ]);
  return {
    start: h => {
      H = h;
    },
    // is there room for somebody to stand?
    room: (x, z) =>
      I.h(x, z) > SEA + 0.5 && !H.A.blocked(Object.assign({}, H.A.st.me, { x: 1e6, z: 1e6, y: undefined }), x, z),
    soft: n => SOFT.has(n),
    hollow: (p, b, x, z) =>
      p.table
        ? Math.hypot(x - p.x, z - p.z) < p.table + b.r &&
          Math.hypot(b.x - p.x, b.z - p.z) > Math.hypot(x - p.x, z - p.z)
        : INDOORS.hollow(p, b, x, z),
    // is b in this house, or in a wall of it?
    within: (p, b) => !p.table && INDOORS.within(p, b.x, b.z),
    // open water, where somebody who jumps off something ends up
    open: (x, z) =>
      !AWAY.on &&
      I.h(x, z) < SEA - 1.4 &&
      !I.L.some(i => GETABOUT.onDock(i, x, z) && (x - i.x) * i.dx + (z - i.z) * i.dz < i.end + 2),
    // (at the water, feet first; or already on the way down, from high up over deep water: then he dives)
    plunge: (b, there, { vx, vz }) => {
      // (the sea of the isles is no longer there where one has gone away to)
      if (SWIM.on || AWAY.on) return;
      // (only a try, before anybody can swim: shutIn)
      if (HOMEWARD.tries(there)) return;
      const y = b.y + b.up;
      if (!there) {
        const t = (Math.sqrt(b.uv * b.uv + 200 * Math.max(0, y - SEA)) + b.uv) / 100;
        if (y < SEA + 20 || [0.4, 0.7, 1].some(k => I.h(b.x + vx * t * k, b.z + vz * t * k) > SEA - 9)) return;
      }
      SWIM.leap(b, vx, vz, !there);
    },
    // the space below the boards of a landing stage is no way through for whoever wades (he climbs up on them); whoever is in there may come out
    under: (x, z) => {
      const m = H.A.st.me,
        on = (x, z) => I.L.some(i => GETABOUT.onDock(i, x, z) && (x - i.x) * i.dx + (z - i.z) * i.dz < i.end + 1);
      return !AWAY.on && m.y + m.up < -1.2 && I.h(x, z) < -1.2 && on(x, z) && !on(m.x, m.z);
    },
    // how deep he still stands, up to his waist, and how the water holds him back in there
    low: b => (AWAY.on ? -3 : SEA - SWIM.waist(b) - 0.8),
    drag: b =>
      AWAY.on || b.up > 0.5 || I.h(b.x, b.z) > SEA || b.y > SEA
        ? 1
        : 1 - 0.5 * Math.min(1, (SEA - b.y) / SWIM.waist(b)),
    raw: (x, z) => (AWAY.on ? (AWAY.here.raw ? AWAY.here.raw(x, z) : -99) : I.h(x, z)),
    // (nobody falls through the rock over a cave because it is too steep to stand on there)
    lid: (b, x, z, y) => {
      if (AWAY.on) return false;
      const i = I.L.find(i => i.cut && Math.hypot(x - i.x, z - i.z) < i.r * 1.2);
      if (!i) return false;
      const top = OLDLAND.over(i.id, x - i.x, z - i.z);
      return top > y + 12 && top > b.y - 5;
    },
  };
})();
