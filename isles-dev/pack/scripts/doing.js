// What whoever plays is in the middle of. Many things on the Isles ask whether another one is going on, before they begin or offer themselves, and
// each kept a list of its own of all there is. Those names stand once now, and one asks by them:
//   DOING.is("table game carry")          is anything of that going on? "table" and "game" are kinds and stand for whatever is in them
//   DOING.is("table", "jam")              anything at a table but music
//   DOING.hidden()                        is the open air of the isles out of the picture? Then what stands there needn't be drawn
//   DOING.off()                           is whoever plays not on their own feet on an island, in the open air?
//   DOING.now()                           the names of all that is going on
// Something new signs in with DOING.add({ game: { bowls: () => BOWLS.on } }), and all who ask about games know of it. isles.js signs in what comes with the game.
// The kinds: table (one sits or stands at it, and the picture belongs to it), game (one runs about in it), also (anything else, asked for by its own name).
// What belongs to a body and not to the game, such as a line in the water, stays with whoever asks: g.line.
const DOING = (() => {
  const kinds = {}, // kind: its names
    on = {}, // name: is it going on?
    asked = new Map(); // (some ask in every picture: what a line of names means is worked out once)
  const names = t => t.split(" ").flatMap(n => kinds[n] || (on[n] ? [n] : []));
  const those = (what, but) => {
    const key = what + "|" + but;
    if (!asked.has(key)) {
      const not = names(but);
      asked.set(
        key,
        names(what).filter(n => !not.includes(n)),
      );
    }
    return asked.get(key);
  };
  const is = (what, but = "") => those(what, but).some(n => on[n]());
  return {
    add(more) {
      for (const [kind, all] of Object.entries(more))
        for (const [name, f] of Object.entries(all)) {
          if (!on[name]) (kinds[kind] || (kinds[kind] = [])).push(name);
          on[name] = f;
        }
      asked.clear();
    },
    is,
    hidden: () => is("away under indoors"),
    off: () => is("aboard dragon swim away indoors"),
    now: () => Object.keys(on).filter(n => on[n]()),
    knows: n => !!(kinds[n] || on[n]),
  };
})();
