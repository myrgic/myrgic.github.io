// The window at the side: the isles left open on another screen while whoever plays does something else. Like the round the picture makes by itself (tour.js), but led by what is going on: it stays with whoever does something by a routine (routine.js), goes over when something bites, is caught or goes wrong, and says in a line at the bottom who it is, what they do and how it goes. When somebody asks for a mind the question stands there, to be answered with a button.
// A key, the stick or Play, and whoever plays has their character back at once, where it stands.
//   WATCH.set(true or false)   or the address with #watch.  .on.  .may()   whether the round may have the lens just now
// isles.js calls start and tick. For whoever has asked for less motion the picture stands still. Author: Chaz's side.
"use strict";
const WATCH = (() => {
  const SETTLED = 5; // (seconds a picture lasts at least, whatever happens)
  let H = null,
    A = null,
    on = false,
    box = null,
    asked = /^#watch\b/.test(location.hash),
    due = 0,
    turn = 0,
    want = null, // the body the next shot is of
    of = null, // and the one this is of
    seen = new Map(), // routine: how many entries of its log were seen, so that something new is noticed
    lock = null,
    lit = "";
  const $ = i => document.getElementById(i);
  // whoever does something by themselves, those who need somebody first
  const busy = () =>
    ROUTINE.all()
      .filter(P => P.body() && !P.body().inn)
      .sort((a, b) => b.asking - a.asking);
  // my own character walks, and the lens that goes round holds it where it is (area.js)
  const walks = () => !!FEET.made && FEET.made.routine.going && !H.g.line;
  const lead = round => {
    const L = busy();
    if (!L.length) return null;
    // (now and then something else of the isles, or an hour is long)
    if (!want && ++turn % 5 === 0) return null;
    const b = L.some(P => P.body() === want) ? want : L[turn % L.length].body(),
      far = b.size * (1.7 + Math.random() * 1.6) + 9;
    of = b;
    return Object.assign(
      round(
        () => [b.x, b.y, b.z],
        far,
        b.size * 0.5 + Math.random() * far * 0.35,
        b.size * 0.55,
        TOUR.calm ? 0 : (Math.random() < 0.5 ? -1 : 1) * 0.035,
        b.yaw + (Math.random() - 0.5) * 4.4,
        want ? 14 : 22,
      ),
      { of: b },
    );
  };
  const awake = async yes => {
    try {
      if (yes && !lock && !document.hidden) {
        lock = await navigator.wakeLock.request("screen");
        // (left again before it was given)
        if (!on) yes = false;
      }
      if (!yes && lock) await lock.release();
    } catch (e) {}
    if (!yes) lock = null;
  };
  const set = v => {
    if (on === !!v) return;
    on = !!v;
    if (!on) {
      TOUR.follow(null);
      TOUR.stop();
      of = want = null;
    } else {
      if ($("book").open) $("book").close();
      seen = new Map();
      TOUR.follow(lead);
    }
    document.body.classList.toggle("watch", on);
    awake(on);
    draw(true);
    if (!on) A.cv.focus();
  };
  const button = (t, f) => {
    const b = H.el("button", "", t);
    b.type = "button";
    b.onclick = f;
    return b;
  };
  const left = s => (s < 90 ? Math.round(s) + " s" : Math.round(s / 60) + " min") + " left";
  // the last thing worth telling, in words
  const news = s => {
    const e = [...s.log].reverse().find(e => e.on === "catch" || e.ok === false || e.did === "remembers");
    return !e || s.t - e.at > 15 ? "" : e.ok === false ? "Tried again: " + e.said : e.did === "remembers" ? "Remembered what helped before." : "Just caught something."; // prettier-ignore
  };
  const draw = anew => {
    if (!box) {
      box = H.el("div", "");
      box.id = "watch";
      box.setAttribute("role", "status");
      document.body.append(box);
    }
    box.hidden = !on;
    if (!on) return void (lit = "");
    const L = busy(),
      P = L.find(P => P.asking) || L.find(P => P.body() === of) || L[0],
      s = P && P.status(),
      T = !s
        ? ["", "Nobody has anything to do by themselves just now."]
        : [
            P.who(),
            s.ask
              ? "needs somebody: " + ROUTINE.waits(s)
              : [s.name, left(s.left), s.count.catch ? s.count.catch + " caught" : "", s.pause || news(s)].filter(Boolean).join(" · "), // prettier-ignore
          ],
      key = JSON.stringify([T, !!s && !!s.ask, !!s && s.held]);
    // (drawn anew only if something is new, or a button would be gone from under a finger)
    if (key === lit && !anew) return;
    lit = key;
    box.classList.toggle("asks", !!s && !!s.ask);
    box.replaceChildren(
      H.el("p", "", ...(T[0] ? [H.el("b", "", T[0]), " "] : []), T[1]),
      ...(s && s.ask
        ? [["Go on", "go on"], ["Try again", "again"], ...(s.goesOn ? [["Pause everything", "pause"]] : []), ["Stop it", "end"]].map(([t, what]) => button(t, () => (P.answer({ what }), draw(true)))) // prettier-ignore
        : s && s.held
          ? [["Go on", "go on"], ["Stop it", "end"]].map(([t, what]) => button(t, () => (P.answer({ what }), draw(true)))) // prettier-ignore
          : []),
      button("Play", () => set(false)),
    );
  };
  return {
    start: h => {
      H = h;
      A = h.api;
      addEventListener("keydown", e => on && e.key === "Escape" && set(false));
      addEventListener("hashchange", () => /^#watch\b/.test(location.hash) && set(true));
      document.addEventListener("visibilitychange", () => on && ((lock = null), awake(true)));
    },
    set,
    // for a page of the book
    button: () => button("Leave it open and watch", () => set(true)),
    get on() {
      return on;
    },
    // (the round of the picture that comes by itself asks for this as well: isles.js)
    walks,
    may: () => !AWAY.on && !INDOORS.inside && !H.g.aboard && !walks(),
    tick: (dt, moved) => {
      if (asked && !H.settling()) {
        asked = false;
        if (UI.titled) UI.begin();
        if (!UI.titled) set(true);
      }
      if (!on) return;
      // (whoever takes the keys wants to play. A walk of the routine's own is none of theirs)
      if (moved && !walks()) {
        if (FEET.made) FEET.made.routine.end("You have taken over.");
        return set(false);
      }
      if ((due -= dt) > 0) return;
      due = 0.4;
      for (const P of ROUTINE.all()) {
        const n = P.marks(),
          was = seen.get(P);
        seen.set(P, n);
        if (was === undefined || was === n || (want && want !== P.body() && !P.asking)) continue;
        want = P.body();
      }
      // (over to where something happens, but not in the middle of a look)
      const s = TOUR.shot;
      if (want && s && s.of === want) want = null;
      else if (want && s && s.t > SETTLED) TOUR.cut();
      if (s && !s.of) of = null;
      draw();
    },
  };
})();
