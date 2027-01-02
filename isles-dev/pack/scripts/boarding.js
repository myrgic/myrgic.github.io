// Whoever is in the boat: getting in with those who stand near, a seat in a friend's boat, out again on the shore or over the side, what the crew does meanwhile; and residents for whom an agent thinks, who come aboard or take the empty boat out (helm.js). How she sails is sailing.js.
// For isles.js: BOARDING.start({...}) once SAILING has begun. ride and drift are the frame of whoever sits in a friend's boat or in their own, crewed that of those who came along. T is asked for each time. Author: wingnut.
"use strict";
const BOARDING = (() => {
  const N = TOGETHER,
    I = B3_ISLES,
    SEA = I.SEA,
    TAU = Math.PI * 2,
    { ship, hull, taker, WHEELS } = SAILING;
  const { land, onDock, open, rest, root } = GETABOUT;
  const { R0, SHIPS, boat, byMe, take, toHull } = SHIPYARD;
  const { bond } = GREETING;
  let H, A, HOME, cap, dist, g, keep, log, name, one, rnd, say, stow, wish; // prettier-ignore
  const near4 = (m, k = boat.kind) =>
    // (whoever has a crew has nobody else along: those come by themselves, mates.js)
    N.people.size || MATES.any()
      ? []
      : A.st.herd
          .filter(o => !o.guest && !o.held && !o.fishing && dist(o, m) < (R0(k) ? 32 : 75))
          .sort((a, b) => dist(a, m) - dist(b, m))
          .slice(0, SHIPS[k].seats.length);
  const names = L =>
    L.length < 2
      ? L.map(b => name(b.name)).join("")
      : L.slice(0, -1)
          .map(b => name(b.name))
          .join(", ") +
        " and " +
        name(L[L.length - 1].name);
  const takeOn = o => {
    A.st.herd.splice(A.st.herd.indexOf(o), 1);
    if (o.talk) {
      const c = o.talk;
      c.a.talk = c.b.talk = null;
    }
    o.path = o.then = o.talk = null;
    o.inn = o.cushion = null;
    o.job = null;
    o.seat = undefined;
    o.hold = 0;
    o.act = "";
    o.actK = 0;
    o.stop = false;
    o.live = {};
  };
  const board = () => {
    N.invalidateHostBoard();
    const m = A.st.me,
      o0 = byMe(m);
    // (somebody has mine out while I take another)
    if (o0 && o0 !== boat) HELM.home("Whoever plays here has taken another boat.");
    // (somebody is waiting in the boat I jumped from)
    const wait = g.crew.length > 0;
    if (!wait && o0 && o0 !== boat) take(o0);
    const wet = !!SWIM.on;
    if (wet) SWIM.out();
    stow();
    rest(m);
    m.act = "";
    m.actK = 0;
    g.aboard = true;
    const C = wait ? g.crew : wet ? [] : near4(m).sort((a, b) => b.size - a.size);
    if (!wait)
      C.forEach((o, i) => {
        takeOn(o);
        o.berth = i === C.length - 1 && C.length > 2 ? 2 : i < 2 ? i : i + 1;
        o.mut = 3 + i * 9;
      });
    g.crew = C;
    g.banter = null;
    g.chatT = 14;
    if (C.length && !wait) log("Out in the boat with " + names(C) + ".");
    SAVE.first("took_" + boat.kind);
    if (!wait) {
      boat.from = g.isle;
    }
    if (PHOTO.on) PHOTO.shut(); // (or it would give back how near it was ashore)
    A.st.zoom *= g.zk = SHIPS[boat.kind].zoom;
    if (SAVE.first("sail")) {
      SPEECH.toast("Point where you want to go. Pull up near any shore to get off.", null, "Off we go");
    }
  };
  // a seat in a friend's boat
  const join = p => {
    // Host-boat seats are granted by their captain, rather than guessed by guests.
    if (N.visiting() && p.id === 0) return N.askSeat(p);
    joinGranted(p);
  };
  const joined = who => {
    log("Out in the boat with " + who + ".");
    SPEECH.toast("You can fish while they steer.", null, "In " + who + "'s boat");
  };
  const joinGranted = (p, pending = false) => {
    const m = A.st.me;
    if (SWIM.on) SWIM.out();
    stow();
    rest(m);
    m.act = "";
    m.actK = 0;
    g.aboard = true;
    g.riding = p.id;
    g.unsure = pending;
    boat.from = g.isle;
    if (PHOTO.on) PHOTO.shut(); // (or it would give back how near it was ashore)
    A.st.zoom *= g.zk = SHIPS[p.ship.kind].zoom;
    if (!pending) joined(p.who);
  };
  const ashore = (m = A.st.me, boat = ship()) => {
    let best = null;
    for (let r = 6; r < 40 + SHIPS[boat.kind].room && !best; r += 2)
      for (let k = 0; k < 24 && !best; k++) {
        const a = (k / 24) * TAU + boat.yaw,
          x = boat.x + Math.sin(a) * r,
          z = boat.z + Math.cos(a) * r;
        if (
          (I.L.some(i => onDock(i, x, z) && land(x, z) > 0.5) &&
            !A.blocked(Object.assign({}, m, { x: 1e6, z: 1e6, y: undefined }), x, z)) ||
          (open(m, x, z) && I.h(x, z) > SEA + 0.7)
        )
          best = [x, z];
      }
    return best;
  };
  // A resident has a body of their own. Never operate the human player’s avatar, boat or controls.
  const residentBoardError = b => {
    if (!b || !b.held || !A.st.herd.includes(b) || b.guest) return "That resident is not available to board.";
    if (N.visiting() || AWAY.on || !g.aboard || g.riding !== null) return "The host is not captaining their own boat.";
    if (Math.abs(boat.v) >= 12) return "The boat is moving; wait until it slows.";
    if (toHull(boat, b) >= 20) return "Too far from the host’s boat.";
    if (!(
      (I.L.some(i => onDock(i, b.x, b.z) && land(b.x, b.z) > 0.5) &&
        !A.blocked(Object.assign({}, b, { x: 1e6, z: 1e6, y: undefined }), b.x, b.z)) ||
      (open(b, b.x, b.z) && I.h(b.x, b.z) > SEA + 0.7)
    ))
      return "You must stand on safe ground to board.";
    if (N.hostSeats() >= SHIPS[boat.kind].seats.length) return "The host’s boat is full.";
    return "";
  };
  const boatShore = b => {
    if (N.visiting() || AWAY.on || !g.aboard || g.riding !== null || Math.abs(boat.v) >= 12 || g.crew.includes(b))
      return null;
    const p = ashore(b, boat);
    if (!p) return null;
    const [x, z] = p,
      isle = I.at(x, z, 1.8);
    return isle && toHull(boat, { x, z }) < 16 ? { x, z, isle, near: 3 } : null;
  };
  // (said only to whoever is near a boat that somebody steers: the others have no use for it)
  const boatOffer = b => {
    if (N.visiting() || AWAY.on || !g.aboard || g.riding !== null || toHull(boat, b) >= 75) return "";
    const why = residentBoardError(b);
    return why ? "Boat: " + why : "Boat: do board to get aboard the host’s boat.";
  };
  const boatAct = (b, what) => {
    const no = text => ({ ok: false, text }),
      yes = text => ({ ok: true, text });
    if (what === "board") {
      if (g.crew.includes(b)) return yes("Already aboard.");
      const why = residentBoardError(b);
      if (why) return no(why);
      CARDS.minds.up(b.name);
      takeOn(b);
      b.fishing = b.spot = b.roam = null;
      b.seatPassenger = true;
      b.berth = -1; // (placeCrew finds one)
      g.crew.push(b);
      N.placeCrew();
      b.mut = 30;
      taker(b, boat, b.berth);
      return yes("Aboard the host’s boat.");
    }
    if (!g.crew.includes(b) || !b.held) return no("You are not aboard.");
    if (Math.abs(boat.v) >= 12) return no("The boat is moving; wait until it slows.");
    const p = ashore(b, boat);
    if (!p) return no("There is no safe shore to step onto.");
    HELM.leave(b, "You left the boat.");
    HOUSEHOLD.unseat(b);
    b.deck = b.spot = b.roam = b.talk = null;
    b.seatPassenger = b.helm = false;
    b.ways = undefined;
    b.act = "";
    b.actK = 0;
    b.isle = I.at(...p, 1.8) || g.isle;
    [b.x, b.z] = p;
    A.settleIn(b);
    b.live = {};
    A.st.herd.push(b);
    N.placeCrew();
    return yes("Back ashore.");
  };
  // Somebody takes my boat out while I am ashore (helm.js): why they can't, how they get in, and how it comes back
  const lend = b => {
      if (N.visiting() || AWAY.on || g.aboard || g.riding !== null) return "The boat isn't lying there empty.";
      if (N.people.size) return "There are friends over, and the boat stays here for them.";
      if (EVENING.on || SWIM.on || FERRY.on || REGATTA.on) return "Whoever plays here may need the boat just now.";
      if (g.crew.length) return g.crew.includes(b) ? "Already aboard." : "Somebody else is in the boat.";
      if (toHull(boat, b) >= 20) return "Too far from the boat.";
      return "";
    },
    embark = b => {
      CARDS.minds.up(b.name);
      takeOn(b);
      b.fishing = b.spot = b.roam = null;
      b.seatPassenger = true;
      b.berth = 0;
      b.mut = 30;
      g.crew = [b];
      g.banter = null;
      boat.from = b.isle;
      taker(b, boat, 0);
      log(cap(name(b.name)) + " took the boat out.");
      SPEECH.toast(
        "Call it back from where it lay, whenever you want it.",
        null,
        cap(name(b.name)) + " is out in your boat",
      );
      keep();
    },
    // (l: what helm.js knows of it, on: is somebody in it. Those who come along: whoever is in it or on another island than it was taken from)
    bring = (l, on) => {
      const i = I.L.find(i => i.id === l.isle) || HOME,
        L = [...l.who.keys()].filter(b => (on && b === l.b) || (A.st.herd.includes(b) && b.held && b.isle !== i));
      Object.assign(boat, { x: l.x, z: l.z, yaw: l.yaw, v: 0, tr: 0, slip: 0, live: {} });
      if (on) {
        g.crew = [];
        g.banter = null;
      }
      for (const b of L) {
        b.deck = b.spot = b.roam = b.talk = b.path = b.then = b.fishing = null;
        b.seatPassenger = b.helm = false;
        b.ways = undefined;
        b.act = "";
        b.actK = 0;
        b.isle = i;
        // (beside whoever stands there already)
        const [x, z] = root(i);
        [b.x, b.z] = [x, z];
        for (let k = 0; k < 12 && A.st.herd.some(o => o !== b && dist(o, b) < 4); k++)
          [b.x, b.z] = [x + Math.sin(k * 2.4) * (4 + k), z + Math.cos(k * 2.4) * (4 + k)];
        A.settleIn(b);
        b.live = {};
        if (!A.st.herd.includes(b)) A.st.herd.push(b);
      }
      return L;
    };
  // the first time on an island is worth a word
  const touchdown = (i, from) => {
    if (i !== from && SAVE.first("on_" + i.id)) {
      log("First time on " + i.name + ".");
      SPEECH.toast("Put something out here and see who comes.", null, i.name);
      wish("Landfall on " + i.name);
    }
  };
  // I am in no boat any more. Where I stand then is for whoever calls this, before `settleIn` or `disembark`
  const leaveBoat = () => {
    const m = A.st.me;
    DECK.back();
    stow();
    g.aboard = false;
    g.riding = null;
    m.deck = null;
    m.act = "";
    m.actK = 0;
    A.st.zoom /= g.zk;
  };
  // over the side, for a swim. Whoever came along waits in the boat
  const overboard = () => {
    N.invalidateHostBoard();
    const m = A.st.me,
      o = ship(),
      Q = SHIPS[o.kind],
      side = [1, -1]
        .map(k => {
          const a = o.yaw + (k * Math.PI) / 2,
            d = Q.wide + 5;
          return [I.h(o.x + Math.sin(a) * (d + 12), o.z + Math.cos(a) * (d + 12)), a, d];
        })
        .sort((p, q) => p[0] - q[0])[0];
    leaveBoat();
    if (o === boat) boat.v = 0;
    m.yaw = side[1];
    m.up = 0;
    SWIM.go(o.x + Math.sin(side[1]) * side[2], o.z + Math.cos(side[1]) * side[2], SEA + m.size * 0.6 + 2, true);
    A.st.vis = 0;
    keep();
  };
  // the crew steps off at p, on island i
  const disembark = (p, i) => {
    const m = A.st.me,
      C = g.crew;
    g.crew = [];
    g.banter = null;
    C.forEach((o, k) => {
      o.deck = o.talk = null;
      o.seatPassenger = o.helm = false;
      o.ways = undefined;
      o.act = "";
      o.actK = 0;
      o.isle = i;
      o.x = p[0] + Math.sin(k * 2.1) * 3;
      o.z = p[1] + Math.cos(k * 2.1) * 3;
      A.settleIn(o);
      o.live = {};
      A.st.herd.push(o);
      o.job = "walk";
      o.t = 4 + k * 3;
      if (i !== boat.from) {
        bond(m, o, 5);
        for (const q of C) if (q !== o && C.indexOf(q) > k) bond(o, q, 3);
        if (!k)
          say(
            o,
            one([
              "Land! Lovely, solid land.",
              "That was brilliant. Again?",
              "We made it! I mean, of course we did.",
              "Best crossing yet.",
            ]),
          );
      }
    });
  };
  const alight = () => {
    const p = ashore(),
      m = A.st.me,
      o0 = ship();
    if (!p) return;
    N.invalidateHostBoard();
    leaveBoat();
    m.x = p[0];
    m.z = p[1];
    m.y = land(...p);
    m.yaw = m.want = Math.atan2(p[0] - o0.x, p[1] - o0.z);
    if (o0 === boat) boat.v = 0;
    const i = (g.isle = I.at(p[0], p[1], 1.8) || g.isle);
    disembark(p, i);
    touchdown(i, boat.from);
    A.st.vis = 0;
    keep();
  };
  // sitting in a friend's boat: it goes where they steer. They step off, and so do I; they are gone, and I am back on the sand
  const ride = (dx, dz, run, dt) => {
    const m = A.st.me,
      o = N.boat(g.riding),
      p = N.people.get(g.riding);
    if (!o || !p) {
      leaveBoat();
      m.x = 4;
      m.z = 24;
      A.settleIn(m);
      g.isle = HOME;
      A.st.vis = 0;
      return;
    }
    if (p.on !== p.id) {
      alight();
      // (they are gone, and there is no shore: nobody is left sitting there)
      if (g.aboard) overboard();
      return;
    }
    if (DECK.drive(dx, dz, run, dt)) return;
    const k = N.berth(),
      w = () => {
        taker(m, o, k, !!g.line);
        m.want = m.yaw;
      };
    w();
    if (!g.line) {
      m.act = (SHIPS[o.kind].seats[k] || [])[3] || "";
      m.actK = m.act ? 1 : 0;
      m.stop = false;
    }
    A.go(m, 0, 0, false, dt);
    w();
  };
  // whoever has the helm, at the oars or the wheel
  const steers = m => {
    m.act = boat.kind === "rowboat" && boat.v > 4 ? "row" : SHIPS[boat.kind].helm[3];
    m.actK = 1;
    m.stop = false;
    if (boat.kind === "rowboat") m.ways = { reach: 0, glad: 0, low: 0, look: 0, lean: 0, clock: H.T };
    if (boat.kind === "rowboat") GRIP.oars(m, hull(boat), (H.T * 2.6) % TAU, Math.min(1, Math.abs(boat.v) / 8));
    else if (SHIPS[boat.kind].room) GRIP.wheel(m, hull(boat), [0, 22.5, WHEELS[boat.kind]], boat.tr);
  };
  const drift = (dt, about) => {
    const m = A.st.me;
    // (whoever has the helm sits there, and I in their place)
    const at = HELM.b ? HELM.b.berth : -1;
    if (!about) taker(m, boat, at, !!g.line);
    if (!g.line && !about && HELM.b) {
      m.act = SHIPS[boat.kind].seats[at][3];
      m.actK = m.act ? 1 : 0;
      m.stop = false;
      m.ways = undefined;
    } else if (!g.line && !about) {
      steers(m);
    } else if (!about) m.ways = undefined;
    if (!about) {
      const w0 = m.yaw;
      A.go(m, 0, 0, false, dt);
      m.yaw = m.want = w0;
    }
    crewed(dt);
  };
  // those who came along, in their places
  const crewed = dt => {
    const m = A.st.me;
    for (const o of g.crew) {
      if (o === HELM.b) {
        o.spot = o.roam = null;
        taker(o, boat, -1);
        steers(o);
        o.want = o.yaw;
        A.go(o, 0, 0, false, dt);
        o.helm = true;
        continue;
      }
      if (o.helm) {
        o.helm = false;
        o.ways = undefined;
      }
      // (with a friend over they keep to their seats, where every page shows them. roam goes with spot: DECK.wander begins with both anew. Whoever is in the crow's nest is DECK's to move)
      const afoot =
        N.people.size && o.berth !== 2
          ? ((o.spot = o.roam = null), false)
          : DECK.wander(
              o,
              boat,
              SHIPS[boat.kind].seats[o.berth],
              dt,
              g.banter && (g.banter.a === o || g.banter.b === o),
            );
      taker(o, boat, o.berth);
      o.want = o.yaw;
      A.go(o, 0, 0, false, dt);
      if (afoot) o.amp = 1;
      const a = SHIPS[boat.kind].seats[o.berth][3];
      if ((o.act !== "wave" && o.act !== "cheer") || (!a && o.mut < 4)) {
        o.act = a;
        o.actK = a ? 1 : 0;
      }
      o.stop = false;
      if (g.banter || o.held) continue;
      o.mut -= dt;
      if (o.mut < 0) {
        o.mut = rnd(20, 44);
        say(o, SPEECH.lineOf(o, "boat"));
        if (!a && Math.random() < 0.6) {
          o.act = "cheer";
          o.actK = 0.1;
          o.mut = Math.max(o.mut, 8);
        }
        if (Math.random() < 0.3) bond(m, o, 1);
      }
    }
    // two of the crew get talking
    if (g.banter) {
      const c = g.banter;
      DAILY.chatter(c, dt);
      if (!c.a.talk) {
        g.banter = null;
        g.chatT = rnd(24, 50);
      }
    } else if (g.crew.filter(b => !b.held).length > 1 && (g.chatT -= dt) < 0) {
      const [p, q] = g.crew.filter(b => !b.held).sort(() => Math.random() - 0.5);
      g.banter = p.talk = q.talk = { ...DAILY.topic(p, q), k: 0, t: 0.4 };
    }
  };
  // a seat in a friend's boat, asked for by another page: in at once, and where I stood is kept till the captain has said yes or no
  let guestBoardOrigin = null;
  const boardGuest = (p, grant) => {
      if (
        g.aboard ||
        DOING.is("table game away ferry dragon indoors arrival title carry") ||
        CABIN.aboard ||
        (SWIM.on && !SWIM.top) ||
        !p ||
        p.on !== p.id ||
        !p.ship.to ||
        !grant ||
        p.ship.kind !== grant.k ||
        Math.hypot(p.ship.to[0] - grant.x, p.ship.to[1] - grant.z) >= 12 ||
        Math.abs(p.ship.v) >= 12 ||
        Math.abs(p.ship.to[4]) >= 12 ||
        Math.hypot(p.ship.x - A.st.me.x, p.ship.z - A.st.me.z) >= 24 + SHIPS[p.ship.kind].long
      )
        return false;
      const m = A.st.me;
      guestBoardOrigin = {
        x: m.x,
        y: m.y,
        z: m.z,
        yaw: m.yaw,
        swim: !!SWIM.on,
        isle: g.isle,
        from: boat.from,
        who: p.who,
      };
      joinGranted(p, true);
      return true;
    },
    confirmGuestBoard = () => {
      const origin = guestBoardOrigin;
      guestBoardOrigin = null;
      g.unsure = false;
      if (origin && (g.aboard || CABIN.aboard) && g.riding === 0) joined(origin.who);
    },
    rejectGuestBoard = () => {
      const origin = guestBoardOrigin;
      guestBoardOrigin = null;
      g.unsure = false;
      if (g.aboard && g.riding === 0 && origin) {
        const m = A.st.me;
        leaveBoat();
        g.isle = origin.isle;
        boat.from = origin.from;
        m.x = origin.x;
        m.y = origin.y;
        m.z = origin.z;
        m.yaw = m.want = origin.yaw;
        m.up = 0;
        if (origin.swim) SWIM.go(origin.x, origin.z, origin.y, true);
        else A.settleIn(m);
        A.st.vis = 0;
        SPEECH.toast("The captain could not confirm your seat. You are back where you started.", null, "Boat");
      } else if (g.aboard && g.riding === 0) {
        alight();
        if (g.aboard) overboard();
        SPEECH.toast("You are out of the boat again.", null, "Boat"); // (the captain may have got out, or their seats changed)
      }
    };
  return {
    start: h => {
      H = h;
      ({ A, HOME, cap, dist, g, keep, log, name, one, rnd, say, stow, wish } = h); // prettier-ignore
    },
    near4,
    names,
    takeOn,
    board,
    join,
    joined,
    joinGranted,
    boardGuest,
    confirmGuestBoard,
    rejectGuestBoard,
    ashore,
    boatShore,
    boatOffer,
    boatAct,
    lend,
    embark,
    bring,
    touchdown,
    leaveBoat,
    overboard,
    disembark,
    alight,
    ride,
    drift,
    crewed,
  };
})();
