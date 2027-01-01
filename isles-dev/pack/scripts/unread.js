// What a save holds that this game doesn't know: it stays, and is written back as it came. A save goes from one device to another, and from a newer game to an older one and back again (a dev build, an app that hasn't loaded its update yet). Whoever looks a part of it through builds it anew out of what they know, and the rest would be gone the first time the game is kept.
//   UNREAD.part(k, was, f, how)   for whoever looks a part of the save through: f(was) is what the game plays with, and what of `was` didn't get into that is remembered here under k. Gives back f(was)
//   UNREAD.whole(S)               the save as it is written down: S, with all of that laid over it. S itself never holds any of it, so that nothing unknown is played with or sent to a friend (but for the further columns of a thing that is put out, which stay with it: p.more in isles.js)
//   UNREAD.swap(was, id)          somebody has another id now
//   UNREAD.things, UNREAD.boats   what stands about and lies in the water and can't be drawn here: rows as S.put and S.fleet have them. They go along with their island (lie in made.js)
// What somebody has changed since counts for more than what came: a word goes back only as long as the game still says what it made of it when it read it, and whatever was taken away stays away. Once it has said something else, the old word is gone for good, also when it says the same again later.
// how says what a part is made of, where that isn't seen from outside:
//   {of: {name: how}}   for what is under a name; each: how, for all the others
//   {skip: [names], but: (name, what) => true}   what was meant to go or to be another: an older form that was brought over. One of a group takes all of it along
//   {atom: true}        goes back whole or not at all
//   {open: true}        may be laid over what is new there by now, name by name
//   {group: [names]}    these belong together, and go back together or not at all
//   {only: it => its id} goes back only on the very same one
//   {id: row => its id, each: how}   a list of things that have ids. One that was refused is put at the end
//   {spots: true, each: how}  a list where what counts is the place in it, such as beds: each goes back to its own place, as long as the same thing lies there
//   {among: [names], ...}  beside of: lists whose things may go from one to the other, with ids. Whatever was refused there is somebody else's to keep
//   {odd: row => true if it isn't known, most: how many fit, still: true if only as long as the rest is as it was}   a list of anything else: those are put at the end
// structure.json says which script writes which part. Used by made.js, fleet.js, boats.js, bugs.js, keepers.js, care.js, evening.js, routine.js, green.js, storm.js and isles.js. Author: Claude, for Chaz.
"use strict";
const UNREAD = (() => {
  const plain = v => !!v && typeof v === "object" && !Array.isArray(v),
    // (JSON may bring one along, and to write to it would change what every object answers to)
    names = o => Object.keys(o).filter(k => k !== "__proto__"),
    copy = v => (v === undefined ? undefined : JSON.parse(JSON.stringify(v))),
    same = (a, b) => JSON.stringify(a) === JSON.stringify(b),
    pick = (o, L) => Object.fromEntries(L.filter(k => Object.hasOwn(o, k)).map(k => [k, o[k]]));

  // what of `was` isn't in `is`, or is something else there: null for nothing
  const miss = (was, is, how = {}) => {
    // (what isn't known may also get in, and be thrown out later on: paid in care.js)
    if (same(was, is) && !(how.odd && Array.isArray(was))) return null;
    if (how.atom) return { was: copy(was), is: copy(is) };
    if (Array.isArray(was) && (Array.isArray(is) || is === undefined)) {
      if (how.id) {
        const by = new Map((is || []).map(q => [how.id(q), q])),
          ids = new Map(),
          gone = [];
        for (const q of was) {
          const id = plain(q) ? how.id(q) : undefined;
          if (typeof id !== "string" || ids.has(id)) continue;
          const d = by.has(id) ? miss(q, by.get(id), how.each) : null;
          ids.set(id, d);
          if (!by.has(id)) gone.push(copy(q));
        }
        return gone.length || [...ids.values()].some(Boolean) ? { id: how.id, ids, gone } : null;
      }
      if (how.spots) {
        const at = new Map();
        was.forEach((q, i) => {
          const it = is && is[i],
            row = Array.isArray(q) && Array.isArray(it),
            // (of a row known here, what stands behind: all before it may change by the minute)
            tail = row && q.length > it.length && { tail: copy(q.slice(it.length)) },
            d = row ? tail || null : q && typeof q === "object" ? miss(q, it, how.each) : null;
          // (it belongs to this very thing, and not to the next one that lies there)
          if (d) at.set(i, [d, is && is[i] && typeof is[i] === "object" ? is[i] : null]);
        });
        return at.size ? { at } : null;
      }
      if (how.odd) {
        const rows = was.filter(how.odd);
        return rows.length ? { rows: copy(rows), most: how.most || Infinity, is: how.still && copy(is) } : null;
      }
    }
    if (plain(was) && (plain(is) || (is === undefined && how.open))) {
      const there = is || {},
        kids = {},
        group = how.group && !how.group.some(k => how.but && how.but(k, was[k])) ? how.group : [];
      for (const k of names(was)) {
        if ((how.skip || []).includes(k) || (how.group || []).includes(k) || (how.but && how.but(k, was[k]))) continue;
        const d = miss(was[k], Object.hasOwn(there, k) ? there[k] : undefined, (how.of && how.of[k]) || how.each);
        if (d) kids[k] = d;
      }
      if (how.among) {
        // (one that is no list at all has nobody in it)
        const L = how.among.map(k => kids[k]).filter(d => d && d.ids),
          ids = new Map(L.flatMap(d => [...d.ids]).filter(q => q[1]));
        for (const k of how.among)
          if (ids.size) kids[k] = { id: how.of[k].id, ids, gone: [] };
          else delete kids[k];
      }
      const [a, b] = [pick(was, group), pick(there, group)],
        all = group.length && !group.every(k => same(a[k], b[k])) ? { was: copy(a), is: copy(b), names: group } : null;
      if (!all && !Object.keys(kids).length) return null;
      return { kids, all, open: is === undefined, only: how.only && (q => how.only(q) === how.only(was)) };
    }
    return { was: copy(was), is: copy(is) };
  };
  // and back over what is there now. What has been changed since is struck out here, too
  const over = (d, now) => {
    if (!d) return now;
    if (d.ids) {
      if (!Array.isArray(now)) return now === undefined ? copy(d.gone) : now;
      const L = now.map(q => over(d.ids.get(d.id(q)), q)),
        have = new Set(now.map(d.id));
      d.gone = d.gone.filter(q => !have.has(d.id(q)));
      return [...L, ...d.gone];
    }
    if (d.tail) return [...now, ...d.tail];
    if (d.at) {
      if (!Array.isArray(now)) return now;
      const L = now.slice();
      for (const [i, [q, it]] of d.at) {
        if (it && L[i] !== it) {
          d.at.delete(i);
          continue;
        }
        const v = over(q, L[i]);
        if (v === undefined) continue;
        while (L.length < i) L.push(null);
        L[i] = v;
      }
      return L;
    }
    if (d.rows) {
      const L = Array.isArray(now) ? now : [];
      if (d.is && !same(now, d.is)) d.rows = [];
      return [...L, ...d.rows.filter(r => !L.some(q => same(q, r)))].slice(0, Math.max(L.length, d.most));
    }
    if (d.kids) {
      if (now === undefined && !d.open) return now;
      if (now !== undefined && (!plain(now) || (d.only && !d.only(now)))) return now;
      const out = { ...now };
      for (const [k, q] of Object.entries(d.kids)) {
        const v = over(q, Object.hasOwn(out, k) ? out[k] : undefined);
        if (v !== undefined) out[k] = v;
      }
      if (d.all && !same(pick(now || {}, d.all.names), pick(d.all.is, d.all.names))) d.all = null;
      if (d.all) {
        for (const k of d.all.names) delete out[k];
        Object.assign(out, d.all.was);
      }
      return out;
    }
    if (!same(now, d.is)) d.done = true;
    return d.done ? now : d.was;
  };
  const renamed = (d, was, id) => {
    if (d && d.ids) {
      if (d.ids.get(was)) d.ids.set(id, d.ids.get(was));
      for (const q of d.ids.values()) renamed(q, was, id);
    }
    if (d && d.at) d.at.forEach(([q]) => renamed(q, was, id));
    if (d && d.kids) {
      Object.values(d.kids).forEach(q => renamed(q, was, id));
      // (what lies by who it is)
      if (!Object.hasOwn(d.kids, was)) return;
      d.kids[id] = d.kids[was];
      delete d.kids[was];
    }
  };

  const parts = new Map();
  let things = [],
    boats = [];
  const part = (k, was, f, how) => {
    // (f may put right what it is given, there and then)
    const raw = copy(was),
      is = f(was),
      d = raw === undefined || is === undefined ? null : miss(raw, is, how);
    if (d) parts.set(k, d);
    else parts.delete(k);
    return is;
  };
  const whole = S => {
    const out = { ...S };
    for (const [k, d] of parts) {
      const v = over(d, S[k]);
      if (v !== undefined) out[k] = v;
    }
    if (things.length) out.put = [...(S.put || []), ...things];
    if (boats.length) out.fleet = [...(S.fleet || []), ...boats];
    return out;
  };
  // (whatever stands or lies somewhere: its name and where, and what else there may be)
  const lies = (q, k, x) => Array.isArray(q) && typeof q[k] === "string" && [q[x], q[x + 1]].every(Number.isFinite);
  return {
    part,
    whole,
    swap: (was, id) => parts.forEach(d => renamed(d, was, id)),
    miss,
    over,
    // how many in a list nobody here sees, as in rows("green", "hung"): they take up room there all the same
    rows: (k, ...way) => {
      const d = way.reduce((d, n) => d && d.kids && d.kids[n], parts.get(k));
      return d && d.rows ? d.rows.length : 0;
    },
    get things() {
      return things;
    },
    set things(L) {
      things = L.filter(q => lies(q, 0, 1));
    },
    get boats() {
      return boats;
    },
    set boats(L) {
      boats = L.filter(q => lies(q, 3, 0));
    },
  };
})();
