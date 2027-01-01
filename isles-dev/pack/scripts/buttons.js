// What the buttons on the page set off, and a mouse on the picture. What the three of them say and do is worked out in offers.js, the one with the face is folds.js, keys and controllers are keys.js.
//   BUTTONS.done(t)   what the button says that ends whatever one is sitting at
// For isles.js: BUTTONS.start({A, g, el, show}) gives every button its work; BUTTONS.picture() comes after the book's: whoever touches anything is there (quiet.js), and a click on the picture does something or goes there.
"use strict";
const BUTTONS = (() => {
  const $ = i => document.getElementById(i);
  let A, H;
  const start = h => {
    H = h;
    A = h.A;
    $("act").onclick = () => {
      OFFERS.press("act");
      A.cv.focus();
    };
    // a jump, as high as it is held
    for (const [e, on] of [
      ["pointerdown", 1],
      ["pointerup", 0],
      ["pointercancel", 0],
      ["lostpointercapture", 0],
    ])
      // prettier-ignore
      $("hop").addEventListener(e, q => {
        q.preventDefault();
        if (on) $("hop").setPointerCapture(q.pointerId);
        A.st.hop = !!on;
        QUIET.stir();
      });
    for (const b of document.querySelectorAll("[data-mood]"))
      b.onclick = () => {
        QUIET.stir();
        const m = A.st.me;
        // (who sits already gets up again; by the fire one turns to it)
        if (b.dataset.mood !== "sit" || (m.act === "sit" && !m.stop) || !EIGENFORM.sit(m)) A.strike(m, b.dataset.mood);
        A.cv.focus();
      };
    FOLDS.start({
      now: () => OFFERS.now,
      take: q => (QUIET.stir(), OFFERS.take(q)),
      where: () => A.st.me,
      away: () => AWAY.on,
      music: () => H.show("music"),
      home: HOMEWARD.go,
      // (a page that has just been opened keeps the keys)
      back: () => (QUIET.stir(), $("book").open || A.cv.focus()),
      across: A.across,
      drawing: UI.drawing,
      sound: SOUND.ui,
    });
    $("deck").onclick = () => {
      OFFERS.press("deck");
      A.cv.focus();
    };
    $("call").onclick = () => {
      QUIET.stir();
      WYRM.call();
      OFFERS.buttons();
      A.cv.focus();
    };
    for (const [i, v] of [
      ["climb", 1],
      ["dive", -1],
    ]) {
      const e = $(i);
      e.addEventListener("pointerdown", q => {
        e.setPointerCapture(q.pointerId);
        WYRM.lift(v);
        SWIM.lift(v);
      });
      for (const k of ["pointerup", "pointercancel"])
        e.addEventListener(k, () => {
          WYRM.lift(0);
          SWIM.lift(0);
        });
    }
    $("fish").onclick = () => {
      OFFERS.press("fish");
      A.cv.focus();
    };
    $("photo").onclick = () => {
      QUIET.stir();
      if (PHOTO.on) PHOTO.shut();
      else if (SWIM.on) {
        // (nowhere to stand with it: it is taken from where one looks)
        H.g.shot = { c: (SWIM.under ? "Under the sea" : "In the water") + ", " + DAYTIME.HOUR[H.g.tod], t: 0 };
        SPEECH.toast("It's in the album.", null, "Click");
      } else if (!DOING.is("table", "jam")) PHOTO.open();
      A.cv.focus();
    };
  };
  // what the button says that ends whatever one is sitting at
  const done = t => ($("getup").firstChild.textContent = t);
  const up = () =>
    GLASS.on
      ? GLASS.shut()
      : BOARD.on
        ? BOARD.up()
        : REGATTA.on
          ? REGATTA.up()
          : PHOTO.on
            ? PHOTO.shut()
            : CHESS.on
              ? CHESS.up()
              : CARDS.up();
  const picture = () => {
    $("getup").onclick = up;
    // (a finger's buttons are small: a drawing beside the word)
    if (APP.touch)
      for (const k of ["call", "talk"]) {
        const e = $(k),
          w = H.el("span", "", e.firstChild.data);
        e.firstChild.replaceWith(UI.drawing(w.textContent), w);
      }
    addEventListener("pointerdown", QUIET.stir);
    // (a mouse that is moved wants the buttons back; one that trembles doesn't)
    addEventListener("pointermove", e => {
      if (e.pointerType === "mouse" && Math.hypot(e.movementX, e.movementY) > 2) QUIET.stir();
    });
    // (somebody zooms who is there)
    addEventListener("wheel", QUIET.stir, { passive: true });
    // a click on whoever or whatever a button is about does what the button does, and one on anything else goes there (stroll.js). One that has moved meanwhile is no click. (a finger: `tap` in isles.js)
    let down = null;
    A.cv.addEventListener("pointerdown", e => {
      down = e.pointerType === "mouse" && e.button === 0 ? [e.clientX, e.clientY] : null;
    });
    A.cv.addEventListener("pointerup", e => {
      const d = down;
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      down = null;
      if (d && Math.hypot(e.clientX - d[0], e.clientY - d[1]) < 6) {
        const q = AIM.pointed(e);
        if (q) OFFERS.take(q);
        else STROLL.press(e);
      }
    });
    A.cv.addEventListener("pointermove", e => {
      if (e.pointerType === "mouse") A.cv.classList.toggle("over", !!AIM.pointed(e));
    });
  };
  return { start, picture, done };
})();
