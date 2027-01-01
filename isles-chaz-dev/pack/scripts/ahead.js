// Whoever may turn up on this island is made ready before he does, one at a time, and only while nobody would notice: a body takes a moment to make, and that would be a hitch in the middle of a step
//   AHEAD.tick(dt, moved)   AHEAD.again(): from the beginning, for whoever comes back from a place away from the isles
// For isles.js: AHEAD.start({A, g}).
"use strict";
const AHEAD = (() => {
  let H;
  let aheadT = 1,
    readied = "";
  const queue = [];
  const tick = (dt, moved) => {
    if (H.g.isle && readied !== H.g.isle.id) {
      readied = H.g.isle.id;
      queue.length = 0;
      const B = BUGDATA.bugs;
      queue.push(
        ...Object.keys(B)
          .filter(k => B[k].where.includes(readied))
          .map(k => B[k].as || k),
        ...WORDS.guests.filter(q => (q.at || []).includes(readied)).map(q => q.as || q.id),
      );
    }
    aheadT = moved && !UI.titled ? 0.6 : aheadT - dt;
    if (aheadT > 0 || !queue.length || BUGS.on || H.g.line) return;
    aheadT = 0.35;
    const k = queue.shift();
    if (MODELS.has(k) && !MODELS.soon(k)) H.A.R.ready(k);
  };
  return {
    tick,
    again: () => {
      readied = "";
    },
    start: h => {
      H = h;
    },
  };
})();
