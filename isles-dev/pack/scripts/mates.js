// A crew of one's own: friends who were asked to come along. They keep to the island one is on, do as they like there and run after whoever wanders off; and when one goes aboard they drop whatever it was, run for the boat and leap in. Whoever doesn't make it, or has no seat, comes after in a boat of their own: a rowboat if one is in a rowboat oneself, else a skiff.
//   MATES.has(name), .any()     is that one of the crew; is there anybody
//   MATES.offer(b)              what there is to ask of a friend who stands near: to come along, or to go their own way again. null for who can't
//   MATES.coming(kind)          those who would come aboard a boat of that kind just now, for the words on a button
//   MATES.abroad(dt), .beside()  away from the isles (GOES): they walk along, and who of them can be talked to
//   b.rush                      they are on their way aboard, and daily.js leaves them alone
//   MATES.tick(dt), .scene(s, out)   .hulls(): the boats that follow
// Kept in S.mates: their names. On a visit to a friend one's crew stays at home. How one gets a seat is boarding.js's, how they walk getabout.js's.
"use strict";
const MATES = (() => {
  const MOST = 4,
    I = B3_ISLES,
    rnd = (a, b) => a + Math.random() * (b - a),
    one = L => L[(Math.random() * L.length) | 0];
  // (by how somebody is, and what anybody may say)
  const YES = {
      dreamy: "To sea? I was already there, a little. Yes.",
      daring: "I'm in! Where's the danger? Point me at it.",
      dozy: "Is there a hammock on this boat? Then yes.",
      eager: "YES. I packed yesterday. I didn't know why. Now I know why!",
      careful: "I'll bring a rope. And another rope. All right, yes.",
      easy: "Sure. I had nothing on till spring.",
      stormy: "Finally. Cast off before I change my mind.",
      unbothered: "Could do.",
      grand: "I accept. I shall require a seat near the front.",
      handy: "I'll fix things. There will be things.",
      keen: "Aye aye! Is that right? Aye aye!",
      attentive: "I noticed the boat needed somebody. I didn't like to say.",
      "": "Aye! I mean, yes. Do we say aye now?",
    },
    // (and the islanders, each for themselves)
    OWN = {
      mudge: "Is there water? There's water. I'm in. I'll bring my own puddle.",
      yuki: "I shall come. I will be very quiet. You may forget I'm there. Don't.",
      bjorn: "Out on the cold sea? With a towel? You had me at cold.",
      cinder: "I can hit things on a boat too, right? Great. Nothing that floats us.",
      lumi: "Oh! I can be the lamp! I'll be the best lamp.",
      coco: "I carry my house, so I'm packed. Which seat's got the best view?",
      thistle: "For the count. Somebody has to count what's out there.",
      basalt: "I have never gone anywhere. Let us go slowly. …Will it hold me?",
      juniper: "Me? Yes! I'll look out. I'm good at far away.",
      echo: "Coming. Coming. Coming.",
      wisp: "I saw that you'd ask. I packed tomorrow.",
      hern: "I stand very still on boats. People have remarked on it.",
      tico: "A CRUISE! I've got the shirt on already!",
      mort: "Splendid. Should anything happen, I have the measurements.",
      sol: "The dawn can come to ME for once. Lead on!",
      pip: "Sea mail! It's like mail but WETTER! Yes!",
      tyto: "I'll bring a book. I'll bring nine. It's a short trip, I hope not.",
      fennel: "Everything I haven't drawn is out there. Give me one minute. Ready.",
    },
    NO = ["I'll be around. Shout if you need a hand.", "It was good. My legs still think we're at sea.", "Back to dry land, then. Look after the boat."], // prettier-ignore
    RUSH = [
      "Wait for me!",
      "Coming!",
      "Hold the boat!",
      "Don't you dare leave without me!",
      "Two seconds! One and a half!",
    ],
    BEHIND = ["We'll catch up!", "Fine! We've got our own boat!", "Right behind you!", "Follow that boat! No, the other one. Ours. Yes."], // prettier-ignore
    THERE = ["There you are!", "Took the next boat. What did I miss?", "You could've said.", "Found you!"];
  let H = null,
    A = null,
    g = null,
    checked = null,
    lostT = 0; // how long one has been where they aren't
  const list = () => {
    const S = H.S;
    if (checked !== S.mates || !Array.isArray(S.mates))
      checked = S.mates = (Array.isArray(S.mates) ? S.mates : []).filter((n, k, L) => typeof n === "string" && (Object.hasOwn(WORDS.names, n) || LOCALS.may(n)) && L.indexOf(n) === k).slice(0, MOST); // prettier-ignore
    return checked.filter(n => n !== S.me);
  };
  const on = () => !!H && !TOGETHER.visiting(),
    has = n => on() && list().includes(n),
    any = () => on() && list().length > 0,
    far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z),
    // (the Duke has his tables)
    local = b => !Object.hasOwn(WORDS.names, b.name),
    may = b => on() && !b.guest && !b.held && b.name !== "duke" && (local(b) ? LOCALS.may(b.name) : DAILY.roams(b)),
    // (whoever only stands and talks breaks it off for the boat, or to come after me)
    breaks = b => {
      if (b.talk) {
        const c = b.talk;
        c.a.talk = c.b.talk = null;
      }
      b.hold = 0;
    },
    bound = b => b.held || b.rider || JAM.holds(b) || (TAG.on && TAG.holds(b)),
    free = b => !b.held && !b.talk && !b.hold && !b.rider && !JAM.holds(b) && !(TAG.on && TAG.holds(b)),
    ashore = () => A.st.herd.filter(b => !b.guest && has(b.name)),
    room = () => SHIPYARD.SHIPS[SHIPYARD.boat.kind].seats.length - TOGETHER.hostSeats();
  const ask = b => {
    const L = list(),
      called = H.cap(H.name(b.name));
    if (L.length >= MOST)
      return SPEECH.toast("Four is all that fits. Let somebody go first.", null, "The crew is full");
    H.S.mates = checked = [...H.S.mates, b.name];
    // (one who stood at their place all day is one of those who walk about, from now on)
    if (!A.st.herd.includes(b)) {
      b.isle = g.isle;
      b.r = 1.8;
      b.live = {};
      b.t = 6;
      b.job = "walk";
      A.st.herd.push(b);
    }
    A.strike(b, "cheer");
    A.strike(A.st.me, "wave");
    H.say(b, OWN[b.name] || YES[WORDS.quirk[b.name]] || YES[""]);
    GREETING.bond(A.st.me, b, 2);
    SOUND.prize();
    H.log(called + " joined the crew.");
    if (SAVE.first("mate")) SPEECH.toast("They keep to the island you're on, and run for the boat when you go aboard.", null, called + " is crew"); // prettier-ignore
    H.keep();
  };
  const part = b => {
    H.S.mates = checked = H.S.mates.filter(n => n !== b.name);
    b.rush = b.trots = null;
    A.strike(b, "wave");
    H.say(b, one(NO));
    H.log(H.cap(H.name(b.name)) + " left the crew.");
    H.keep();
  };
  const offer = b =>
    !may(b)
      ? null
      : has(b.name)
        ? ["Let " + H.name(b.name) + " go their own way", () => part(b)]
        : ["Ask " + H.name(b.name) + " to join the crew", () => ask(b)];
  const coming = kind =>
    ashore()
      .filter(b => free(b) && b.isle === g.isle)
      .slice(0, SHIPYARD.SHIPS[kind].seats.length);

  // ---- to the boat
  const captain = () => on() && g.aboard && g.riding === null && !AWAY.on && !FERRY.on && !REGATTA.on;
  const drop = b => {
    b.path = b.then = b.job = null;
    b.fishing = b.spot = b.roam = b.inn = null;
    b.act = "";
    b.actK = 0;
    b.stop = false;
  };
  const aboard = b => {
    b.rush = null;
    b.up = 0;
    BOARDING.takeOn(b);
    b.berth = -1; // (placeCrew finds one)
    g.crew.push(b);
    TOGETHER.placeCrew();
    b.mut = rnd(8, 20);
    SAILING.taker(b, SHIPYARD.boat, b.berth);
    SOUND.thump(0.6);
    if (SAVE.first("took_mate")) H.log("Cast off with a crew.");
  };
  const leads = (b, dt) => {
    const q = b.rush;
    if (!q) return false;
    const o = SHIPYARD.boat;
    if (!captain() || b.held) {
      b.rush = null;
      b.up = 0;
      drop(b);
      return false;
    }
    q.t += dt;
    // in the air, over the gap
    if (q.leap) {
      const k = Math.min(1, (q.leap.t += dt) / 0.5),
        [x, z, y] = q.leap.from;
      b.x = x + (o.x - x) * k;
      b.z = z + (o.z - z) * k;
      b.y = y + (I.SEA + 7 - y) * k;
      b.up = Math.sin(k * Math.PI) * 9;
      b.yaw = b.want = Math.atan2(o.x - x, o.z - z);
      b.amp = 1;
      if (k >= 1) aboard(b);
      return true;
    }
    if (q.t < q.wait) return (GETABOUT.idle(b, dt), true);
    const gap = SHIPYARD.toHull(o, b);
    if (gap < 13) {
      q.leap = { t: 0, from: [b.x, b.z, b.y] };
      b.path = b.then = null;
      return true;
    }
    // (she is under way and out of reach, she is full, or somebody doesn't find the way: a boat of their own, then)
    const off = Math.abs(o.v) > 6;
    if (q.t > (off ? 16 : 30) || (off && gap > 60 && q.t > 4) || (q.full && gap < 40)) {
      launch(b, q);
      return true;
    }
    // (straight for her, from step to step: a way that goes by the landing stage first sent them back and forth)
    if (!q.to || (q.again -= dt) < 0) {
      q.again = 0.6;
      q.to = BOARDING.ashore(b, o) || q.to || GETABOUT.root(b.isle);
    }
    const to = TREK.next(b, q.to[0], q.to[1], 1.5, dt),
      d = to ? Math.hypot(to[0] - b.x, to[1] - b.z) : 0;
    A.go(b, d > 0.3 ? (to[0] - b.x) / d : 0, d > 0.3 ? (to[1] - b.z) / d : 0, true, dt);
    return true;
  };

  // ---- ashore
  // a place some steps from somebody where one can stand
  const by = (b, p, r0, r1) => {
    for (let n = 0; n < 20; n++) {
      const a = rnd(0, 6.283),
        d = rnd(r0, r1),
        q = [p.x + Math.sin(a) * d, p.z + Math.cos(a) * d];
      if (GETABOUT.open(b, ...q)) return q;
    }
    return GETABOUT.some(b, b.isle);
  };
  const catchUp = (b, words) => {
    drop(b);
    b.trots = 14; // (seconds, at the most)
    if (words) H.say(b, one(words));
  };
  // at a run to where I am, and there they do as they like
  const trot = (b, dt) => {
    const m = A.st.me,
      to = far(b, m) < 17 || (b.trots -= dt) < 0 || b.held || b.talk ? null : TREK.next(b, m.x, m.z, 14, dt);
    if (!to) {
      b.trots = null;
      b.job = "walk";
      b.t = rnd(4, 10);
      if (far(b, m) < 40) GETABOUT.face(b, m);
      return;
    }
    const d = Math.hypot(to[0] - b.x, to[1] - b.z) || 1;
    A.go(b, (to[0] - b.x) / d, (to[1] - b.z) / d, true, dt);
  };
  // they come over after me: at the landing stage, or out of sight if I stand there
  const follow = b => {
    const m = A.st.me,
      i = g.isle;
    let at = GETABOUT.root(i);
    for (let n = 0; n < 30 && Math.hypot(at[0] - m.x, at[1] - m.z) < 55; n++) at = GETABOUT.some(b, i, 0.86);
    b.isle = i;
    drop(b);
    [b.x, b.z] = at;
    b.live = {};
    A.settleIn(b);
    catchUp(b, THERE);
  };

  // ---- the boats that follow: {o, L: who is in it, the first at the helm, lag}. They go where I went, along TRAIL, so wherever I got through they do
  const FLEET = [],
    TRAIL = []; // [x, z], the newest last
  const bring = (o, x, z) => {
    o.live = {};
    o.sea = null;
    o.v = 0;
    [o.x, o.z] = [x, z];
  };
  const launch = (b, q) => {
    const mine = SHIPYARD.boat,
      kind = mine.kind === "rowboat" ? "rowboat" : "skiff";
    BOARDING.takeOn(b);
    b.rush = b.trots = null;
    b.up = 0;
    b.fishing = b.spot = b.roam = null;
    let f = FLEET.find(f => f.o.kind === kind && f.L.length <= SHIPYARD.SHIPS[kind].seats.length);
    if (!f) {
      const at = q.to || GETABOUT.root(b.isle),
        o = {
          kind,
          x: 0,
          z: 0,
          yaw: Math.atan2(mine.x - at[0], mine.z - at[1]),
          v: 0,
          tr: 0,
          live: {},
          look: {},
          mates: 1,
        };
      // (off the shore they ran to, as far out as it is deep enough, and not on top of mine)
      let best = null;
      for (const turn of [0, 0.6, -0.6, 1.1, -1.1, 1.6, -1.6]) {
        const [u, v] = [Math.sin(o.yaw + turn), Math.cos(o.yaw + turn)];
        let d = 8;
        while (d < 60 && I.h(at[0] + u * d, at[1] + v * d) > I.SEA - 2.4) d += 3;
        const p = [at[0] + u * d, at[1] + v * d],
          room = Math.hypot(p[0] - mine.x, p[1] - mine.z) - SHIPYARD.SHIPS[mine.kind].wide - 18,
          bad =
            d +
            (d >= 60 ? 200 : 0) +
            (room < 0 ? 100 - room : 0) +
            (FLEET.some(q => Math.hypot(q.o.x - p[0], q.o.z - p[1]) < 24) ? 90 : 0);
        if (!best || bad < best.bad) best = { bad, p };
      }
      bring(o, ...best.p);
      FLEET.push((f = { o, L: [], lag: 26 + FLEET.length * 30, side: FLEET.length % 2 ? -1 : 1 }));
      H.say(b, one(BEHIND));
      if (SAVE.first("own_boat")) H.log("The crew came after in a boat of their own.");
    }
    f.L.push(b);
  };
  const sit = (f, dt) =>
    f.L.forEach((b, k) => {
      const { o } = f,
        rows = o.kind === "rowboat" && !k;
      SAILING.taker(b, o, k - 1);
      b.act = k ? SHIPYARD.SHIPS[o.kind].seats[k - 1][3] : rows && o.v > 3 ? "row" : SHIPYARD.SHIPS[o.kind].helm[3];
      b.actK = b.act ? 1 : 0;
      b.stop = false;
      b.ways = undefined;
      if (rows) {
        b.ways = { reach: 0, glad: 0, low: 0, look: 0, lean: 0, clock: H.T };
        GRIP.oars(b, SAILING.hull(o), (H.T * 2.6) % 6.283, Math.min(1, Math.abs(o.v) / 8));
      }
      b.want = b.yaw;
      const w = b.yaw;
      A.go(b, 0, 0, false, dt);
      b.yaw = b.want = w;
      SAILING.taker(b, o, k - 1);
    });
  // ashore again, where I am or as near as their boat lies to it
  const land = f => {
    const m = A.st.me,
      i = g.isle;
    for (const b of f.L) {
      b.deck = b.ship = b.talk = null;
      b.ways = undefined;
      b.act = "";
      b.actK = 0;
      b.isle = i;
      const p = BOARDING.ashore(b, f.o) || by(b, m, 14, 40);
      [b.x, b.z] = [p[0] + rnd(-2, 2), p[1] + rnd(-2, 2)];
      b.live = {};
      A.settleIn(b);
      A.st.herd.push(b);
      catchUp(b, b === f.L[0] ? THERE : null);
    }
    f.L = [];
  };
  const fleet = dt => {
    const mine = SHIPYARD.boat,
      Q = SHIPYARD.SHIPS,
      end = TRAIL[TRAIL.length - 1];
    if (captain() && (!end || Math.hypot(end[0] - mine.x, end[1] - mine.z) > 7)) {
      // (set down somewhere else altogether: what was before is of no use)
      if (end && Math.hypot(end[0] - mine.x, end[1] - mine.z) > 150) TRAIL.length = 0;
      TRAIL.push([mine.x, mine.z]);
      if (TRAIL.length > 260) TRAIL.shift();
    }
    for (const f of FLEET.slice()) {
      const { o } = f,
        off = Math.hypot(o.x - mine.x, o.z - mine.z);
      if (!f.L.length) {
        // (it lies where they left it, till nobody is near to see it go)
        o.v *= Math.exp(-dt * 2);
        if (Math.hypot(o.x - A.st.me.x, o.z - A.st.me.z) > 330 || f.L.some(b => b.held))
          FLEET.splice(FLEET.indexOf(f), 1);
        continue;
      }
      // where to: along my wake, as far behind as there is to be
      let k = TRAIL.length - 1,
        back = 0;
      while (k > 0 && back < f.lag + Q[mine.kind].long) {
        back += Math.hypot(TRAIL[k][0] - TRAIL[k - 1][0], TRAIL[k][1] - TRAIL[k - 1][1]);
        k--;
      }
      // (the piece of it that is nearest, and on from there)
      let near = k,
        best = 1e9;
      for (let n = Math.max(0, k - 120); n <= k; n++) {
        const d = Math.hypot(TRAIL[n][0] - o.x, TRAIL[n][1] - o.z);
        if (d <= best) ((best = d), (near = n));
      }
      // (hopelessly far behind: a good way up the wake, where nobody looks)
      if (off > 420) {
        // (I am ashore by now, somewhere else: then so are they)
        if (!captain()) {
          if (!g.aboard && g.isle && !AWAY.on) land(f);
          continue;
        }
        const n = Math.max(0, k - 22),
          back1 = [mine.x - Math.sin(mine.yaw) * 150, mine.z - Math.cos(mine.yaw) * 150];
        if (k > 8) bring(o, ...TRAIL[(near = n)]);
        else if (I.h(...back1) < I.SEA - 3) bring(o, ...back1);
      }
      // (over to one side of it where the sea is open: right behind me their sail stood between me and whoever looks on)
      const p1 = TRAIL[Math.min(k, near + 3)] || [mine.x, mine.z],
        p0 = TRAIL[Math.max(0, Math.min(k, near + 3) - 4)] || p1,
        l0 = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) || 1,
        [ux, uz] = [(p1[0] - p0[0]) / l0, (p1[1] - p0[1]) / l0],
        wide = (f.side || 1) * (Q[mine.kind].wide + Q[o.kind].long + 22),
        open = [0.4, 0.8, 1.25].every(q =>
          [0, 40].every(w => I.h(p1[0] + uz * wide * q + ux * w, p1[1] - ux * wide * q + uz * w) < I.SEA - 6),
        );
      f.out = (f.out || 0) + ((open && l0 > 1 ? wide : 0) - (f.out || 0)) * (1 - Math.exp(-dt * 0.8));
      const out = ([x, z]) => [x + uz * f.out, z - ux * f.out],
        to = out(p1),
        end1 = out(TRAIL[Math.max(0, k)] || p1),
        d = Math.hypot(to[0] - o.x, to[1] - o.z),
        rest1 = Math.hypot(end1[0] - o.x, end1[1] - o.z) || 0,
        // (they row as if it were a race: however fast I am they keep up, and gain on me where they have fallen behind)
        top = Math.max(Q[o.kind].go[1], Math.abs(mine.v)) * (rest1 > 60 ? 1.5 : 1.15),
        want = rest1 < 12 ? 0 : Math.min(top, Math.abs(mine.v) * 0.8 + rest1 * 0.9 + 4),
        turn = d > 5 ? A.turn(Math.atan2(to[0] - o.x, to[1] - o.z) - o.yaw) : 0;
      o.v += (want * (1 - 0.55 * Math.min(1, Math.abs(turn))) - o.v) * (1 - Math.exp(-dt * 1.6));
      const by1 = Math.max(-1, Math.min(1, turn * 2)) * Math.min(1, 0.25 + o.v / 26) * 1.7 * dt;
      o.yaw += Math.abs(by1) > Math.abs(turn) ? turn : by1;
      o.tr = (o.tr || 0) + (Math.max(-1, Math.min(1, turn * 2)) - (o.tr || 0)) * (1 - Math.exp(-dt * 4));
      o.x += Math.sin(o.yaw) * o.v * dt;
      o.z += Math.cos(o.yaw) * o.v * dt;
      // (and never into my own hull: they hold off)
      const gap = SHIPYARD.toHull(mine, o) - Q[o.kind].long * 0.8 - 3;
      if (gap < 0 && captain()) {
        const [rx, rz] = [o.x - mine.x, o.z - mine.z],
          r1 = Math.hypot(rx, rz) || 1,
          by = Math.min(-gap, 30) * (1 - Math.exp(-dt * 3)),
          [x, z] = [o.x + (rx / r1) * by, o.z + (rz / r1) * by];
        if (I.h(x, z) < I.SEA - 3) ((o.x = x), (o.z = z));
        o.v *= Math.exp(-dt * 1.5);
      }
      sit(f, dt);
      // (the captain has gone ashore, and they have come as near as they can)
      if (!captain() && !g.aboard && g.isle && !AWAY.on && (o.v < 5 || off < 45)) land(f);
    }
  };
  const scene = (s, out) => {
    if (DOING.hidden()) return;
    FLEET.forEach(({ o, L }, k) => {
      const e = s.cam.eye,
        d = A.afar(900);
      if (Math.hypot(e[0] - o.x, e[2] - o.z) > d) return;
      const t = DRAWN.vessel("mates" + k, o);
      t.far = d;
      s.mons.push(t);
      BOATS.gear(s, out, t, o);
      for (const b of L) s.mons.push(A.bodyOf(b));
      if (H.dark())
        for (const l of SHIPYARD.SHIPS[o.kind].lamps || [])
          out.lamp(A.b3.at(t.M, RIG.lamp(o, l)), 30, BOATS.glow(o), 0.5);
    });
  };
  let T = 0;
  const tick = dt => {
    // (over at a friend's nobody of mine is about: household.js has them at home again afterwards)
    if (!on()) return void (FLEET.length = TRAIL.length = 0);
    T += dt;
    if (FLEET.length || captain()) fleet(dt);
    // (an islander who was let go: home, once nobody looks)
    for (const b of A.st.herd.slice())
      if (!b.guest && !b.held && local(b) && LOCALS.lines(b.name).length && !has(b.name) && far(b, A.st.me) > 170)
        A.st.herd.splice(A.st.herd.indexOf(b), 1);
    const L = ashore();
    if (!L.length) return;
    for (const b of L) {
      leads(b, dt);
      if (b.trots) trot(b, dt);
    }
    if (captain()) {
      lostT = 0;
      // (with friends over there are their pages as well, which know nothing of a second boat: then only who has a seat)
      let left = room() - L.filter(b => b.rush && !b.rush.full).length;
      for (const b of L) {
        if (b.rush || bound(b) || (left < 1 && TOGETHER.people.size)) continue;
        left--;
        breaks(b);
        drop(b);
        b.trots = null;
        const near = b.isle === SHIPYARD.boat.from || SHIPYARD.toHull(SHIPYARD.boat, b) < 260;
        b.rush = { t: near ? 0 : 14, wait: rnd(0.1, 0.9), again: 0, full: left < 0 };
        if (near && Math.random() < 0.6) H.say(b, one(RUSH));
      }
      return;
    }
    if (g.aboard || AWAY.on || FERRY.on || WYRM.up || SWIM.on || INDOORS.inside || DOING.is("table game cards bugs"))
      return;
    const m = A.st.me,
      away = L.filter(b => b.isle !== g.isle);
    lostT = away.length && g.isle && !g.isle.old ? lostT + dt : 0;
    if (lostT > 5) {
      lostT = 2.5; // (one after the other)
      if (!bound(away[0])) (breaks(away[0]), follow(away[0]));
    }
    for (const b of L) {
      if (b.isle !== g.isle || b.rush || b.trots || !free(b) || T < (b.minded || 0)) continue;
      if (far(b, m) > 75 && !b.trots) {
        b.minded = T + 4;
        catchUp(b);
      }
    }
  };

  // ---- and away from the isles, where there is room to walk about: they come along on foot. What walks there is theirs for the time being, and who
  // stands on the isles stays as they are (away.js lays them by)
  const GOES = ["mainland", "below"],
    HERE = ["We took the next one.", "So THIS is where it goes.", "Lead on. We're right behind you.", "Nobody said it was this big."], // prettier-ignore
    LONG = ["Wait! Short legs!", "You walk fast.", "Coming, coming!"];
  let troop = null; // {id, L: [body], said}
  const abroad = dt => {
    if (!AWAY.on || !GOES.includes(AWAY.id)) return void (troop = null);
    if (AWAY.shows || !on()) return;
    const m = A.st.me,
      tall = AWAY.here.tall || 8,
      // (a place behind me and to the side, each their own)
      spot = (k, d) => {
        const a = m.yaw + Math.PI + (k - 1.5) * 0.62;
        return [m.x + Math.sin(a) * d, m.z + Math.cos(a) * d];
      },
      good = (x, z) => AWAY.dry(x, z) && Math.abs(A.high(x, z, tall) - m.y) < 14,
      set = (b, k) => {
        for (const d of [38, 26, 16, 52]) {
          const [x, z] = spot(k, d);
          if (!good(x, z)) continue;
          Object.assign(b, {
            x,
            z,
            y: A.high(x, z, tall),
            live: {},
            stuck: false,
            lost: 0,
            v: 0,
            yaw: m.yaw,
            want: m.yaw,
          });
          A.settleIn(b);
          return true;
        }
        return false;
      };
    if (!troop || troop.id !== AWAY.id) {
      // (not while one is still in the air)
      if (m.up > 2 || BALLOON.on) return;
      troop = { id: AWAY.id, L: [], said: 0 };
      A.st.herd = A.st.herd.slice(); // (a list of its own: away.js has the other one for those who live there)
      list().forEach((n, k) => {
        const b = A.being(n, m.x, m.z);
        if (!b) return;
        Object.assign(b, { r: 1.8, rest: 3, mate: 1 });
        if (!set(b, k)) return;
        troop.L.push(b);
        A.st.herd.push(b);
      });
      if (troop.L[0]) H.say(troop.L[0], one(HERE));
    }
    troop.said -= dt;
    const calm = m.up < 2 && !BALLOON.on;
    troop.L.forEach((b, k) => {
      A.settle(b, dt);
      const d = far(b, m);
      // (out of sight behind, or held up by something: they are there again as soon as I am on my feet)
      b.lost = d > 26 && (b.stuck || d > (b.was || 0) + 0.02) ? (b.lost || 0) + dt : Math.max(0, (b.lost || 0) - dt);
      b.was = d;
      b.stuck = false;
      if (calm && (d > 210 || b.lost > (d > 45 ? 2.5 : 7))) {
        if (set(b, k) && troop.said < 0) ((troop.said = 25), H.say(b, one(LONG)));
        return;
      }
      if (b.act && d < 30) {
        A.go(b, 0, 0, false, dt);
        return;
      }
      const [x, z] = spot(k, 13),
        l = Math.hypot(x - b.x, z - b.z) || 1;
      b.goes = b.goes ? l > 3.5 : d > 25;
      if (b.goes) {
        b.act = "";
        // (whoever has fallen behind makes up for it, or one would only ever see them from afar)
        return A.go(
          b,
          (x - b.x) / l,
          (z - b.z) / l,
          d > 32 || m.amp > 0.9,
          dt * Math.min(1.9, 1 + Math.max(0, d - 28) / 45),
        );
      }
      A.go(b, 0, 0, false, dt);
      // (standing about they look at one another, at me, or round)
      if ((b.rest -= dt) < 0) {
        b.rest = 3 + Math.random() * 6;
        const o = Math.random() < 0.4 ? m : one(troop.L);
        b.look = o === b ? b.yaw + (Math.random() - 0.5) * 2 : Math.atan2(o.x - b.x, o.z - b.z);
        if (troop.said < 0 && d < 30 && Math.random() < 0.25)
          ((troop.said = 30 + Math.random() * 40), H.say(b, SPEECH.lineOf(b)));
      }
      if (b.look !== undefined) {
        b.yaw += A.turn(b.look - b.yaw) * (1 - Math.exp(-dt * 4));
        b.want = b.yaw;
      }
    });
  };
  // the nearest of them there, to be talked to
  const beside = () => {
    if (!troop || !AWAY.on) return null;
    const b = troop.L.filter(b => far(b, A.st.me) < 15).sort((a, b) => far(a, A.st.me) - far(b, A.st.me))[0];
    return b ? Object.assign(["Talk to " + H.name(b.name), () => H.chat(b, () => SPEECH.lineOf(b))], { on: b }) : null;
  };
  return {
    abroad,
    beside,
    start: h => {
      H = h;
      ({ A, g } = h);
      checked = null;
      lostT = 0;
      FLEET.length = TRAIL.length = 0;
    },
    has,
    any,
    offer,
    coming,
    tick,
    scene,
    // is that islander away from home with me? (Also one who was let go, until nobody sees them leave)
    took: k => has(k) || FLEET.some(f => f.L.some(b => b.name === k)) || (!!A && (A.st.herd.some(b => b.name === k) || g.crew.some(b => b.name === k))), // prettier-ignore
    locals: () => (on() ? list().filter(n => !Object.hasOwn(WORDS.names, n)) : []),
    rides: n => FLEET.some(f => f.L.some(b => b.name === n)),
    hulls: () => FLEET.map(f => f.o),
    get list() {
      return on() ? list() : [];
    },
  };
})();
