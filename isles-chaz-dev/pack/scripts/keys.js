// The keyboard and the controller: what each key does where one is just now, and which keys the buttons of a controller stand for there.
// For isles.js: KEYS.start({press, stir}). key(e) -> true if that key was for something here; pad(k) -> the keys that button presses, ["None"] for nothing at all, null for what area.js would do with it; padSteps() -> whether the stick goes from one thing to the next; padMet(id) -> a controller has come; padKind() -> whose buttons it has; choosing() -> whether something is being chosen
// What a system wants with a key while it has the picture is its own: X.key(e) is asked first, in the order below.
"use strict";
const KEYS = (() => {
  const $ = id => document.getElementById(id),
    N = TOGETHER;
  let H, A, g, adrift, keep, press, show, toast;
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
  const padKind = () => H.S.pad || (/28de|valve/i.test(padId) ? "xbox" : "nintendo");
  const choosing = () => DOING.is("table boats", "jam race");
  const pad = k => {
    H.stir();
    if (!$("lost").hidden) return ["KeyE"];
    if (UI.titled) return ["Enter"];
    if (PANEL.on && k === "b") return (PANEL.shut(), ["None"]);
    if (ARRIVAL.on) return /^(b|plus)$/.test(k) ? ["Escape"] : ["KeyE"];
    if (CARDTABLE.on) return (padCards(k), ["None"]);
    const way = { up: ["ArrowUp"], down: ["ArrowDown"], left: ["ArrowLeft"], right: ["ArrowRight"] }[k];
    if (GLASS.on) return { a: ["KeyE"], up: ["KeyE"], y: ["KeyF"], w: ["KeyF"], down: ["KeyF"], b: ["Escape"], n: ["Escape"] }[k] || ["None"]; // prettier-ignore
    if (choosing() || PHOTO.on || COUNTER.on) {
      if (k === "a") return ["KeyE"];
      if (k === "b") return ["Escape"];
      if (PHOTO.on && PHOTO.pad(k)) return ["None"];
      // (the two others: the next pose, the next colour)
      if (PHOTO.on && (k === "y" || k === "x" || k === "n")) return [k === "y" ? "KeyF" : "KeyR"];
      if (way && !PHOTO.on) return way;
      return ["None"];
    }
    if (REGATTA.on) return k === "plus" ? ["Escape"] : null;
    if (!$("gh").hidden) return k === "n" ? ["KeyR"] : null;
    if (FOLDS.pad(k)) return ["None"];
    const there = id => !$(id).hidden && !!$(id).offsetParent;
    if (k === "n") return there("deck") ? ["KeyR"] : ["KeyX"];
    // (in the water the second button takes one down, as the trigger does: there is no bag to look into there)
    if (k === "w") return there("fish") ? ["KeyF"] : SWIM.on ? ["KeyC"] : there("call") ? ["KeyG"] : ["KeyI"];
    if (k === "r3") return ["KeyP"];
    return null;
  };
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
    H.stir();
    if (ARRIVAL.key(e)) return true;
    if (PANEL.key(e)) return true;
    // (whatever is going on: at a table too)
    if (k === "KeyH" && !e.repeat && !UI.titled) {
      show("help");
      e.preventDefault();
      return true;
    }
    if (BUGS.key(e) || CHESS.key(e) || REGATTA.key(e) || BOARD.key(e)) return true;
    if (PHOTO.on && PHOTO.key(e)) return true;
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
    } else if (k === "KeyE" && !e.repeat) press("act");
    else if (k === "KeyF" && !e.repeat) press("fish");
    else if (k === "Space" && g.line) {
      if (!e.repeat && /^(bite|tussle)$/.test(g.line.phase)) press("fish");
    } else if (k === "Space" && g.aboard) {
    } else if (k === "KeyR" && OFFERS.now.deck) {
      if (!e.repeat) press("deck");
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
  const padSteps = () => !UI.titled && (choosing() || !!FOLDS.unfolded());
  // the first button of a controller that is new here
  const padMet = id => {
    padId = id;
    A.pads(padKind(), H.S.padSwap);
    if (H.S.pad || !SAVE.first("pad")) return;
    keep();
    toast(
      (padKind() === "xbox" ? "With its own buttons: " : "With Nintendo's buttons: ") +
        A.padName("a") +
        (padKind() === "xbox" ? " says yes, " : " is on the right, and says yes, ") +
        A.padName("b") +
        " goes back. For another kind, look under Controls in Settings.",
      "A controller",
    );
  };
  return {
    start: h => {
      H = h;
      ({ A, g, adrift, keep, press, show, toast } = h);
    },
    key,
    pad,
    padSteps,
    padMet,
    padKind,
    choosing,
  };
})();
