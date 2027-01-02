// A hull in the water: whose boat I am in, where it is deep enough, how she lies in the waves and what she pushes aside, where on her somebody sits, and how she goes where you point her. Who gets in and out is boarding.js, who has the helm is helm.js, which boats there are is SHIPS in isles.js.
// For isles.js: SAILING.start({...}) before anything is afloat. All else goes there by the name it had: ship, hull, place, taker for whoever draws, stir once a frame, sail as long as somebody steers. T is asked for each time. Author: wingnut.
"use strict";
const SAILING = (() => {
  const N = TOGETHER,
    I = B3_ISLES,
    SEA = I.SEA,
    TAU = Math.PI * 2;
  const { onDock } = GETABOUT;
  const { SHIPS, boat, fits, fleet } = SHIPYARD;
  let H, A, dist, g; // prettier-ignore
  const deep = (x, z) =>
    I.h(x, z) < -4.6 &&
    !BOATS.inTheWay(x, z, 5) &&
    !MARKS.hit(x, z, 7) &&
    Math.hypot(x, z) < I.edge - 14 &&
    !I.L.some(i => onDock(i, x, z) && (x - i.x) * i.dx + (z - i.z) * i.dz < i.end + 6);
  // (whose boat I am in: mine, or that of a friend I sit with)
  const ship = () => (g.riding === null ? boat : N.boat(g.riding) || boat);
  // A hull is heavy: the water pushes it up as far as it lies too deep, and it goes with the long waves and lets the short ones pass under it, without swinging after; it leans out of a turn, lifts its bow as it gathers way, and dips when somebody steps aboard. The larger the slower
  const buoyed = o => {
    const Q = SHIPS[o.kind],
      s = Math.min(1, Math.abs(o.v) / 32),
      q = 12 / Q.long,
      k = Q.size,
      // (over more water than she covers: chop that is shorter than that goes by under a heavy hull)
      [up, dips, leans] = SWELL.ride(o.x, o.z, o.yaw, Q.long * k * 1.7, Q.long * k * 0.68),
      a = Math.sin(o.yaw) * Q.long * k * 0.36,
      b = Math.cos(o.yaw) * Q.long * k * 0.36,
      c = Math.cos(o.yaw) * Q.wide * 0.8,
      d = -Math.sin(o.yaw) * Q.wide * 0.8,
      R = RIPPLES.at,
      bow = R(o.x + a, o.z + b),
      aft = R(o.x - a, o.z - b),
      l = R(o.x + c, o.z + d),
      r = R(o.x - c, o.z - d),
      m = Math.min(1, q * 1.3),
      // where it would lie if it weighed nothing
      to = [
        up + (bow + aft + l + r) * 0.08 * m + s * 0.3 + Math.sin(H.T * 1.3) * 0.12,
        dips +
          (((aft - bow) * 0.26) / Q.long) * m -
          (o.push || 0) * 0.0042 * m -
          s * 0.045 * q +
          Math.sin(H.T * 1.1) * 0.01 * q,
        leans +
          (((l - r) * 0.22) / Q.wide) * m -
          o.tr * (0.035 + s * 0.045) * Math.min(1, q * 1.6) +
          Math.sin(H.T * 0.8 + 1) * 0.018 * Math.min(1, q * 1.6),
      ],
      S = o.sea || (o.sea = { p: to.slice(), v: [0, 0, 0], t: H.T }),
      dt = H.T - S.t;
    S.t = H.T;
    if (dt < 0 || dt > 0.4) ((S.to = null), (S.p = to.slice()), (S.v = [0, 0, 0]));
    else if (dt > 0) {
      const w = [4.6, 3, 2.3].map(v => v * Math.min(1.25, Math.max(0.42, Math.sqrt(14 / (Q.long * k))))),
        // (it goes with the water and comes to rest without swinging: what is heavy doesn't bounce)
        z = [1, 1, 1],
        was = S.to || to,
        by = was.map((v, i) => Math.max(-30, Math.min(30, (to[i] - v) / dt)) * 0.75),
        // (never so far off that air shows under the keel)
        far = [2.2, 0.2, 0.25],
        n = Math.ceil(dt / 0.02);
      for (let e = 0; e < n; e++)
        for (let i = 0; i < 3; i++) {
          S.v[i] += ((to[i] - S.p[i]) * w[i] * w[i] - 2 * z[i] * w[i] * (S.v[i] - by[i])) * (dt / n);
          S.p[i] = Math.max(to[i] - far[i], Math.min(to[i] + far[i], S.p[i] + S.v[i] * (dt / n)));
        }
      S.to = to;
    }
    return S.p;
  };
  const hull = (o = boat) => {
    const [y, tip, roll] = buoyed(o);
    return A.b3.trs(
      [o.x, SEA - SHIPS[o.kind].draught + y, o.z],
      o.yaw,
      Array(3).fill(SHIPS[o.kind].size),
      tip,
      Math.max(-0.42, Math.min(0.42, roll)),
    );
  };
  // what goes through the water about here pushes it aside: hulls, and whoever swims
  const stir = dt => {
    const racing = SAILRACE.hulls();
    const m = A.st.me;
    for (const o of [
      boat,
      ...(N.visiting() ? [] : fleet),
      ...TRAFFIC.hulls(true),
      ...MATES.hulls(),
      ...[...N.people.values()].filter(p => p.ship.to).map(p => p.ship),
    ]) {
      const Q = SHIPS[o.kind];
      if (dist(o, m) < 420)
        WAKE.hull(o, Q.long * (Q.room ? 1.06 : 1.02), Q.wide * (racing.includes(o) ? 0.55 : 1), o.tr); // (four side by side would leave nothing of the sea)
      if (dist(o, m) > 110) continue;
      const v = Math.abs(o.v),
        s = Math.sin(o.yaw),
        c = Math.cos(o.yaw);
      // (somebody steps aboard, or off it)
      const on = o === ship() && g.aboard ? 1 : 0;
      if (o.sea && o.load !== undefined && o.load !== on) {
        o.sea.v[0] -= on ? 3.4 : -2;
        o.sea.v[2] += 0.5 * (12 / Q.long);
        RIPPLES.poke(o.x, o.z, Q.wide * 1.2, 0.5);
      }
      o.load = on;
      if (v > 1.5)
        for (const [e, k] of [[0.42, 1], [0.1, 0.5], [-0.42, 0.75]]) RIPPLES.press(o.x + s * Q.long * e, o.z + c * Q.long * e, Q.wide * (e > 0.3 ? 0.62 : 0.95), Math.min(1.1, v * 0.028) * k * Math.min(1, 8 / Q.wide), dt); // prettier-ignore
      // (it rocks, and sends that out as well)
      if (o.sea && Math.abs(o.sea.v[0]) > 0.5)
        RIPPLES.press(o.x, o.z, Q.wide, Math.min(0.5, Math.abs(o.sea.v[0]) * 0.12), dt);
    }
    const w = SWIM.on;
    if (w && (w.top || w.y > SEA - 6)) RIPPLES.press(w.x + Math.sin(w.yaw) * 3, w.z + Math.cos(w.yaw) * 3, 2.4, Math.min(1.1, 0.05 + w.v * 0.042) * (0.6 + 0.6 * Math.max(0, Math.sin(H.T * 7))), dt); // prettier-ignore
    for (const p of N.people.values())
      if (p.b && p.swam && dist(p.b, m) < 90) RIPPLES.press(p.b.x, p.b.z, 2.4, 0.4, dt);
  };
  // whatever is afloat and could be under way
  const sailing = () => [
    boat,
    ...(N.visiting() ? [] : fleet),
    ...TRAFFIC.hulls(true),
    ...MATES.hulls(),
    ...[...N.people.values()].filter(p => p.ship.to).map(p => p.ship),
  ];
  const place = (b, x, z, rel, o = boat, y = 2) => {
    b.ship = o;
    const k = SHIPS[o.kind].size;
    b.deck = A.b3.mm(hull(o), A.b3.trs([x, y, z], rel, Array(3).fill(b.k / k)));
    b.x = o.x;
    b.z = o.z;
    b.y = SEA + y * k - SHIPS[o.kind].draught;
    b.up = 0;
  };
  // the tallest sits first, the smallest gets the crow's nest
  const taker = (b, o, k, line) => {
    const H = SHIPS[o.kind],
      [x, z, r, , y] = b.spot
        ? [b.spot[0], b.spot[1], b.spot[3], "", b.spot[2]]
        : k < 0
          ? // (with a headset on one sits looking ahead: nobody can look over their own back for long)
            HEADSET.on && b === A.st.me && o.kind === "rowboat"
            ? [H.helm[0], H.helm[1], 0, H.helm[3], H.helm[4]]
            : H.helm
          : H.seats[k] || H.seats[0];
    place(b, x, z, line ? 1.45 : r, o, y);
    b.yaw = o.yaw + (line ? 1.45 : r);
  };
  const sail = (dx, dz, run, dt) => {
    if (SAILRACE.held) dx = dz = 0;
    const l = Math.min(1, Math.hypot(dx, dz)),
      on = l > 0.12 && !(g.line && g.aboard),
      Q = SHIPS[boat.kind],
      // (the longer she is, the longer she takes: to be under way, to come round, to lie still again. And a ship with no way on hardly answers her wheel)
      slow = (12 / Q.long) ** 0.34,
      hears = Q.room ? Math.min(1, 0.4 + Math.abs(boat.v) / 32) : 1,
      deep = (x, z) => fits(x, z, boat.kind);
    let d = 0;
    if (on) {
      d = A.turn(Math.atan2(dx, dz) - boat.yaw);
    }
    boat.v +=
      ((on ? Q.go[run ? 1 : 0] * l * (0.35 + 0.65 * Math.max(0, Math.cos(d))) : 0) - boat.v) *
      (1 - Math.exp(-dt * (on ? 1.7 : 1.05) * slow));
    boat.tr += ((on ? A.clamp(d * 1.9, -Q.turn, Q.turn) * hears : 0) - boat.tr) * (1 - Math.exp(-dt * 4.6 * slow));
    boat.yaw += boat.tr * dt;
    // (she goes on the old way for a moment, and slides to the outside of a turn; and how hard she is pushed lifts her bow)
    boat.push =
      (boat.push || 0) +
      ((boat.v - (boat.v1 === undefined ? boat.v : boat.v1)) / Math.max(dt, 0.001) - (boat.push || 0)) *
        (1 - Math.exp(-dt * 3));
    boat.v1 = boat.v;
    boat.slip = (boat.slip || 0) + (-boat.tr * boat.v * 0.22 - (boat.slip || 0)) * (1 - Math.exp(-dt * 1.5));
    const s = boat.v * dt,
      x = boat.x + Math.sin(boat.yaw) * s + Math.cos(boat.yaw) * boat.slip * dt,
      z = boat.z + Math.cos(boat.yaw) * s - Math.sin(boat.yaw) * boat.slip * dt,
      ok = deep(x, z) || !deep(boat.x, boat.z);
    if (ok) {
      boat.x = x;
      boat.z = z;
    } else if (deep(x, boat.z)) {
      boat.x = x;
      boat.v *= 1 - dt * 2;
    } else if (deep(boat.x, z)) {
      boat.z = z;
      boat.v *= 1 - dt * 2;
    } else boat.v *= 1 - dt * 6;
    if (!deep(boat.x, boat.z)) {
      let bx = 0,
        bz = 0;
      for (let k = 0; k < 12; k++) {
        const a = (k / 12) * TAU,
          q = I.h(boat.x + Math.sin(a) * 8, boat.z + Math.cos(a) * 8);
        bx -= Math.sin(a) * q;
        bz -= Math.cos(a) * q;
      }
      const n = Math.hypot(bx, bz) || 1;
      boat.x += (bx / n) * dt * 9;
      boat.z += (bz / n) * dt * 9;
    }
    // boats go round each other, not through
    for (const o of [
      ...(N.visiting() ? [] : fleet),
      ...TRAFFIC.hulls(),
      // (but in a race nobody is held up by it)
      ...(SAILRACE.on ? [] : [...N.people.values()].filter(p => p.ship.to).map(p => p.ship)),
    ]) {
      const W = SHIPS[o.kind];
      if (Math.hypot(o.x - boat.x, o.z - boat.z) > W.long + Q.long + 14) continue;
      for (const a of [-0.62, 0, 0.62])
        for (const b of [-0.62, 0, 0.62]) {
          const ex = boat.x + Math.sin(boat.yaw) * Q.long * a - o.x - Math.sin(o.yaw) * W.long * b,
            ez = boat.z + Math.cos(boat.yaw) * Q.long * a - o.z - Math.cos(o.yaw) * W.long * b,
            e = Math.hypot(ex, ez) || 1,
            over = Q.wide + W.wide - e;
          if (over <= 0) continue;
          const u = boat.x + (ex / e) * Math.min(over, dt * 30),
            w = boat.z + (ez / e) * Math.min(over, dt * 30);
          if (deep(u, w) || !deep(boat.x, boat.z)) {
            boat.x = u;
            boat.z = w;
          }
          boat.v *= 1 - Math.min(0.5, dt * 1.5);
        }
    }
    // (the camera comes round behind her. Not one's own eyes: they go where one looks, and view.js turns them with the ship)
    if (g.aboard && boat.v > 9 && H.T - A.touch() > 1.6 && !VIEW.on)
      A.st.yaw += A.turn(boat.yaw + Math.PI - A.st.yaw) * (1 - Math.exp(-dt * 0.8));
  };
  const WHEELS = { sloop: -18.7, brigantine: -25.3, galleon: -33.6 };
  return {
    start: h => {
      H = h;
      ({ A, dist, g } = h); // prettier-ignore
    },
    deep,
    ship,
    hull,
    stir,
    sailing,
    place,
    taker,
    sail,
    WHEELS,
  };
})();
