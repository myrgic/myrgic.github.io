// Out at sea, and in the air, each island has its name over it.
//   ISLENAMES.now()       the names that are seen, for whoever puts words over things: [{el, far, b: {x, y, z}}]
//   ISLENAMES.clear()     they are written anew: an island came, went or got another name
//   ISLENAMES.top(i)      how high over island i its name stands
//   ISLENAMES.of(id)      what an island, or a place away from them, is called
// For isles.js: ISLENAMES.start({A, g, el}).
"use strict";
const ISLENAMES = (() => {
  const I = B3_ISLES;
  let H, A;
  const TOPS = {
      hearth: 26,
      palm: 27,
      pine: 44,
      ember: 34,
      lantern: 30,
      loose: 44,
      marsh: 24,
      frost: 32,
      high: 66,
      gold: 46,
    },
    SIGNS = [],
    // how high over the sea its name stands
    top = i => i.top || TOPS[i.id] || 30;
  const now = () => {
    if (!SIGNS.length)
      for (const i of I.L) {
        const e = H.el("div", "tag isle", i.name);
        e.style.visibility = "hidden";
        document.getElementById("says").append(e);
        SIGNS.push({ i, el: e, far: 3000, b: { x: i.x, y: top(i), z: i.z, up: 0 } });
      }
    const m = A.st.me,
      at = H.g.aboard ? SAILING.ship() : m,
      show = (H.g.aboard && !DECK.at) || WYRM.up || (!!SWIM.on && !SWIM.under);
    for (const s of SIGNS) {
      const d = Math.hypot(s.i.x - at.x, s.i.z - at.z),
        v =
          show && (!s.i.old || MORE.mine().been[s.i.id])
            ? A.clamp((d - s.i.r - 12) / 30, 0, 1) * A.clamp((880 - d) / 150, 0, 1)
            : 0;
      s.el.style.opacity = v.toFixed(2);
      s.el.style.display = v > 0.01 ? "" : "none";
    }
    return SIGNS.filter(s => s.el.style.display !== "none");
  };
  // what a place is called, for whoever only knows its short name
  const of = id =>
    ({
      below: BELOW.NAME,
      above: ABOVE.NAME,
      city: CITY.NAME,
      raid: "a dragon's egg",
      royal: "wherever the last cup is won",
      hymn: "the end of a hymn",
      stair: "the Long Stair",
      dream: "a dream",
    })[id] || (I.L.find(i => i.id === id) || { name: "an island" }).name;
  // the names are written anew: an island came, went or moved
  const clear = () => {
    for (const s of SIGNS) s.el.remove();
    SIGNS.length = 0;
  };

  return {
    start(h) {
      H = h;
      A = h.api;
    },
    now,
    clear,
    of,
    top,
  };
})();
