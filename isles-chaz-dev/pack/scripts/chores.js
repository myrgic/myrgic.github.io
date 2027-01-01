// What there is to do on the isles, as the notes on the board by the landing stage say it, and how far one has got with it. The board itself: board.js. Something new to do on Hearth Isle gets a note here.
//   CHORES.notes()   [{t: what, s: how far one is, at: [x, z] where}], worked out each time
// For isles.js: CHORES.start({S, HOME}).
"use strict";
const CHORES = (() => {
  const I = B3_ISLES;
  const { TABLE } = DEALER;
  let H;
  const notes = () => {
    const B = H.S.bugs || { got: {}, won: {} },
      D = BUGDATA.bugs,
      n = Object.keys(B.got).length,
      beaten = BUGDATA.table.filter(f => f.who !== H.S.me && B.won[f.who]).length,
      R = H.S.rowed,
      kinds = Object.keys(H.S.fish).length;
    return [
      {
        t: "Cards tonight",
        s: "Twenty-one at the round table. You have " + CARDS.purse() + " shells.",
        at: [TABLE.x, TABLE.z + 14],
      },
      {
        t: "Bugs wanted",
        s: n
          ? n + " of " + Object.keys(D).length + " kinds caught. Look for the sparkles."
          : "Look for a sparkle near the ground.",
        at: BUGS.wild[0] ? [BUGS.wild[0].b.x, BUGS.wild[0].b.z] : [TABLE.x, TABLE.z + 14],
      },
      {
        t: "Bug battles",
        s: beaten ? "Round table. " + beaten + " of us beaten so far." : "At the round table. Bring your own.",
        at: [TABLE.x, TABLE.z + 14],
      },
      { t: "Music by the fire", s: "Bring a tune and pick a part. We take the rest.", at: [3, 11] },
      {
        t: "Rowing race",
        s:
          R && R.best
            ? "Landing stage. Your best: " + R.best.toFixed(1) + " s."
            : "From the landing stage. Loser cooks.",
        at: [0, H.HOME.end - 4],
      },
      kinds < 6 && !H.S.sky
        ? {
            t: "Gone fishing",
            s: kinds
              ? kinds + (kinds > 1 ? " kinds" : " kind") + " so far. The big ones bite after dark."
              : "Off the landing stage. Rod provided.",
            at: [0, H.HOME.end - 4],
          }
        : SAVE.had("dragon") && SWIM.left().length
          ? {
              t: "Sunken treasure",
              s: "Gold in the water off every isle. Can you swim?",
              at: (([q]) => [q.x, q.z])(SWIM.left().sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z))),
            }
          : {
              t: "Seen: a dragon",
              s:
                H.S.sky && H.S.sky.best
                  ? "Rings: " + H.S.sky.best.toFixed(1) + " s. Beat it."
                  : "On Ember Rock. Friendly. Probably.",
              at: [I.L.find(i => i.id === "ember").x, I.L.find(i => i.id === "ember").z],
            },
    ];
  };
  return {
    notes,
    start: h => {
      H = h;
    },
  };
})();
