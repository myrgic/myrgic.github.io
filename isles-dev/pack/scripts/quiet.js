// How long nobody has played: after a while the buttons go and the tour of the isles begins (tour.js).
//   QUIET.stir()            somebody is there
//   QUIET.tick(dt, there)   once in every picture; there: whoever plays moves, or sits at a game
//   QUIET.long              how long it has been, in seconds
"use strict";
const QUIET = (() => {
  let long = 0;
  return {
    stir: () => {
      long = 0;
    },
    tick: (dt, there) => {
      long = there ? 0 : long + dt;
    },
    get long() {
      return long;
    },
  };
})();
