// What somebody with a line in the water feels and can do, the same for whoever plays by hand, for an agent who plays, and for somebody who lives here and is thought for by one (feet.js, seat.js). What the line itself does is `line` in isles.js.
//   ROD.told(L, f, pull)   whoever has the line L reads instead of seeing: f(text, bites) is told what happens to it, and pull is what they do to pull, in their words ('do "Pull!"'). A bite waits longer for them (WORDS): by the time they have read of it and answered, a hand would have been far too late
//   ROD.left(L)            how long a bite can still be answered, or 0
//   ROD.pull(L)            whoever has the line pulls: strikes when something bites, and brings in what is on it. -> whether there was anything to pull
//   ROD.now(L)             what there is to feel just now, in words
//   ROD.tell(L, what, text)   something happened: bite, off, in, up. isles.js calls it
// Author: Chaz's side.
"use strict";
const ROD = (() => {
  const HAND = 2.4, // (seconds a bite waits for a hand)
    WORDS = 20,
    HAUL = 0.13;
  const left = L => (L.phase === "bite" ? Math.max(0, (L.pull ? WORDS : HAND) - L.t) : 0),
    secs = s => Math.max(1, Math.round(s)) + (Math.round(s) > 1 ? " seconds" : " second"),
    how = L => L.pull || 'do "Pull!"';
  return {
    left,
    told: (L, f, pull) => {
      L.told = f;
      L.pull = pull;
    },
    pull: L => {
      if (L.phase === "bite") L.struck = true;
      else if (L.phase === "tussle") {
        L.haul += HAUL;
        L.taps++;
      } else return false;
      return true;
    },
    tell: (L, what, text) => {
      if (!L.told) return;
      if (what === "bite") L.told("Something bites! To pull, " + how(L) + " within " + secs(left(L)) + ".", true);
      else if (what === "off") L.told("It got away. The line is still in the water.");
      else if (what === "in") L.told("You didn't pull in time. What was biting comes in by itself.");
      else if (what === "up") L.told("You caught " + text + ". The line goes out again by itself.");
    },
    now: L =>
      ({
        cast: "You throw the line out.",
        wait: "Your line is in the water, and nothing bites yet.",
        bite: L.struck
          ? "You pull."
          : "Your line is in the water, and something BITES. To pull, " + how(L) + " within " + secs(left(L)) + ".",
        tussle: "It is on the line and fights. Pull again to bring it in sooner; by and by it tires by itself.",
        reel: "The line comes in, with something on it.",
        show: "You hold up what you caught.",
      })[L.phase],
  };
})();
