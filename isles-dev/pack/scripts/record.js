// The record of a critter battle: all it takes to have the very same one again. What happened is in it (who came, which dice, what was chosen) and nothing that follows from that, neither health nor who won: whoever wants to know plays it. It is only ever added to. No page, no clock and no picture; the one bit of chance is the seed, and only if none is given.
//
//   RECORD.begin({team, wild | foes, who, on, seed})   a battle as DUEL.bout gives it, with thrown dice, and record(): how it went so far, a copy; null if somebody in it isn't a sound critter (CRITTERS.sound), or if it went on for too long
//   RECORD.play(record, {anyway})                      {ok, why, over, out: line by line, record}
//
//   a record   {v: 1, kind: "critters", rules, data, seed, on, who, team: [critter], wild: critter | foes: [critter], did: ["move nudge", "swap ID", "jar", "leave"]}
//
// v is how a record is written. A page that doesn't know it says so and doesn't guess; what is added to a record later may be left out of it. rules is RULES below; data is a sum of what the numbers for these critters come from. Where either differs, the battle might go another way today: play says so and stops, unless it is to go on anyway, which is how a change to the rules is held against old battles.
"use strict";
const RECORD = (() => {
  const V = 1,
    // one more whenever duel.js, or how a critter grows (critters.js), gives another result for the same dice
    RULES = 1,
    // the most turns a record has. Two who only ever feel better can go on for longer
    LONG = 2000,
    obj = v => !!v && typeof v === "object" && !Array.isArray(v),
    whole = v => Number.isInteger(v) && v >= 0 && v < 2 ** 32;
  // the dice: whole numbers all the way, so that they fall alike in every browser
  const dice = seed => {
    let s = seed >>> 0;
    return () => {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = Math.imul(s ^ (s >>> 15), s | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  // of a critter, what a battle asks for: where it was caught and by whom is nobody else's business
  const KEPT = ["id", "k", "lv", "xp", "m", "s", "holds", "name"],
    copy = m => {
      const q = Object.fromEntries(KEPT.filter(k => m[k] !== undefined).map(k => [k, m[k]]));
      q.m = m.m.slice();
      // (at the top it goes on learning, and nothing comes of it)
      if (q.lv === CRITTERS.TOP) q.xp = 0;
      return q;
    };
  // whether a critter would be the very same one after it has been read out of a record
  const steady = m => {
    const L = [m, CRITTERS.sound(m)].map(q => q && JSON.stringify([q.lv, q.xp || 0, q.m, q.holds || "", q.name || ""]));
    return !!L[1] && L[0] === L[1];
  };
  // everything their numbers come from, as one number: the kinds they are and may grow into, and the moves, natures and grounds
  const sum = (L, on) => {
    const { bugs, moves, natures, knacks, grounds } = BUGDATA,
      kinds = new Map(),
      known = new Set(),
      eaten = [];
    for (const m of L) {
      m.m.forEach(v => known.add(v));
      for (let k = m.k; Object.hasOwn(bugs, k) && !kinds.has(k); k = bugs[k].grows ? bugs[k].grows[0] : "") {
        const { t, is, often, knack, learns, grows } = bugs[k];
        kinds.set(k, [k, t, is, often, Object.hasOwn(knacks, knack) ? knack : "", learns, grows || 0]);
        learns.forEach(l => known.add(l[1]));
      }
      // (what it holds does it as much good as the kind it is by then likes it)
      if (m.holds)
        for (
          let k = m.k, seen = [];
          Object.hasOwn(bugs, k) && !seen.includes(k);
          k = bugs[k].grows ? bugs[k].grows[0] : ""
        ) {
          seen.push(k);
          eaten.push(SNACKS.effect(k, m.holds));
        }
    }
    const text = JSON.stringify([
      [...kinds.values()].sort((a, b) => (a[0] < b[0] ? -1 : 1)),
      [...known]
        .filter(v => Object.hasOwn(moves, v))
        .sort()
        .map(v => [v, moves[v].t, moves[v].how, moves[v].p, moves[v].a, moves[v].n || 0, moves[v].more || 0]),
      Object.keys(natures).map(t => [t, !!natures[t].loose]),
      Object.hasOwn(grounds, on) ? grounds[on].t : "",
      eaten,
    ]);
    let h = 2166136261;
    for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
    return h >>> 0;
  };
  const begin = ({ team, wild, foes, who = "The other side", on = "", seed }) => {
    const n = whole(seed) ? seed : Math.floor(Math.random() * 2 ** 32),
      // (written down before anybody learns, eats or grows)
      mine = team.slice(0, DUEL.TEAM).map(copy),
      others = (wild ? [wild] : foes.slice(0, DUEL.TEAM)).map(copy),
      fit = [...mine, ...others].every(steady),
      head = {
        v: V,
        kind: "critters",
        rules: RULES,
        data: fit ? sum([...mine, ...others], on) : 0,
        seed: n,
        on,
        who,
        team: mine,
        ...(wild ? { wild: others[0] } : { foes: others }),
      },
      did = [],
      bout = DUEL.bout({ team, wild, foes, who, on, roll: dice(n) });
    return {
      can: bout.can,
      act: todo => {
        const out = bout.act(todo);
        // (what couldn't be done didn't happen)
        if (out) did.push(todo);
        return out;
      },
      sound: bout.sound,
      view: bout.view,
      get over() {
        return bout.over;
      },
      record: () => (fit && did.length <= LONG ? JSON.parse(JSON.stringify({ ...head, did })) : null),
    };
  };
  // (a record may come from anywhere: nothing in it is taken on trust)
  const play = (r, more) => {
    const anyway = !!(more && more.anyway);
    const no = why => ({ ok: false, why, over: "", out: [], record: null });
    if (!obj(r) || r.kind !== "critters") return no("That isn't the record of a critter battle.");
    if (r.v !== V) return no("This record is written in a way this version of the game doesn't know.");
    const side = L => (Array.isArray(L) && L.length && L.length <= DUEL.TEAM ? L.map(CRITTERS.sound) : [null]),
      team = side(r.team),
      others = side(r.wild ? [r.wild] : r.foes);
    if (
      !whole(r.seed) ||
      typeof r.on !== "string" ||
      r.on.length > 60 ||
      typeof r.who !== "string" ||
      r.who.length > 60 ||
      !Array.isArray(r.did) ||
      r.did.length > LONG
    )
      return no("This record is damaged.");
    if ([...team, ...others].some(m => !m))
      return no("Somebody in this battle isn't known here. A pack may be missing.");
    if (new Set(team.map(m => m.id)).size < team.length) return no("This record is damaged.");
    if (!anyway && (r.rules !== RULES || r.data !== sum([...team, ...others], r.on)))
      return no("The rules have changed since this battle.");
    const b = begin({ team, ...(r.wild ? { wild: others[0] } : { foes: others }), who: r.who, on: r.on, seed: r.seed }),
      out = [];
    for (const [i, todo] of r.did.entries()) {
      const L = typeof todo === "string" ? b.act(todo) : null;
      if (!L)
        return {
          ok: false,
          why: "It goes another way from turn " + (i + 1) + " on.",
          over: b.over,
          out,
          record: b.record(),
        };
      out.push(...L);
    }
    return { ok: true, why: "", over: b.over, out, record: b.record() };
  };
  return { V, RULES, dice, begin, play };
})();
