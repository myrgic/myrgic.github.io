// Fishing: the line in the water, for whoever plays and for whoever lives here, what bites, the letter in a bottle and where to dig for it, and how rod, line and float are drawn.
//   FISHING.fishing()          the button: throws the line out, pulls when something bites, or else puts the rod away
//   FISHING.stow()             the rod is put away, if it is out
//   FISHING.water(b, yaws)     the first of these ways to look where there is water to fish in: [yaw, x, z], or null
//   FISHING.cast(b)            one of the others throws the line out: b.fishing
//   FISHING.line(L, dt)        what a line does, every moment
//   FISHING.tackle(s, m, L, out)   the rod, the line, the float, and what hangs on it, in the picture
//   FISHING.rodIn()           which hand the rod is in, for whoever has a headset on
//   FISHING.spot()             where the letter in the bottle says to dig: g.dig. FISHING.dig() digs there
// A line is {b, phase, t, at: [x, z], f: the fish}. Mine is g.line, and is kept there; the others have theirs in b.fishing. What is felt of it and how one pulls is in rod.js. Which fish there are stands in builtin/fish/pack.json (W.fish).
// For isles.js: FISHING.start({g, ...}) before the first line.
"use strict";
const FISHING = (() => {
  const W = WORDS,
    I = B3_ISLES,
    SEA = I.SEA,
    N = TOGETHER,
    { say, toast, fresh1 } = SPEECH,
    { icon } = ICONS,
    { gift } = VISITORS;
  const { open, rest, pose, onDock } = GETABOUT;
  const { SHIPS, boat } = SHIPYARD;
  const { hands } = DRAWN;
  const { taker } = SAILING;
  // (away from the isles the place says what bites there, and where it is deep enough)
  const isleOf = b => (AWAY.on ? { id: AWAY.here.bites || "sea" } : I.at(b.x, b.z, 1.6));
  let H, A, g, ease1, rnd, one, cap, name, dist, log, wish, keep, free, ship, ripple, thing, dark;
  const water = (b, yaws) => {
    for (const a of yaws)
      for (const d of [15, 19, 24]) {
        const x = b.x + Math.sin(a) * d,
          z = b.z + Math.cos(a) * d;
        if (AWAY.on) {
          if (AWAY.here.fish && AWAY.here.fish(x, z)) return [a, x, z];
          continue;
        }
        if (I.h(x, z) < SEA - 1.2 && !I.L.some(i => onDock(i, x, z) && (x - i.x) * i.dx + (z - i.z) * i.dz < i.end + 2))
          return [a, x, z];
      }
    return null;
  };
  const pick = (where, skill, die) => {
    const i = I.L.find(i => i.id === where),
      at = (i && i.like) || where; // (off an island somebody made, what bites is what bites off the one it is like)
    const L = W.fish.filter(
        f => (!f.at || f.at.includes(at)) && (!f.on || f.on.includes(g.tod)) && (!f.wet || WEATHER.wet > 0.3),
      ),
      w = f => (f.w < 10 && skill ? f.w * (MORE.has("line") ? 2.6 : 1.8) : f.w);
    let r = die.roll() * L.reduce((s, f) => s + w(f), 0);
    for (const f of L) if ((r -= w(f)) <= 0) return f;
    return L[0];
  };
  const cast = b => {
    const q = water(b, [b.yaw, b.yaw + 0.4, b.yaw - 0.4]);
    if (!q) {
      b.job = null;
      return;
    }
    b.fishing = { b, phase: "cast", t: -0.4, at: [q[1], q[2]], live: {} };
    pose(b, "cast");
  };
  // (something at the other end pulls: he feels it in his shoulders)
  const tug = (L, dt, every, v) => {
    if ((L.tug = (L.tug || 0) - dt) > 0) return;
    L.tug = every * rnd(0.7, 1.3);
    const b = L.b,
      p = b.deck ? [b.deck[12], b.deck[14]] : [b.x, b.z];
    GRIP.knock(b, { x: 2 * p[0] - L.at[0], z: 2 * p[1] - L.at[1] }, v);
  };
  const line = (L, dt) => {
    const b = L.b,
      me = b === A.st.me,
      by = me || !!L.told; // (somebody is there to pull: whoever plays, or an agent)
    L.t += dt;
    const to = p => {
      L.phase = p;
      L.t = 0;
    };
    if (L.phase === "cast") {
      // (thrown by his own clock; as the float flies he goes after it a little)
      if (b.act === "cast") b.ways = { reach: 0, glad: 0, low: 0, look: 0, lean: 0, clock: Math.max(0, L.t + 0.4) };
      if (L.t > 1.1) {
        to("wait");
        b.ways = undefined;
        if (b.act === "cast") b.act = "fish"; // (it ends as that begins)
        L.wait = rnd(by ? 9 : 22, by ? 28 : 70) / g.quick / (me && MORE.has("line") ? 2.2 : 1);
      }
    } else if (L.phase === "wait") {
      if (L.t > L.wait) {
        to("bite");
        ROD.tell(L, "bite");
        if (me) {
          say(b, "!", 2.4, true);
          if (navigator.vibrate) navigator.vibrate([35, 45, 35]);
        }
      }
    } else if (L.phase === "bite") {
      tug(L, dt, 0.5, 3.2);
      if (L.struck || !ROD.left(L)) {
        // (what others catch has dice of its own: they fish while one does something else)
        const die = CHANCE.of(me ? "fish" : "their fish");
        L.f = pick(b.deck && !isleOf(b) ? "sea" : (isleOf(b) || { id: "sea" }).id, L.struck, die);
        if (by && !L.struck && die.likely(0.12)) {
          to("wait");
          ROD.tell(L, "off");
          L.wait = rnd(7, 18) / g.quick;
          say(b, one(["Ah. Nearly.", "It'll be back.", "Slippery."]));
          return;
        }
        L.cm = Math.round(
          L.f.cm[0] + (L.f.cm[1] - L.f.cm[0]) * Math.min(1, Math.pow(die.roll(), 1.6) + (L.struck ? 0.2 : 0)),
        );
        L.bonus = L.struck;
        // (pulled in time, it has to be got in: every press brings it nearer, and by and by it tires)
        if (by && L.struck) {
          L.haul = 0;
          L.taps = 0;
          L.from = L.at.slice();
          to("tussle");
        } else {
          to("reel");
          if (by) ROD.tell(L, "in");
        }
        L.struck = false;
        pose(b, "reel");
      }
    } else if (L.phase === "tussle") {
      L.haul += dt * 0.17;
      tug(L, dt, 0.62, 5);
      const p = b.deck ? [b.deck[12], b.deck[14]] : [b.x, b.z],
        d = [p[0] - L.from[0], p[1] - L.from[1]],
        l = Math.hypot(...d) || 1,
        q = Math.min(1, L.haul) * 0.45,
        w = Math.sin(L.t * 3.1) * (2.6 - 1.6 * L.haul) + Math.sin(L.t * 7.3) * 0.5;
      L.at = [L.from[0] + d[0] * q - (d[1] / l) * w, L.from[1] + d[1] * q + (d[0] / l) * w];
      if (L.haul >= 1) {
        if (L.taps > 2) L.cm = Math.min(L.f.cm[1], Math.round(L.cm * 1.08));
        to("reel");
      }
    } else if (L.phase === "reel") {
      if (L.t > 1.7) {
        to("show");
        pose(b, "cheer");
        landed(L);
      }
    } else if (L.phase === "show" && L.t > 3.6) {
      L.f = null;
      to("cast");
      L.t = -0.4;
      pose(b, "cast");
    }
  };
  const landed = L => {
    const f = L.f,
      b = L.b,
      me = b === A.st.me,
      r = H.S.fish[f.id] || (H.S.fish[f.id] = { n: 0, best: 0, first: Date.now() }),
      isNew = !r.n;
    r.n++;
    if (me && !N.visiting()) MARKET.caught(f, L.cm);
    if (me) EVENING.did("fish");
    const best = L.cm > r.best;
    if (best) {
      r.best = L.cm;
      r.by = b.name;
    }
    ROD.tell(
      L,
      "up",
      (/^[aeiou]/i.test(f.name) ? "an " : "a ") +
        f.name.toLowerCase() +
        ", " +
        L.cm +
        " cm" +
        (best && !isNew ? ", the longest yet" : ""),
    );
    const w = me ? "You" : cap(name(b.name));
    if (isNew) {
      log(w + " caught the first " + f.name.toLowerCase() + ", " + L.cm + " cm.");
      wish(f.name + ", " + L.cm + " cm");
    } else if (best || f.w < 10)
      log(
        w +
          " caught " +
          (/^[aeiou]/i.test(f.name) ? "an " : "a ") +
          f.name.toLowerCase() +
          ", " +
          L.cm +
          " cm" +
          (best ? ", the longest yet." : "."),
      );
    if (me || (isNew && !g.aboard))
      toast(
        isNew ? f.say : best ? L.cm + " cm, your longest yet." : L.cm + " cm",
        icon(f.as || f.id),
        (me ? "" : cap(name(b.name)) + " caught: ") + f.name + (isNew ? ", a new one!" : ""),
      );
    const o =
      A.st.herd.find(o => !o.guest && o !== b && free(o) && o.act !== "sleep" && dist(o, b) < 34) ||
      (g.aboard && me && g.crew.length ? one(g.crew) : null);
    if (o && Math.random() < 0.6) say(o, fresh1(f.id === "f_boot" ? W.boot : W.caught));
    if (f.id === "f_bottle" && me) letter();
  };
  const letter = () => {
    const i = one(I.L.filter(i => i !== g.isle && !i.old)),
      k = (Math.random() * i.spots.length) | 0,
      q = i.spots[k];
    H.S.letter = { isle: i.id, k };
    log('A letter: "' + q[2] + '" Signed, ' + i.name + ".");
    setTimeout(
      () => toast('"' + q[2] + '" It says ' + i.name + " on the back.", icon("f_bottle"), "There's a letter inside"),
      2600,
    );
    spot();
  };
  const spot = () => {
    g.dig = null;
    if (!H.S.letter) return;
    const i = I.L.find(i => i.id === H.S.letter.isle),
      q = i && i.spots[H.S.letter.k],
      b = A.st.me;
    if (!q) {
      H.S.letter = null;
      return;
    }
    let x = i.x + Math.cos(q[1]) * q[0] * i.r,
      z = i.z + Math.sin(q[1]) * q[0] * i.r;
    for (let n = 1; n < 80 && !open(b, x, z); n++) {
      const a = n * 2.4;
      x += Math.cos(a) * n * 0.35;
      z += Math.sin(a) * n * 0.35;
    }
    g.dig = { x, z };
  };
  const dig = () => {
    const t = gift();
    H.S.letter = null;
    g.dig = null;
    A.strike(A.st.me, "cheer");
    if (t) {
      log("Dug up " + t.name.toLowerCase() + ", just where the letter said.");
      toast("It's under Create.", null, "You dug up: " + t.name.toLowerCase());
    } else {
      log("Dug up a very old sandwich, just where the letter said.");
      toast("Still wrapped, too.", null, "You dug up: a very old sandwich");
    }
    wish("Just where the letter said");
    keep();
  };
  const stow = () => {
    if (g.line) {
      g.line = null;
      const m = A.st.me;
      rest(m);
    }
  };
  const fishing = () => {
    const m = A.st.me;
    if (g.line) {
      const may = ROD.may(g.line, H.T),
        pulled = ROD.pull(g.line);
      // (each press counts, also those that do nothing: it is whoever has stopped pressing that may put it away)
      g.line.pressed = H.T;
      if (!pulled) return may ? stow() : undefined;
      if (g.line.phase === "tussle") {
        ripple([g.line.at[0], SEA, g.line.at[1]]);
        if (navigator.vibrate) navigator.vibrate(18);
      }
      return;
    }
    if (g.aboard) {
      const o = ship();
      if (o === boat) o.v *= 0.2;
      let q = DECK.cast();
      if (!q) {
        taker(m, o, g.riding === null ? -1 : N.berth(), true);
        const a = o.yaw + 1.45,
          c = SHIPS[o.kind].cast;
        q = [a, m.deck[12] + Math.sin(a) * c, m.deck[14] + Math.cos(a) * c];
      }
      g.line = { b: m, phase: "cast", t: 0, at: [q[1], q[2]], live: {} };
      pose(m, "fish");
      return;
    }
    const a0 = m.yaw,
      q = water(
        m,
        [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.3, -2.3, 3.1].map(k => a0 + k),
      );
    if (!q) return;
    m.act = "";
    m.actK = 0;
    m.look = q[0];
    g.line = { b: m, phase: "cast", t: -0.4, at: [q[1], q[2]], live: {} };
    pose(m, "cast");
    if (SAVE.first("fish")) {
      toast(
        "You can put this down: the line minds itself. Pull when it bites and you may get something better.",
        null,
        "Now we wait",
      );
    }
  };
  // which hand the rod is in, for whoever has a headset on: the one that threw it out, as long as it is out
  let rodSide = null;
  const rodIn = () => {
    if (!rodSide || rodSide[0] !== g.line || !HEADSET.hand(rodSide[1])) rodSide = [g.line, HEADSET.used];
    return rodSide[1];
  };
  // the rod, the line, the float, and what hangs on it
  const tackle = (s, m, L, out) => {
    const T = H.T,
      V = A.b3,
      b = L.b,
      yaw = b.yaw,
      h = hands(m),
      k = b.size / 17,
      t = L.t,
      p = L.phase,
      tip =
        p === "cast"
          ? t < 0.36
            ? -0.75 + 0.55 * Math.max(0, -t / 0.4) // (back over the shoulder)
            : t < 0.56
              ? -0.75 + 1.9 * ease1((t - 0.36) / 0.2) // (and round)
              : 0.8 + 0.35 * Math.exp(-(t - 0.56) * 9) * Math.cos((t - 0.56) * 24)
          : p === "reel"
            ? 0.3 + 0.08 * Math.sin(t * 14)
            : p === "show"
              ? 0.15
              : p === "bite"
                ? 0.95 + 0.1 * Math.sin(t * 26)
                : 0.8 + 0.02 * Math.sin(T * 1.1);
    // (with a headset on it is in one's own fist, along the thumb, and goes wherever that goes)
    const own = b === A.st.me && HEADSET.on && !GAZE.on ? HEADSET.fist(rodIn()) : null,
      basis = q => {
        const x = V.norm(V.cross(q.t, q.f)),
          z = V.cross(x, q.t);
        return new Float32Array([...V.mul(x, k), 0, ...V.mul(q.t, k), 0, ...V.mul(z, k), 0, ...q.at, 1]);
      };
    const R = V.mm(own ? basis(own) : V.trs(h, yaw, [k, k, k], tip), V.trs([0, -2.2, 0], 0, [1, 1, 1]));
    // (put down while he holds up what was on it)
    const down = p === "show" && b === A.st.me && !own;
    if (!down) s.mons.push(thing("rod" + b.id, "rod", R));
    const top = V.at(R, [0, 26.6, 0]),
      far = [L.at[0], SEA + 0.25, L.at[1]];
    let bob = far.slice(),
      f = null;
    if (p === "cast") {
      const q = Math.max(0, Math.min(1, (t - 0.45) / 0.65)),
        e = q * q * (3 - 2 * q);
      bob = q <= 0 ? [top[0], top[1] - 3, top[2]] : [0, 1, 2].map(a => top[a] + (far[a] - top[a]) * e);
      bob[1] += Math.sin(q * Math.PI) * 5;
    } else if (p === "wait") {
      bob[1] += Math.sin(T * 2.1 + b.id) * 0.13;
      // somebody down there is thinking it over: a shadow goes round the float, and closer
      const left = L.wait - t;
      if (L.wait && left < 6.5 && Math.hypot(far[0] - A.st.me.x, far[2] - A.st.me.z) < 90) {
        const q = Math.max(0, left / 6.5),
          a = b.id * 1.7 + q * 9,
          R = 1.1 + q * 7.5,
          k = Math.min(1, (1 - q) * 4);
        for (let n = 0; n < 4; n++) {
          const w = a + (n * 0.62) / Math.max(1.4, R * 0.6);
          out.dot(
            [far[0] + Math.cos(w) * R, SEA + 0.12 - n * 0.01, far[2] + Math.sin(w) * R],
            [0.85, 1.0, 0.75, 0.42][n],
            [0.04, 0.13, 0.27],
            0.5 * k,
            { lie: 1, s: 1 },
          );
        }
      }
    } else if (p === "bite" || p === "tussle") {
      if (p === "tussle")
        for (let n = 0; n < 7; n++) {
          const u = (t * 2.3 + n / 7) % 1,
            w = n * 2.4 + Math.floor(t * 2.3 + n / 7);
          out.dot(
            [far[0] + Math.sin(w) * u * 1.8, SEA + 0.3 + u * (1 - u) * 7, far[2] + Math.cos(w) * u * 1.8],
            0.42 * (1 - u * 0.5),
            [0.9, 0.97, 1],
            0.9 * (1 - u),
            { s: 7 },
          );
        }
      bob[1] -= 0.8 + 0.5 * Math.sin(t * 17);
      if (!L.rt || T - L.rt > 0.35) {
        L.rt = T;
        ripple(far);
      }
    } else if (p === "reel" || p === "show") {
      // (what was caught comes to one's other hand)
      const other = own && HEADSET.fist(rodIn() === "right" ? "left" : "right"),
        hold = other
          ? [other.at[0], other.at[1] - 3.4, other.at[2]]
          : [
              b.x + Math.sin(yaw) * b.size * 0.42,
              (b.deck ? m.M[13] : b.y) + b.size * (b.deck ? 0.62 : 0.62),
              b.z + Math.cos(yaw) * b.size * 0.42,
            ],
        q = p === "show" ? 1 : Math.max(0, Math.min(1, (t - 0.7) / 1)),
        e = q * q * (3 - 2 * q);
      if (p === "reel" && t < 0.75 && (!L.rt || T - L.rt > 0.16)) {
        L.rt = T;
        ripple(far);
      }
      bob = [0, 1, 2].map(a => far[a] + (hold[a] + (a === 1 ? 3 : 0) - far[a]) * e);
      bob[1] += Math.sin(q * Math.PI) * 9;
      if (q > 0) {
        const K = A.kindOf(L.f.as || L.f.id),
          len = Math.max(K.fr - K.bk, K.hi),
          z = Math.min(1.5, Math.max(0.62, 0.5 + L.cm / 60)) * (6.2 / len) * 1.15,
          up = /boot|bottle|moon/.test(L.f.id),
          // (and then it is held up for all to see: across him, in both hands, its side to whoever looks. What has no long side stands between them)
          flat = /star|ray/.test(L.f.as || L.f.id), // (its back to whoever looks)
          stands = up || flat || K.hi > (K.fr - K.bk) * 1.15,
          up1 = p === "show" && !other ? Math.min(1, t / 0.45) : 0,
          u = up1 * up1 * (3 - 2 * up1),
          wag = Math.sin(T * 9) * Math.exp(-t * 0.5) * 0.1;
        if (u) {
          const on = b.size * (flat ? 0.3 : 0.33),
            at = [b.x + Math.sin(yaw) * on, bob[1], b.z + Math.cos(yaw) * on],
            half = (stands ? Math.max(K.wi || 0, 2.2) * 0.5 : Math.min(len * 0.27, 3)) * z * (stands ? 1 : 0.9);
          at[1] =
            (b.deck ? m.M[13] : b.y) +
            b.size *
              ((/ray/.test(L.f.as || L.f.id) ? 0.24 : stands ? 0.36 : 0.42) +
                0.1 * Math.max(0, Math.min(1, (b.size - 17) / 3)));
          bob = bob.map((v, i) => v + (at[i] - v) * u);
          // (said in his own measure, and without bowing down to it)
          const k = b.k,
            y = (at[1] - (b.deck ? m.M[13] : b.y) - (stands ? 0 : K.hi * 0.3 * z)) / k;
          for (const q of [1, -1])
            GRIP.hold(b, q, { own: [(half * q) / k, y, (on * 0.96) / k], bow: 0 }, 0.25, u, true);
        }
        f = thing(
          "f" + b.id,
          L.f.as || L.f.id,
          V.mm(
            V.trs(
              [bob[0], bob[1] - (1 - u), bob[2]],
              yaw + 1.57 * (flat ? 1 + u : stands ? 1 - u : 1) + Math.sin(T * 2) * (0.25 - 0.13 * u),
              [z, z, z],
              up ? 0 : (-1.25 - 0.12 * Math.sin(T * 9)) * (1 - u) + ((flat ? -1.3 : 0) + wag) * u,
            ),
            V.trs([0, -K.hi * (up ? 1 - 0.5 * u : 0.5), up ? 0 : -K.fr + (K.fr - (K.fr + K.bk) / 2) * u], 0, [1, 1, 1]),
          ),
          L.live,
        );
        // (it is what there is to see, and never thins out for being in the way)
        f.whole = true;
        s.mons.push(f);
      }
    }
    const sag = p === "wait" || p === "show" ? Math.min(3, Math.hypot(top[0] - bob[0], top[2] - bob[2]) * 0.12) : 0.3;
    let a = top;
    for (let i = 1; i <= 6 && !down; i++) {
      const q = i / 6,
        c = [0, 1, 2].map(j => top[j] + (bob[j] - top[j]) * q);
      c[1] -= Math.sin(q * Math.PI) * sag;
      out.line(a, c, 0.045, dark() ? [0.5, 0.56, 0.7] : [0.86, 0.88, 0.88], 0.7, 0);
      a = c;
    }
    if (p !== "show") {
      out.solid("ball", V.trs(bob, 0, 0.62), [0.92, 0.24, 0.18, 1], [0.5, 0.1, 0.1, 1]);
      out.solid("ball", V.trs([bob[0], bob[1] + 0.42, bob[2]], 0, 0.46), [1, 1, 1, 1], [0.7, 0.7, 0.75, 1]);
    }
  };
  return {
    start: q => {
      H = q;
      ({ A, g, ease1, rnd, one, cap, name, dist, log, wish, keep, free, ship, ripple, thing, dark } = q);
    },
    water,
    cast,
    line,
    spot,
    dig,
    stow,
    fishing,
    tackle,
    rodIn,
  };
})();
