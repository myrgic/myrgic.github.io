// What the buttons say: all there is to do just now, wherever one is, and how it gets onto the three buttons and behind "More".
//   OFFERS.buttons()      works it out anew and writes it on the buttons
//   OFFERS.now            what the three do: {act, fish, deck}, each an offer or nothing
//   OFFERS.pressed(k)     what the button k is to do now that it was pressed: what it said when the finger came down, for people walk about and it may say something else by the time the finger is gone. null if there is no such thing to do any more
//   OFFERS.press(k)       the button k was pressed: that is done
//   OFFERS.take(q)        does the offer q, whichever way it was chosen: a button, a click on somebody, a finger, a hand. But whoever is still saying something is let finish
//   OFFERS.every, .all    everything there is to do; and that of it which is about somebody or something one can point at (q.on)
// An offer is [what the button says, what it does]. A system says what it has with an `offer` of its own; here is only who is asked when, and which goes first.
// For isles.js: OFFERS.start({...}) before the first buttons(). HOME is the first island, TABLE the card table's place, both as isles.js has them.
"use strict";
const OFFERS = (() => {
  const N = TOGETHER,
    $ = i => document.getElementById(i);
  const { onDock, land } = GETABOUT;
  const { toHull, byMe, boat } = SHIPYARD;
  const { TABLE } = DEALER;
  const { dig, fishing, water } = FISHING;
  const { near4, names, ashore, alight, overboard, join, board } = BOARDING;
  let H, A, g, name, ship, show, adrift, HOME, dist;
  // (an offer that is about somebody, a boat or the dragon: a click on them takes it up as well)
  const about = (b, q) => Object.assign(q, { on: b });
  // (the spyglass goes last of all, behind whatever else there is to do)
  const offers = () => {
    const o = offer();
    // (what one can do anywhere is under the button with the face, folds.js, and not here as well. At sea there is no such button)
    if (g.aboard && !AWAY.on && !PHOTO.on && !HEADSET.on && o.act !== null && GLASS.may)
      (o.rest || (o.rest = [])).push(["Spyglass", GLASS.open]);
    return o;
  };
  const besides = (o, q) => {
    if (!o.deck) o.deck = q;
    else (o.rest || (o.rest = [])).push(q);
  };
  // (somebody who has come up with a swap or a present)
  const swaps = () => TRADE.asked() || GIFT.asked();
  // (with a line in the water)
  const pulls = () =>
    g.line.phase === "bite"
      ? ["Pull!", fishing, "bite"]
      : g.line.phase === "tussle"
        ? ["Reel in!", fishing, "bite"]
        : ROD.may(g.line, H.T)
          ? ["Stop fishing", fishing]
          : null;
  const offer = () => {
    if (AWAY.on) {
      if (PHOTO.on) return PHOTO.offer();
      const o = AWAY.offer();
      if (g.line) return Object.assign(o, { act: null, deck: null, fish: pulls() });
      // (somebody in here has asked me to play)
      if (BUGS.asked() && o.act !== null && !AWAY.shows) return Object.assign(o, { act: BUGS.asked() });
      // (or to swap critters: beside what there is to do in here, and in its place only if all three buttons are taken)
      if (swaps() && o.act !== null && !AWAY.shows) {
        o[["act", "deck", "fish"].find(k => !o[k]) || "act"] = swaps();
        return o;
      }
      // (a friend who is in there as well, if there is nothing else to be done)
      if (o.act === undefined && !AWAY.shows && FRIENDS.near()) o.act = FRIENDS.near();
      if (o.act === undefined && !AWAY.shows && MATES.beside()) o.act = MATES.beside();
      // (what is in one's hand, or lies there, comes after all that the place has)
      if (AWAY.bodily && o.act !== null) {
        const q = {};
        HELD.offer(q);
        for (const k of ["act", "fish"]) if (q[k]) for (const at of [k, "deck", "fish"]) if (o[at] === undefined) { o[at] = q[k]; break; } // prettier-ignore
      }
      return o;
    }
    const m = A.st.me,
      o = {},
      w = !g.line && !g.aboard && !SWIM.on && WYRM.offer();
    if (BALLOON.on) return BALLOON.offer();
    if (FERRY.on) {
      const o = { act: null, fish: null, deck: null };
      FERRY.offer(o);
      return o;
    }
    if (JAM.on) return JAM.offer();
    if (WYRM.up) return { act: w, fish: ["Breathe fire", WYRM.fire], deck: RINGS.offer() };
    if (SWIM.on) {
      const waits = g.crew.length && !HELM.out;
      const c = waits ? (toHull(boat, m) < 20 ? boat : null) : byMe(m);
      const p = SWIM.top && !waits && N.seat();
      return {
        act:
          SWIM.offer() ||
          ABYSS.offer() ||
          (p
            ? ["Get in with " + p.who, () => join(p)]
            : SWIM.top && c
              ? about(c, ["Climb aboard", board])
              : (SWIM.top && !waits && FERRY.wet()) || null),
        // (whatever has an edge he can get his hands on)
        deck: SWIM.edge() ? ["Climb up", SWIM.climb] : null,
      };
    }
    if (g.aboard) {
      const f =
        DECK.at &&
        !DECK.at.climb &&
        !g.line &&
        g.crew.find(b => b.deck && Math.hypot(b.deck[12] - m.x, b.deck[13] - m.y, b.deck[14] - m.z) < 11);
      if (f) o.act = about(f, ["Talk to " + name(f.name), () => GREETING.hello(f)]);
      else if (!g.line && !(DECK.at && (DECK.at.climb || DECK.at.nest)) && ashore()) o.act = ["Go ashore", alight];
      else if (!g.line && !DECK.at && ship().v < 8 && !(g.riding === null && N.aboard(N.id)) && !SEEK.on)
        o.act = ["Go for a swim", overboard];
      o.fish = !g.line && ship().v < 26 && !(DECK.at && (DECK.at.climb || DECK.at.nest)) ? ["Fish", fishing] : null;
      o.deck = DECK.offer();
      // (up and about on a deck: a tune, or somebody else's)
      if (!g.line && DECK.at && !DECK.at.climb && !DECK.at.nest)
        for (const q of [...JAM.others(), ["Make music", () => show("music")]].slice(0, 2))
          if (!o.deck) o.deck = q;
          else (o.rest || (o.rest = [])).push(q);
      // (under way there is nothing else to do with that hand. Lying still there is, and then they fold)
      if (!g.line && !DECK.at && BOATS.guns()) {
        if (o.act) besides(o, BOATS.guns());
        else o.act = BOATS.guns();
      }
      // (somebody passes: there is time for a word)
      if (!g.line && !f && !SAILRACE.on && TRAFFIC.offer()) {
        const was = o.act;
        o.act = TRAFFIC.offer();
        if (was) besides(o, was);
      }
      if (SAILRACE.on) {
        o.act = BOATS.guns();
        o.fish = o.rest = null;
        o.deck = SAILRACE.during();
      }
      if (!g.line && !DECK.at && SAILRACE.offer()) {
        const was = o.act;
        o.act = SAILRACE.offer();
        if (was) besides(o, was);
      }
    } else if (INDOORS.inside) {
      const f = A.st.herd
        .filter(b => b.inn && b.act !== "sleep" && dist(b, m) < 14)
        .sort((a, b) => dist(a, m) - dist(b, m))[0];
      const talk = f ? about(f, PURR.word(f) || ["Talk to " + name(f.name), () => GREETING.hello(f)]) : null;
      o.act = INDOORS.offer() || talk;
      o.fish = DECORATOR.offer();
    } else {
      const near = A.st.herd
          .filter(
            b => (MOMENTS.with(b) || dist(b, m) < (b.guest ? 19 + b.r : 17)) && (b.act !== "sleep" || PURR.tame(b)),
          )
          .sort((a, b) => dist(a, m) - dist(b, m)),
        f = near[0],
        free = !g.line;
      // Whatever there is to do here, all of it, the likeliest first. Three have a button, and the rest come with More (buttons)
      let aboard = null;
      const acts = [],
        fish = [],
        deck = [],
        ask = (p, second) => {
          const q = { act: null, fish: null, deck: null };
          p.offer(q, second);
          if (q.act) acts.push(q.act);
          if (q.also) acts.push(q.also);
          if (q.fish) fish.push(q.fish);
          if (q.deck) deck.push(q.deck);
        };
      // (somebody one has turned to and stands close by comes first)
      const facing = f && dist(f, m) < 9 && Math.abs(A.turn(Math.atan2(f.x - m.x, f.z - m.z) - m.yaw)) < 0.7,
        word = b => {
          const [t, f, ...k] = (LOCALS.lines(b.name).length && LOCALS.word(b)) ||
            MARKET.wants(b) || [b.guest ? "Say hello" : "Talk to " + name(b.name), () => GREETING.hello(b)];
          return about(b, [t, () => (EVENING.did("talk"), f()), ...k]);
        },
        // (an animal is stroked first, and spoken to second)
        pet = b => PURR.tame(b) && about(b, PURR.word(b)),
        talk = f && free ? pet(f) || word(f) : null;
      if (GREEN.on || GREEN.state.cut) {
        GREEN.offer(o);
        return o;
      }
      if (STORM.on) {
        STORM.offer(o);
        return o;
      }
      if (LOCALS.busy) {
        LOCALS.offer(o);
        return o;
      }
      // (somebody is after me: nothing else is of any interest)
      if (TAG.on && TAG.state.ph === "go") {
        o.act = ["Jump", () => A.leap(m)];
        return o;
      }
      if (STUDIO.on || COUNTER.on || BOATS.on || LOST.showing) return o;
      if (PLAYS.on) {
        PLAYS.on.offer(o);
        return o;
      }
      if (USES.on) {
        USES.offer(o);
        return o;
      }
      // (somebody has something on their mind: that comes before a chat)
      if (free) ask(VIGIL);
      if (free) ask({ offer: SCENES.offers });
      // (Rook stands by his board: who is right beside him can talk to him first)
      const chess = {},
        rook = CHESS.rook(),
        byRook = rook && dist(rook, m) < 14;
      if (CHESS.near) CHESS.offer(chess);
      if (chess.act && !byRook) acts.push(chess.act);
      if (free && SLED.offer({})) acts.push(SLED.offer({}));
      if (g.dig && dist(g.dig, m) < 9)
        acts.push(
          Object.assign(["Dig here", () => GRIP.dig([g.dig.x, 0, g.dig.z], dig)], {
            on: { x: g.dig.x, y: land(g.dig.x, g.dig.z), z: g.dig.z, spot: true, size: 6 },
          }),
        );
      if (free && AWAY.at()) {
        const [t, p] = AWAY.at();
        // (a way in that says where it is can be pointed at)
        acts.push(Object.assign([t, () => DOORS.through()], p.mark ? { on: p.mark() } : {}));
      }
      if (talk && (facing || MOMENTS.with(f))) acts.push(talk);
      if (w) acts.push(about(WYRM.b, w));
      if (free) {
        for (const p of [SHELLS, WINTER]) if (p.offer()) acts.push(p.offer());
        if (DEALER.near()) acts.push(["Sit down for cards", CARDS.sit]);
        ask(GREEN);
        ask(PATCH);
        // (he is always there: so after one's own boat and a friend's, where there is one)
        const boats = !!(N.seat() || byMe(m));
        if (!boats) ask(FERRY);
        ask(LOCALS);
        if (LOCALS.near() && MATES.offer(LOCALS.near())) acts.push(about(LOCALS.near(), MATES.offer(LOCALS.near())));
        if (chess.act && byRook) fish.unshift(chess.act);
        ask(STORM);
        ask(LOOSE);
        ask(SCREEN);
        ask(LOST);
        ask(MARKET);
        if (BUGS.offer()) acts.push(BUGS.offer());
        if (g.isle === HOME && BOARD.offer()) acts.push(BOARD.offer());
        {
          const q = {};
          USES.offer(q);
          if (q.act) acts.push(q.act);
          if (TAG.offer()) acts.unshift(TAG.offer());
        }
        if (N.seat()) {
          const p = N.seat();
          aboard = about(p.ship, ["Get in with " + p.who, () => join(p)]);
          acts.push(aboard);
        }
        // (beside where it lay)
        const lent = HELM.lent;
        if (lent && dist(lent, m) < 45 && dist(lent, boat) > 45) acts.push(["Call the boat back", () => HELM.home()]);
        if (byMe(m))
          acts.push(
            about(byMe(m), [
              HELM.out && byMe(m) === boat
                ? "Get in with " + name(HELM.out.name)
                : ((k, C) =>
                    (k === "rowboat" ? "Row out" : "Sail " + BOATS.called(k)) +
                    (C.length > 3 ? " with everybody" : C.length ? " with " + names(C) : ""))(
                    byMe(m).kind,
                    MATES.any() ? MATES.coming(byMe(m).kind) : near4(m, byMe(m).kind),
                  ),
              board,
            ]),
          );
        if (boats) ask(FERRY, true);
        if (talk && !acts.includes(talk)) acts.push(talk);
        if (talk && pet(f) && f.act !== "sleep") acts.push(word(f));
        if (talk && LOCALS.does(f)) acts.push(about(f, LOCALS.does(f)));
        if (talk && MATES.offer(f)) acts.push(about(f, MATES.offer(f)));
        if (FRIENDS.near()) acts.push(FRIENDS.near());
        for (const b of near.slice(1, 3)) {
          const q = pet(b) || word(b);
          acts.push(b.guest ? about(b, ["Say hello to " + b.guest.name, q[1]]) : q);
        }
        ask(YARD);
        ask(MORE);
        ask(GRIP);
        if (DEALER.near()) fish.unshift(["Bug battle", BUGS.choose]);
        fish.push(...JAM.others());
        if (
          water(
            m,
            [0, 1, 2, 3, 4, 5, 6, 7].map(k => m.yaw + k * 0.785),
          )
        )
          fish.push(["Fish", fishing]);
        if (WINTER.throws()) fish.push(WINTER.throws());
        if (!N.visiting()) {
          if (DEALER.near() && LEAGUE.offer()) deck.unshift(LEAGUE.offer());
          const cooks = EIGENFORM.open(m, "dish");
          if (cooks) deck.push([cooks.d.act, () => EIGENFORM.act(m, cooks.f.id, cooks.d.act)]);
          // (or at an oven that was put out)
          else if (MARKET.byFire()) deck.push(["Cook something", () => show("kitchen")]);
        }
      }
      // (what one has in one's hand can wait: whatever there is to do here goes first)
      if (!g.line) ask(HELD);
      // (two may offer the same: once is enough)
      const said = new Set(),
        once = q => q && !said.has(q[0]) && said.add(q[0]);
      for (const L of [acts, fish, deck]) L.splice(0, L.length, ...L.filter(once));
      // (a seat in a friend's boat doesn't go behind More for somebody who stands in the way: it has the third button then, before Bill's)
      if (acts.indexOf(aboard) > 0) deck.unshift(...acts.splice(acts.indexOf(aboard), 1));
      o.act = acts.shift() || null;
      o.fish = fish.shift() || null;
      o.deck = deck.shift() || null;
      o.rest = [...acts, ...fish, ...deck];
    }
    if (PHOTO.on) return PHOTO.offer();
    // (on the landing stage at home, with somebody about to race)
    if (
      !g.aboard &&
      !g.line &&
      !WYRM.up &&
      g.isle === HOME &&
      onDock(HOME, m.x, m.z) &&
      !REGATTA.waits &&
      (N.visiting() ? N.crowd().length > 0 : A.st.herd.some(b => !b.guest && b.isle === HOME))
    )
      besides(o, ["Row a race", REGATTA.go]);
    if (!g.aboard && !g.line && !INDOORS.inside && !WYRM.up && !N.on() && g.isle && SEEK.offer())
      besides(o, SEEK.offer());
    const c = !g.line && !SEEK.on && CARRY.offer();
    if (c && c.act) return c;
    if (c && c.fish && !g.aboard && !INDOORS.inside) {
      if (!o.fish) o.fish = c.fish;
      else if (o.rest) o.rest.push(c.fish);
    }
    if (!g.aboard && !INDOORS.inside && (BUGS.asked() || REGATTA.asked())) o.act = BUGS.asked() || REGATTA.asked();
    if (swaps()) {
      // (whatever the button was for is still there, one further; in a boat or a room it stays what it was)
      if (g.aboard || INDOORS.inside || BUGS.asked() || REGATTA.asked()) besides(o, swaps());
      else {
        if (o.act) (o.rest || (o.rest = [])).push(o.act);
        o.act = swaps();
      }
    }
    if (g.line) o.fish = pulls();
    // (nor does a press that was meant for the fish begin to talk to somebody)
    if (g.line && /^(tussle|reel|show)$/.test(g.line.phase) && !ROD.may(g.line, H.T)) o.act = o.deck = null;
    // (the next thing of the first evening, for whoever has no finger or mouse to press the card with)
    const eve = !g.line && !(c && c.act) && EVENING.act();
    if (eve) {
      if (!o.act) o.act = eve;
      else if (!o.deck) o.deck = eve;
      else (o.rest = o.rest || []).push(eve);
    }
    return o;
  };
  // what is on the button k just now. (Through one's own eyes: what one looks at comes before what happens to be nearest)
  const on = k => (k === "act" && VIEW.on && VIEW.aim()) || now[k],
    // (a number in the words may have gone on, and a bite is a bite until it is in)
    // (and so may who else comes along)
    plain = q => q[0].replace(/\d+/g, "").replace(/^(Row out|Sail .*?) with .*/, "$1"),
    // (somebody is greeted with their name or without, by who else is near)
    kind = q => (/^(Talk to|Say hello)/.test(q[0]) ? "talk" : plain(q)),
    same = (p, q) =>
      !!p &&
      !!q &&
      ((p[2] === "bite" && q[2] === "bite") ||
        (kind(p) === kind(q) && (p.on === q.on || !!(p.on && p.on.spot && q.on && q.on.spot))));
  let held = null; // {k, q}: the button a finger or the mouse is on, and what it said when it came down
  const hold = () => {
    for (const k of ["act", "fish", "deck"])
      $(k).addEventListener("pointerdown", e => (held = { k, q: on(k), id: e.pointerId }));
    // (the click comes right after)
    for (const n of ["pointerup", "pointercancel"])
      addEventListener(n, e => {
        const h = held;
        if (h && h.id === e.pointerId) setTimeout(() => held === h && (held = null), 400);
      });
  };
  const pressed = k => {
    const h = held && held.k === k && held.q,
      q = on(k);
    held = null;
    if (!h || same(h, q)) return q;
    buttons();
    const p = every.find(p => same(h, p)) || null;
    if (!p && !g.line) H.toast("That was over before you let go, so nothing was done.", h[0]);
    return p;
  };
  // somebody does what is offered
  let chatty = 0;
  const take = q => {
    if (q) {
      // (whoever is still saying something is let finish)
      if (
        /^(Talk to|Say something)/.test(q[0]) &&
        q[1].length === 0 &&
        H.T < chatty &&
        !g.says.some(s => s.box && s.t > 0)
      )
        return;
      chatty = H.T + 1.6;
      STROLL.stop();
      SOUND.pop();
      GRIP.press(q[0]);
      q[1]();
      buttons();
    }
  };
  const press = k => {
    QUIET.stir();
    take(pressed(k));
  };
  let now = {},
    all = [], // (what the buttons offer, those behind More too)
    every = []; // all there is to do just now
  // where that is which doesn't say so itself, for whoever looks or points at it
  const placed = q => {
    const t = q[0],
      put = (x, z, size, y = A.high(x, z)) => (q.on = { x, y, z, size, spot: true });
    if (AWAY.on || g.aboard || INDOORS.inside || adrift()) return;
    if (/^(Sit down for cards|Bug battle)/.test(t)) put(TABLE.x, TABLE.z, 11);
    else if (/^(Make music|Cook something)/.test(t) && dist(A.st.me, { x: 0, z: 0 }) < 24) put(0, 0, 10);
    else if (/^Read the board/.test(t)) {
      const p = BOARD.where();
      put(p[0], p[2], 16);
    }
  };
  const buttons = () => {
    const o = offers(),
      rest = (!PHOTO.on && !AWAY.on && !g.line && o.rest) || [],
      // (on foot, with nothing going on: one button, and the others fold out of it. folds.js)
      one = !!o.rest && !PHOTO.on && !AWAY.on && !g.line && !(g.aboard && !rest.length) && !INDOORS.inside,
      every1 = [o.act, o.fish, o.deck, ...rest].filter(Boolean);
    for (const q of every1) if (!q.on) placed(q);
    const every0 = (every = every1);
    all = every0.filter(q => q.on);
    now = Object.assign({}, o);
    FOLDS.set(every, one);
    if (one) {
      [o.act, o.fish, o.deck] = [every[FOLDS.chosen()] || null, null, null];
      now.act = o.act;
    }
    for (const k of ["act", "fish", "deck"]) {
      const e = $(k),
        q = o[k];
      e.hidden = !q;
      if (q && e.dataset.t !== q[0]) {
        e.dataset.t = q[0];
        const h = document.createElement("kbd"),
          w = document.createElement("span");
        h.textContent = { act: "E", fish: "F", deck: "R" }[k];
        w.textContent = q[0];
        e.replaceChildren(UI.drawing(q[0]), w, h);
        e.classList.toggle("bite", q[2] === "bite");
      }
    }
    $("call").hidden =
      DOING.is("game away swim photo green studio counter boats", "seek tag") ||
      g.aboard ||
      !!g.line ||
      USES.fixed ||
      !WYRM.calls();
    // (under a thumb they lie round the corner: the first in it, the others about it)
    if (APP.touch || document.body.classList.contains("touch")) {
      let n = 0;
      for (const k of ["act", "fish", "deck"]) if (!$(k).hidden) $(k).dataset.at = n++;
      // (the dragon can be called nearly everywhere: she has a small place of her own, and leaves the thumb's to what there is to do here)
      $("call").dataset.at = 3;
      // (and saying something its own, over the thumb's, clear of the jump button and of the two that go up and down)
      if (!$("talk").hidden) $("talk").dataset.at = $("call").hidden ? 3 : 4;
      $("more").dataset.at = "more";
    }
    $("wings").hidden = !WYRM.up && !SWIM.on;
    $("mood").hidden = (adrift() && !AWAY.on) || !!g.line;
    $("hop").hidden = $("mood").hidden || INDOORS.inside || !!A.st.me.K.flies;
  };
  return {
    start(h) {
      H = h;
      ({ api: A, g, name, ship, show, adrift, HOME, dist } = h);
      hold();
    },
    pressed,
    take,
    press,
    buttons,
    get now() {
      return now;
    },
    get every() {
      return every;
    },
    get all() {
      return all;
    },
  };
})();
