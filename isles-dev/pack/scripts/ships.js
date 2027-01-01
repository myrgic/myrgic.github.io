// The boats there are: every kind with its size, its speed and its places, the ones that are mine, and where one may lie.
//   SHIPYARD.SHIPS[kind]             the kinds. SHIPYARD.R0(kind): whether it is an open boat, that no one walks about in
//   SHIPYARD.boat, SHIPYARD.fleet    the one I took last, always the same object, and my others where I left them. take(o): o of the fleet is the one now
//   SHIPYARD.fits(x, z, kind)        whether one has room there. moor(kind, isle, side): one at its mooring off the landing stage; overBy(kind): how far over from it; cleared(o): o, or where it no longer lies in the way. aside(): all of mine go from where Captain Bill has his boat (ferry.js)
//   SHIPYARD.toHull(o, m), byMe(m)   how far m is from a hull, and the nearest of mine within a stride
// How a hull lies in the water and sails: sailing.js. Who gets in and out: boarding.js. What is on them and what they look like: boats.js, deck.js, rigging.js. It needs no start.
"use strict";
const SHIPYARD = (() => {
  const I = B3_ISLES;
  // long, wide: half her size; room: how much open water she wants about her; draught: how deep she lies; helm and seats: [across, along, the way they look, how, how high]
  const SHIPS = {
    rowboat: {
      name: "the rowboat",
      long: 12,
      wide: 5,
      room: 0,
      draught: 1.75,
      go: [26, 39],
      turn: 1.5,
      zoom: 1.6,
      cast: 15,
      aft: 10,
      lamps: [[2.4, 7.6, -13.2]],
      helm: [0, 2.4, Math.PI, "bench", 1.75],
      seats: [
        [0, -7.4, 0, "bench", 1.75],
        [0, 7.2, 0, "", 2.3],
      ],
    },
    // (one sail, and whoever has the tiller sits in the stern)
    skiff: {
      name: "the skiff",
      long: 18,
      wide: 6.4,
      room: 0,
      draught: 2.1,
      go: [38, 58],
      turn: 1.25,
      zoom: 1.95,
      cast: 17,
      aft: 15,
      lamps: [[2, 11, -19]],
      helm: [0, -10.6, 0, "bench", 2.1],
      seats: [
        [0, 1.4, 0, "bench", 1.8],
        [2.6, 7.5, 0.2, "", 2.6],
        [-2.8, -4.4, -0.2, "", 2.4],
      ],
    },
    // (nobody has her, and nobody goes aboard: she patrols an island, patrol.js. The places to sit are there because every boat has them)
    benchy: {
      name: "the tugboat",
      long: 29,
      wide: 14.5,
      room: 0,
      draught: 5.2,
      go: [32, 44],
      turn: 0.8,
      zoom: 2.4,
      cast: 20,
      aft: 26,
      lamps: [[0, 34, -4.5]],
      helm: [0, -4, 0, "", 13],
      seats: [[0, 12, 0, "", 12]],
    },
    sloop: {
      name: "the sloop",
      long: 34,
      wide: 11.5,
      room: 16,
      draught: 4.6,
      go: [48, 74],
      turn: 0.8,
      zoom: 2.7,
      cast: 24,
      aft: 32,
      lamps: [
        [8, 26, -34.7],
        [-8, 26, -34.7],
        [0, 15, -11],
      ],
      helm: [0, -23.6, 0, "helm", 17.5],
      seats: [
        [-3.4, 16.5, 0.3, "", 7.5],
        [3.6, -7, -0.5, "", 7.5],
        [0, 11.7, 0, "", 65.6],
      ],
    },
    brigantine: {
      name: "the brigantine",
      long: 46,
      wide: 13,
      room: 22,
      draught: 4.9,
      go: [43, 66],
      turn: 0.62,
      zoom: 3.2,
      cast: 26,
      aft: 43,
      lamps: [
        [9, 26, -45.7],
        [-9, 26, -45.7],
        [0, 15, -15.5],
      ],
      helm: [0, -30, 0, "helm", 17.5],
      seats: [
        [-3.6, 9.5, 0.3, "", 7.5],
        [4, -11.5, -0.5, "", 7.5],
        [0, -4.2, 0, "", 71.6],
        [0, 38, 0, "", 7.5],
        [-7, -29, -0.4, "", 17.5],
      ],
    },
    galleon: {
      name: "the galleon",
      long: 61,
      wide: 16,
      room: 29,
      draught: 5.2,
      go: [46, 72],
      turn: 0.46,
      zoom: 3.9,
      cast: 30,
      aft: 57,
      lamps: [
        [11, 26, -59.5],
        [-11, 26, -59.5],
        [0, 15, -22.5],
      ],
      helm: [0, -38, 0, "helm", 17.5],
      seats: [
        [-4.4, 14, 0.3, "", 7.5],
        [5, -9, -0.5, "", 7.5],
        [0, -16.2, 0, "", 69.6],
        [0, 50, 0, "", 7.5],
        [-9, -37, -0.4, "", 17.5],
        [6, 26, 0.6, "", 7.5],
      ],
    },
  };
  // How large each is on the isles, where somebody is 17 high. What is aboard (helm, seats, lamps, deck.js) stays in the ship's own measure and goes with her; how long and wide she is, how deep and how much water she wants are in the isles'
  for (const [n, k] of Object.entries({
    rowboat: 1.25,
    skiff: 1.4,
    benchy: 1.15,
    sloop: 1.5,
    brigantine: 1.75,
    galleon: 1.9,
  })) {
    const q = SHIPS[n];
    q.size = k;
    for (const v of ["long", "wide", "room", "draught", "aft"]) q[v] *= k;
    q.cast += q.wide * (1 - 1 / k);
    q.zoom *= k ** 0.7;
    q.go = q.go.map(v => v * k ** 0.4);
    q.turn *= k ** -0.3;
  }
  const R0 = k => !SHIPS[k].room; // (an open boat, that no one walks about in)
  const afloat = (kind, x, z, yaw) => ({ kind, x, z, yaw, v: 0, tr: 0, live: {} });
  // boat: the one I took last. fleet: my others, where I left them
  const fleet = [],
    boat = { kind: "rowboat", x: 0, z: 0, yaw: 0, v: 0, tr: 0, live: {} },
    fits = (x, z, k) => {
      const R = SHIPS[k].room;
      if (!SAILING.deep(x, z)) return false;
      if (!R) return true;
      for (let j = 0; j < 10; j++)
        if (I.h(x + Math.sin(j * 0.628) * R, z + Math.cos(j * 0.628) * R) > -4.2) return false;
      if (BOATS.inTheWay(x, z, SHIPS[k].wide + 1)) return false;
      return !I.L.some(i => {
        const u = (x - i.x) * i.dx + (z - i.z) * i.dz,
          v = (x - i.x) * i.dz - (z - i.z) * i.dx;
        return u > (i.quay || i.r * 0.84) && u < i.end + 6 + R * 0.45 && Math.abs(v) < I.dockHalf(i, u) + 1 + R * 0.6;
      });
    };
  const take = o => {
    const i = fleet.indexOf(o);
    if (i < 0) return;
    fleet[i] = afloat(boat.kind, boat.x, boat.z, boat.yaw);
    Object.assign(boat, o, { v: 0, tr: 0 });
  };
  // how far a hull is, and the nearest of mine within a stride
  const toHull = (o, m) => {
    const q = SHIPS[o.kind],
      s = Math.sin(o.yaw),
      c = Math.cos(o.yaw),
      x = m.x - o.x,
      z = m.z - o.z,
      u = Math.max(-q.long * 0.8, Math.min(q.long * 0.8, x * s + z * c));
    return Math.hypot(x - s * u, z - c * u) - q.wide;
  };
  const byMe = m =>
    [boat, ...(TOGETHER.visiting() ? [] : fleet)]
      .map(o => [toHull(o, m), o])
      .filter(q => q[0] < 20)
      .sort((a, b) => a[0] - b[0])
      .map(q => q[1])[0] || null;
  // which side of a landing stage is mine, and how far over: the other one is Captain Bill's (ferry.js), and a ship lies across, so by half her length and more
  const overBy = k => (SHIPS[k].room ? SHIPS[k].long * 1.5 + 10 : 15);
  // each of my others at its mooring: the sloop off the end of the stage at home, the brigantine at Pinewood, for whoever gets there
  // (side: how far over from the landing stage her middle lies. She lies across, so a large one by half her length and a little at the least, or she would close the way in)
  const moor = (k, i, side) => {
    const Q = SHIPS[k],
      off = Q.room ? Math.max(Math.abs(side), Q.long * 1.5 + 8) : Math.abs(side),
      // (on the other side, where this one is too shallow for her)
      at = v => {
        for (let u = i.end + Math.max(14, Q.wide + 2); u < i.end + 60; u += 2) {
          const x = i.x + i.dx * u - i.dz * v,
            z = i.z + i.dz * u + i.dx * v;
          if (fits(x, z, k)) return [x, z];
        }
        return null;
      },
      a = Math.sign(side) || 1,
      [x, z] = at(a * off) ||
        at(-a * off) ||
        at(side) || [i.x + i.dx * (i.end + 60) - i.dz * side, i.z + i.dz * (i.end + 60) + i.dx * side];
    return afloat(k, x, z, Math.atan2(i.dx, i.dz) + Math.PI / 2);
  };
  // (a large one whose hull lies over a landing stage or across the way in to it, as they came to lie when they grew: to one side, there)
  const cleared = o => {
    const i =
      SHIPS[o.kind].room &&
      I.L.find(i => {
        for (let u = i.end - 6; u < i.end + 64; u += 4)
          if (toHull(o, { x: i.x + i.dx * u, z: i.z + i.dz * u }) < 2) return true;
        return false;
      });
    if (!i) return o;
    const q = moor(o.kind, i, (o.z - i.z) * i.dx - (o.x - i.x) * i.dz < 0 ? -1 : 1);
    return fits(q.x, q.z, q.kind) ? q : o;
  };
  // (whatever was left where he lies now goes over to my side)
  const aside = () => {
    for (const o of [boat, ...fleet])
      for (const i of I.L) {
        const u = (o.x - i.x) * i.dx + (o.z - i.z) * i.dz - i.end,
          v = (o.x - i.x) * i.dz - (o.z - i.z) * i.dx,
          w = SHIPS[o.kind].long;
        if (SHIPS[o.kind].room && u > -60 && u < 70 && v < 15 + w + 10 && v > -w - 8)
          Object.assign(o, moor(o.kind, i, overBy(o.kind)));
      }
  };
  return {
    SHIPS,
    R0,
    afloat,
    boat,
    fleet,
    fits,
    take,
    toHull,
    byMe,
    overBy,
    moor,
    cleared,
    aside,
  };
})();
