// The household: who is at home on my islands, and what becomes of them and of what stands there while I am over at a friend's.
//   HOUSEHOLD.gather(looks)    everybody who lives here is there, but for me, whoever is out in the boat, and those a friend who is over walks as (looks)
//   HOUSEHOLD.company()        their names: who is at home on Hearth Isle and could join a game, the nearest to the fire first
//   HOUSEHOLD.drop(b)          somebody goes from the picture. HOUSEHOLD.hush(b): what they are saying goes
//   HOUSEHOLD.leaveHome()      my things and my company are put by. HOUSEHOLD.lay(L): what a friend has out is laid down here, again whenever it changes
//   HOUSEHOLD.comeHome()       and all of mine is back
// For isles.js: HOUSEHOLD.start({g, ...}) before the first of them. That the hour is to be looked at it tells daytime.js, where my boat lay when I left it laying.js, and that I haven't been set down at a friend's yet maker.js.
"use strict";
const HOUSEHOLD = (() => {
  const W = WORDS,
    TAU = Math.PI * 2;
  const { some, root } = GETABOUT;
  let H, A, g, rnd, stow, keep;
  const hush = b => {
      if (b) g.says = g.says.filter(s => s.b !== b || (s.el.remove(), false));
    },
    drop = b => {
      for (const L of [A.st.herd, AWAY.on ? AWAY.kept.herd : []]) if (L.includes(b)) L.splice(L.indexOf(b), 1);
      if (b.talk) {
        const c = b.talk;
        c.a.talk = c.b.talk = null;
      }
      hush(b);
    };
  // o has their seat no longer, and nobody goes on talking with them. Where they are then is for whoever calls this
  const unseat = o => {
    if (!g.crew.includes(o)) return;
    g.crew.splice(g.crew.indexOf(o), 1);
    g.banter = null;
    for (const q of g.crew) q.talk = null;
  };
  // looks: what friends who are over look like. Whoever lives here and looks the same steps aside for them, but not somebody an agent thinks for just now
  const gather = (looks = new Set()) => {
    const taken = new Set([...looks].filter(n => !SEAT.get(n)));
    for (const o of g.crew.slice())
      if (!o.held && !o.seatPassenger && (taken.has(o.name) || (looks.size && o !== g.crew[0]))) {
        hush(o);
        unseat(o);
      } // (a real friend needs the seat more. Whoever an agent has brought aboard stays)
    for (const b of A.st.herd.slice()) if (!b.guest && taken.has(b.name)) drop(b);
    for (const n of [...Object.keys(W.names), ...MATES.locals()])
      if (
        n !== H.S.me &&
        !taken.has(n) &&
        !g.crew.some(o => o.name === n) &&
        !MATES.rides(n) &&
        !A.st.herd.some(b => b.name === n && !b.guest)
      ) {
        const b = A.being(n, 0, 0);
        b.isle = LOCALS.home(n) || ABODES.of(b);
        [b.x, b.z] = some(b, b.isle, 0.55);
        A.settleIn(b);
        b.live = {};
        b.yaw = b.want = rnd(TAU);
        b.t = rnd(1, 9);
        b.r = 1.8;
        b.job = "walk";
        A.st.herd.push(b);
      }
  };
  // a friend wants to get in and every seat is taken: the last of my own company is at home again, but nobody an agent thinks for just now. Says whether anybody went
  const room = looks => {
    const o = g.crew.filter(o => !o.held).pop();
    if (!o) return false;
    hush(o);
    unseat(o);
    o.seatPassenger = false;
    // (below deck the herd is the cabin's: they are at home again once I come up)
    if (!AWAY.on) gather(looks);
    return true;
  };
  // going to see a friend: my own things and company are put by, and what is out there is laid down here; and home again
  const lay = L => {
    A.st.props = A.st.props.filter(p => p.fixed === 1);
    for (const q of L) {
      const p = A.place(...q);
      if (p) p.fixed = 2;
    }
    A.replant();
  };
  const clearOut = () => {
    for (const b of A.st.herd.slice()) drop(b);
    g.guests = [];
    for (const o of g.crew) hush(o);
    g.crew = [];
    g.banter = null;
    WYRM.home();
    if (SWIM.on) {
      SWIM.out();
      [A.st.me.x, A.st.me.z] = root(ABODES.mine());
      A.settleIn(A.st.me);
    }
    stow();
    g.next = 12;
    DAYTIME.due();
  };
  const leaveHome = () => {
      HELM.home("Whoever plays has gone to see somebody.");
      g.quick = 1; // (the console may have hurried things along at home)
      AWAY.out();
      keep();
      LAYING.leave();
      clearOut();
      lay([]);
    },
    comeHome = () => {
      AWAY.out();
      MAKER.ashore();
      clearOut();
      A.st.props = A.st.props.filter(p => p.fixed === 1);
      for (const p of H.S.put) A.place(...p);
      FLEET.lay();
      A.replant();
      gather();
      keep();
    };
  // who is at home on Hearth Isle and has nothing better to do, the nearest to the fire first
  const company = () =>
    TOGETHER.visiting()
      ? []
      : A.st.herd
          .filter(
            b =>
              !b.guest &&
              Object.hasOwn(W.names, b.name) &&
              b.isle === H.HOME &&
              !b.talk &&
              !b.held &&
              H.dist(b, { x: 0, z: 0 }) < 170,
          )
          .sort((a, b) => H.dist(a, { x: 0, z: 0 }) - H.dist(b, { x: 0, z: 0 }))
          .map(b => b.name);
  return {
    start(h) {
      H = h;
      ({ A, g, rnd, stow, keep } = h);
    },
    company,
    hush,
    drop,
    unseat,
    gather,
    room,
    lay,
    leaveHome,
    comeHome,
  };
})();
