// A thing out of the bag straight down in front of whoever plays, without being asked where: for a script. Carried over one's head and set down where one likes: carry.js.
//   PUTDOWN.here(t)   t: {id, k} as in WORDS.things. In front first, then to the sides and behind; where there is no room, it says so
// For isles.js: PUTDOWN.start({A, g, dist, keep}).
"use strict";
const PUTDOWN = (() => {
  const I = B3_ISLES;
  let H;
  const here = t => {
    const m = H.A.st.me;
    for (const d of [0, 0.5, -0.5, 1, -1, 1.8, -1.8, 3]) {
      const p = H.A.place(t.id, m.x, m.z, t.k, m.yaw + Math.PI + d),
        r = p.r + m.r + 2;
      p.x = m.x + Math.sin(m.yaw + d) * r;
      p.z = m.z + Math.cos(m.yaw + d) * r;
      if (
        I.h(p.x, p.z) > I.SEA + 0.5 &&
        !FLEET.whose(p.x, p.z) &&
        !GETABOUT.onDock(H.g.isle, p.x, p.z) &&
        !H.A.st.props.some(q => q !== p && H.dist(q, p) < (q.r + p.r) * 0.6)
      ) {
        H.A.replant();
        H.g.next = Math.min(H.g.next, 14);
        H.keep();
        return;
      }
      H.A.st.props.pop();
    }
    SPEECH.toast(FLEET.whose(m.x, m.z) ? FLEET.whose(m.x, m.z) + " says what stands here." : "No room just here.");
  };
  return {
    here,
    start: h => {
      H = h;
    },
  };
})();
