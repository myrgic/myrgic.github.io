// What a body shows with its whole self (a wave, a cheer, sitting down), the same for whoever has it: a player by hand, an agent who plays, somebody who lives here, a friend who is over. And whom a wave is for: whoever is waved at and reads instead of seeing is told of it (feet.js, seat.js), whoever it was that waved.
//   MOOD.ALL               what there is
//   MOOD.doing(b)          what b is seen to do, in a word
//   MOOD.seen(b)           the same, and what b has in a hand
//   MOOD.wave(b)           b, moved by words, turns to whoever is nearest, players first, for a wave. -> that body, or null
//   MOOD.ear(who, f)       f(b, again) is told when b waves at the body who() gives. again: that is an answer to a wave of its own, and nothing to wake anybody for, or two agents would wave at each other for ever. -> what ends it
//   MOOD.tick(dt)          every moment
// Author: Chaz's side.
"use strict";
const MOOD = (() => {
  const ALL = ["wave", "cheer", "dance", "laugh", "flex", "sit", "think", "sleep"],
    SOON = ["wave", "cheer", "laugh", "flex"], // (over by themselves after a moment; the others last till one does something else)
    SEEN = {
      sleep: "asleep",
      sit: "sitting",
      bench: "sitting",
      swing: "on a swing",
      wave: "waving",
      cheer: "cheering",
      think: "thinking",
      dance: "dancing",
      laugh: "laughing",
      flex: "flexing",
      fish: "fishing",
      cast: "fishing",
      reel: "fishing",
      swim: "swimming",
      surf: "surfing",
      sled: "on a sledge",
    },
    FAR = 45,
    ASIDE = 0.6, // (as far off to the side as one still means somebody)
    REPLY = 120, // (seconds: as long as that a wave back counts as an answer)
    ears = new Map(), // a number: {who, f}
    waves = new Map(), // who is waving just now: whom at, and how long (in tenths of a second)
    last = new WeakMap(); // who waved: at whom, and when that was last seen
  let clock = 0,
    ear = 0,
    n = 0;
  const me = () => ISLES.api.st.me,
    players = () => [me(), ...[...TOGETHER.people.values()].filter(p => p.b && TOGETHER.here(p)).map(p => p.b)],
    bodies = () => [...players(), ...ISLES.api.st.herd, ...ISLES.g.crew],
    far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z),
    nearest = (b, L) =>
      L.filter(o => o !== b && o.act !== "sleep" && far(o, b) < FAR).sort((p, q) => far(p, b) - far(q, b))[0] || null;
  // whoever sits or lies in a way of their own (loco.js), or has bent down in a headset: by how high their eyes are, beside how high they are when they stand
  const low = b => {
    const v = b.vrAt,
      e = v && v[8] && WEAR.eye(b.name),
      h = e ? (v[8][1] * (b.size || 16)) / (e[1] * b.k) : 1;
    return h < 0.46 ? "lying down" : h < (v && v.feet ? 0.91 : 0.72) ? "sitting" : "";
  };
  // (a friend's dragon is hers and not theirs: dragon.js, `follow`)
  const flies = b =>
    !!b.astride ||
    [...TOGETHER.people.values()].some(p => p.b === b && ((p.wyrm && p.wyrm.rider) || (p.steed && p.steed.rider)));
  const when = (b, o) => (last.has(b) && last.get(b).get(o)) || -REPLY;
  return {
    ALL,
    SOON,
    doing: b =>
      b.fishing
        ? "fishing"
        : USES.what(b)
          ? USES.what(b)
          : flies(b)
            ? "on the dragon"
            : b.deck && b.act !== "swing"
              ? // (what carries somebody isn't always a boat)
                /^(swim|surf|sled)$/.test(b.act)
                ? SEEN[b.act]
                : "in a boat"
              : b.act && !b.stop
                ? SEEN[b.act] || b.act
                : low(b)
                  ? low(b)
                  : b.amp > 0.4
                    ? "walking"
                    : "standing",
    // the same, and what they have in a hand
    seen: b => MOOD.doing(b) + (HELD.by(b) ? ", with a " + HELD.by(b) + " in one hand" : ""),
    wave: b => {
      const o = nearest(b, players()) || nearest(b, bodies());
      if (o) b.look = Math.atan2(o.x - b.x, o.z - b.z);
      return o;
    },
    ear: (who, f) => {
      const k = ++n;
      ears.set(k, { who, f });
      return () => ears.delete(k);
    },
    tick: dt => {
      clock += dt;
      if (!ears.size || (ear -= dt) > 0) return;
      ear = 0.1;
      const L = new Set(bodies());
      for (const b of waves.keys()) if (!L.has(b) || b.act !== "wave" || b.stop) waves.delete(b);
      for (const b of L) {
        if (b.act !== "wave" || b.stop) continue;
        if (!waves.has(b)) waves.set(b, new Map());
        const at = waves.get(b);
        for (const o of L) {
          if (o === b || far(o, b) > FAR) continue;
          const yaw = b.look === undefined ? b.yaw : b.look;
          if (Math.abs(ISLES.api.turn(Math.atan2(o.x - b.x, o.z - b.z) - yaw)) > ASIDE) continue;
          // (not whoever it only sweeps past as it turns)
          const n = (at.get(o) || 0) + 1;
          at.set(o, n);
          if (n < 8) continue;
          if (n === 8) for (const { who, f } of ears.values()) if (who() === o) f(b, clock - when(o, b) < REPLY);
          if (!last.has(b)) last.set(b, new WeakMap());
          last.get(b).set(o, clock);
        }
      }
    },
  };
})();
