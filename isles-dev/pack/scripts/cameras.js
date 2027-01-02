// Whose camera it is just now: the first that wants it, in the order of this list. What one plays signs in with plays.js; anything else with a camera of its own gets a line here.
//   CAMERAS.eye()   {eye, to, ...} as area/area.js takes it; null if nobody wants it, and it looks on as ever
//   CAMERAS.who()   which one that was, by its name here, for one goes over into the next (goOver, area/area.js)
//   CAMERAS.own()   whether it was view.js: over the shoulder, or out of one's own eyes
"use strict";
const CAMERAS = (() => {
  let by = "";
  const ALL = [
    ["studio", () => STUDIO.eye()],
    ["decor", () => DECORATOR.eye()],
    ["counter", () => COUNTER.eye()],
    ["refit", () => BOATS.eye()],
    ["old", () => LOST.eye()],
    ["arrival", () => ARRIVAL.eye()],
    ["cards", () => CARDTABLE.eye()],
    ["chess", () => CHESS.eye()],
    ["use", () => USES.eye()],
    ["local", () => LOCALS.eye()],
    ...PLAYS.eyes(),
    ["circle", () => GREEN.eye()],
    ["ferry", () => FERRY.eye()],
    ["storm", () => STORM.eye()],
    ["regatta", () => REGATTA.eye()],
    ["board", () => BOARD.eye()],
    ["photo", () => PHOTO.eye()],
    ["glass", () => GLASS.eye()],
    ["swim", () => SWIM.eye()],
    ["away", () => AWAY.on && AWAY.eye()],
    ["view", () => VIEW.eye()],
    // (pictures of a few dozen dots are not to be looked at closely)
    ["moment", () => (AWAY.id === "city" ? null : MOMENTS.eye())],
  ];
  const eye = () => {
    // (whoever has a headset on sees out of their own head, and no camera of ours takes that away: docs/VR_MARK2.md)
    const own = HEADSET.on && VIEW.eye();
    if (own) SWIM.eye();
    if (own) {
      by = "view";
      return own;
    }
    for (const [n, f] of ALL) {
      const e = f();
      if (e) {
        by = n;
        return e;
      }
    }
    return null;
  };
  return { eye, who: () => by, own: () => by === "view" };
})();
