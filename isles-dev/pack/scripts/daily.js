// What the friends do with a day: which of the things they like comes next, where they go for it, who they talk to and about what, and how they get from island to island while nobody looks.
//   DAILY.tick(dt)          everybody who is about, whoever is over from the sea too (visitors.js). friend(b, dt) is one friend's next moment, whatever they are at: talking, waiting, held by a mind, walking, or done and off to something else
//   DAILY.topic(a, b)       what those two could talk about, and which of them begins. DAILY.chatter(talk, dt): the next line of it
//   roam(dt), in tick       now and then one of them turns up on another island, mostly where somebody is who plays. roams(b): whether they may.
// What each likes, and what is said, is in words.js (likes, quirk, between, talks). How somebody walks, sits and stands is in getabout.js (send, walk, pose, idle).
// For isles.js: DAILY.start({...}) before the first of them. S and T, the time in the game, are asked for each time.
"use strict";
const DAILY = (() => {
  const W = WORDS,
    I = B3_ISLES,
    TAU = Math.PI * 2,
    { told, fresh1, lineOf } = SPEECH;
  const { beside, face, idle, open, pose, rest, root, send, some, walk } = GETABOUT;
  const { bond, hearts, pairOf } = GREETING;
  let H, A, HOME, adrift, dark, dist, free, g, one, rnd, say; // prettier-ignore
  // round the fire, six of them
  const seat = k => {
    const a = (k / 6) * TAU + 0.9;
    return [Math.sin(a) * 11, Math.cos(a) * 11];
  };
  // a place by a fire, a towel: the first that nobody has, or is on the way to
  const spotFor = (b, i, k) =>
    I.SPOTS(i).find(
      q =>
        (q[3] === "sit") === (k === "sit") &&
        ![A.st.me, ...A.st.herd].some(
          o =>
            o !== b &&
            (Math.hypot(o.x - q[0], o.z - q[1]) < 3.5 ||
              (o.path && Math.hypot(o.path[o.path.length - 1][0] - q[0], o.path[o.path.length - 1][1] - q[1]) < 1)),
        ),
    );
  const some2 = (b, c, r) => {
    for (let n = 0; n < 30; n++) {
      const a = rnd(TAU),
        d = rnd(11, r),
        q = [c.x + Math.sin(a) * d, c.z + Math.cos(a) * d];
      if (open(b, ...q)) return q;
    }
    return some(b, b.isle);
  };
  const choose = b => {
    const w = Object.assign({}, W.likes[W.quirk[b.name]] || W.likes.dreamy),
      home = b.isle === HOME;
    if (dark()) {
      w.sit *= 3;
      w.nap = w.nap * 3 + 1;
      w.walk *= 0.4;
      w.fish *= 0.5;
    }
    if (!home || A.st.herd.some(o => o !== b && o.job === "fish")) w.fish = 0;
    if (!home) w.sit *= 0.6;
    if (b.isle.id !== "loose") delete w.tinker;
    else if (!w.tinker) w.tinker = 0;
    let r = rnd(Object.values(w).reduce((s, v) => s + v, 0));
    for (const k in w) if ((r -= w[k]) <= 0) return k;
    return "walk";
  };
  // those one can be go where they like (the Duke has his tables): from island to island when nobody looks, and mostly to where somebody is who plays, mine or a friend who is over. On the same island they keep about them
  const roams = b =>
      !b.guest &&
      !b.held &&
      Object.hasOwn(W.names, b.name) &&
      (!W.npc.includes(b.name) || (b.name === "storm" && STORM.whole)),
    players = () => [
      { x: A.st.me.x, z: A.st.me.z, at: g.isle, out: adrift() },
      ...[...TOGETHER.people.values()]
        .filter(p => p.b && !p.place)
        .map(p => ({ x: p.b.x, z: p.b.z, at: I.at(p.b.x, p.b.z, 1.6), out: p.on >= 0 })),
    ];
  let roamT = 9;
  const roam = dt => {
    if ((roamT -= dt) > 0 || DOING.is("cards bugs seek away green")) return;
    roamT = rnd(9, 20);
    const P = players(),
      far = (x, z, d) => P.every(p => Math.hypot(p.x - x, p.z - z) > d),
      L = A.st.herd.filter(
        b =>
          roams(b) && !MATES.has(b.name) && free(b) && !b.inn && !b.fishing && b.act !== "sleep" && far(b.x, b.z, 150),
      );
    if (!L.length) return;
    const b = one(L),
      wanted = P.filter(
        p => p.at && !p.out && p.at !== b.isle && A.st.herd.filter(o => roams(o) && o.isle === p.at).length < 3,
      ),
      p = wanted.length && Math.random() < 0.8 ? one(wanted) : null,
      i = p ? p.at : Math.random() < 0.35 ? one(I.L.filter(i => !i.old && far(i.x, i.z, i.r + 90))) : null;
    if (!i || i === b.isle) return;
    // (ashore at the landing stage, or somewhere on the beach if somebody would see them come out of nowhere)
    let at = null;
    for (let n = 0; n < 40 && !at; n++) {
      const [x, z] = n ? some(b, i, 0.86) : root(i);
      if (far(x, z, 78)) at = [x, z];
    }
    if (!at) return;
    b.isle = i;
    b.path = b.then = null;
    b.act = "";
    b.actK = 0;
    [b.x, b.z] = at;
    b.live = {};
    b.came = p ? H.T : 0;
    A.settleIn(b);
    b.job = "walk";
    b.t = 1;
    if (p) send(b, near2(b, p), () => (b.t = rnd(3, 8)));
  };
  // a place some steps from somebody, where one can stand
  const near2 = (b, p) => {
    for (let n = 0; n < 16; n++) {
      const a = rnd(TAU),
        d = rnd(12, 34),
        q = [p.x + Math.sin(a) * d, p.z + Math.cos(a) * d];
      if (open(b, ...q)) return q;
    }
    return some(b, b.isle);
  };
  const begin = b => {
    // (the Duke sits by his tables, and nowhere else)
    const k0 = choose(b),
      k = (b.job = b.name === "duke" && /^(sit|nap|fish)$/.test(k0) ? "walk" : k0),
      i = b.isle;
    b.t = rnd(16, 46);
    b.look = undefined;
    // (whoever has a house up on something goes home now and then, more often at night, looks out from there for a while, and comes down the same way before anything else)
    // (where one lives with another resident it is theirs, and the other one stays out of it)
    const theirs = i.lay && i.lay.climb && Object.keys(RESIDENTS.each("beside")).filter(id => W.homes[id] === i.id),
      rise = theirs && W.homes[b.name] === i.id && (!theirs.length || theirs.includes(b.name)) && i.lay.climb;
    if (rise) {
      const aloft = b.y > I.h(b.x, b.z) + 12,
        L = rise.map(q => i.lay.at(q)).map(q => [q[0] + i.x, q[1] + i.z]);
      if (aloft || (H.T > (b.rests || 0) && Math.random() < (dark() ? 0.6 : 0.35))) {
        const out = L[L.length - 2], // (the balcony; the last is indoors)
          to = aloft ? L.slice(0, -1).reverse() : L.slice(0, -1);
        b.job = "walk";
        send(b, to[to.length - 1], () => {
          b.t = aloft ? 1 : rnd(24, 60);
          if (aloft) b.rests = H.T + 90;
          if (!aloft) b.look = Math.atan2(out[0] - L[L.length - 1][0], out[1] - L[L.length - 1][1]);
        });
        b.path = to;
        b.long = -90;
        return;
      }
    }
    // (whoever plays draws them: more often than not a walk ends near one of them)
    const by = k === "walk" && roams(b) && Math.random() < 0.6 && players().filter(p => p.at === i && !p.out);
    if (k === "walk")
      send(b, by && by.length ? near2(b, one(by)) : b.name === "duke" ? some2(b, DEALER.TABLE, 34) : some(b, i), () => {
        b.t = rnd(3, 9);
        if (b.came && H.T - b.came < 60) {
          b.came = 0;
          const p = by && by.length ? by[0] : A.st.me;
          face(b, p);
          pose(b, "wave");
          if (dist(b, A.st.me) < 60) say(b, fresh1(W.lines.came));
          return;
        }
        if (Math.random() < 0.3) pose(b, one(["think", "wave", "cheer", "dance", "laugh", "flex"]));
      });
    else if (k === "sit" && i === HOME) {
      const s = [0, 1, 2, 3, 4, 5].filter(n => !A.st.herd.some(o => o.seat === n));
      b.seat = s.length ? one(s) : undefined;
      if (b.seat === undefined) {
        b.job = null;
        return;
      }
      const n = b.seat;
      send(b, seat(n), () => {
        if (b.seat !== n) return;
        if (!EIGENFORM.sit(b)) pose(b, "sit");
        b.t = rnd(30, 80);
      });
    } else if ((k === "sit" || k === "nap") && spotFor(b, i, k)) {
      const q = spotFor(b, i, k);
      send(b, [q[0], q[1]], () => {
        face(b, { x: q[2][0], z: q[2][1] });
        if (q[3] === "sleep" && b.K.legs !== false) b.want += Math.PI / 2; // (he lies across, his head to his right)
        pose(b, q[3]);
        b.t = rnd(40, 110);
      });
    } else if (k === "sit")
      send(b, some(b, i), () => {
        pose(b, "sit");
        b.t = rnd(20, 50);
      });
    else if (k === "tinker") {
      const p = I.from(i, [I.BENCH[0] + 6.4, I.BENCH[1] + rnd(-2.5, 2.5)]),
        c = I.from(i, I.BENCH);
      send(b, p, () => {
        face(b, { x: c[0], z: c[1] });
        pose(b, "tinker");
        b.t = rnd(30, 80);
      });
    } else if (k === "nap")
      send(b, some(b, i, 0.55), () => {
        pose(b, "sleep");
        b.t = rnd(40, 120);
      });
    else if (k === "fish") {
      const q = b.name.length % 2 ? 1 : -1,
        u = i.end - 9;
      send(b, [i.x + i.dx * u + i.dz * q * 2.4, i.z + i.dz * u - i.dx * q * 2.4], () => {
        b.look = b.yaw = b.want = Math.atan2(i.dz * q, -i.dx * q);
        b.t = rnd(70, 170);
        FISHING.cast(b);
      });
    } else {
      const L = A.st.herd.filter(
        o => o !== b && !o.guest && o.isle === i && free(o) && o.job !== "nap" && o.job !== "fish",
      );
      if (!L.length) {
        b.job = null;
        return;
      }
      const o = one(L),
        t = beside(b, o);
      if (!t) {
        b.job = null;
        return;
      }
      send(b, t, () => {
        if (!free(o) || dist(o, b) > 14) {
          b.job = null;
          return;
        }
        talk(b, o);
      });
    }
  };
  // what a and b talk about, and which of them begins: mostly what is between those two (W.between), while there is some they haven't said lately
  const topic = (a, b) => {
    const wink =
      [a, b].every(q => (g.aboard ? g.crew.includes(q) : dist(q, A.st.me) < 60)) && ASIDE.between(a.name, b.name);
    if (wink) return wink[0] === a.name ? { a, b, L: wink[2].slice() } : { a: b, b: a, L: wink[2].slice() };
    const own = W.between.filter(
        t => !told.includes(t) && ((t[0] === a.name && t[1] === b.name) || (t[0] === b.name && t[1] === a.name)),
      ),
      t = own.length && Math.random() < 0.7 ? one(own) : one(W.talks.filter(t => !told.includes(t))) || one(W.talks);
    told.push(t);
    if (told.length > 70) told.shift();
    if (!own.includes(t)) return { a, b, L: t.slice() };
    return t[0] === a.name ? { a, b, L: t[2].slice() } : { a: b, b: a, L: t[2].slice() };
  };
  const talk = (a, b) => {
    a.talk = b.talk = { ...topic(a, b), k: 0, t: 0.6 };
    const p = pairOf(a.name, b.name);
    if (hearts(p) >= 3 && Math.random() < 0.5) a.talk.L.push(one(W.close));
    for (const q of [a, b]) {
      if (q.path) {
        q.path = null;
        q.then = null;
        q.job = "chat";
      }
      q.t = Math.max(q.t || 0, 12);
    }
    face(a, b);
    if (b.act !== "sit") face(b, a);
  };
  const chatter = (c, dt) => {
    // (whoever can be heard is answered half a breath after they have finished, and nobody is cut short)
    const left = c.k && TONGUE.left(c.k % 2 ? c.a : c.b);
    if (left > 0) c.t = left + c.gap;
    c.t -= dt;
    if (c.t > 0) return;
    const L = c.L;
    if (c.k < L.length) {
      const w = c.k % 2 ? c.b : c.a;
      say(w, L[c.k]);
      c.t = 2.4 + L[c.k].length * 0.045;
      // (after a question a little sooner, and before three dots one thinks)
      c.gap = /^(\.\.\.|…)/.test(L[c.k + 1] || "") ? 1.3 : /\?$/.test(L[c.k]) ? 0.3 : 0.5;
      c.k++;
      return;
    }
    bond(c.a, c.b, 2);
    c.a.talk = c.b.talk = null;
    for (const q of [c.a, c.b])
      if (q.job === "chat" && q.act !== "sit" && Math.random() < 0.4) {
        pose(q, "wave");
        q.t = 3;
      } else if (q.job === "chat") q.t = 1;
  };
  const friend = (b, dt) => {
    // (on the way to the boat: mates.js)
    if (b.rush || b.trots) return;
    A.settle(b, dt);
    A.leaping(b, dt);
    if (b.fishing) FISHING.line(b.fishing, dt);
    if (b.talk) {
      if (b.talk.a === b) chatter(b.talk, dt);
      idle(b, dt);
      return;
    }
    if (b.hold > 0) {
      b.hold -= dt;
      if (b.hold <= 0) b.hold = 0;
      idle(b, dt);
      return;
    }
    if (b.held) return SEAT.live(b, dt);
    // (they sit with somebody, or dance: uses.js)
    if (TAG.holds(b)) return TAG.live(b, dt);
    if (USES.holds(b)) return USES.live(b, dt);
    if (JAM.holds(b)) return JAM.live(b, dt);
    if (walk(b, dt)) return;
    idle(b, dt);
    b.t -= dt;
    if (b.job && b.t > 0) {
      b.mut = (b.mut === undefined ? rnd(5, 30) : b.mut) - dt;
      if (b.mut < 0) {
        b.mut = rnd(24, 70);
        if (b.act !== "sleep" && dist(b, A.st.me) < 90 && g.says.length < 3)
          say(b, lineOf(b, b.inn ? "indoors" : b.job === "sit" && b.isle === HOME ? "fire" : ""));
      }
      return;
    }
    if (b.fishing) {
      b.fishing = null;
    }
    if (b.act) {
      rest(b);
      return;
    }
    b.seat = undefined;
    if (!INDOORS.out(b)) begin(b);
  };
  // everybody who is about. At a friend's they go by what the friend's page says
  const tick = dt => {
    if (TOGETHER.visiting()) return;
    roam(dt);
    const m = A.st.me;
    for (const b of A.st.herd.slice()) {
      if (b.guest) VISITORS.guest(b, dt);
      else {
        // (left behind on an island where nobody plays any more: home)
        if (
          !b.held &&
          !roams(b) &&
          !MATES.took(b.name) &&
          b.isle !== ABODES.of(b) &&
          b.isle !== g.isle &&
          Math.hypot(b.isle.x - m.x, b.isle.z - m.z) > 170
        ) {
          b.isle = ABODES.of(b);
          b.path = b.then = null;
          b.job = null;
          b.act = "";
          b.actK = 0;
          [b.x, b.z] = some(b, b.isle, 0.5);
          b.live = {};
          A.settleIn(b);
        }
        friend(b, dt);
      }
    }
  };
  return {
    start(h) {
      H = h;
      ({ A, HOME, adrift, dark, dist, free, g, one, rnd, say } = h); // prettier-ignore
    },
    chatter,
    roams,
    tick,
    topic,
  };
})();
