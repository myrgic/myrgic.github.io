// Home, or to an isle one has been to, at once: for whoever is stuck, and for whoever has walked enough. And whether somebody can get away from where they stand.
//   HOMEWARD.go()        home from wherever one is on foot or in the water; on a visit to where one arrived
//   HOMEWARD.over(i, to) to isle i, boat and all; to: a place on it [x, z], and not by its jetty
//   HOMEWARD.stuck()     why that can't be just now, "" where it can
//   HOMEWARD.shutIn(m)   true: m finds no way out of where they stand
//   HOMEWARD.tries(wet)  for the game's `plunge`: true while shutIn is only trying, and nobody is to go into the water
// For isles.js: HOMEWARD.start({A, g, HOME, dist, cap, keep, homeIsle}).
"use strict";
const HOMEWARD = (() => {
  const I = B3_ISLES,
    SEA = I.SEA,
    { boat, fleet, moor, overBy } = SHIPYARD;
  let A, g, HOME, dist, cap, keep, homeIsle;
  // Can he get away from where he stands? He tries it, with his own legs and hands: a run of two seconds each way, before anybody sees him. What stands in his way can't be asked for this, for much of it can be climbed
  let trying = null; // (while he tries: whether he got as far as the water)
  const shutIn = m => {
    const was = Object.assign({}, m),
      back = () => {
        for (const k in m) if (!(k in was)) delete m[k];
        Object.assign(m, was, { mv: undefined });
      };
    trying = { wet: false };
    try {
      for (let a = 0; a < 8; a++) {
        back();
        for (let t = 0; t < 60; t++) {
          A.go(m, Math.sin(a * 0.7854), Math.cos(a * 0.7854), true, 1 / 30);
          // (swimming is getting away too)
          if (trying.wet || Math.hypot(m.x - was.x, m.z - was.z) > 7) return false;
        }
      }
      return true;
    } finally {
      trying = null;
      back();
    }
  };
  // home from wherever one is on foot or in the water, whatever is in the way: for whoever is stuck, and for whoever has walked enough. On a visit to where one arrived
  const go = () =>
    LAYING.behind(() => {
      if (AWAY.on || g.aboard || WYRM.up || FERRY.on || (!SWIM.on && stuck()))
        return SPEECH.toast(stuck() || "Go ashore first.");
      // (these go on wherever one is put, and one would shoot from the doorstep)
      if (PLAYS.on || DOING.is("table counter photo spyglass", "jam"))
        return SPEECH.toast("Finish what you're doing first.");
      if (JAM.on) JAM.quit();
      if (SWIM.on) SWIM.out();
      const m = A.st.me,
        i = TOGETHER.visiting() ? HOME : homeIsle(),
        [x, z] = i === HOME ? [4, 24] : GETABOUT.root(i);
      Object.assign(m, { x, z, y: 10, up: 0, uv: 0, act: "", actK: 0, stop: false, amp: 0, look: undefined });
      A.settleIn(m);
      A.st.vis = 0;
      g.isle = i;
      PLACENAME.show();
      OFFERS.buttons();
      keep();
      SPEECH.toast("Here you are, safe and sound.", null, i.name);
    });
  // where one has been before one can be again at once, boat and all
  const stuck = () =>
    g.line || DOING.is("seek carry indoors dragon swim") || g.aboard
      ? "Go ashore, or put down whatever you're doing, and you can be anywhere you've been before."
      : "";
  // (to: a place on it, and not by its jetty)
  const over = (i, to) =>
    LAYING.behind(() => {
      if (TOGETHER.on() || AWAY.on || g.aboard || !I.L.includes(i)) return;
      HELM.home("Whoever plays here has taken the boat along.");
      const m = A.st.me,
        u = i.r * 0.8;
      let x = i.x + i.dx * u,
        z = i.z + i.dz * u;
      if (to) {
        // (the nearest free step to it, from whichever side there is one)
        let q = null;
        const y = m.y;
        m.y = I.h(...to); // (what is in his way is asked from where he stands: from the shore a hill is a wall)
        for (let r = 13; r < 40 && !q; r += 4)
          for (let k = 0; k < 16 && !q; k++) {
            const a = Math.atan2(i.dx, i.dz) + k * 0.3927,
              p = [to[0] + Math.sin(a) * r, to[1] + Math.cos(a) * r];
            if (I.h(...p) > SEA + 0.6 && Math.abs(I.h(...p) - I.h(...to)) < 5 && !A.blocked(m, ...p)) q = p;
          }
        if (q) [x, z] = q;
        else m.y = y;
      }
      for (let k = 1; k < 40 && A.blocked(m, x, z); k++) {
        x -= i.dx * 1.5;
        z -= i.dz * 1.5;
      }
      if (![boat, ...fleet].some(o => dist(o, { x: i.x + i.dx * i.end, z: i.z + i.dz * i.end }) < 60))
        Object.assign(boat, moor(boat.kind, i, overBy(boat.kind)), { v: 0, tr: 0 });
      m.x = x;
      m.z = z;
      m.y = GETABOUT.land(x, z);
      m.up = m.uv = 0;
      m.act = "";
      const f = to ? Math.atan2(to[0] - x, to[1] - z) : Math.atan2(-i.dx, -i.dz);
      m.yaw = m.want = f;
      A.st.yaw = f + Math.PI + (to ? 0.5 : 0);
      A.settleIn(m);
      A.st.vis = 0;
      g.isle = i;
      BOARDING.touchdown(i, HOME);
      SOUND.whistle(m.x, m.z);
      UI.land(i.name, cap(DAYTIME.HOUR[g.tod] || ""));
      keep();
    });
  return {
    go,
    over,
    stuck,
    shutIn,
    tries: wet => {
      if (!trying) return false;
      trying.wet = trying.wet || wet;
      return true;
    },
    start: h => {
      ({ A, g, HOME, dist, cap, keep, homeIsle } = h);
    },
  };
})();
