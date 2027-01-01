// Whoever plays is somebody else of those who live here, from the next step on: that one is where I stood, and whoever I was lives here again.
//   BECOME.be(n)    n: the name. Not in the air, in the water or away from the isles; then it says so and opens Settings again
// For isles.js: BECOME.start({A, g, S, HOME, stow, keep}); S is asked for each time.
"use strict";
const BECOME = (() => {
  let H, A, g, HOME, stow, keep;
  const be = n => {
    if (n === H.S.me) {
      delete H.S.meant; // (whoever stood in for another is chosen now)
      return;
    }
    setTimeout(BOOTME.send, 3000);
    if (WYRM.up || SWIM.on || AWAY.on) {
      SPEECH.toast(WYRM.up ? "Land first." : AWAY.on ? "On the isles, not here." : "Swim ashore first.");
      BOOK.show("set");
      return;
    }
    const m = A.st.me,
      b = A.being(n, m.x, m.z);
    H.S.me = n;
    delete H.S.meant;
    stow();
    {
      const o = g.crew.find(o => o.name === n);
      if (o) HOUSEHOLD.unseat(o);
    }
    const old = A.st.herd.findIndex(o => o.name === n && !o.guest);
    b.yaw = b.want = m.yaw;
    b.live = {};
    b.r = 1.8;
    if (TOGETHER.visiting()) {
      A.st.me = b;
      if (!g.aboard) A.settleIn(b);
      A.st.vis = 0;
      keep();
      return;
    }
    if (old >= 0) A.st.herd.splice(old, 1);
    const f = A.being(m.name, m.x + 8, m.z);
    f.isle = g.aboard ? HOME : g.isle;
    f.r = 1.8;
    A.st.me = b;
    if (g.aboard) [f.x, f.z] = GETABOUT.some(f, HOME, 0.5);
    else A.settleIn(b);
    A.settleIn(f);
    A.st.herd.push(f);
    A.st.vis = 0;
    keep();
  };
  return {
    be,
    start: h => {
      H = h;
      ({ A, g, HOME, stow, keep } = h);
    },
  };
})();
