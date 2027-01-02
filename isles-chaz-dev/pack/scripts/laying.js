// The sea laid out anew while everything runs: land that somebody made comes, goes or moves (maker.js, fleet.js), and the rest of the isles is there at last (stream.js).
//   LAYING.carry(f, but)   f moves islands about; what stands on them, whoever is there and the boats beside them go along. LAYING.moored(f): my boats alone
//   LAYING.again()         and then the land is made again, and nobody is left standing in the water. In a place away from the isles that waits (LAYING.owed)
//   LAYING.furnish()       once: what always stands there and is nobody's, the benches, the well, the stools at the card table and the board. LAYING.houses(): the houses, each time anew
//   LAYING.tick()          the rest of the isles goes in place of the rough shapes, when nobody is in the middle of something. LAYING.whole: all of it is done
//   LAYING.behind(f)       f behind a curtain, for the land takes a moment. LAYING.calm(b): whatever b was about, they are done with it
// What lies where is said elsewhere (land.js, made.js, chart.js). For isles.js: LAYING.start({g, ...}) before the first of them.
"use strict";
const LAYING = (() => {
  const N = TOGETHER,
    I = B3_ISLES,
    SEA = I.SEA,
    $ = i => document.getElementById(i);
  const { onDock, root, some } = GETABOUT;
  const { boat, fleet, fits, moor, overBy } = SHIPYARD;
  const { disembark } = BOARDING;
  let H, A, g, HOME, ship, adrift, stow;
  let sea = 0, // (how often it was laid out: the engine makes land again when it has another name)
    left = null, // (where the boat I took last lay when I left home)
    owed = false;
  const tidying = []; // (what is left to do once the rest is there, one of them to a picture)
  // whatever they were about, they are done with it
  const calm = b => {
    if (b.talk) {
      const c = b.talk;
      c.a.talk = c.b.talk = null;
    }
    b.path = b.then = b.job = b.fishing = null;
    b.seat = b.look = undefined;
  };
  // what always stands there and is nobody's
  const furnish = () => {
    const { TABLE } = DEALER;
    for (const p of [
      ["fs_stool", BOARD.AT[0], BOARD.AT[1], 0.1, 0],
      ["crafts", ...I.from(I.L[5], PLAN.loose.CRAFTS), 0.62, 0.6],
      ["tub", ...I.from(I.L[5], PLAN.loose.TUB), 0.8, 0],
      ["log", 17, 13, 0.9, 0.9],
      ["log", -18, 10, 0.9, -0.8],
      ["fs_stool", TABLE.x, TABLE.z, 0.2, 0],
      // (benches, a well, a pond: `props` in the island's pack)
      ...I.L.flatMap(i =>
        PLAN[i.id] ? PLAN[i.id].props.map(([n, u, v, k, w]) => [n, ...B3_MORE.spotOn(i, [u, v]), k, w]) : [],
      ),
    ]) {
      const q = A.setUp(...p);
      if (q) q.fixed = 1;
      // (what stops whoever walks into the card table. The table itself is cardtable.js's, and hides it)
      if (q && p[0] === "fs_stool")
        Object.assign(
          q,
          p[1] === TABLE.x && p[2] === TABLE.z
            ? { table: CARDTABLE.R, soft: false, r: 3 }
            : { table: 5.5, soft: false, r: 3 },
        );
    }
  };
  // the land laid out anew. Nobody is left standing in the water, and no boat on land
  // ours, and those on islands that players raised
  const houses = () => {
    A.st.props = A.st.props.filter(p => !p.house);
    for (const h of INDOORS.HOUSES(I)) {
      const q = A.place(h.name, h.x, h.z, h.size, h.yaw);
      if (q) q.fixed = q.house = 1;
    }
  };
  // f lays the sea out anew: what stands on the islands that players raised, whoever is there and the boats beside them go along with those that come to lie elsewhere. but: the id of one that is seen to otherwise. Before `again`
  const carry = (f, but) => {
    HELM.home("The sea was laid out anew.");
    // (while I am in a realm, what stands on the isles is what was kept, and so is where I left them)
    const st = A.st,
      K = AWAY.on ? AWAY.kept : null,
      { herd, props } = K || st,
      left = K && { x: K.at[0], z: K.at[1] },
      over = N.visiting(),
      was = I.L.filter(i => i.made || i.old).map(({ id, x, z, r }) => ({ id, x, z, r })),
      on = o =>
        was
          .map(i => [Math.hypot(o.x - i.x, o.z - i.z) - i.r, i])
          .filter(q => q[0] < 60)
          .sort((a, b) => a[0] - b[0])
          .map(q => q[1])[0],
      // (what a host has lying about comes from the host. I am there myself, though)
      all = [
        left || st.me,
        ...(over ? [boat] : [boat, ...fleet, ...props.filter(p => !p.fixed), ...herd]),
        ...(WYRM.b && !WYRM.up ? [WYRM.b] : []),
      ].map(o => [o, on(o)]);
    f();
    for (const [o, i] of all) {
      const to = i && i.id !== but && I.L.find(q => q.id === i.id),
        dx = to ? to.x - i.x : 0,
        dz = to ? to.z - i.z : 0;
      if (!dx && !dz) continue;
      if (herd.includes(o)) calm(o);
      o.x += dx;
      o.z += dz;
    }
    if (left) K.at = [left.x, left.z];
  };
  // the same for my boats alone, while the picture is still or again of another sea than mine: f puts the save right, and they lie where it says. The one I took last as well, if I haven't moved it since I left home (`left`)
  const moored = f => {
    const still = left && !g.aboard && boat.x === left[0] && boat.z === left[1],
      L = still ? [boat, ...fleet] : fleet;
    H.S.fleet = L.map(o => [o.x, o.z, o.yaw, o.kind]);
    // (where it is over there says nothing about my own sea)
    H.S.boat = null;
    f();
    L.forEach((o, k) => ([o.x, o.z] = H.S.fleet[k]));
    if (still) left = [boat.x, boat.z];
    H.S.fleet = fleet.map(o => [o.x, o.z, o.yaw, o.kind]);
    H.S.boat = [boat.x, boat.z, boat.yaw, boat.kind];
  };
  const again = () => {
    HELM.home("The sea was laid out anew.");
    // (while I am in a realm its land is the one that is up: the isles are laid out when I am back)
    if (AWAY.on) return void (owed = true);
    owed = false;
    STREAM.stop(A.R);
    const st = A.st,
      m = st.me,
      was = st.arena;
    // (the engine makes land again when it has another name)
    B3_ARENAS.A["isles" + ++sea] = B3_ARENAS.A.isles;
    // (land has risen where I swim: then I stand on it, and am not left in a river or a pond of it)
    // (on one of ours the ground says whether I swim there: a bay reaches far in)
    if (SWIM.on && (I.h(m.x, m.z) > SEA - 0.9 || (q => q && q.made && !q.cut)(I.at(m.x, m.z, 0.95)))) SWIM.out();
    SWIM.again();
    const up = adrift() || g.riding !== null;
    if (!up) {
      const i = I.at(m.x, m.z, 1.8);
      if (!i) [m.x, m.z] = root(ABODES.mine());
      // (a friend may have changed the land under my feet: out of the water, and from where there is no way off)
      else if (
        !onDock(i, m.x, m.z) &&
        (I.h(m.x, m.z) < SEA || (i.map && i.map.lost.includes(i.map.cellAt(m.x - i.x, m.z - i.z))))
      )
        [m.x, m.z] = root(i);
    }
    for (const b of st.herd)
      if (!N.visiting() && !I.L.includes(b.isle)) {
        b.isle = b.guest ? HOME : ABODES.of(b);
        calm(b);
        [b.x, b.z] = some(b, b.isle, 0.5);
      }
    // (the engine sets everybody down where there is ground: not whoever swims)
    const swims = SWIM.on && [m.x, m.y, m.z];
    if (!N.visiting()) FLEET.lay();
    STREAM.lent();
    A.enter("isles" + sea, st.tod);
    if (swims) [m.x, m.y, m.z] = swims;
    houses();
    if (g.crew.length && !g.aboard && !SWIM.on) disembark([m.x, m.z], I.at(m.x, m.z, 1.8) || HOME);
    if (was !== "isles") delete B3_ARENAS.A[was];
    A.replant();
    // (those I left at home lie in my own sea, whatever is there in this one)
    for (const o of N.visiting() ? [boat] : [boat, ...fleet])
      if (!fits(o.x, o.z, o.kind)) {
        const q = moor(o.kind, HOME, overBy(o.kind));
        [o.x, o.z, o.yaw, o.v] = [q.x, q.z, q.yaw, 0];
      }
    g.isle = I.at(m.x, m.z, 1.8) || HOME;
    if (g.line) stow();
    ISLENAMES.clear();
    WILD.flock();
    SHELLS.again();
    FISHING.spot();
    PLACENAME.show();
  };
  // The rest of the isles is there (stream.js): it goes in place of the rough shapes. Whoever stands on land that was there already isn't moved, and all others are set down on what they stand on now
  const fillIn = () => {
    const st = A.st,
      was = st.arena,
      there = I.L.filter(STREAM.near),
      firm = b => (b === st.me && adrift()) || there.some(i => Math.hypot(b.x - i.x, b.z - i.z) < i.r * 1.5),
      at = [st.me, ...st.herd].filter(firm).map(b => [b, b.x, b.y, b.z]),
      full = STREAM.take();
    B3_ARENAS.A["isles" + ++sea] = Object.assign((...q) => B3_ARENAS.A.isles(...q), { made: full });
    A.enter("isles" + sea, st.tod);
    for (const [b, x, y, z] of at) Object.assign(b, { x, y, z });
    if (was !== "isles") delete B3_ARENAS.A[was];
    // (how high the ground is where something stands is worked out the first time anybody asks, for a good piece of land each time: a few of them to a picture, or the whole game stood still for it)
    const P = st.props;
    for (let i = 0; i < P.length; i += 14)
      tidying.push(() => {
        for (const p of P.slice(i, i + 14)) A.high(p.x, p.z);
      });
    tidying.push(
      () => {
        houses();
        A.replant();
      },
      () => {
        for (const o of N.visiting() ? [boat] : [boat, ...fleet])
          if (!(g.aboard && o === ship()) && !(HELM.out && o === boat) && !fits(o.x, o.z, o.kind)) {
            const q = moor(o.kind, HOME, overBy(o.kind));
            [o.x, o.z, o.yaw, o.v] = [q.x, q.z, q.yaw, 0];
          }
      },
      () => WILD.flock(),
      () => SHELLS.again(),
    );
  };
  // (not while somebody is in the middle of something that hangs on what stands about them)
  const canFill = () =>
    STREAM.arrived &&
    !DOING.is("table sled surf away indoors carry studio", "jam race board") &&
    !(A.st.me.uv || A.st.me.up > 0.5);
  // behind a curtain, for the land takes a moment
  const behind = f => {
    $("book").close();
    $("veil").classList.add("on");
    setTimeout(() => {
      try {
        f();
      } finally {
        setTimeout(() => $("veil").classList.remove("on"), 160);
      }
    }, 560);
  };
  return {
    start(h) {
      H = h;
      ({ api: A, g, HOME, ship, adrift, stow } = h);
      sea = 0;
    },
    // I leave home, and the boat stays where she is
    leave: () => (left = [boat.x, boat.z]),
    calm,
    furnish,
    houses,
    carry,
    moored,
    again,
    behind,
    tick() {
      if (canFill()) fillIn();
      else if (tidying.length) tidying.shift()();
    },
    get owed() {
      return owed;
    },
    get whole() {
      return !STREAM.part && !tidying.length;
    },
    // what the land that is up is called in the engine
    get name() {
      return sea ? "isles" + sea : "isles";
    },
  };
})();
