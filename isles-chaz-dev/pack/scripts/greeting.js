// Two who meet: hello, a talk, and how well they come to know each other.
//   GREETING.hello(b)          whoever plays talks to b. Pressed again while b is speaking, all of it is said at once; once more, and that was it
//   GREETING.greet(b, m)       m (me, or a friend who is over) says hello to b, who turns round and answers. True: the first time in a while
//   GREETING.chat(b, words)    with somebody who keeps a shop: words() is what they say
//   GREETING.bond(a, b, k)     the two like each other k more, 50 at the most, and a heart goes up. hearts(pair): that as 0 to 5
//   GREETING.pairOf(n, k)      by what name two are kept together in S.bonds
//   GREETING.lower(dt, away), .fade(dt)   each moment: the hand that was waved goes down, and the hearts go
// On a visit the friend's page is told of a hello, and nobody gets closer.
// For isles.js: GREETING.start({A, S, T, g, say, pose, ...}) before anybody meets; S and T are asked for each time.
"use strict";
const GREETING = (() => {
  const W = WORDS,
    N = TOGETHER,
    one = L => L[(Math.random() * L.length) | 0];
  const { face, pose } = GETABOUT;
  let H, A, g, cap, name, say;
  const pairOf = (a, b) => [a, b].sort().join("+"),
    bond = (a, b, k = 1) => {
      const p = pairOf(a.name, b.name),
        was = H.S.bonds[p] || 0;
      H.S.bonds[p] = Math.min(50, was + k);
      g.hearts.push({ a, b, t: 0 });
      if (Math.floor(H.S.bonds[p] / 10) > Math.floor(was / 10)) {
        const t = cap(name(a.name)) + " and " + name(b.name) + " are closer than they were.";
        H.log(t);
        SPEECH.toast(t);
      }
    },
    hearts = p => Math.min(5, Math.floor((H.S.bonds[p] || 0) / 10));
  // somebody (m: me, or a friend over) says hello to b. True: the first time in a while
  const greet = (b, m) => {
    if (SEAT.greeted(b, m)) {
      const first = !(H.T - (b.greeted || -999) < 90);
      b.greeted = H.T;
      // (busy with a routine, and nobody thinks for them who could answer: then with words of their own, as ever)
      if (EIDOLONS.free(b.name)) say(b, first ? SPEECH.fresh1(W.lines.hello) : SPEECH.lineOf(b, ""));
      return first;
    }
    b.path = b.then = null;
    b.hold = 6;
    if (b.act !== "sit") face(b, m);
    if (b.guest) {
      say(b, one(b.guest.say));
      b.stay = Math.max(b.stay, 20);
      return false;
    }
    const first = !(H.T - (b.greeted || -999) < 90);
    b.greeted = H.T;
    if (b.act !== "sit") pose(b, first ? "wave" : "think");
    say(
      b,
      (m === A.st.me && ASIDE.of(b.name)) ||
        (first && Math.random() < 0.5
          ? SPEECH.fresh1(W.lines.hello)
          : SPEECH.lineOf(b, b.act === "sit" && b.isle === H.HOME ? "fire" : "")),
    );
    return first;
  };
  // somebody who keeps a shop: as with a friend, words of their own
  const chat = (b, words) => {
    const box = g.says.find(s => s.b === b && s.box && s.t > 0);
    if (box) {
      if (UI.told(box.el)) return;
      box.t = 0;
      MOMENTS.done();
      b.enough = H.T + 1.2;
      return;
    }
    if (H.T < (b.enough || 0)) return;
    const m = A.st.me;
    m.look = Math.atan2(b.x - m.x, b.z - m.z);
    MOMENTS.talk(b);
    say(b, words());
    A.strike(b, "wave");
  };
  const hello = b => {
    const m = A.st.me,
      box = g.says.find(s => s.b === b && s.box && s.t > 0);
    // pressed again while it is being said: then it is said at once, and pressed once more, that was all. The next line is for whoever comes back to it
    if (box) {
      if (UI.told(box.el)) return;
      box.t = 0;
      MOMENTS.done();
      b.enough = H.T + 1.2;
      return;
    }
    if (H.T < (b.enough || 0) || g.says.some(s => s.b === b && s.t > 0.4)) return;
    m.look = Math.atan2(b.x - m.x, b.z - m.z);
    if (!g.aboard && !INDOORS.inside) MOMENTS.talk(b);
    if (b.guest) VISITORS.met(b);
    let first;
    if (N.visiting()) {
      N.hello(b);
      first = !b.guest && !(H.T - (b.greeted || -999) < 90);
      b.greeted = H.T;
    } else if ((first = greet(b, m))) bond(m, b, 2);
    if (b.held) setTimeout(N.talk); // (the words are yours to find; a moment later, or the key that began this would be the first of them)
    // (nobody gets up off the lawn for a hello)
    if (first && !LOCO.on) {
      A.strike(m, "wave");
      g.waved = 2.2;
    }
  };
  // the hand goes down again after a wave, and in a place away from the isles after a cheer as well
  const lower = (dt, away) => {
    const m = A.st.me;
    if (!g.waved || (g.waved -= dt) > 0) return;
    g.waved = 0;
    if (m.act === "wave" || (away && m.act === "cheer")) GETABOUT.rest(m);
  };
  // the hearts go up, and are gone
  const fade = dt => {
    for (const h of g.hearts) h.t += dt;
    g.hearts = g.hearts.filter(h => h.t < 2.4);
  };
  return {
    start(h) {
      H = h;
      ({ A, g, cap, name, say } = h);
    },
    bond,
    chat,
    greet,
    fade,
    hearts,
    lower,
    hello,
    pairOf,
  };
})();
