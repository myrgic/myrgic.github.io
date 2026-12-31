// What becomes of the isles when somebody makes, changes or takes away an island or somebody who lives there: what made.js, and whoever lends and borrows packs, ask of the game.
//   MAKER.hand             all of it in one: move, swap, arrive, goodbye and what goes with them. made.js is given it (MADE.load), lend.js too
//   MAKER.moveIn(n, i)     somebody of ours goes to live on island i, or back to where they always lived
//   MAKER.go(id)           onto that island, behind the curtain, and the boat comes along
//   MAKER.ashore()         I have not been set down at a friend's yet
// How the land itself is laid out anew: laying.js. For isles.js: MAKER.start({g, ...}) before MADE.load.
"use strict";
const MAKER = (() => {
  const W = WORDS,
    N = TOGETHER,
    I = B3_ISLES,
    SEA = I.SEA,
    $ = i => document.getElementById(i);
  let H,
    A,
    g,
    boat,
    el,
    cap,
    name,
    say,
    log,
    wish,
    show,
    keep,
    stow,
    adrift,
    settling,
    toast,
    homeIsle,
    root,
    moor,
    overBy,
    disembark,
    where,
    rest,
    face,
    pic,
    inTurn,
    icon,
    portrait,
    be;
  let maker,
    arrived = false; // (was I set down on the island that is home at a friend's?)
  // onto an island, and the boat I took last comes along
  const land1 = id => {
    const i = I.L.find(i => i.id === id),
      m = A.st.me;
    if (!i || adrift() || N.visiting()) return;
    setDown(i);
  };
  const setDown = i => {
    HELM.home("Whoever plays here has taken the boat.");
    const m = A.st.me;
    stow();
    if (m.act) rest(m);
    [m.x, m.z] = root(i);
    A.settleIn(m);
    m.yaw = m.want = Math.atan2(-i.dx, -i.dz);
    A.st.yaw = m.yaw + Math.PI;
    A.st.vis = 0;
    g.isle = i;
    const q = moor(boat.kind, i, overBy(boat.kind));
    [boat.x, boat.z, boat.yaw, boat.v] = [q.x, q.z, q.yaw, 0];
    boat.live = {};
    where();
  };
  // out of the boat and onto that island with everybody in it, for land that has risen beside her
  const stepOff = i => {
    const m = A.st.me;
    if (!g.aboard) return;
    DECK.back();
    stow();
    g.aboard = false;
    g.riding = null;
    m.deck = null;
    m.act = "";
    m.actK = 0;
    boat.v = 0;
    A.st.zoom /= g.zk;
    [m.x, m.z] = root(i);
    g.isle = i;
    disembark([m.x, m.z], i);
  };
  // somebody of ours goes to live on that island, or back to where they always lived
  const moveIn = (n, i) => {
    if (!H.S.moved) H.S.moved = {};
    if (i) H.S.moved[n] = i.id;
    else delete H.S.moved[n];
    const b = A.st.herd.find(b => b.name === n && !b.guest),
      m = A.st.me;
    if (b && i && i === g.isle && !adrift()) {
      LAYING.calm(b);
      b.act = "";
      b.actK = 0;
      b.isle = i;
      b.x = m.x + Math.sin(m.yaw + 0.7) * 12;
      b.z = m.z + Math.cos(m.yaw + 0.7) * 12;
      A.settleIn(b);
      face(b, m);
      b.hold = 3;
      A.strike(b, "wave");
      say(b, "So this is it! I like it here already.");
    }
    if (i) {
      log(cap(name(n)) + " moved to " + i.name + ".");
      toast("They live here now.", icon(n), cap(name(n)) + " moved in");
      if (i.id === H.S.home) EVENING.did("neighbour");
    } else log(cap(name(n)) + " moved back.");
    keep();
  };
  const hand = () => ({
    homeIsle,
    rooms: L => (H.S.rooms = L),
    settleAt: id => {
      H.S.home = id || undefined;
      EVENING.chose(id);
      keep();
    },
    // over at a friend's: the island that is home there ("" where it is Hearth Isle), once, on the way in. If they make another one home later, nobody is snatched away
    landAt: id => {
      if (!N.visiting() || arrived) return;
      arrived = true;
      const i = I.L.find(i => i.id === id);
      if (i && !adrift()) setDown(i);
    },
    get api() {
      return A;
    },
    get S() {
      return H.S;
    },
    words: W,
    isles: I,
    el,
    cap,
    pic,
    face: inTurn,
    icon,
    chart: SEACHART.draw,
    show: t => show(t),
    keep,
    again: LAYING.again,
    carry: LAYING.carry,
    moored: LAYING.moored,
    portrait: (d, px, turn, now, near) => portrait(d.name, px, turn, d, now, near),
    shut: () => $("book").close(),
    be: n => be(n),
    here: () => g.isle,
    me: () => A.st.me,
    busy: () => adrift() && !(g.aboard && g.riding === null && !N.on() && EVENING.raising()),
    go: id => LAYING.behind(() => land1(id)),
    // something has happened on these isles: in the journal, and said
    told: t => {
      log(t);
      toast(t);
    },
    // is whoever plays only walking about, so that the land may be made anew about them?
    idle: () =>
      !(
        adrift() ||
        settling() ||
        DOING.is("table game title evening arrival indoors carry photo uses green studio") ||
        N.visiting() ||
        !!g.line ||
        !$("chat").hidden ||
        $("book").open
      ),
    // an island is new, other than it was, or gone. was, now: as they are kept; f: lays it down; then I am on it, if it is there
    // (stay: somebody else does it, and I am not taken there. A function that says, once the curtain is down, whether it may still be)
    move: (was, now, f, stay) =>
      LAYING.behind(() => {
        if (N.visiting()) return; // (then it is laid down on coming home)
        if (stay && !stay()) return;
        if (stay) TOUR.stop();
        const old = was && I.L.find(i => i.id === was.id),
          on = old ? A.st.props.filter(p => !p.fixed && I.at(p.x, p.z) === old) : [],
          who = old ? A.st.herd.filter(b => b.isle === old) : [];
        LAYING.carry(f, was && was.id);
        if (!was && now) stepOff(I.L.find(i => i.id === now.id));
        // (what stands there and whoever is there go with it; on land that is smaller now, nearer to the middle)
        if (now) {
          who.forEach(LAYING.calm);
          const { map } = I.L.find(i => i.id === now.id) || {};
          for (const p of [...on, ...who]) {
            const dx = p.x - was.x,
              dz = p.z - was.z;
            // (where there is a river now, or a wall, to the nearest place that will do)
            if (map) {
              const [x, z] = map.near(dx, dz, who.includes(p));
              [p.x, p.z] = [now.x + x, now.z + z];
              continue;
            }
            for (let k = 1; k >= 0; k -= 0.1) {
              p.x = now.x + dx * k;
              p.z = now.z + dz * k;
              if (I.h(p.x, p.z) > SEA + 0.5) break;
            }
          }
        } else {
          A.st.props = A.st.props.filter(p => !on.includes(p));
          if (was && H.S.home === was.id) delete H.S.home;
          if (was && H.S.moved) for (const n in H.S.moved) if (H.S.moved[n] === was.id) delete H.S.moved[n];
          if (was && H.S.rooms) H.S.rooms = H.S.rooms.filter(r => r.isle !== was.id);
        }
        LAYING.again();
        if (now && !stay) {
          land1(now.id);
          if (!was) {
            log("Raised an island and called it " + now.name + ".");
            wish(now.name + ", the first day");
            toast("Nobody has ever stood here before.", null, "Welcome to " + now.name);
            if (EVENING.on && !H.S.home) H.S.home = now.id;
            EVENING.did("raise");
          }
        }
        keep();
      }),
    // somebody is changed, and has another id: whatever was theirs goes over to it
    swap: (was, id) => {
      EIDOLONS.gone(was, id);
      const other = q => q.split("+").map(n => (n === was ? id : n));
      for (const k of Object.keys(H.S.bonds))
        if (k.split("+").includes(was)) {
          H.S.bonds[other(k).sort().join("+")] = H.S.bonds[k];
          delete H.S.bonds[k];
        }
      for (const f of Object.values(H.S.fish)) if (f.by === was) f.by = id;
      SAVE.swap(was, id);
      out(was);
      if (H.S.me === was) as(id);
    },
    // somebody moves in, or shows how they look now
    arrive: (id, isNew) => {
      // (while I am somewhere else they wait at home, and moved sees to them)
      if (!AWAY.on) HOUSEHOLD.gather();
      const b = !AWAY.on && A.st.herd.find(b => b.name === id),
        m = A.st.me;
      if (b && !adrift()) {
        b.isle = g.isle;
        b.x = m.x + Math.sin(m.yaw + 0.7) * 12;
        b.z = m.z + Math.cos(m.yaw + 0.7) * 12;
        A.settleIn(b);
        face(b, m);
        b.hold = 3;
        A.strike(b, "wave");
        say(b, MADE.says(id)[0] || (isNew ? "Hello! Is this where I live?" : "How do I look?"));
      }
      if (isNew) {
        log(cap(name(id)) + " moved in.");
        toast("They live here now.", icon(id), cap(name(id)) + " moved in");
        if (H.S.home && W.homes[id] === H.S.home) EVENING.did("neighbour");
      }
      keep();
      $("book").close();
    },
    goodbye: id => {
      EIDOLONS.gone(id);
      out(id);
      for (const k of Object.keys(H.S.bonds)) if (k.split("+").includes(id)) delete H.S.bonds[k];
      for (const f of Object.values(H.S.fish)) if (f.by === id) delete f.by;
      if (H.S.me === id) {
        out("vroku");
        as("vroku");
      }
      log(cap(name(id)) + " moved away.");
    },
  });
  // whoever is called that is gone from the isles, and from the boat
  const out = n => {
      for (const b of A.st.herd.concat(AWAY.on ? AWAY.kept.herd : [])) if (!b.guest && b.name === n) HOUSEHOLD.drop(b);
      const o = g.crew.find(o => o.name === n);
      if (!o) return;
      HOUSEHOLD.hush(o);
      g.crew.splice(g.crew.indexOf(o), 1);
      g.banter = null;
      for (const q of g.crew) q.talk = null;
    },
    // I am somebody else, just where I am
    as = n => {
      const m = A.st.me,
        b = A.being(n, m.x, m.z);
      b.yaw = b.want = m.yaw;
      b.y = m.y;
      b.r = 1.8;
      b.live = {};
      HOUSEHOLD.hush(m);
      H.S.me = n;
      delete H.S.meant;
      A.st.me = b;
    };
  return {
    start(h) {
      H = h;
      ({
        api: A,
        g,
        boat,
        el,
        cap,
        name,
        say,
        log,
        wish,
        show,
        keep,
        stow,
        adrift,
        settling,
        toast,
        homeIsle,
        root,
        moor,
        overBy,
        disembark,
        where,
        rest,
        face,
        pic,
        inTurn,
        icon,
        portrait,
        be,
      } = h);
      maker = hand();
    },
    get hand() {
      return maker;
    },
    moveIn,
    go: id => maker.go(id),
    ashore: () => (arrived = false),
  };
})();
