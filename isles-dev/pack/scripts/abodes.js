// Who lives on which island, and which one is home.
//   ABODES.of(b)     the island b (somebody, or {name}) lives on: where I asked them to live (S.moved), else where whoever made them put them (WORDS.homes, residents.js), else Hearth Isle
//   ABODES.mine()    the island of mine that is home (S.home): where the game opens and friends land. Hearth Isle is that for everybody who chose no other, and what goes on there (the fire, the board, the race) stays there
// Who moves in and out: maker.js. Who is there just now: household.js. For isles.js: ABODES.start({S, HOME}) before anybody is asked for.
"use strict";
const ABODES = (() => {
  const W = WORDS,
    I = B3_ISLES;
  let H;
  const of = b =>
      (H.S.moved && Object.hasOwn(H.S.moved, b.name) && I.L.find(i => i.id === H.S.moved[b.name])) ||
      I.L.find(i => i.id === W.homes[b.name]) ||
      I.L.find(i => i.id === RESIDENTS.home(b.name)) ||
      H.HOME,
    mine = () => (H.S.home && !TOGETHER.visiting() && I.L.find(i => i.made && i.id === H.S.home)) || H.HOME;
  return {
    of,
    mine,
    start: h => {
      H = h;
    },
  };
})();
