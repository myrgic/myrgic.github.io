// The keyboard and the controller: what each key does where one is just now, and which keys the buttons of a controller stand for there.
// For isles.js: KEYS.start({}). key(e) -> true if that key was for something here; pad(k) -> the keys that button presses, ["None"] for nothing at all, null for what area.js would do with it; padSteps() -> whether the stick goes from one thing to the next; padMet(id) -> a controller has come; padKind() -> whose buttons it has; choosing() -> whether something is being chosen
// What a system wants with a key while it has the picture is its own: X.key(e) is asked first, in the order below.
"use strict";
const KEYS = (() => {
  const $ = id => document.getElementById(id),
    N = TOGETHER;
  let H, A, g, adrift, keep, show, toast;
  // at the card table: E takes a card (or what is lit), F stands, R doubles, T splits, 1 to 3 stake, the arrows go from one thing to the next, and Escape gets up
  const atCards = e => {
    const L = [...document.querySelectorAll("#cardtags button.ct:not(:disabled)")],
      by = n => L.find(b => b.dataset.t.startsWith(n)),
      B = L.filter(b => /^\d+$/.test(b.dataset.t)).sort((a, b) => a.dataset.t - b.dataset.t),
      i = L.indexOf(document.activeElement),
      k = e.code;
    e.preventDefault();
    if (e.repeat) return;
    let b = null;
    if (/^(Escape|Space|KeyC)$/.test(k)) CARDS.up();
    else if (/^(KeyE|Enter)$/.test(k)) {
      b = L[i] || by("Hit") || B[0];
      if (!b) CARDTABLE.hurry();
    } else if (k === "KeyF") b = by("Stand");
    else if (k === "KeyR") b = by("Double");
    else if (k === "KeyT") b = by("Split");
    else if (/^Digit[1-3]$/.test(k) && !document.body.classList.contains("padded")) b = B[+k[5] - 1];
    else if (/^(Arrow|Digit|Key[WASD])/.test(k) && L.length) {
      const x = q => q.getBoundingClientRect().x,
        M = L.slice().sort((p, q) => x(p) - x(q)),
        n = M.indexOf(document.activeElement),
        way = /Left|Up|KeyA|KeyW|Digit[13]/.test(k) ? -1 : 1;
      M[n < 0 ? (way > 0 ? 0 : M.length - 1) : (n + way + M.length) % M.length].focus();
    }
    if (b) b.click();
  };
  // a controller (area.js). What a button is to do here: the keys it presses, for each of its parts. Where something is to be chosen b always goes back, and never says yes
  // whose buttons they are, till somebody says: Nintendo's, but for a Steam Deck, whose letters are an Xbox's
  let padId = "";
  // what is on the wheel (radial.js): how one sits, what one shows, where one sees from, and the pages of the book
  const held = () => {
    const lit = "M9 20.500l-2.500-2.500L16 8.500l2.500 2.500zM18 5.500l1.500-1.500M14 5V3M19 10h2";
    return [
      { name: "Glow, green", hue: "#5dff7a", sign: lit, run: () => HELD.give("glow0") },
      { name: "Glow, pink", hue: "#ff6ad0", sign: lit, run: () => HELD.give("glow1") },
      { name: "Glow, blue", hue: "#6ab8ff", sign: lit, run: () => HELD.give("glow2") },
      { name: "Mug", sign: "M5.500 7.500h10v10a2.500 2.500 0 0 1-2.500 2.500H8a2.500 2.500 0 0 1-2.500-2.500zM15.500 10h2a2.200 2.200 0 0 1 0 5.500h-2M8.500 4.500v-1M12.500 4.500v-1", run: () => HELD.give("mug") }, // prettier-ignore
      { name: "Flower", sign: "M12 6.500a2.500 2.500 0 1 0 .01 0M12 6.500c-2-4 2-4 0 0M9.500 9c-4-2-4 2 0 0M14.500 9c4-2 4 2 0 0M12 11.500v9M12 17c2.500 0 4-1.500 4-3.500", run: () => HELD.give("flower") }, // prettier-ignore
      HELD.any && { name: "Put it away", sign: "M6 6l12 12M18 6L6 18", run: HELD.away },
    ];
  };
  const wheel = () => {
    const pose = ([k, q]) => ({ name: q.name, sign: "pose:" + k, on: () => LOCO.on === k && !LOCO.up, run: () => LOCO.take(k) }), // prettier-ignore
      page = (name, p, sign) => ({ name, sign: sign || "=[data-tab=" + p + "]", run: () => show(p) }),
      mood = n => ({ name: H.cap(n), sign: "=[data-mood=" + n + "]", run: () => A.strike(A.st.me, n) }),
      body = !AWAY.on || AWAY.bodily,
      last = LOCO.POSES[H.S.locoLast] ? H.S.locoLast : "chair";
    return [
      LOCO.on || !body
        ? LOCO.on && { name: "Get up", sign: "M12 20V5M5.500 11.500L12 5l6.500 6.500", run: () => LOCO.take("") }
        : { name: LOCO.POSES[last].name, sign: "pose:" + last, run: () => LOCO.take(last) },
      body && { name: "Poses", sign: "pose:cross", more: () => Object.entries(LOCO.POSES).map(pose) },
      LOCO.on && { name: "How low", sign: "M12 3.500v17M8 7.500l4-4 4 4M8 16.500l4 4 4-4", dial: { name: "of the way down", get: () => LOCO.half, set: v => (LOCO.half = v) } }, // prettier-ignore
      LOCO.on && { name: "Stay put", sign: "M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3M12 14.500v2", on: () => LOCO.lock, run: () => (LOCO.lock = !LOCO.lock) }, // prettier-ignore
      LOCO.on && HEADSET.on && { name: "By my head", sign: "M12 4a5 5 0 1 0 .01 0M4 21c1-4.500 4-6 8-6s7 1.500 8 6", on: () => !!H.S.locoHead, run: () => ((H.S.locoHead = H.S.locoHead ? 0 : 1), keep()) }, // prettier-ignore
      !HEADSET.on && !LOCO.on && { name: "Moods", sign: "=[data-mood=wave]", more: () => ["wave", "cheer", "dance", "laugh", "flex", "think", "sleep"].map(mood) }, // prettier-ignore
      body && { name: "Hold", sign: "M7 11.500V7.300a1.300 1.300 0 0 1 2.600 0V11M9.600 7V5.300a1.300 1.300 0 0 1 2.600 0V11M12.200 6.300a1.300 1.300 0 0 1 2.600 0V11M14.800 8a1.300 1.300 0 0 1 2.600 0v6c0 4-2.200 6.500-5.500 6.500-3 0-4.400-1.500-5.700-4L4 12.800c-.7-1.600 1.300-2.600 2.200-1.200l.8 1.200", more: held }, // prettier-ignore
      !(HEADSET.on && LOCO.on) && { name: "Photo", sign: "=#photo", run: () => $("photo").click() },
      HEADSET.on && !LOCO.on && { name: "Mirror", sign: "M12 3.500c4 0 6 3 6 6.500s-2 6.500-6 6.500S6 13.500 6 10s2-6.500 6-6.500M12 16.500v4M8.500 20.500h7M9.500 10.500l3-3.500", run: () => HEADSET.mirror() }, // prettier-ignore
      { name: "Music", sign: "M9 17.500V5.500l10-2v12M9 17.500a2.800 2.300 0 1 1-5.600 0 2.800 2.300 0 0 1 5.600 0M19 15.500a2.800 2.300 0 1 1-5.600 0 2.800 2.300 0 0 1 5.600 0", more: () => JAM.on ? [
        { name: "Put it down", sign: "M6 6l12 12M18 6L6 18", run: () => JAM.quit() },
        { name: "Drop it", sign: "M12 3.500v15M6 13l6 6 6-6", run: () => JAM.drop() },
        ...["drums", "steel", "piano", "chimes"].map(k => ({ name: INSTR.NAME[k], sign: INSTR.icon(k), on: () => JAM.playing === k, shuts: true, run: () => JAM.swapTo(k) })),
      ] : [page("Tunes", "music", "M9 17.500V5.500l10-2v12M9 17.500a2.800 2.300 0 1 1-5.600 0 2.800 2.300 0 0 1 5.600 0M19 15.500a2.800 2.300 0 1 1-5.600 0 2.800 2.300 0 0 1 5.600 0"), ...["voice", "whistle", "horn", "lute", "banjo", "fiddle", "squeezebox"].map(k => ({ name: INSTR.NAME[k], sign: INSTR.icon(k), on: () => JAM.playing === k, shuts: true, run: () => JAM.pickUp(k) }))] }, // prettier-ignore
      !AWAY.on && !(HEADSET.on && !LOCO.on) && { name: "More", sign: "M5.500 12h.01M12 12h.01M18.500 12h.01", more: () => [!HEADSET.on && !$("call").hidden && { name: "Dragon", sign: "M3.500 13c3.500-6 6-7.500 8.500-7.500S17 7 20.500 13c-2-1-3.500-1-5 .5-1-1-2.300-1.500-3.500-1.500s-2.500.5-3.500 1.500C7 12 5.500 12 3.500 13zM12 12v6.500", run: () => $("call").click() }, !HEADSET.on && { name: "My view", sign: "M12 4a5 5 0 1 0 .01 0M4 21c1-4.500 4-6 8-6s7 1.500 8 6", run: () => VIEW.next() }, GLASS.may && { name: "Spyglass", sign: "M4 14.500l11-6 3 5.500-11 6zM15 8.500l3-1.500 3 5.500-3 1.500", run: () => GLASS.open() }, { name: "Go home", sign: "M4 11.500L12 5l8 6.500M6.500 10v9h11v-9M10.500 19v-5h3v5", run: () => HOMEWARD.go() }] }, // prettier-ignore
      { name: "Book", sign: "M12 6.500C10 5 7 4.500 3.500 4.500v13.500c3.500 0 6.500.5 8.500 2 2-1.500 5-2 8.500-2V4.500C17 4.500 14 5 12 6.500zM12 6.500V20", more: () => [page("Map", "map", "M3.500 6.500l5.500-2 6 2 5.500-2v13l-5.500 2-6-2-5.500 2zM9 4.500v13M15 6.500v13"), page("Bag", "team", "M5.500 8.500h13l1 12h-15zM9 11V7a3 3 0 0 1 6 0v4"), page("Create", "things"), page("Journal", "fish", "=[data-tab=journal]"), page("Settings", "set")] }, // prettier-ignore
      HEADSET.on && !LOCO.on && { name: "Measure me", sign: "M3.500 8.500h17v7h-17zM7.500 8.500V12M12 8.500v4.500M16.500 8.500V12", run: () => HEADSET.measure() }, // prettier-ignore
    ];
  };
  // (an Xbox's by its name is often a Nintendo one that only says so, to get on with a PC: those are told in Settings. A PlayStation's never is)
  const padKind = () => H.S.pad || (/28de|valve/i.test(padId) ? "xbox" : /054c|dualsense|dualshock|playstation/i.test(padId) ? "ps" : "nintendo"); // prettier-ignore
  const choosing = () => DOING.is("table boats", "jam race");
  const pad = k => {
    QUIET.stir();
    if (!$("lost").hidden) return ["KeyE"];
    if (UI.titled) return ["Enter"];
    if (PANEL.on && k === "b") return (PANEL.shut(), ["None"]);
    if (RADIAL.pad(k)) return ["None"];
    if (ARRIVAL.on) return /^(b|plus)$/.test(k) ? ["Escape"] : ["KeyE"];
    if (SCENES.on) return { b: ["Escape"], plus: ["Escape"], up: ["ArrowUp"], down: ["ArrowDown"], left: ["ArrowUp"], right: ["ArrowDown"], a: ["KeyE"], x: ["KeyE"] }[k] || ["None"]; // prettier-ignore
    if (CARDTABLE.on) return (padCards(k), ["None"]);
    const way = { up: ["ArrowUp"], down: ["ArrowDown"], left: ["ArrowLeft"], right: ["ArrowRight"] }[k];
    // (eight notes under two thumbs: the cross, and the four buttons, each from the left one round)
    if (JAM.on && JAM.pad(k)) return ["Digit" + JAM.pad(k)];
    if (GLASS.on) return { a: ["KeyE"], up: ["KeyE"], y: ["KeyF"], w: ["KeyF"], down: ["KeyF"], b: ["Escape"], n: ["Escape"] }[k] || ["None"]; // prettier-ignore
    if ((COUNTER.on && COUNTER.pad(k)) || (BOATS.on && BOATS.pad(k))) return ["None"];
    if (choosing() || PHOTO.on || COUNTER.on) {
      if (k === "a") return ["KeyE"];
      if (k === "b") return ["Escape"];
      if (PHOTO.on && PHOTO.pad(k)) return ["None"];
      if (way && !PHOTO.on) return way;
      return ["None"];
    }
    if (REGATTA.on) return k === "plus" ? ["Escape"] : null;
    if (!$("gh").hidden) return k === "n" ? ["KeyR"] : null;
    // (with an eye to a telescope there is nothing else to go back from)
    if (k === "b" && USES.on && USES.state.how === "scope") return (USES.up(), ["None"]);
    if (FOLDS.pad(k)) return ["None"];
    const there = id => !$(id).hidden && !!$(id).offsetParent;
    if (k === "r3" || k === "l3") return (RADIAL.open(wheel), ["None"]);
    // (a short press: the next thing A can do; held, the camera nearer or further off, area.js)
    if (k === "l" || k === "r") return (FOLDS.turn(k === "r" ? 1 : -1), ["None"]);
    // on foot it is as on Nintendo's own: A does, X jumps, B puts away and gets up, Y is the second thing or the bag, ZL looks where one looks
    if (footed()) {
      const jump = H.S.padJump === "b" ? "b" : "n";
      if (k === jump) return ["Space"];
      if (k === "b" || k === "n") {
        if (LOCO.on && !LOCO.up) LOCO.take("");
        // (a hammock, a swing: whoever has jumped off one comes down first)
        else if (USES.on) USES.state.how !== "air" && USES.up();
        else if (seated()) $("getup").click();
        else if (/^(sit|sleep|dance|flex|think)/.test(A.st.me.act || "")) A.strike(A.st.me, "");
        return ["None"];
      }
      if (k === "zl") return ((swung = 1), ["None"]);
      if (k === "zr") return there("fish") ? ["KeyF"] : ["None"];
      if (k === "w") return there("fish") ? ["KeyF"] : there("call") ? ["KeyG"] : ["KeyI"];
    }
    if (k === "n") return there("deck") ? ["KeyR"] : ["Space"];
    // (in the water the second button takes one down, as the trigger does: there is no bag to look into there)
    if (k === "w") return there("fish") ? ["KeyF"] : SWIM.on ? ["KeyC"] : there("call") ? ["KeyG"] : ["KeyI"];
    return null;
  };
  // on one's own feet, and nothing going on that has buttons of its own
  const footed = () => document.body.classList.contains("one") && !SWIM.on && !WYRM.up && !SURF.on && !SLED.on && !STONES.on && !ARCHERY.on; // prettier-ignore
  const seated = () => ["attable", "atfire", "shooting"].some(k => document.body.classList.contains(k));
  let swung = 0,
    rested = 0;
  // the camera swings round behind one, for as long as that takes or till the stick has it again
  const swing = dt => {
    if (!swung) return;
    const st = A.st,
      d = A.turn(st.me.yaw + Math.PI - st.yaw);
    st.yaw += d * (1 - Math.exp(-dt * 11));
    swung -= dt;
    if (Math.abs(d) < 0.02 || swung < 0.3) swung = 0;
  };
  // what the other buttons do, in small, over A: for a moment after one has stopped, and never while one is on the way
  const hints = dt => {
    const e = $("hints"),
      on = document.body.classList.contains("padded") && footed() && !RADIAL.on && !$("book").open;
    rested = A.stick.x || A.stick.y ? 0 : rested + dt;
    const up = (LOCO.on && !LOCO.up) || seated() || /^(sit|sleep)$/.test(A.st.me.act || ""),
      L = !on ? [] : up ? [[H.S.padJump === "b" ? "n" : "b", "Get up"]] : rested > 1.2 && rested < 9 ? [[H.S.padJump === "b" ? "b" : "n", "Jump"], ["w", "Bag"], ["stick", "Menu"]] : [], // prettier-ignore
      t = L.join();
    if (e.dataset.t === t) return;
    e.dataset.t = t;
    if (!L.length) return void e.classList.remove("on");
    e.classList.add("on");
    e.replaceChildren(
      ...L.map(([k, w]) => {
        const q = document.createElement("span"),
          b = document.createElement("b");
        b.dataset.k = k;
        if (k === "stick") b.innerHTML = STICK;
        else b.textContent = A.padName(k);
        q.append(b, w);
        return q;
      }),
    );
  };
  // (a stick from the side, and the thumb that comes down on it)
  const STICK = '<svg class="line" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 20h14M12 20v-6M6.500 14h11M12 3v6M9 6.500l3 3 3-3"/></svg>'; // prettier-ignore

  // the same table with a controller. While one plays each thing to be done has a button of its own (page.html shows them); while one stakes, the cross goes from stake to stake. + gets up at any time, b only when nothing is at stake
  const padCards = k => {
    const L = [...document.querySelectorAll("#cardtags button.ct:not(:disabled)")],
      by = n => L.find(b => b.dataset.t === n),
      row = L.slice().sort((p, q) => p.getBoundingClientRect().x - q.getBoundingClientRect().x),
      i = row.indexOf(document.activeElement);
    if (k === "plus") return CARDS.up();
    if (by("Hit") || by("Stand")) {
      const b = by({ a: "Hit", b: "Stand", w: "Double", n: "Split" }[k]);
      if (b) b.click();
    } else if (!L.length) {
      if (k === "a") CARDTABLE.hurry();
    } else if (k === "b") CARDS.up();
    else if (k === "a") (row[i] || row.findLast(b => b.classList.contains("on")) || row[0]).click();
    else if (/^(up|down|left|right)$/.test(k)) {
      const way = /left|up/.test(k) ? -1 : 1;
      row[i < 0 ? (way > 0 ? 0 : row.length - 1) : (i + way + row.length) % row.length].focus();
    }
  };
  const key = e => {
    const k = e.code;
    if (!$("lost").hidden) {
      // (a controller has no Enter: its A is E here)
      if (k === "KeyE" && !e.repeat) $("again").click();
      return true;
    }
    if ($("book").open) {
      return true;
    }
    QUIET.stir();
    if (RADIAL.on && !e.repeat && RADIAL.key(e)) return (e.preventDefault(), true);
    // R is for the radial menu. Where R does something already a short press does that, and it comes up if R is held
    if (
      k === "KeyR" &&
      !e.ctrlKey &&
      !e.metaKey &&
      !UI.titled &&
      !ARRIVAL.on &&
      !$("book").open &&
      !choosing() &&
      !CARDTABLE.on &&
      !BUGS.on &&
      !CHESS.on &&
      !PHOTO.on &&
      !REGATTA.on
    ) {
      e.preventDefault();
      if (e.repeat) return true;
      if (!OFFERS.now.deck || g.line) return (RADIAL.open(wheel), true);
      if (!e.isTrusted) return (OFFERS.press("deck"), true);
      const up = u => {
          if (u.code !== "KeyR") return;
          clearTimeout(late);
          removeEventListener("keyup", up);
          if (OFFERS.now.deck) OFFERS.press("deck");
        },
        late = setTimeout(() => (removeEventListener("keyup", up), RADIAL.open(wheel)), 330);
      addEventListener("keyup", up);
      return true;
    }
    if (ARRIVAL.key(e)) return true;
    if (SCENES.key(e)) return true;
    if (PANEL.key(e)) return true;
    // (whatever is going on: at a table too)
    if (k === "KeyH" && !e.repeat && !UI.titled) {
      show("help");
      e.preventDefault();
      return true;
    }
    if (BUGS.key(e) || CHESS.key(e) || REGATTA.key(e) || BOARD.key(e)) return true;
    if (PHOTO.on && PHOTO.key(e)) return true;
    if (JAM.on && JAM.key(e)) return true;
    if (GLASS.key(e)) return true;
    if (PHOTO.on && k === "Escape") {
      PHOTO.shut();
      return true;
    }

    if (CARDTABLE.on) {
      atCards(e);
      return true;
    }
    if (FOLDS.press(k, e.repeat)) {
    } else if (k === "KeyE" && !e.repeat) OFFERS.press("act");
    else if (k === "KeyF" && !e.repeat) OFFERS.press("fish");
    else if (k === "Space" && g.line) {
      if (!e.repeat && /^(bite|tussle)$/.test(g.line.phase)) OFFERS.press("fish");
    } else if (k === "Space" && g.aboard) {
    } else if (k === "KeyR" && OFFERS.now.deck) {
      if (!e.repeat) OFFERS.press("deck");
    } else if (k === "KeyG" && !$("call").hidden) {
      if (!e.repeat) $("call").click();
    } else if (VOICE.key(e)) {
    } else if (k === "KeyT" && (N.on() || ROOMS.line || SEAT.any())) {
      N.talk();
    } else if (k === "KeyJ") show("journal");
    else if (k === "KeyI") show("team");
    else if (k === "KeyM") show("map");
    else if (MINIMAP.key(e)) {
    } else if (k === "KeyB") show("things");
    else if (k === "KeyP" && !e.repeat) $("photo").click();
    else if (k === "KeyV" && !e.repeat && GLASS.may) GLASS.open();
    else if (k === "KeyQ" && VIEW.key(e)) {
    } else if (k === "Digit9" && !JAM.on && !g.line && !adrift()) show("music");
    else if (k === "KeyR" || (/^Digit/.test(k) && (g.line || adrift()))) {
    } else return false;
    e.preventDefault();
    return true;
  };
  // (there the stick goes from one thing to the next as well)
  const padSteps = () => !UI.titled && (choosing() || COUNTER.on || !!FOLDS.unfolded());
  // the first button of a controller that is new here
  const padMet = id => {
    padId = id;
    A.pads(padKind(), H.S.padSwap);
    if (H.S.pad || !SAVE.first("pad")) return;
    keep();
    toast(
      (padKind() === "nintendo" ? "With Nintendo's buttons: " : "With its own buttons: ") +
        A.padName("a") +
        (padKind() === "nintendo" ? " is on the right, and says yes, " : " says yes, ") +
        A.padName("b") +
        " goes back. For another kind, look under Controls in Settings.",
      "A controller",
    );
  };
  return {
    start: h => {
      H = h;
      ({ A, g, adrift, keep, show, toast } = h);
    },
    key,
    pad,
    padSteps,
    padMet,
    padKind,
    choosing,
    wheel,
    // the camera on its way round, and what the buttons do in the corner
    tick: dt => (swing(dt), hints(dt)),
  };
})();
