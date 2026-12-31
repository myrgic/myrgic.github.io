// The games one plays out there on one's own feet: archery, surfing, stacking stones, the sled. Each signs in at the end of its own script, once, and is then started, moved on, drawn, steered, looked at and offered with the rest; and DOING knows it is a game.
//   PLAYS.add("bowls", BOWLS)              what a game has to have is on the next lines
//   PLAYS.add("bowls", BOWLS, {far: 600})  it has things standing about: they are gone from the picture, dot by dot, before they are that far off
//     on                 is it being played?
//     start(h)           once, with what isles.js hands to everything on the islands
//     tick(dt), scene(s, out)   in every picture, also while nobody plays: ask AWAY.on and SWIM.under before drawing what stands on the islands
//     drive(dx, dz, dt)  what the stick does. True while it is played, and then nobody walks: whoever plays has to be stood still here, A.go(A.st.me, 0, 0, false, dt), or they run on the spot
//     eye()              its camera, {eye, to, fov, focus}, or nothing
//     offer(o)           what the buttons say while it is played: o.act and o.fish, each [words, what it does] or null
//     stop(gone)         it is over. gone: whoever played is somewhere else already
//   PLAYS.on           the one that is being played, or null
// Its script goes in pack.json after this one and before isles.js, and in systems/structure.json. The name has to be one that DOING doesn't know yet: another of that name would be taken over without a word. games/stones.js is an example.
// In the order in which they signed in, which is that of pack.json. A line in games.js puts a game in the Journal; where it begins is said by whoever offers it (locals.js, uses.js). isles.js calls all of this.
"use strict";
const PLAYS = (() => {
  const all = [];
  return {
    all,
    add(name, game, { far = 0 } = {}) {
      all.push({ name, game, far });
      DOING.add({ game: { [name]: () => game.on } });
    },
    get on() {
      const q = all.find(q => q.game.on);
      return q ? q.game : null;
    },
    start: h => all.forEach(q => q.game.start(h)),
    tick: dt => all.forEach(q => q.game.tick(dt)),
    // (dusk(far, f): draws f so that it is gone by then)
    scene: (s, out, dusk) => all.forEach(q => (q.far ? dusk(q.far, () => q.game.scene(s, out)) : q.game.scene(s, out))),
    drive: (dx, dz, dt) => all.some(q => q.game.drive(dx, dz, dt)),
    eyes: () => all.map(q => [q.name, () => q.game.eye()]),
    leave: () => all.forEach(q => q.game.on && q.game.stop(true)),
  };
})();
