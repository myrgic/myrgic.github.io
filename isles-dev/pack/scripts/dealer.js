// Who deals at the card table on Hearth Isle: whoever is at home there comes over when I sit down, the Duke first, and stands where no stool is.
//   DEALER.TABLE    where the table stands. DEALER.near(): am I at it?
// The rules are cards.js, what is seen of them cardtable.js. For isles.js: DEALER.start({g, ...}), which starts cards.js.
"use strict";
const DEALER = (() => {
  const W = WORDS,
    N = TOGETHER,
    TABLE = { x: PLAN.hearth.TABLE[0], z: PLAN.hearth.TABLE[1] },
    DEALS = [TABLE.x, TABLE.z - 8.6]; // (he comes round by the right)
  const { face, rest, send } = GETABOUT;
  let H, A, HOME, dist, adrift, log, wish;
  const near = () => !adrift() && dist(TABLE, A.st.me) < 16;
  // everybody who could sit down, the nearest first
  const company = () =>
    A.st.herd
      .filter(
        b => !b.guest && !b.held && b.K.legs !== false && Object.hasOwn(W.names, b.name) && b.name !== A.st.me.name,
      )
      .sort((a, b) => dist(a, TABLE) - dist(b, TABLE))
      .map(b => b.name);
  const fetch = () => {
    const L = A.st.herd.filter(b => !b.guest && !b.talk && !b.held && b.isle === HOME);
    return L.find(b => b.name === "duke") || L.find(b => b.act !== "sleep") || L[0] || null;
  };
  const call = b => {
    if (b.talk) return;
    b.seat = undefined;
    b.fishing = null;
    if (Math.hypot(b.x - DEALS[0], b.z - DEALS[1]) < 3) {
      b.path = b.then = null;
      if (b.act) rest(b);
      b.hold = 0.5;
      b.job = "walk";
      b.t = 4;
      if (b.look === undefined && Math.abs(A.turn(Math.atan2(TABLE.x - b.x, TABLE.z - b.z) - b.yaw)) > 0.1)
        face(b, TABLE);
    } else if (!b.path || b.job !== "deal") {
      b.hold = 0;
      b.job = "deal";
      send(b, DEALS);
      if (b.z > TABLE.z - 6) b.path.unshift([TABLE.x + 11, TABLE.z + 3], [TABLE.x + 9.5, TABLE.z - 6]);
    }
  };
  return {
    TABLE,
    near,
    start(h) {
      H = h;
      ({ api: A, HOME, dist, adrift, log, wish } = h);
      CARDS.start(
        Object.setPrototypeOf(
          {
            clean: N.clean,
            pick: SPEECH.fresh1,
            gifts: () => W.things.some(t => !H.S.have[t.id]),
            showing: t => document.getElementById("book").open && document.getElementById("page").dataset.tab === t,
            first: (k, c, t) => {
              if (!SAVE.first(k)) return;
              log(t + ".");
              wish(c);
            },
            here: b => A.st.herd.includes(b),
            has: n => typeof n === "string" && !!A.kindOf(n),
            me: () => A.st.me.name,
            cam: () => PICTURE.cam,
            over: i => N.looks(i),
            company,
            fetch,
            call,
          },
          h,
        ),
      );
    },
  };
})();
