// The ways from the isles to the places away from them: the ring on Ember Rock, whatever door one stands at, and straight to where a friend is.
//   DOORS.ring()       where the ring stands, and how it is turned
//   DOORS.atRing()     whether I stand at it
//   DOORS.through(p)   through the door I stand at, or to place p without standing at its door
//   DOORS.follow(id)   to where a friend is, without the way to its door
// The places themselves: away.js. For isles.js: DOORS.start({A, g, dist, adrift}).
"use strict";
const DOORS = (() => {
  const I = B3_ISLES;
  const RING = PLAN.ember.RING; // (on Ember Rock, from its middle: toward the water, across)
  let H;
  // the ring on Ember Rock (below.js): where it stands, whether I do too, and what it says to that
  const ring = () => {
      const i = I.L.find(i => i.id === "ember"),
        [x, z] = I.from(i, RING);
      return i && { x, z, y: I.h(x, z) - 0.6, yaw: Math.atan2(i.x - x, i.z - z) + 0.5 };
    },
    atRing = () => H.g.isle && H.g.isle.id === "ember" && H.dist(ring(), H.A.st.me) < 9,
    // (p: a place that somebody offers to take me to, without standing at its door)
    through = p => {
      if (DOING.is("game carry tour")) return SPEECH.toast("Not with your hands full.");
      const q = p ? [0, p] : AWAY.at();
      // (a place with a way of its own to it: the balloon)
      if (q && q[1].fetch && !p) return q[1].fetch();
      if (q) ENGRAM.gate(q[1], () => AWAY.go(q[1]));
    },
    // to where a friend is, without the way to its door
    follow = id => {
      const q = AWAY.place(id);
      if (!q || AWAY.on) return;
      if (H.g.line || DOING.is("table game tour carry indoors") || H.adrift())
        return SPEECH.toast("Go ashore, or put down whatever you're doing, and you can follow them.");
      ENGRAM.gate(q, () => AWAY.go(q));
    };
  return {
    ring,
    atRing,
    through,
    follow,
    start: h => {
      H = h;
    },
  };
})();
