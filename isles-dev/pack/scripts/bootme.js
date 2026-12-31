// Whoever plays, as a sheet of dots for the little island that is seen while the game loads.
//   BOOTME.send()     whoever I am, kept for the next time, if it is somebody made here
//   BOOTME.of(who)    the sheet itself, or null: {cell, feet, does, pic}
// For isles.js: BOOTME.start({api, S}). S is asked for each time.
"use strict";
const BOOTME = (() => {
  let H, A;
  // Whoever I am, if it is somebody made here, for the little island that is seen while it loads (page.html, #boot): those who come with the game are in the page (tools/isles-boot.js). A sheet as theirs are, twenty to a row, of two pictures each
  const of = n => {
    const K = A.kindOf(n),
      k = (A.being(n, 0, 0).size / K.hi) * 1.09, // (2.5 dots to a unit, as they have)
      L = ["idle", ...(K.acts ? ["wave", "cheer", "sit"] : [])].map((act, row) => [
        act,
        row,
        [0, 6].map(step => {
          SPRITES.fresh(200);
          return SPRITES.of({ name: n, yaw: 0, k, K, amp: 0, act: "" }, 0, { act: row ? act : "", step, wait: 1 });
        }),
      ]),
      all = L.flatMap(q => q[2]);
    if (all.some(q => !q)) return null;
    const w = Math.max(...all.map(q => q.w)),
      up = Math.max(...all.map(q => q.h - q.low)),
      h = up + Math.max(...all.map(q => q.low)),
      c = document.createElement("canvas"),
      x = c.getContext("2d");
    c.width = w * 20;
    c.height = h * L.length;
    for (const [, row, two] of L)
      two.forEach((q, i) => {
        const d = new Uint8ClampedArray(q.rgba);
        // (what shines is marked by being a little see-through)
        for (let j = 3; j < d.length; j += 4) if (d[j]) d[j] = 255;
        x.putImageData(new ImageData(d, q.w, q.h), i * w + ((w - q.w) >> 1), row * h + up - (q.h - q.low));
      });
    return {
      cell: [w, h],
      feet: [w >> 1, up],
      does: Object.fromEntries(L.map(([act, row]) => [act, [0, row, 2, row ? 700 : 1600]])),
      pic: c.toDataURL(),
    };
  };
  const send = () => {
    try {
      const me = H.S.me,
        q = MADE.called(me) && !BUGS.on && !CARDTABLE.on && of(me);
      if (q) localStorage.setItem("isles1boat", JSON.stringify({ v: 3, me, ...q }));
    } catch (e) {} // (no room: then it is somebody else who stands there)
  };

  return {
    start(h) {
      H = h;
      A = h.api;
    },
    of,
    send,
  };
})();
