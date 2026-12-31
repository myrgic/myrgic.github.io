// A boat that goes round an island, on and on, and never lands. Any island can have one, by a line in it: "patrol": {"boat": "benchy"}, in a pack's island, a resident's, or one of our own as data (made.js, cleanIsle; packs.js says so when there is no such boat). boat is one of BOATS below: how large she is and how she sails. "out": 0 to 200 keeps her so much farther off than she would stay by herself. "shape": a word out of the pack's own "shapes" (meshes.js) is what she looks like, keel at 0 and bow along -y as our boats are, in the boat's own measure; where that pack isn't, as at a friend's, one sees the boat. Nobody is aboard: whoever wants a crew or something to happen finds each of them in PATROL.list: {isle, o: the boat as all boats are (kind, x, z, yaw, v), s: how far round she is, P: her way}.
// Her way (`way`) is worked out from the land as it is: from the middle of the island outward, for each direction, past the last shallows, the landing stage and what stands in the sea, and then drawn smooth. So it follows whatever shape an island has, and stays outside its bays. Where there is no such way, as between two islands that lie too close, there is no boat.
// She keeps clear of boats and swimmers: she goes round them on the outside, and waits where she can't. With friends about she is the host's: that page says each second how far round each is, and the others, who have the same way, take her on from there (heard). Nothing of it is in a save.
// isles.js calls start, tick and scene. TRAFFIC.hulls has these boats among its own, so whoever sails or swims into the penguins' boats meets these as well. (The penguins themselves don't look out for her: she gives way.)
"use strict";
const PATROL = (() => {
  const TAU = Math.PI * 2,
    BOATS_OF = ["benchy", "rowboat", "skiff", "sloop", "brigantine", "galleon"],
    RAYS = 120,
    ROUND = 5, // (so many rays to either side a headland pushes her way out, and its corners are rounded over as many)
    DEEP = 7,
    ROOM = 18, // how much water there is between her side and the shallows
    LANES = [0, 28, 56, 84, 116, 150, 190, 230], // how far outside of her way she may go to pass somebody
    AHEAD = 170,
    PACE = 0.62,
    SEEN = 1500, // from this far off her way is worked out, and she minds what is in it
    EASY = 1.6;
  let H = null,
    A = null,
    T = 0,
    list = [],
    laid = "",
    tellT = 0,
    seekT = 0,
    over = false; // (I am at a friend's, and these go as theirs do)
  const wrap = (v, n) => ((v % n) + n) % n,
    dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z),
    cap = (v, a, b) => Math.max(a, Math.min(b, v)),
    ship = q => H.ships[q.o.kind];
  // whether something is in the way there that stays where it is: too little water, a pier, a rock, the edge of the sea
  const shut = (x, z, r) => {
    const h = H.isles.h;
    if (Math.hypot(x, z) > H.isles.edge - 40 || BOATS.inTheWay(x, z, r) || MARKS.any(x, z, r) || h(x, z) > -DEEP) return true; // prettier-ignore
    for (let k = 0; k < 8; k++) if (h(x + Math.sin(k * 0.785) * r, z + Math.cos(k * 0.785) * r) > -DEEP) return true;
    return false;
  };
  // the way round an island for a boat so wide: {R: how far from the middle in each direction, D: how far along each of those is, len}, or null
  const way = (i, wide, off = 0) => {
    const far = Math.max(i.end + 20, i.r * 1.35 + 30),
      R = Array.from({ length: RAYS }, (_, k) => {
        const s = Math.sin((k / RAYS) * TAU),
          c = Math.cos((k / RAYS) * TAU);
        let d = far;
        while (d > 20 && H.isles.h(i.x + s * d, i.z + c * d) < -DEEP) d -= 5;
        // (its landing stage, with whoever lies there)
        const u = s * i.dx + c * i.dz,
          v = Math.abs(s * i.dz - c * i.dx);
        if (u > 0 && v * i.end < 60) d = Math.max(d, i.end + 34);
        return d + wide + ROOM + off;
      }),
      most = far + wide + off + 320,
      about = (L, k, f) => f(...Array.from({ length: ROUND * 2 + 1 }, (_, j) => L[wrap(k + j - ROUND, RAYS)]));
    for (let n = 0; n < 24; n++) {
      const wider = R.map((_, k) => about(R, k, Math.max)),
        S = R.map((_, k) => about(wider, k, (...L) => L.reduce((a, b) => a + b, 0) / L.length)),
        at = k => [Math.sin((k / RAYS) * TAU) * S[k % RAYS], Math.cos((k / RAYS) * TAU) * S[k % RAYS]],
        bad = S.map((r, k) => k).filter(k => shut(i.x + at(k)[0], i.z + at(k)[1], wide + 6));
      if (!bad.length) {
        const D = [0];
        for (let k = 0; k < RAYS; k++) D.push(D[k] + Math.hypot(at(k + 1)[0] - at(k)[0], at(k + 1)[1] - at(k)[1]));
        return { R: S, D, len: D[RAYS] };
      }
      for (const k of bad) R[k] = S[k] + 16;
      if (Math.max(...R) > most) return null;
    }
    return null;
  };
  // the place so far along her way, and so far outside of it
  const spot = (q, s, out) => {
    const { R, D, len } = q.P,
      v = wrap(s, len);
    let a = 0,
      b = RAYS;
    while (b - a > 1) {
      const m = (a + b) >> 1;
      if (D[m] <= v) a = m;
      else b = m;
    }
    const t = (v - D[a]) / (D[b] - D[a] || 1),
      w = ((a + t) / RAYS) * TAU,
      r = R[a] + (R[b % RAYS] - R[a]) * t + out;
    return { x: q.isle.x + Math.sin(w) * r, z: q.isle.z + Math.cos(w) * r };
  };
  // which islands have one. Whoever was on the way goes on from there
  const gather = () => {
    // (looked at twice a second. All islands count: a new one beside hers may lie in her way)
    if (laid && T < seekT) return;
    seekT = T + 0.5;
    const L = H.isles.L.filter(i => i.made && i.made.patrol),
      sig = H.isles.L.map(i =>
        [i.id, i.made && i.made.patrol ? JSON.stringify(i.made.patrol) : "", i.x, i.z, i.r, i.end, i.dock].join(),
      ).join(";");
    if (sig === laid) return;
    laid = sig;
    list = L.map(isle => {
      const was = list.find(q => q.id === isle.id && q.o.kind === isle.made.patrol.boat);
      return {
        id: isle.id,
        isle,
        s: was ? was.s : 0,
        out: was ? was.out : 0,
        lane: 0,
        P: undefined, // (not looked for yet; null: there is none)
        // (a look of her own, or she would be painted as mine is)
        o: { kind: isle.made.patrol.boat, look: {}, x: isle.x, z: isle.z, yaw: 0, v: 0, tr: 0, live: {} },
      };
    });
  };
  const put = q => {
    const a = spot(q, q.s, q.out),
      b = spot(q, q.s + 14, q.out);
    Object.assign(q.o, a, { yaw: Math.atan2(b.x - a.x, b.z - a.z) });
  };
  // all who are afloat about there: {x, z, hull: a boat, or r: how much room somebody wants who swims}
  const others = q => {
    const me = A.st.me,
      L = [
        ...H.fleet(),
        ...TRAFFIC.list.map(p => p.o),
        ...[...TOGETHER.people.values()].filter(p => p.ship && p.ship.to).map(p => p.ship),
        ...list.filter(p => p !== q && p.P).map(p => p.o),
      ].map(hull => ({ x: hull.x, z: hull.z, hull, r: 0 }));
    if (SWIM.on) L.push({ x: me.x, z: me.z, hull: null, r: 8 });
    for (const p of TOGETHER.people.values()) if (p.b && p.swam) L.push({ x: p.b.x, z: p.b.z, hull: null, r: 8 });
    if (FERRY.hull) L.push({ x: FERRY.hull.x, z: FERRY.hull.z, hull: null, r: 30 });
    return L.filter(p => dist(p, q.o) < AHEAD + 260);
  };
  const free = (L, p, room) => L.every(o => (o.hull ? H.toHull(o.hull, p) : dist(o, p) - o.r) > room);
  const go = (q, dt) => {
    const Q = ship(q),
      o = q.o,
      near = [A.st.me, ...[...TOGETHER.people.values()].map(p => p.b)].some(b => b && dist(o, b) < SEEN),
      L = near ? others(q) : [];
    let want = Q.go[0] * PACE;
    if (L.length) {
      // (looked at four times a second: which lane is free as far as she sees, the nearest to her own way first)
      if ((q.look = (q.look || 0) - dt) < 0) {
        q.look = 0.25;
        // (and beside her, from her stern on: or she would turn back into a ship she is passing)
        const clear = out => {
          for (let u = -Q.long * 1.2; u <= AHEAD; u += 17)
            if (
              (u >= Q.long * 0.4 || Math.abs(out - q.out) > 6) &&
              !free(L, spot(q, q.s + u, out), Q.wide + (u < 34 ? 5 : 12))
            )
              return false;
          return true;
        };
        // (land or a rock: that far out and farther she can't go, for she would have to cross it)
        const dry = out => {
          for (let u = 0; out && u <= AHEAD; u += 17) {
            const p = spot(q, q.s + u, out);
            if (shut(p.x, p.z, Q.wide + 4)) return true;
          }
          return false;
        };
        let to;
        for (const [n, out] of LANES.entries()) {
          if (dry(out)) break;
          if (n < (q.least || 0) || !clear(out)) continue;
          to = out;
          break;
        }
        if (to !== undefined) q.lane = to;
        q.stop = false;
        for (let u = Q.long * 0.4; u <= Q.long + 34 && !q.stop; u += 11)
          q.stop = !free(L, spot(q, q.s + u, q.out), Q.wide + 3);
      }
    } else {
      q.lane = 0;
      q.stop = false;
    }
    if (q.stop) want = 0;
    // (no room to turn out before whoever lies there: after a while she goes back a little, with nobody behind her, and tries again)
    q.held = q.stop && o.v < 2 && !(q.back > 0) ? (q.held || 0) + dt : 0;
    // (and farther out than before, till she has gone on for a while: between two ships what looks free from here may not be)
    if (q.held > 4) {
      q.least = ((q.least || 0) + 1) % LANES.length;
      q.back = 7;
    }
    q.calm = o.v > 12 ? (q.calm || 0) + dt : 0;
    if (q.calm > 9) q.least = 0;
    if (q.back > 0) {
      q.back -= dt;
      if (free(L, spot(q, q.s - Q.long * 1.4, q.out), Q.wide + 8)) want = -9;
      else q.back = 0;
    }
    o.v += (want - o.v) * (1 - Math.exp(-dt * (q.stop ? 2.4 : 0.7)));
    // (where she lies still she drifts over to the other lane, till there is water before her again)
    const step = Math.max(6, o.v * 0.42) * dt,
      side = cap(q.lane - q.out, -step, step);
    if (!L.length || !side) q.out += side;
    else {
      // (never sideways into somebody; out of them, if they came into her)
      const room = out => {
        let m = 1e9;
        for (const u of [-0.8, -0.4, 0, 0.4, 0.8]) {
          const p = spot(q, q.s + u * Q.long, out);
          for (const o of L) m = Math.min(m, o.hull ? H.toHull(o.hull, p) : dist(o, p) - o.r);
        }
        return m;
      };
      const then = room(q.out + side);
      if (then > Q.wide + 3 || then >= room(q.out)) q.out += side;
    }
    q.s = wrap(q.s + o.v * dt, q.P.len);
  };
  // at a friend's: on as she was going, and eased toward where she is said to be
  const follow = (q, dt) => {
    const n = q.at;
    if (!n) return void (q.o.v = 0);
    n.t += dt;
    if (n.t < 4) n.s += n.v * dt;
    const d = wrap(n.s - q.s + q.P.len / 2, q.P.len) - q.P.len / 2,
      k = 1 - Math.exp(-dt * EASY);
    q.s = wrap(q.s + (Math.abs(d) > 160 ? d : d * k), q.P.len);
    q.out += (n.out - q.out) * k;
    q.o.v += ((n.t < 4 ? n.v : 0) - q.o.v) * k;
  };
  const move = (q, dt) => {
    const o = q.o,
      x = o.x,
      z = o.z,
      yaw = o.yaw;
    if (over) follow(q, dt);
    else go(q, dt);
    Object.assign(o, spot(q, q.s, q.out));
    // she looks where she goes, and comes round slowly
    const b = spot(q, q.s + ship(q).long * 0.8, q.out + cap(q.lane - q.out, -8, 8)),
      turn = A.turn(Math.atan2(b.x - o.x, b.z - o.z) - yaw);
    o.yaw = yaw + turn * (Math.hypot(o.x - x, o.z - z) > 60 ? 1 : 1 - Math.exp(-dt * 1.3));
    o.tr = dt > 0 ? cap(A.turn(o.yaw - yaw) / dt, -1, 1) : 0;
  };
  const tell = dt => {
    if (over || !TOGETHER.on() || (tellT -= dt) > 0) return;
    tellT = 1;
    const r = v => Math.round(v * 10) / 10,
      L = list.filter(q => q.P).map(q => [q.id, r(q.s), r(q.out), AWAY.on ? 0 : r(q.o.v)]);
    if (L.length) TOGETHER.send({ t: "patrol", L });
  };
  const heard = m => {
    if (!H || !over || !Array.isArray(m.L)) return;
    for (const n of m.L.slice(0, 64)) {
      if (!Array.isArray(n) || n.length !== 4 || !n.slice(1).every(Number.isFinite)) continue;
      const q = list.find(q => q.id === n[0]);
      if (!q || Math.abs(n[1]) > 1e5 || n[2] < -1 || n[2] > Math.max(...LANES) + 1 || Math.abs(n[3]) > 100) continue;
      const first = !q.at;
      q.at = { s: n[1], out: n[2], v: n[3], t: 0 };
      if (first && q.P) {
        q.s = wrap(n[1], q.P.len);
        q.out = n[2];
        put(q);
      }
    }
  };
  const tick = dt => {
    T += dt;
    if (over !== H.visiting()) {
      over = H.visiting();
      list = [];
      laid = "";
    }
    tell(dt);
    if (AWAY.on || !(dt > 0)) return;
    gather();
    for (const q of list) {
      // (one at a time, and only for those that somebody may see)
      if (q.P === undefined) {
        if (T < 1 || (!TOGETHER.on() && dist(q.isle, A.st.me) > SEEN + q.isle.r)) continue;
        q.P = way(q.isle, ship(q).wide, q.isle.made.patrol.out);
        if (!q.P) LOG.write("game", "No way round " + q.isle.name + " for a boat.");
        else {
          if (over && q.at) ((q.s = q.at.s), (q.out = q.at.out));
          put(q);
        }
        break;
      }
      if (q.P) move(q, dt);
    }
  };
  const afloat = () => (!H || AWAY.on ? [] : list.filter(q => q.P && (!over || q.at)));
  const scene = (s, out) => {
    if (AWAY.on || SWIM.under || INDOORS.inside) return;
    const e = s.cam.eye;
    for (const q of afloat()) {
      const o = q.o,
        Q = ship(q),
        far = A.afar(2200),
        d = Math.hypot(e[0] - o.x, e[2] - o.z);
      if (d > far) continue;
      let t = H.vessel("pa" + q.id, o);
      const own = MESHES.boat(q.isle.made.patrol.shape);
      if (own) t = Object.assign(H.thing("ps" + q.id, own, t.M), { whole: true });
      t.far = far;
      s.mons.push(t);
      if (!own) BOATS.gear(s, out, t, o);
      if (H.dark() && d < 900) for (const l of Q.lamps) out.lamp(A.b3.at(t.M, l), 34, [1, 0.82, 0.5], 0.6);
    }
  };
  return {
    BOATS: BOATS_OF,
    // what somebody wrote, as it is kept: {boat, out, shape}, or null
    clean: v =>
      v && typeof v === "object" && BOATS_OF.includes(v.boat)
        ? {
            boat: v.boat,
            ...(Number.isFinite(v.out) && v.out > 0 ? { out: Math.min(200, Math.round(v.out)) } : null),
            ...(MESHES.isRef(v.shape) ? { shape: v.shape } : null),
          }
        : null,
    way,
    shut,
    start: h => {
      H = h;
      A = h.api;
      list = [];
      laid = "";
    },
    tick,
    heard,
    scene,
    hulls: () => afloat().map(q => q.o),
    get list() {
      return list;
    },
  };
})();
