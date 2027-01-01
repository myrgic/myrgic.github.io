// What the place is called where whoever plays is, above the picture: the isle and the time of day, the sea, or a place away from the isles.
//   PLACENAME.show()    it is looked up, and written down if it is another; then the log is told, and the large words come up (UI.land)
//   PLACENAME.forget()  the next show() writes it in any case
// For isles.js: PLACENAME.start({A, g, cap}).
"use strict";
const PLACENAME = (() => {
  const I = B3_ISLES,
    $ = id => document.getElementById(id),
    small = t => {
      const s = document.createElement("small");
      s.textContent = t;
      return s;
    };
  let A, g, cap;
  const show = () => {
    if (SURF.on) return;
    if (AWAY.on) {
      const e = $("where"),
        q = AWAY.sub(),
        t = AWAY.id + " " + q;
      if (e.dataset.t === t) return;
      e.dataset.t = t;
      e.replaceChildren(AWAY.name, small(q));
      UI.land(AWAY.name, q);
      LOG.write("place", AWAY.name + (q ? ", " + q : ""));
      return;
    }
    const e = $("where"),
      i = g.aboard
        ? I.at(SAILING.ship().x, SAILING.ship().z, 1.75)
        : WYRM.up || SWIM.on
          ? I.at(A.st.me.x, A.st.me.z, 1.5)
          : g.isle,
      t = i ? i.name : WYRM.up ? "Above the sea" : SWIM.under ? "Under the sea" : "Open sea";
    if (e.dataset.t === t + g.tod) return;
    e.dataset.t = t + g.tod;
    if (t !== e.firstChild?.data) LOG.write("place", t);
    e.replaceChildren(t);
    e.append(small(cap(DAYTIME.HOUR[g.tod] || "")));
    if (i && !ARRIVAL.on && !FERRY.on) UI.land(i.name, cap(DAYTIME.HOUR[g.tod] || ""));
  };
  return {
    show,
    forget: () => {
      $("where").dataset.t = "";
    },
    start: h => {
      ({ A, g, cap } = h);
    },
  };
})();
