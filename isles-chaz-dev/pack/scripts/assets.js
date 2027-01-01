// What looks there are, who brought them and what they are made of: the command `assets` of Developer mode. It is worked out anew each time from the packs that are on, and it changes nothing and keeps nothing.
//   ASSETS.list()          the registry: [{kind, pack, word, from, id, name, uses, own}]. from: a layer of stack.js, "yours" or "lent"; id: as saves and friends have it; name: what it is drawn by (packs.js); uses: the models of ours it is made of; own: it has a shape of its own
//   ASSETS.left(L)         names that are drawn by nothing any more: what a visit has left behind
//   ASSETS.content(name)   what tells its shape from every other, or null. The same for two that are one shape in other colours
//   ASSETS.alike()         an index, by content: [[names with one shape]], where there is more than one
//   ASSETS.users(L)        an index, by what is used: {model: [entries]}
//   ASSETS.opened(name)    from a cache: how many bytes its opened model takes, or 0
// The registry says what there is, an index finds something in it, and a cache has what was costly to make. Only the first may be asked whether something exists, and only the last may be emptied at any time. Author: Cog.
"use strict";
const ASSETS = (() => {
  const LISTS = /** @type {[string, string, () => any[]][]} */ ([
      ["fish", "fish", () => WORDS.fish],
      ["visitors", "visitor", () => WORDS.guests],
      ["critters", "critter", () => Object.entries(BUGDATA.bugs).map(([id, q]) => ({ id, as: q.as }))],
    ]),
    LAYERS = ["stock", "resident", "island", "trial"],
    MB = n => (n / 1e6).toFixed(n < 1e6 ? 2 : 1) + " MB",
    some = (n, t) => n + " " + t + (n === 1 || t === "fish" ? "" : "s"),
    has = (o, k) => Object.hasOwn(o, k);
  // the packs that are on: [[where from, pack]]. A player's own takes the place of one of ours with its id
  const packs = () => {
    const mine = PACKS.on().map(q => q.pack);
    return [
      ...LAYERS.flatMap(l =>
        STACK.packs(l)
          .filter(p => l === "stock" || !mine.some(q => RESIDENTS.instead(q, p)))
          .map(p => [l, p]),
      ),
      ...mine.map(p => ["yours", p]),
      ...PACKS.lent.filter(p => !mine.some(q => q.id === p.id)).map(p => ["lent", p]),
    ];
  };
  const list = () => {
    const L = [];
    for (const [from, p] of packs()) {
      const entry = (kind, word, more) => L.push({ kind, pack: p.id, word, from, uses: [], own: false, ...more });
      for (const [k, kind, all] of LISTS) {
        const there = new Map(all().map(q => [q.id, q]));
        for (const q of p[k] || []) {
          const id = from === "stock" ? q.id : p.id + ":" + q.id,
            now = there.get(id),
            own = !!(q.model || q.shape),
            like = from === "stock" || own ? "" : q.like || q.id;
          // (one that was refused isn't there, and has no look)
          entry(kind, q.id, { id, name: now ? now.as || id : "", uses: like ? [like] : [], own });
        }
      }
      for (const c of p.characters || []) {
        const id = PACKS.whoIs(p, c),
          b = c.body,
          // (as a file has it, or as the game has read it)
          [body, head, own] =
            b && typeof b === "object" ? [b.body, b.head, b.by !== "ours"] : [b, c.head, !!(c.model || c.mesh)];
        entry("character", c.id, { id, name: has(HD_MONS, id) ? id : "", uses: own ? [] : [...new Set([body, head])].filter(Boolean), own }); // prettier-ignore
      }
      for (const q of p.parts || []) entry("part", q.id, { id: p.id + ":" + q.id, name: "" });
      for (const i of p.islands || []) entry("island", i.id, { id: p.id + ":" + i.id, name: "" });
    }
    return L;
  };
  const plain = n => n.replace(/_shiny$/, "");
  const left = L => {
    const now = new Set(L.map(q => q.name));
    return Object.keys(HD_MONS).filter(n => /^[a-z][a-z0-9-]*:[^:]+$/.test(n) && !now.has(plain(n)));
  };
  // (one that was put together in the game has nothing packed: it is known by what it was opened to)
  const content = n => {
    const D = has(HD_MONS, n) && HD_MONS[n],
      M = has(MON_M, n) && MON_M[n];
    return (M && M.parts && M.parts[0] && M.parts[0].p) || (D && D.z) || null;
  };
  const alike = () => {
    const by = new Map(),
      packed = new Map();
    for (const n of Object.keys(HD_MONS)) {
      const z = HD_MONS[n].z,
        k = content(n);
      if (!k || plain(n) !== n || n.startsWith("draft_")) continue;
      // (a model that is open and another that is still packed may be the same)
      const key = packed.get(z) || k;
      if (z && !packed.has(z)) packed.set(z, key);
      by.set(key, [...(by.get(key) || []), n]);
    }
    return [...by.values()].filter(q => q.length > 1);
  };
  const users = L => {
    const U = {};
    for (const q of L) for (const n of q.uses) (U[n] = U[n] || []).push(q);
    return U;
  };
  // seen: the arrays counted already, for two names may have the same
  const opened = (n, seen = new Set()) => {
    let sum = 0;
    for (const q of (has(MON_M, n) && MON_M[n] && MON_M[n].parts) || [])
      for (const a of Object.values(q))
        if (ArrayBuffer.isView(a) && !seen.has(a.buffer)) {
          seen.add(a.buffer);
          sum += a.buffer.byteLength;
        }
    return sum;
  };

  // ---- in words
  const count = L => {
      const n = {};
      for (const q of L) n[q.kind] = (n[q.kind] || 0) + 1;
      return Object.entries(n).map(([k, v]) => some(v, k)).join(", "); // prettier-ignore
    },
    state = n => (opened(n) ? "opened, " + MB(opened(n)) : "not opened"),
    line = q =>
      q.kind +
      " " +
      q.word +
      (q.own ? ", a shape of its own" : q.uses.length ? ", made of " + q.uses.join(" and ") : "") +
      (q.name ? ", drawn as " + q.name + ", " + state(q.name) : q.kind === "island" || q.kind === "part" ? "" : ", not in the game") +
      (q.kind === "character" && MADE.behind(q.id) ? ", still as they looked before the pack changed, until the page is loaded again" : ""); // prettier-ignore
  const all = () => {
    const L = list(),
      names = Object.keys(HD_MONS),
      seen = new Set(),
      open = names.filter(n => opened(n)),
      bytes = open.reduce((s, n) => s + opened(n, seen), 0),
      card = ISLES.api.R.profileCounts ? ISLES.api.R.profileCounts() : null,
      old = left(L);
    return [
      "What there is, by pack:",
      ...packs().map(([from, p]) => {
        const own = L.filter(q => q.pack === p.id && q.from === from);
        return "  " + p.id + " (" + from + ", version " + p.version + "): " + (count(own) || "nothing that is seen");
      }),
      "Found in it: " + some(alike().length, "shape") + " that more than one name has (assets twice).",
      "Made so far: " + open.length + " of " + some(names.length, "model") + " opened, " + MB(bytes) + (card ? ". On the graphics card " + some(card.modelCacheEntries, "model") + " and " + some(card.paletteCacheEntries, "palette") : "") + ".", // prettier-ignore
      ...(old.length ? ["Left behind by a visit, until the page is loaded again: " + old.join(", ") + "."] : []),
      "More: assets PACK, or assets MODEL.",
    ];
  };
  DEV.command("assets", {
    use: "[twice | PACK | MODEL]",
    say: "what looks there are, which pack brought them, and what of them is opened",
    run: ([what]) => {
      if (!what) return all();
      if (what === "twice") {
        const T = alike();
        return T.length ? T.map(q => q.join(", ")) : "No shape is there under two names.";
      }
      const L = list(),
        own = L.filter(q => q.pack === what),
        by = L.filter(q => q.name === what || q.id === what),
        U = users(L);
      if (own.length || packs().some(q => q[1].id === what))
        return [
          ...(own.length ? own.map(line) : ["Nothing that is seen."]),
          ...(has(HD_MONS, what) ? ["There is a model of that name too: " + what + ", " + state(what) + "."] : []),
        ];
      if (!by.length && !has(HD_MONS, what)) throw new Error("There is no pack and no model " + what + ".");
      return [
        ...by.map(q => q.pack + ": " + line(q)),
        ...(by.some(q => q.name === what) || !has(HD_MONS, what) ? [] : [what + ", " + state(what)]),
        ...(has(U, what) ? ["Used by " + U[what].map(q => q.pack + " (" + q.kind + " " + q.word + ")").join(", ") + "."] : []), // prettier-ignore
      ];
    },
  });
  return { list, left, content, alike, users, opened };
})();
