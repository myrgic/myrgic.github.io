// A jam: somebody loads a tune (ABC: abc.js), picks one of its parts and an instrument, and plays; whoever is about takes another part and plays along, friends in other browsers as well as those who live here. Everybody is in the same bar.
// No note is ever sent. One page leads: it says which tune, when it began by its own clock, how fast it goes and who plays what. The others ask that clock what time it has there (ping, and by the quickest answer), get the tune once if they haven't got it, and then every page plays all of it by itself, on time, and moves everybody's hands to the same notes (instruments.js). If whoever leads goes, the next one does.
// JAM.offer: what the buttons say. JAM.tick, JAM.scene: isles.js. JAM.heard(i, m): what the others say (together.js). JAM.page: the page Music. Author: wingnut.
"use strict";
const JAM = (() => {
  const TAU = Math.PI * 2,
    { add, sub, mul, mix, len } = b3,
    clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
    rnd = (a, b) => a + Math.random() * (b - a),
    one = L => L[Math.floor(Math.random() * L.length)],
    AHEAD = 0.32, // (so long before it is heard a note is written down)
    REACH = 62, // how near one has to be to join in
    EAR = 190, // and to hear anything
    BEAT = 2, // seconds between two words from whoever leads
    CREW = 8,
    CHUNK = 16000, // (letters to a message, which holds 64 KB: each may be three bytes)
    SPEEDS = [["Slow", 0.8], ["As written", 1], ["Fast", 1.2]], // prettier-ignore
    MOST = { songs: 30, letters: 600000 };
  let H = null,
    A = null,
    T = 0,
    clock = () => performance.now() / 1000;
  const JAMS = new Map(), // every jam there is, by its own number
    BOOK = new Map(), // tunes that are known, by what is in them: {text, songs}
    DUDS = new Set(), // what came over and is no tune: not asked for again
    CLOCKS = new Map(); // how far the others' clocks are from mine
  const $ = id => document.getElementById(id),
    el = (t, c, ...k) => {
      const e = document.createElement(t);
      if (c) e.className = c;
      e.append(...k.filter(q => q !== null && q !== undefined && q !== false));
      return e;
    },
    num = (v, a, b) => (typeof v === "number" && v >= a && v <= b ? v : null),
    whole = (v, a, b) => (Number.isInteger(v) && v >= a && v <= b ? v : null),
    me = () => TOGETHER.id || 0,
    turn = a => Math.atan2(Math.sin(a), Math.cos(a));
  const sum = t => {
    let a = 0x811c9dc5,
      b = 5381;
    for (let i = 0; i < t.length; i++) {
      const c = t.charCodeAt(i);
      a = Math.imul(a ^ c, 16777619);
      b = (Math.imul(b, 33) + c) | 0;
    }
    return (a >>> 0).toString(36) + (b >>> 0).toString(36) + t.length.toString(36);
  };
  // a tune by its text: read once
  const know = text => {
    const h = sum(text);
    if (!BOOK.has(h)) {
      if (DUDS.has(h)) return null;
      const songs = ABC.read(text);
      if (!songs.length) return (DUDS.add(h), null);
      BOOK.set(h, { h, text, songs });
    }
    return BOOK.get(h);
  };

  // one of the tunes in it, in the style one likes, or as it is
  const tuneOf = (b, w, style) => {
    if (!style || !Object.hasOwn(ABC.STYLES, style)) return b.songs[w] || null;
    const D = b.dressed || (b.dressed = {});
    return (D[style] || (D[style] = ABC.read(b.text, style)))[w] || b.songs[w] || null;
  };

  // ---- the tunes one has brought along oneself
  const KEY = "isles.songs";
  let mine = null;
  const shelf = () => {
    if (mine) return mine;
    mine = [];
    try {
      const L = JSON.parse(localStorage.getItem(SLOTS.at(KEY)) || "[]");
      if (Array.isArray(L)) mine = L.filter(q => q && typeof q.t === "string" && typeof q.n === "string").slice(0, MOST.songs); // prettier-ignore
    } catch (e) {} // (nothing to be read: then there are none)
    return mine;
  };
  const shelve = () => {
    try {
      SLOTS.put(KEY, JSON.stringify(mine));
      return true;
    } catch (e) {
      return false;
    }
  };
  // is that tune really kept? (without room for it, it can be played and is gone when the page loads again)
  const stored = h => {
    if (TUNES.some(t => sum(t) === h)) return true;
    try {
      return JSON.parse(localStorage.getItem(SLOTS.at(KEY)) || "[]").some(q => sum(q.t) === h);
    } catch (e) {
      return false;
    }
  };
  const bring = (text, name) => {
    text = String(text).slice(0, ABC.MOST.letters);
    const b = know(text);
    if (!b) {
      H.toast("I looked for notes in it and found none. It has to be a tune in MIDI or ABC, up to 25 minutes long.", "That isn't a tune I can read"); // prettier-ignore
      return false;
    }
    shelf();
    mine = mine.filter(q => sum(q.t) !== b.h);
    mine.unshift({ n: b.songs.length > 1 ? name || b.songs[0].title : b.songs[0].title, t: text });
    let kept = mine.length <= MOST.songs && mine.reduce((a, q) => a + q.t.length, 0) <= MOST.letters;
    if (kept) kept = shelve();
    if (!kept) H.toast("You can play it now, but there's no room left to keep it. Take another one out of the list first.", "The song book is full"); // prettier-ignore
    if (!kept) took = b.h;
    pick = { h: b.h, w: 0, p: 0 };
    return true;
  };
  // what is chosen on the page before anything is played
  let pick = null,
    took = null; // (the tune with what I last recorded in it, or one there was no room for: `unkept`)
  const first = () => know(TUNES[0]);
  const chosen = () => {
    if (!pick || !BOOK.has(pick.h)) {
      const s = H.S.jam || {},
        all = [...TUNES, ...shelf().map(q => q.t)],
        t = all.find(t => sum(t) === s.h),
        b = (t && know(t)) || first();
      pick = {
        h: b.h,
        w: clamp(s.w | 0, 0, b.songs.length - 1),
        p: 0,
        on: INSTR.has(s.on) ? fits(b.songs[0], s.on) : "",
      };
    }
    const b = BOOK.get(pick.h);
    pick.w = clamp(pick.w, 0, b.songs.length - 1);
    return tuneOf(b, pick.w, pick.style);
  };

  // ---- time
  const lag = i => (i === me() ? 0 : CLOCKS.has(i) ? CLOCKS.get(i).off : null);
  // where in the tune it is, in seconds of it as it is written; less than nothing while it is counted in
  const posAt = (J, t) => (t - J.t0) * J.speed;
  const pos = J => posAt(J, J.scene ? BAND.time(clock()) : clock());
  const inSong = (J, p) => (p < 0 || !J.song ? p : p % J.song.secs);
  const beatAt = (J, p) => {
    if (!J.song) return p * 2;
    const S = J.song,
      B = S.beats,
      n = p < 0 ? 0 : Math.floor(p / S.secs),
      q = p < 0 ? p : p - n * S.secs,
      gap = B.length > 1 ? B[1][0] - B[0][0] : 0.5;
    if (q < B[0][0]) return n * B.length + (q - B[0][0]) / gap;
    let a = 0,
      b = B.length - 1;
    while (a < b) {
      const c = (a + b + 1) >> 1;
      if (B[c][0] <= q) a = c;
      else b = c - 1;
    }
    const e = a + 1 < B.length ? B[a + 1][0] : S.secs;
    // (a last beat that is cut short doesn't hurry anybody)
    return n * B.length + a + (q - B[a][0]) / Math.max(e - B[a][0], gap * 0.5);
  };
  const barFrom = (J, p) => {
    const S = J.song;
    if (!S || p < 0) return 0;
    const n = Math.floor(p / S.secs),
      q = p - n * S.secs,
      b = S.beats.find(b => b[1] && b[0] > q);
    return n * S.secs + (b ? b[0] : S.secs);
  };

  // ---- who plays. A member: {id: a number for a person, a name for whoever lives here, part, on, from: where in the tune they come in}
  const folk = id => {
    if (typeof id === "string") return A.st.herd.find(b => b.name === id && !b.guest) || LOCALS.bodies.get(id) || null;
    if (id === me()) return A.st.me;
    const p = TOGETHER.people.get(id);
    return p && TOGETHER.here(p) ? p.b : null;
  };
  const called = id => (typeof id === "string" ? H.cap(H.name(id)) : id === me() ? "You" : (TOGETHER.people.get(id) || {}).who || "A friend"); // prettier-ignore
  const mineIn = () => {
    for (const J of JAMS.values()) {
      const c = J.crew.get(me());
      if (c) return { J, c };
    }
    return null;
  };
  // (somebody who lives here: one of the friends, or an islander)
  const known = k => typeof k === "string" && (Object.hasOwn(H.words.names, k) || Object.hasOwn(LOCALS.L, k)),
    islander = k => typeof k === "string" && Object.hasOwn(LOCALS.L, k);
  const leads = J => J.by === me();
  const near = () => {
    const m = A.st.me;
    let best = null,
      d = REACH;
    for (const J of JAMS.values()) {
      if (!J.song) continue;
      for (const id of J.crew.keys()) {
        const b = folk(id);
        if (!b || b === m) continue;
        const q = Math.hypot(b.x - m.x, b.z - m.z);
        if (q < d) ((best = J), (d = q));
      }
    }
    return best;
  };
  const free = J => J.song.parts.map((_, i) => i).filter(i => ![...J.crew.values()].some(c => c.part === i));
  // Who is to play what: J.want[part] = {who: a name, "-" for nobody, or "" for whoever likes, on: an instrument or ""}. Whoever leads says it, before the tune begins (pick.cast) or while it goes
  const wants = (J, i) => (J.want && J.want[i]) || { who: "", on: "" },
    asked = J => Object.values(J.want || {}).map(w => w.who);
  // another key: the same song with every note but the drums' moved by so many half tones
  const keyed = (S, k) =>
    !k
      ? S
      : {
          ...S,
          key: [(((S.key[0] + k) % 12) + 12) % 12, S.key[1]],
          parts: S.parts.map(p => (p.on === "drums" ? p : { ...p, notes: p.notes.map(n => { const q = Object.assign(n.slice(), n); q[2] = n[2] + k; if (n.g) q.g = n.g + k; return q; }) })), // prettier-ignore
        };
  // the same tune in another style, from the same bar on. Whoever plays keeps their part, by its name
  const inStyle = (J, style) => {
    const b = BOOK.get(J.h);
    style = style && Object.hasOwn(ABC.STYLES, style) ? style : "";
    if (b && (J.style || "") !== style) becomes(J, b, J.w, style);
  };
  const becomes = (J, b, w, style) => {
    const was = J.base || J.song;
    if (!was) return;
    const now = tuneOf(b, w, style),
      p = pos(J),
      n = Math.max(0, Math.floor(p / was.secs)),
      at = was.beats.findLastIndex(q => q[0] <= p - n * was.secs + 1e-3),
      to = i => {
        const q = was.parts[i],
          k = now.parts.findIndex(o => q && o.name === q.name);
        return k < 0 ? Math.min(i, now.parts.length - 1) : k;
      },
      want = J.want || {};
    J.h = b.h;
    J.w = w;
    J.style = style;
    J.base = now;
    J.song = keyed(now, J.key || 0);
    if (p > 0 && leads(J)) {
      const q = now.beats[Math.min(Math.max(at, 0), now.beats.length - 1)];
      J.t0 = clock() + 0.12 - (q ? q[0] : 0) / J.speed;
    }
    J.want = Object.fromEntries(Object.entries(want).map(([i, q]) => [to(+i), q]));
    const taken = new Set();
    for (const [id, c] of [...J.crew]) {
      CHOIR.stop(c);
      mute(c);
      if (leads(J)) {
        const made = was.parts[c.part],
          next = to(c.part),
          fits = now.parts[next],
          gone = !made || !fits || fits.name !== made.name;
        c.part = taken.has(next) ? now.parts.findIndex((_, i) => !taken.has(i)) : next;
        // (nothing left for them to play)
        if (c.part < 0) {
          if (typeof id === "string") {
            leave(J, id);
            continue;
          }
          c.part = 0;
        }
        taken.add(c.part);
        // (who lives here and had what the band plays on goes over to what the style has for it. Their part is gone: to what the next one wants)
        const mineNow = now.parts[c.part];
        if (typeof id === "string" && (gone || ((mineNow.made || made.made) && c.on === made.on))) c.on = mineNow.on;
      }
      Object.assign(c, { next: null, tr: null, flair: null, from: Math.min(c.from, 0) });
    }
    for (const c of ghosts(J)) mute(c);
    J.rest = null;
  };
  const inKey = (J, k) => {
    k = clamp(Math.round(k) || 0, -6, 6);
    if (!J.song || (J.key || 0) === k) return;
    J.base = J.base || J.song;
    J.key = k;
    J.song = keyed(J.base, k);
    for (const c of [...J.crew.values(), ...ghosts(J)]) ((c.next = null), (c.tr = null), CHOIR.stop(c), mute(c));
  };
  // What nobody plays is heard all the same, a little softer and out of the middle of the band, until somebody takes it (J.fill; J.out: the parts that are to be silent). For each a place as a member has, but with nobody in it
  const ghosts = J => (J.rest ? [...J.rest.values()] : []);
  const silent = J => (leads(J) ? Object.keys(J.want || {}).filter(k => J.want[k].who === "-").map(Number) : J.out || []); // prettier-ignore
  const filled = J => {
    const R = J.rest || (J.rest = new Map()),
      L = J.fill && !J.soft && !J.scene && J.song ? free(J).filter(i => !silent(J).includes(i)) : [];
    // (who plays by ear leaves their part to this as well)
    if (J.fill && !J.scene && J.song)
      for (const c of J.crew.values()) if (c.live && !L.includes(c.part)) L.push(c.part);
    for (const [i, c] of R) if (!L.includes(i)) (mute(c), R.delete(i));
    for (const i of L) if (!R.has(i)) R.set(i, { id: null, part: i, on: J.song.parts[i].on === "voice" ? "squeezebox" : J.song.parts[i].on, from: 0, k: 0, seat: null, next: null, flair: null }); // prettier-ignore
    return R;
  };
  // how loud each part is for me, and nobody else: by tune and part
  const LEVELS = new Map(),
    levelOf = (J, i) => LEVELS.get(J.h + ":" + J.w + ":" + i) ?? 1;
  const tracks = new Map();
  const trackOf = (J, c) => {
    if (c.live && c.live.tr && c.live.on === c.on) return c.live.tr;
    const k = J.h + ":" + J.w + (J.style || "") + ":" + c.part + ":" + c.on + ":" + (J.key || 0);
    let t = tracks.get(k);
    if (!t) {
      if (tracks.size > 60) tracks.clear();
      tracks.set(k, (t = INSTR.track(J.song.parts[c.part], c.on, J.song)));
      BAND.warm(
        c.on,
        J.song.parts[c.part].notes.map(n => n[2]),
      );
    }
    // (each who plays it has a finger of their own on the line)
    if (!c.tr || c.tr.of !== t) c.tr = Object.assign(Object.create(t), { of: t, i: 0, h: 0, l: 0 });
    return c.tr;
  };
  const member = (J, id, part, on, from) => {
    const c = J.crew.get(id) || { id, k: 0, seat: null, next: null, flair: null, loud: 0 };
    if (c.part !== part || c.on !== on) {
      if (c.on !== on) c.k = 0;
      c.next = null;
      c.tr = null;
      mute(c);
    }
    Object.assign(c, { part, on, from });
    J.crew.set(id, c);
    return c;
  };
  const mute = c => {
    if (c.seat) c.seat.cut();
    c.seat = null;
  };
  const leave = (J, id, body = folk(id)) => {
    const c = J.crew.get(id);
    if (!c) return;
    mute(c);
    J.crew.delete(id);
    const b = body;
    if (b) {
      if (b.act === "jam" && (id === me() || typeof id === "string")) b.stop = true;
      if (b.jamWays) ((b.ways = undefined), (b.jamWays = false));
      b.pose_ = null;
    }
    if (typeof id === "string") {
      WALK.delete(id);
      if (b) TREK.forget(b);
    }
  };
  // A held resident's admission ends when the local page hands the lead away.
  // Remember at most the departing crew until the new leader has confirmed a
  // roster without them, so an old snapshot can't put an instrument back.
  const retireSeat = (J, id, b) => {
    if (!J.seatGone) J.seatGone = new Map();
    J.seatGone.set(id, false);
    leave(J, id, b);
    if (WALK.get(id)?.seat === b) {
      WALK.delete(id);
      TREK.forget(b);
    }
  };
  const retireSeats = J => {
    let any = false;
    for (const [id, w] of WALK)
      if (w.J === J && w.seat && J.crew.has(id)) {
        retireSeat(J, id, w.seat);
        any = true;
      }
    return any;
  };
  const over = J => {
    for (const id of [...J.crew.keys()]) leave(J, id);
    for (const c of ghosts(J)) mute(c);
    if (J.clicks) J.clicks.cut();
    JAMS.delete(J.id);
    fresh();
  };

  // ---- what is said to the others
  const send = m => TOGETHER.on() && TOGETHER.send(Object.assign({ t: "jam" }, m)),
    tell = (i, m, fast) => TOGETHER.on() && TOGETHER.to(i, Object.assign({ t: "jam" }, m), fast),
    say = J => {
      J.told = T;
      const t = clock();
      send({
        a: "on",
        id: J.id,
        n: J.n,
        h: J.h,
        w: J.w,
        x: Math.round((t - J.t0) * 1e4) / 1e4,
        c: Math.round(t * 1e4) / 1e4,
        v: J.speed,
        l: J.next ? 2 : J.loop ? 1 : 0,
        s: J.soft ? 1 : 0,
        y: J.key || 0,
        z: J.style || "",
        f: J.fill ? 1 : 0,
        q: silent(J),
        o: [Math.round(J.at[0]), Math.round(J.at[1])],
        // (an islander is walked over by each page for itself, so all are told where to)
        k: [...J.crew.values()].map(c => [c.id, c.part, c.on, Math.round(c.from * 100) / 100, ...(islander(c.id) && WALK.has(c.id) ? [WALK.get(c.id).to.map(Math.round)] : [])]), // prettier-ignore
      });
    };
  const changed = J => {
    J.n++;
    say(J);
    fresh();
  };
  // which of the tunes somebody plays: known, or to be asked for
  const seek = J => {
    let b = BOOK.get(J.h);
    if (!b) {
      const t = [...TUNES, ...shelf().map(q => q.t)].find(t => sum(t) === J.h);
      if (t) b = know(t);
    }
    if (b) {
      J.song = J.base = tuneOf(b, J.w, J.style);
      J.key = 0;
      J.got = null;
      if (J.song && J.hisKey) inKey(J, J.hisKey);
      if (J.song) for (const c of J.crew.values()) if (!J.song.parts[c.part]) c.part = 0;
      fresh();
    } else if (!DUDS.has(J.h) && (!J.asked || T - J.asked > 6)) {
      J.asked = T;
      J.got = [];
      tell(J.by, { a: "want", h: J.h });
    }
  };
  // what time it is over there: asked often at first, then now and then. The quickest answer is the truest
  const ask = i => {
    const c = CLOCKS.get(i) || { off: null, L: [], n: 0, t: -9 };
    CLOCKS.set(i, c);
    if (T - c.t < (c.n < 8 ? 0.35 : 4)) return;
    c.t = T;
    c.n++;
    tell(i, { a: "ping", x: Math.round(clock() * 1e4) / 1e4 }, true);
  };
  const crewIn = (J, L) => {
    if (!Array.isArray(L)) return;
    const seen = new Set(),
      retired = J.seatGone ? new Set() : null;
    for (const q of L.slice(0, CREW)) {
      if (!Array.isArray(q)) continue;
      const id = typeof q[0] === "string" ? (known(q[0]) ? q[0] : null) : whole(q[0], 0, 64),
        part = whole(q[1], 0, ABC.MOST.parts - 1),
        from = num(q[3], -1e4, 1e7);
      if (id === null || part === null || !INSTR.has(q[2]) || from === null) continue;
      if (J.song && !J.song.parts[part]) continue;
      if (retired && J.seatGone.has(id)) {
        retired.add(id);
        if (!J.seatGone.get(id) && !leads(J)) {
          J.seatGone.set(id, true);
          tell(J.by, { a: "join", id: J.id, w: id, p: -1 });
        }
        continue;
      }
      seen.add(id);
      // (what I have only just chosen is on its way there: it isn't taken back by what was said before)
      const c = J.crew.get(id);
      if (id === me() && c && c.wish > T) continue;
      member(J, id, part, q[2], from);
      if (islander(id) && !WALK.has(id) && Array.isArray(q[4]) && num(q[4][0], -1e5, 1e5) !== null && num(q[4][1], -1e5, 1e5) !== null) WALK.set(id, { J, n: 9, part, on: q[2], to: [q[4][0], q[4][1]], t: 0, there: false }); // prettier-ignore
    }
    for (const id of [...J.crew.keys()]) if (!seen.has(id) && !(id === me() && J.crew.get(id).wish > T)) leave(J, id);
    if (J.lately > T) J.crew.delete(me());
    if (retired) {
      for (const id of J.seatGone.keys()) if (!retired.has(id)) J.seatGone.delete(id);
      if (!J.seatGone.size) J.seatGone = null;
    }
  };
  const heard = (i, m) => {
    if (!H || i === me()) return;
    const id = typeof m.id === "string" && /^[a-z0-9]{4,16}$/.test(m.id) ? m.id : null;
    if (m.a === "ping") {
      if (num(m.x, 0, 1e12) !== null) tell(i, { a: "pong", x: m.x, y: Math.round(clock() * 1e4) / 1e4 }, true);
      return;
    }
    if (m.a === "pong") {
      const c = CLOCKS.get(i),
        now = clock(),
        x = num(m.x, 0, 1e12),
        y = num(m.y, 0, 1e12);
      if (!c || x === null || y === null || now - x < 0 || now - x > 3) return;
      c.L.push([now - x, y + (now - x) / 2 - now]);
      if (c.L.length > 12) c.L.shift();
      const best = c.L.slice().sort((a, b) => a[0] - b[0])[0][1];
      // (a hair at a time: nobody hears the tune being put right)
      c.off = c.off === null || c.n < 6 || Math.abs(best - c.off) > 0.08 ? best : c.off + (best - c.off) * 0.25;
      return;
    }
    if (m.a === "want") {
      const b = typeof m.h === "string" && BOOK.get(m.h);
      if (!b || ![...JAMS.values()].some(J => J.h === m.h)) return;
      const n = Math.ceil(b.text.length / CHUNK);
      for (let k = 0; k < n; k++) tell(i, { a: "song", h: b.h, k, n, x: b.text.slice(k * CHUNK, (k + 1) * CHUNK) });
      return;
    }
    if (m.a === "song") {
      const J = [...JAMS.values()].find(J => J.h === m.h && !J.song && J.got && J.by === i),
        n = whole(m.n, 1, 1 + Math.ceil(ABC.MOST.letters / CHUNK)),
        k = whole(m.k, 0, 64);
      if (!J || n === null || k === null || k >= n || typeof m.x !== "string" || m.x.length > CHUNK) return;
      J.got[k] = m.x;
      if (J.got.filter(q => q !== undefined).length < n) return;
      const text = J.got.join("");
      J.got = null;
      if (sum(text) === m.h && know(text)) for (const q of JAMS.values()) if (q.h === m.h) seek(q);
      return;
    }
    if (!id) return;
    let J = JAMS.get(id);
    if (m.a === "on") {
      const x = num(m.x, -60, 1e7),
        c = num(m.c, 0, 1e12),
        v = num(m.v, 0.5, 2),
        w = whole(m.w, 0, ABC.MOST.songs),
        n = whole(m.n, 0, 1e9);
      if (x === null || c === null || v === null || w === null || n === null || typeof m.h !== "string" || m.h.length > 40) return; // prettier-ignore
      // (only who leads it says how it goes; or who leads it now, because the other one is gone)
      if (J && J.by !== i && TOGETHER.people.has(J.by) && J.pass !== i) return;
      if (J && J.by === me() && J.pass !== i) return;
      if (J && J.by === i && n < J.n) return;
      if (!J) {
        if (JAMS.size > 7) return;
        J = { id, crew: new Map(), by: i, n: -1, h: "", w: 0, song: null, t0: 0, speed: 1, loop: true, at: [0, 0] };
        JAMS.set(id, J);
      }
      if (leads(J)) retireSeats(J);
      if (J.by !== i && J.seatGone) for (const id of J.seatGone.keys()) J.seatGone.set(id, false);
      J.by = i;
      J.pass = null;
      J.n = n;
      J.last = T;
      J.soft = m.s === 1;
      J.loop = m.l === 1 || m.l === 2;
      J.next = m.l === 2;
      J.fill = m.f === 1;
      J.out = Array.isArray(m.q) ? m.q.filter(k => whole(k, 0, ABC.MOST.parts - 1) !== null).slice(0, ABC.MOST.parts) : []; // prettier-ignore
      J.hisKey = whole(m.y, -6, 6) || 0;
      const z = typeof m.z === "string" && Object.hasOwn(ABC.STYLES, m.z) ? m.z : "";
      if (!J.song || J.h !== m.h || J.w !== w) J.style = z;
      else if ((J.style || "") !== z) inStyle(J, z);
      if (Array.isArray(m.o) && num(m.o[0], -1e5, 1e5) !== null && num(m.o[1], -1e5, 1e5) !== null) J.at = [m.o[0], m.o[1]]; // prettier-ignore
      if (J.h !== m.h || J.w !== w) {
        for (const q of J.crew.values()) ((q.next = null), (q.tr = null), mute(q));
        J.h = m.h;
        J.w = w;
        J.song = J.base = null;
        J.key = 0;
        J.asked = 0;
      }
      // when it began by their clock. By mine: as soon as I know how far apart the two are
      J.their = c - x;
      if (v !== J.speed) for (const q of J.crew.values()) q.next = null;
      J.speed = v;
      retime(J);
      if (!J.song) seek(J);
      if (J.song) inKey(J, J.hisKey);
      crewIn(J, m.k);
      fresh();
      return;
    }
    if (!J) return;
    if (m.a === "off") {
      if (J.by === i) over(J);
    } else if (m.a === "join" && leads(J)) {
      // (somebody who lives here is brought by the page they live on)
      const who = typeof m.w === "string" ? (Object.hasOwn(H.words.names, m.w) && (i === 0 || m.p === -1) ? m.w : null) : i, // prettier-ignore
        part = whole(m.p, -1, ABC.MOST.parts - 1);
      if (who === null || part === null) return;
      if (part < 0) leave(J, who);
      else if (J.song && J.song.parts[part] && INSTR.has(m.o)) takes(J, who, part, m.o);
      settled(J);
    } else if (m.a === "pass" && J.by === i && whole(m.w, 0, 64) !== null) {
      J.pass = m.w;
      if (m.w === me()) lead(J);
    } else if (m.a === "flair") {
      const c = J.crew.get(typeof m.w === "string" ? m.w : i),
        p = num(m.p, 0, 1e7);
      if (c && p !== null && (typeof m.w !== "string" || J.by === i || i === 0)) c.flair = { from: p, secs: num(m.s, 0.3, 4) || 1, told: false }; // prettier-ignore
    } else if (m.a === "drop") {
      const p = num(m.p, 0, 1e7),
        s = num(m.s, 0.5, 16);
      if (p !== null && s !== null && J.crew.has(i) && !(J.drop && pos(J) < J.drop.to)) J.drop = { from: p, to: p + s, told: false }; // prettier-ignore
    } else if (m.a === "lev") {
      const c = J.crew.get(i);
      if (c && num(m.v, 0, 1.3) !== null) c.lev = m.v;
    } else if (m.a === "do" && leads(J) && J.crew.has(i)) {
      // (whoever plays along may ask for another tempo as well: they are friends)
      if (num(m.v, 0.5, 2) !== null) tempo(J, m.v);
      if (m.l === 0 || m.l === 1 || m.l === 2) ((J.loop = !!m.l), (J.next = m.l === 2), changed(J));
      if (whole(m.y, -6, 6) !== null) (inKey(J, m.y), changed(J));
      if (typeof m.z === "string") (inStyle(J, m.z), changed(J));
      if (num(m.p, 0, 1) !== null) jump(J, m.p);
    } else if (m.a === "live" || m.a === "note") {
      const c = J.crew.get(i);
      if (!c) return;
      if (m.a === "live") return void (m.v === 1 ? alive(J, c) : (c.live = null));
      const pitch = whole(m.p, 21, 108),
        v = num(m.v, 0.05, 1);
      // (no more of them than fingers can play)
      if (pitch === null || v === null || (c.many = (c.many || 0) + 1) > 24) return;
      alive(J, c);
      c.live.L.push([pos(J), 0.45, pitch, v]);
    }
  };
  const retime = J => {
    if (leads(J) || J.their === undefined) return;
    const off = lag(J.by);
    if (off === null) return;
    const t0 = J.their - off;
    J.ready = true;
    if (Math.abs(t0 - J.t0) > 0.12) for (const c of [...J.crew.values(), ...ghosts(J)]) ((c.next = null), Math.abs(t0 - J.t0) > 0.5 && (CHOIR.stop(c), mute(c))); // prettier-ignore
    J.t0 = t0;
  };
  // it is mine to lead from now on
  const lead = J => {
    if (!J.song || (!J.ready && !leads(J))) return over(J);
    J.by = me();
    // This page now owns the roster again; its retired members have already
    // been taken out locally. A foreign acknowledgement is no longer needed.
    J.seatGone = null;
    J.pass = null;
    J.ready = true;
    J.n++;
    changed(J);
  };
  // the part somebody wants; whoever lives here makes room for a player
  const takes = (J, id, part, on) => {
    const was = [...J.crew.values()].find(c => c.part === part && c.id !== id);
    if (was) {
      if (typeof was.id !== "string") {
        const L = free(J);
        // (two of one mind: the second gets the nearest that is free, or both play it)
        if (L.length) part = L.sort((a, b) => Math.abs(a - part) - Math.abs(b - part))[0];
      } else {
        const L = free(J).filter(i => i !== part);
        if (L.length) member(J, was.id, L[0], J.song.parts[L[0]].on, barFrom(J, pos(J)));
        else leave(J, was.id);
      }
    }
    if (!J.crew.has(id) && J.crew.size >= CREW) {
      const n = [...J.crew.values()].find(c => typeof c.id === "string");
      if (!n || typeof id === "string") return;
      leave(J, n.id);
    }
    const c = J.crew.get(id);
    member(J, id, part, on, c && c.part === part ? c.from : barFrom(J, pos(J) + 0.15 * J.speed));
  };
  // nobody plays any more: then it is over. (Whoever lives here doesn't go on alone, but for of an evening)
  const settled = J => {
    if (!J.soft && ![...J.crew.keys()].some(id => typeof id === "number")) {
      send({ a: "off", id: J.id });
      over(J);
    } else changed(J);
  };

  // ---- what I do
  const can = () => H.can();
  // (that one sang a song for voices says nothing about what one likes to play)
  const remember = (on, own) => {
    const s = H.S.jam && typeof H.S.jam === "object" ? H.S.jam : (H.S.jam = {});
    Object.assign(s, { h: pick ? pick.h : s.h, w: pick ? pick.w : s.w, on: own === "voice" ? s.on : on });
    H.keep();
  };
  const begin = () => {
    const song = chosen(),
      m = A.st.me;
    if (!can()) return H.toast("Get both feet on the ground, or on a deck, and your hands free first.", "Not just now");
    quit();
    const on = pick.on || song.parts[pick.p].on,
      fire = !m.deck && H.byFire(),
      yaw = fire ? Math.atan2(-m.x, -m.z) : m.yaw,
      gap = song.beats.length > 1 ? song.beats[1][0] - song.beats[0][0] : 0.5,
      speed = pick.v || 1,
      J = {
        id: Math.random().toString(36).slice(2, 10) + "jam",
        by: me(),
        n: 1,
        h: pick.h,
        w: pick.w,
        song,
        speed,
        loop: pick.l !== 0,
        next: pick.l === 2,
        ready: true,
        soft: false,
        crew: new Map(),
        at: fire ? [0, 0] : [m.x + Math.sin(yaw) * 14, m.z + Math.cos(yaw) * 14],
        fire,
        // (four to count it in, and as many before that as it takes to pick the thing up)
        t0: clock() + (Math.max(4, Math.ceil(1.5 / gap)) * gap) / speed,
        clicked: -99,
        rounds: 0,
        call: pick.cast ? 0.4 : 2.2,
        want: { ...pick.cast },
        fill: pick.fill !== false,
      };
    JAMS.set(J.id, J);
    J.style = pick.style || "";
    if (pick.key) inKey(J, pick.key);
    member(J, me(), pick.p, on, 0);
    remember(on, song.parts[pick.p].on);
    if (!m.deck) m.look = yaw;
    changed(J);
    H.shut();
    H.mine();
    return J;
  };
  const join = (J, part, on) => {
    if (!J.song || !can()) return H.toast("Get both feet on the ground, or on a deck, and your hands free first.", "Not just now"); // prettier-ignore
    const q = mineIn();
    if (q && q.J !== J) quit();
    if (part === undefined) {
      const L = free(J),
        // (what somebody plays who lives here can be had as well)
        N = [...J.crew.values()].filter(c => typeof c.id === "string").map(c => c.part);
      part = L.length ? L[0] : N.length ? N[0] : 0;
    }
    const s = H.S.jam || {};
    // (what was written for a voice is sung)
    const own = J.song.parts[part].on;
    on = on || (/^(drums|voice)$/.test(own) ? own : INSTR.has(s.on) && s.on !== "drums" ? s.on : own);
    if (leads(J)) {
      if (J.want) delete J.want[part];
      takes(J, me(), part, on);
      changed(J);
    } else {
      const c = J.crew.get(me());
      member(J, me(), part, on, c && c.part === part ? c.from : barFrom(J, pos(J) + 0.2 * J.speed)).wish = T + 1.6;
      J.lately = 0;
      tell(J.by, { a: "join", id: J.id, p: part, o: on });
    }
    remember(on, J.song.parts[part].on);
    H.mine();
    const m = A.st.me;
    if (!m.deck && !m.act && !J.crew.get(me()).turned) {
      J.crew.get(me()).turned = true;
      m.look = Math.atan2(J.at[0] - m.x, J.at[1] - m.z);
    }
    fresh();
  };
  // an instrument out of nowhere, in passing (the wheel): what I play already on that one, or along with whoever plays here, or the tune I had last
  const pickUp = on => {
    const q = mineIn(),
      J = q ? q.J : near();
    if (J) return join(J, q ? q.c.part : undefined, on);
    chosen();
    pick.on = on;
    begin();
  };
  // somebody for a part, while it goes (who as in `want`). False: it can't be had
  const assign = (J, i, who, on = "") => {
    if (!leads(J) || !J.song) return false;
    const now = [...J.crew.values()].find(c => c.part === i);
    if (now && typeof now.id === "number") return false;
    const W = J.want || (J.want = {});
    for (const k in W) if (who && who !== "-" && W[k].who === who && +k !== i) delete W[k];
    W[i] = { who, on };
    const plays = on || (who && who !== "-" ? usual(J.song, i, who) : "");
    for (const [n, w] of WALK) if (w.J === J && !w.there && w.part === i && n !== who && who) (WALK.delete(n), folk(n) && TREK.forget(folk(n))); // prettier-ignore
    if (now && who && now.id !== who) leave(J, now.id);
    if (who && who !== "-") {
      const c = J.crew.get(who),
        w = WALK.get(who);
      if (c) member(J, who, i, plays, c.part === i ? c.from : barFrom(J, pos(J) + 0.2 * J.speed));
      if (w) Object.assign(w, { part: i, on: plays });
    } else if (now && on && now.on !== on) member(J, now.id, i, on, now.from);
    J.call = 0.2;
    changed(J);
    return true;
  };
  const quit = () => {
    const q = mineIn();
    if (!q) return;
    const { J } = q;
    leave(J, me());
    if (leads(J)) {
      const L = [...J.crew.keys()].filter(id => typeof id === "number").sort((a, b) => a - b);
      if (L.length) {
        if (retireSeats(J)) J.n++;
        J.pass = L[0];
        J.crew.delete(me());
        say(J);
        send({ a: "pass", id: J.id, w: L[0] });
        // (from here on they say how it goes)
        J.their = undefined;
        J.by = L[0];
      } else settled(J);
    } else {
      J.lately = T + 1.5;
      tell(J.by, { a: "join", id: J.id, p: -1 });
    }
    H.mine();
    fresh();
  };
  const tempo = (J, v) => {
    if (!leads(J)) return void tell(J.by, { a: "do", id: J.id, v });
    // (what is written down already is played: it changes just after that)
    const t = clock() + AHEAD,
      p = posAt(J, t);
    J.t0 = t - p / v;
    J.speed = v;
    for (const c of J.crew.values()) c.next = null;
    changed(J);
  };
  // to another place in it, 0 to 1
  const jump = (J, x) => {
    if (!J.song) return;
    if (!leads(J)) return void tell(J.by, { a: "do", id: J.id, p: clamp(x, 0, 0.999) });
    const S = J.song,
      t = clock() + 0.12,
      // (from the bar it falls in)
      want = clamp(x, 0, 0.999) * S.secs,
      bar = S.beats.filter(b => b[1] && b[0] <= want).at(-1),
      p = Math.max(0, Math.floor(pos(J) / S.secs)) * S.secs + (bar ? bar[0] : 0);
    J.t0 = t - p / J.speed;
    for (const c of [...J.crew.values(), ...ghosts(J)]) ((c.next = null), (c.from = Math.min(c.from, p)), (c.flair = null), CHOIR.stop(c), mute(c)); // prettier-ignore
    changed(J);
  };
  const flair = () => {
    const q = mineIn();
    if (!q || !q.J.song || q.c.flair) return;
    const { J, c } = q,
      p = pos(J);
    if (p < 0) return;
    trick(J, c);
    send({ a: "flair", id: J.id, p: c.flair.from, s: c.flair.secs });
    SAVE.first("flair");
  };
  // it begins with the next beat, and takes two or three
  const trick = (J, c) => {
    const S = J.song,
      p = pos(J) + 0.06,
      n = Math.floor(p / S.secs),
      q = p - n * S.secs,
      i = S.beats.findIndex(b => b[0] > q),
      a = i < 0 ? S.secs : S.beats[i][0],
      gap = S.beats.length > 1 ? S.beats[1][0] - S.beats[0][0] : 0.5;
    c.flair = { from: Math.round((n * S.secs + a) * 1000) / 1000, secs: Math.round(clamp(gap * (gap < 0.45 ? 3 : 2), 0.85, 1.7) * 1000) / 1000 }; // prettier-ignore
  };
  // the drop: from the next bar line on drums and bass are away for two bars, something rises, and then all of it comes down at once
  const drop = J => {
    if (!J || !J.song || (J.drop && pos(J) < J.drop.to)) return;
    // (what is nearer than that is written down already)
    const a = barFrom(J, pos(J) + (AHEAD + 0.08) * J.speed),
      b = barFrom(J, barFrom(J, a + 0.02) + 0.02);
    J.drop = { from: Math.round(a * 1000) / 1000, to: Math.round(b * 1000) / 1000, told: false };
    send({ a: "drop", id: J.id, p: J.drop.from, s: Math.round((J.drop.to - J.drop.from) * 1000) / 1000 });
  };
  const rises = (J, now, when) => {
    const D = J.drop,
      p = pos(J);
    if (!D) return;
    if (p > D.to + 1.5) return ((J.drop = null), D.seat && D.seat.cut());
    if (D.told || posAt(J, now + AHEAD) < D.from || !BAND.ready) return;
    D.told = true;
    const s = (D.seat = BAND.seat()),
      b = folk(J.by) || { x: J.at[0], z: J.at[1] },
      d = J.scene ? 6 : Math.hypot(b.x - A.st.me.x, b.z - A.st.me.z),
      l = D.to - D.from;
    if (!s) return;
    s.set((d > EAR ? 0 : 0.62) / (1 + (d / 46) ** 2.4), 0);
    BAND.rise(s, when(D.from), (l * 0.94) / J.speed);
    // (a roll: eighths, sixteenths, thirty-seconds; and a breath of nothing before it lands)
    for (let f = 0; f < 0.92; f += f < 0.5 ? 1 / 16 : f < 0.75 ? 1 / 32 : 1 / 64) BAND.play(s, "drums", 38, when(D.from + f * l), 0.1, 0.28 + 0.6 * f ** 1.6); // prettier-ignore
    for (const q of [49, 36, 57]) BAND.play(s, "drums", q, when(D.to), 0.1, 1);
  };
  // how far through it, 0 to 1, or nothing
  const flairOf = (c, p) => {
    if (!c.flair) return 0;
    const f = (p - c.flair.from) / c.flair.secs;
    if (f > 1.02) c.flair = null;
    return f > 0 && f < 1 ? f : 0;
  };

  // ---- those who live here: they come over and play along. Only on the page they live on
  const WALK = new Map(); // by name: {J, x, z, there, t}
  const LIKES = { bill: "squeezebox", hern: "fiddle", tico: "banjo", mort: "gurdy", sol: "whistle", pip: "chimes", tyto: "horn", bjorn: "drums", juniper: "lute", fennel: "chimes", ...RESIDENTS.each("plays") }; // prettier-ignore
  const SINGS = RESIDENTS.each("sings");
  const place = (J, n) => {
    // round the fire, or in a line to both sides of who began
    const m = folk([...J.crew.keys()].find(id => typeof id === "number")) || A.st.me,
      side = [1, -1, 2, -2, 3, -3, 4][n] || 0;
    if (J.at[0] === 0 && J.at[1] === 0) {
      const r = clamp(Math.hypot(m.x, m.z), 10.5, 15),
        a = Math.atan2(m.x, m.z) + side * 0.66;
      return [Math.sin(a) * r, Math.cos(a) * r];
    }
    const a = Math.atan2(J.at[0] - m.x, J.at[1] - m.z),
      u = side * 7.4,
      v = Math.abs(side) * 1.8;
    return [m.x + Math.cos(a) * u + Math.sin(a) * v, m.z - Math.sin(a) * u + Math.cos(a) * v];
  };
  // A song for voices wants those who have them, wherever they live: they come from where nobody is looking, and go home the same way once it is over
  const CALLED = new Map(); // by name: {b, x, z, isle: where from, t: how long it has been over}
  const unseen = b => {
    const e = (PICTURE.cam && PICTURE.cam.eye) || [A.st.me.x, 0, A.st.me.z],
      f = PICTURE.cam ? sub(PICTURE.cam.to, e) : [0, 0, 1],
      d = [b.x - e[0], 0, b.z - e[2]],
      l = Math.hypot(d[0], d[2]) * Math.hypot(f[0], f[2]) || 1;
    return (d[0] * f[0] + d[2] * f[2]) / l < 0.35 || Math.hypot(d[0], d[2]) > 190;
  };
  const comeOver = b => {
    const m = A.st.me,
      i = B3_ISLES.at ? B3_ISLES.at(m.x, m.z, 1.2) : null;
    if (!i) return false;
    for (let k = 0; k < 40; k++) {
      const a = rnd(0, TAU),
        d = rnd(34, 58),
        o = { x: m.x + Math.cos(a) * d, z: m.z + Math.sin(a) * d };
      if (!unseen(o) || !GETABOUT.open(b, o.x, o.z)) continue;
      CALLED.set(b.name, { b, x: b.x, z: b.z, isle: b.isle, t: 0 });
      Object.assign(b, { x: o.x, z: o.z, isle: i, path: null, then: null, act: "" });
      A.settleIn(b);
      return true;
    }
    return false;
  };
  const homeward = dt => {
    for (const [n, q] of CALLED) {
      if (folk(n) !== q.b) CALLED.delete(n);
      else if (WALK.has(n) || [...JAMS.values()].some(J => J.crew.has(n))) q.t = 0;
      else if ((q.t += dt) > 6 && !q.b.talk && !q.b.held && (unseen(q.b) || q.t > 90)) {
        Object.assign(q.b, { x: q.x, z: q.z, isle: q.isle, path: null, then: null, act: "" });
        A.settleIn(q.b);
        CALLED.delete(n);
      }
    }
  };
  // what somebody plays a part on, if nobody said: what it was written for where that matters, else what they like
  const usual = (S, i, name) => {
    const on = S.parts[i].on,
      like = LIKES[name];
    if (on !== "drums" && SINGS[name] && S.parts[i].name === SINGS[name]) return "voice";
    // (what a file asks for by name is played on that; where it might be any of the old ones everybody takes their own)
    return /^(bass|drums|voice|guitar|ebass|keytar|piano|steel|sax)$/.test(on) ? on : like && !/^(bass|drums)$/.test(like) ? like : on; // prettier-ignore
  };
  const spotFor = J => [0, 1, 2, 3, 4, 5, 6].find(n => ![...WALK.values()].some(w => w.J === J && w.n === n) && H.fits(...place(J, n))); // prettier-ignore
  const ready = (J, b) => b.K.acts && b.name !== A.st.me.name && !b.up && !b.fly && !b.deck && !b.held && !b.guest && !b.rider && !b.inn && !J.crew.has(b.name) && !WALK.has(b.name); // prettier-ignore
  // whoever could be asked: the friends wherever they are (on the page they live on), and the islanders who are about
  const askable = () => {
    const m = A.st.me,
      far = b => Math.hypot(b.x - m.x, b.z - m.z);
    return [
      ...(TOGETHER.visiting() ? [] : A.st.herd.filter(b => !b.guest && Object.hasOwn(H.words.names, b.name))),
      ...[...LOCALS.bodies.values()].filter(b => far(b) < 130),
    ]
      .filter(b => b.K.acts && b.name !== m.name)
      .sort((a, b) => far(a) - far(b));
  };
  // those who were asked for come first, and from further off. True if one of them set out
  const fetchOne = (J, m) => {
    for (const k in J.want || {}) {
      const { who, on } = J.want[k],
        i = +k;
      if (!who || who === "-" || J.crew.has(who) || WALK.has(who) || J.crew.size >= CREW) continue;
      if ([...J.crew.values()].some(c => c.part === i && typeof c.id === "number")) continue;
      const b = folk(who);
      if (!b || !ready(J, b) || (Math.hypot(b.x - m.x, b.z - m.z) > 130 && (islander(who) || !comeOver(b)))) continue;
      const n = spotFor(J);
      if (n === undefined) return false;
      b.path = b.then = b.job = null;
      b.stop = true;
      WALK.set(who, { J, n, part: i, on: on || usual(J.song, i, who), t: 0, there: false });
      return true;
    }
    return false;
  };
  const invite = J => {
    if (!J.song || J.soft || H.indoors()) return;
    const m = folk([...J.crew.keys()].find(id => typeof id === "number"));
    if (!m || m.deck) return;
    if (leads(J) && fetchOne(J, m)) return;
    const L = free(J).filter(i => !wants(J, i).who),
      own =
        [...J.crew.keys()].filter(id => typeof id === "string").length +
        [...WALK.values()].filter(w => w.J === J && !w.there).length;
    // (one part is left for whoever comes by, but a quartet is four)
    if (own >= 3 || L.length < (own && J.song.parts[L[0]].on !== "voice" ? 2 : 1)) return;
    const far = b => Math.hypot(b.x - m.x, b.z - m.z),
      // (a tune for voices wants those whose voice is missing, and after them whoever is nearest)
      suits = b => (L.some(i => J.song.parts[i].on === "voice" && J.song.parts[i].name === SINGS[b.name]) ? 0 : 1),
      // (whoever floats comes over floating, if it is their voice)
      can = b => b.K.acts && (b.K.legs !== false || !suits(b)) && b.name !== A.st.me.name && !b.up && !b.fly && !b.deck && !J.crew.has(b.name) && !WALK.has(b.name) && !asked(J).includes(b.name), // prettier-ignore
      // the friends are the host's, wherever the music is; islanders come for whoever leads
      L1 = TOGETHER.visiting() ? [] : A.st.herd.filter(b => !b.guest && Object.hasOwn(H.words.names, b.name) && can(b) && !b.held && !b.talk && !b.fishing && !b.rider && !b.inn && b.act !== "sleep" && !USES.holds(b) && !TAG.holds(b) && (far(b) < (J.fire ? 150 : 120) || (!suits(b) && leads(J)))), // prettier-ignore
      L2 = leads(J) ? [...LOCALS.bodies.values()].filter(b => can(b) && far(b) < 130 && !(LOCALS.state && LOCALS.state.b === b)) : [], // prettier-ignore
      b = [...L1, ...L2].sort((a, c) => suits(a) - suits(c) || far(a) - far(c))[0];
    if (!b || (far(b) > 150 && !comeOver(b))) return;
    const n = [0, 1, 2, 3, 4].find(
      n => ![...WALK.values()].some(w => w.J === J && w.n === n) && H.fits(...place(J, n)),
    );
    // (no room beside whoever plays)
    if (n === undefined) return;
    const // (the part that goes with what they like to play, or the one that is missed most: bass, drums, chords)
      like = LIKES[b.name],
      want = L.slice().sort((x, y) => {
        const v = i =>
          J.song.parts[i].on === "voice" && J.song.parts[i].name === SINGS[b.name]
            ? -1
            : J.song.parts[i].on === like
              ? 0
              : { bass: 1, drums: 2, lute: 3 }[J.song.parts[i].on] || 4;
        return v(x) - v(y);
      })[0],
      on = J.song.parts[want].on;
    b.path = b.then = b.job = null;
    b.stop = true;
    WALK.set(b.name, { J, n, part: want, on: usual(J.song, want, b.name), t: 0, there: false }); // prettier-ignore
  };
  // A held resident may ask to join a nearby jam on the page that leads it.
  // Use the same roster and performance as the other musicians, not just a pose.
  // The host's player choices, body and save are not used for the resident.
  const seatTarget = b => {
    // A floating character who is settled in place can play too; instruments.js
    // also supports bodies without hands. The automatic invitation's leg test
    // is for walking over, not for a seat that is already there.
    if (
      !b ||
      !b.held ||
      b.guest ||
      !known(b.name) ||
      folk(b.name) !== b ||
      !b.K.acts ||
      b.deck ||
      b.fly ||
      b.up ||
      b.air > 0.1 ||
      b.inn ||
      b.rider ||
      H.indoors() ||
      TOGETHER.visiting()
    )
      return null;
    // Somebody already in another roster (including one led by a guest) cannot
    // take a second instrument. Nor can somebody walking to a pending part.
    if (WALK.has(b.name) || [...JAMS.values()].some(J => J.crew.has(b.name) || J.seatGone?.has(b.name))) return null;
    let best = null,
      d = REACH;
    for (const J of JAMS.values()) {
      if (!leads(J) || !J.ready || !J.song || J.soft || J.crew.has(b.name) || J.crew.size >= CREW) continue;
      const part = free(J)[0];
      if (part === undefined) continue;
      for (const id of J.crew.keys()) {
        const o = folk(id);
        if (!o || o === b || o.deck || o.fly) continue;
        const r = Math.hypot(o.x - b.x, o.z - b.z);
        if (r < d) ((best = { J, part }), (d = r));
      }
    }
    return best;
  };
  const seatPlaying = b => {
    const w = b && WALK.get(b.name);
    return !!(w && w.seat === b && leads(w.J) && JAMS.get(w.J.id) === w.J && w.J.crew.has(b.name));
  };
  // Called at every end of the seat's action, including permission revocation
  // and body replacement. A pending automatic walk on this host is stopped too.
  const seatLeave = b => {
    if (!b || b.guest) return false;
    const w = WALK.get(b.name),
      own = folk(b.name) === b;
    let done = false;
    for (const J of JAMS.values()) {
      if (!leads(J) || !(own || (w && w.J === J && w.seat === b))) continue;
      if (J.crew.has(b.name)) {
        leave(J, b.name, b);
        changed(J);
        done = true;
      }
    }
    if (w && leads(w.J) && (own || w.seat === b)) {
      WALK.delete(b.name);
      TREK.forget(b);
    } else if (w && w.seat === b && !leads(w.J)) {
      // Defensive cleanup if leadership changed while this seat had a part.
      // Remove our local copy and ask the leader to retire that one resident;
      // never publish a foreign roster as its leader.
      retireSeat(w.J, b.name, b);
      w.J.seatGone.set(b.name, true);
      tell(w.J.by, { a: "join", id: w.J.id, w: b.name, p: -1 });
    }
    return done;
  };
  const seatJoin = (b, prepare) => {
    if (seatPlaying(b)) return true;
    const q = seatTarget(b);
    if (!q) return false;
    const { J, part } = q,
      on = J.song.parts[part].on;
    prepare();
    // The part is free, so takes cannot move or oust another musician.
    takes(J, b.name, part, on);
    WALK.set(b.name, { J, there: true, t: 0, part, on, seat: b });
    changed(J);
    return seatPlaying(b);
  };
  const holds = b => !b.guest && WALK.has(b.name) && folk(b.name) === b;
  const live = (b, dt) => {
    const w = WALK.get(b.name);
    w.t += dt;
    A.leaping(b, dt);
    A.settle(b, dt);
    if (!JAMS.has(w.J.id) || (w.there && !w.J.crew.has(b.name) && w.t > 3)) {
      WALK.delete(b.name);
      TREK.forget(b);
      b.stop = true;
      return;
    }
    if (!w.there) {
      if (!w.to) w.to = place(w.J, w.n);
      const [x, z] = w.to,
        off = Math.hypot(x - b.x, z - b.z);
      if (off > 1.4 && w.t < 45 && !(TREK.there(b) && off < 6)) {
        const q = TREK.next(b, x, z, 1.3, dt);
        if (q) A.go(b, q[0] - b.x, q[1] - b.z, off > 16, dt);
        else A.go(b, 0, 0, false, dt);
        return;
      }
      TREK.forget(b);
      w.there = true;
      w.t = 0;
      const J = w.J;
      if (J.crew.has(b.name)) return; // (somebody else's page has asked for him)
      if (!J.song || Math.hypot(x - b.x, z - b.z) > 30) return void WALK.delete(b.name);
      if (leads(J)) {
        takes(J, b.name, w.part, w.on);
        changed(J);
      } else tell(J.by, { a: "join", id: J.id, w: b.name, p: w.part, o: w.on });
      if (H.speak && Math.random() < 0.7) H.speak(b, H.pick(H.words.fireside.hello));
    }
    b.want = Math.atan2(w.J.at[0] - b.x, w.J.at[1] - b.z);
    b.yaw += A.turn(b.want - b.yaw) * (1 - Math.exp(-dt * 6));
    A.go(b, 0, 0, false, dt);
    if (!b.act) A.strike(b, "jam");
  };
  // of an evening, when nobody asks them to: whoever sits by the fire plays a little, not loud, and not fast. Anybody can join in
  let still = 6;
  const evening = dt => {
    const J = [...JAMS.values()].find(J => J.soft),
      sat = () => A.st.herd.filter(b => !b.guest && b.act === "sit" && b.actK > 0.9 && !b.inn && !b.held && !b.talk && Math.hypot(b.x, b.z) < 15 && Object.hasOwn(H.words.names, b.name)); // prettier-ignore
    if (TOGETHER.visiting()) return;
    const m = A.st.me,
      ok = H.quiet() && Math.hypot(m.x, m.z) < 120;
    if (J && leads(J)) {
      const people = [...J.crew.keys()].filter(id => typeof id === "number"),
        L = sat().map(b => b.name);
      for (const id of J.crew.keys()) if (typeof id === "string" && !L.includes(id) && !WALK.has(id)) (leave(J, id), (J.n++)); // prettier-ignore
      if (people.length) {
        // (now it is somebody's own)
        J.soft = false;
        J.fire = true;
        J.at = [0, 0];
        J.loop = true;
        J.call = 3;
        for (const id of J.crew.keys()) if (typeof id === "string") WALK.set(id, { J, n: WALK.size, there: true, sit: true, t: 0, part: 0, on: "" }); // prettier-ignore
        changed(J);
      } else if (!ok || !J.crew.size) {
        send({ a: "off", id: J.id });
        over(J);
        still = rnd(15, 40);
      }
      return;
    }
    if (J || !ok || JAMS.size) return;
    if ((still -= dt) > 0) return;
    still = 4;
    const L = sat().slice(0, 3);
    if (!L.length) return;
    // (the one for four voices isn't for the fire)
    // (half of the time something that comes to them as they sit there: slow ones, and never twice the same)
    const b = know(Math.random() < 0.5 ? TAKES.mood(one(["sunny", "wistful", "dreamy", "blues"])) : one(TUNES.filter(t => !/^T:Low Tide/m.test(t) && know(t).songs[0].parts[0].on !== "voice"))), // prettier-ignore
      song = b.songs[0],
      Q = { id: Math.random().toString(36).slice(2, 10) + "eve", by: me(), n: 1, h: b.h, w: 0, song, speed: 0.72, loop: false, ready: true, soft: true, crew: new Map(), at: [0, 0], fire: true, t0: clock() + 1.5, clicked: 99, rounds: 0, call: 1e9 }; // prettier-ignore
    JAMS.set(Q.id, Q);
    const small = { bass: "lute", drums: "chimes", horn: "whistle", gurdy: "squeezebox" };
    L.forEach((b, i) => {
      const p = [0, song.parts.findIndex(q => q.name === "Chords"), song.parts.findIndex(q => q.on === "fiddle")][i],
        // (now and then whoever has the tune sings it, if it has words)
        like = !i && song.parts[0].notes.some(n => n.w) && Math.random() < 0.45 ? "voice" : LIKES[b.name] || "lute";
      if (p >= 0) member(Q, b.name, p, small[like] || like, i ? barFrom(Q, 4 * i) : 0);
    });
    changed(Q);
  };

  // ---- the sound of it
  let heardOf = 0;
  const pan = b => {
    const m = A.st.me,
      a = Math.atan2(b.x - m.x, b.z - m.z) - A.st.yaw,
      d = Math.hypot(b.x - m.x, b.z - m.z);
    return b === m ? 0 : clamp(-Math.sin(a - Math.PI) * Math.min(1, d / 14) * 0.7, -0.7, 0.7);
  };
  // ---- and then another tune, and another, for as long as somebody plays: of those that are made up a new one like it, after two rounds; of the others any one of the song book
  const made = S => TAKES.MOODS.find(m => new RegExp("^" + m[1] + " jam \\d+$").test(S.title)),
    lastRound = (J, p) => !!J.next && Math.floor(Math.max(0, p) / J.song.secs) + 1 >= (made(J.base || J.song) ? 2 : 1);
  const goesOn = J => {
    const was = J.base || J.song,
      m = made(was),
      L = m ? [TAKES.mood(m[0])] : [...TUNES, ...shelf().map(q => q.t)].filter(t => sum(t) !== J.h),
      b = know(L[Math.floor(Math.random() * L.length)]);
    if (!b) return;
    becomes(J, b, 0, J.style || "");
    const B = J.song.beats,
      gap = B.length > 1 ? B[1][0] - B[0][0] : 0.5;
    // (four to count it in)
    J.t0 = clock() + (4 * gap) / J.speed;
    Object.assign(J, { rounds: 0, clicked: -99, drop: null });
    for (const c of J.crew.values()) c.from = 0;
    if (pick) Object.assign(pick, { h: b.h, w: 0 });
    changed(J);
    H.toast(J.song.title, "Next up");
    fresh();
  };
  const sound = (J, now) => {
    const S = J.song,
      p0 = pos(J),
      ends = J.loop && !lastRound(J, p0) ? 1e9 : (Math.max(0, Math.floor(p0 / S.secs)) + 1) * S.secs;
    const when = p => (J.scene && BAND.filmed() ? J.t0 + p / J.speed : BAND.at(J.t0 + p / J.speed, now));
    const singers = [...J.crew.values()].filter(
      c => c.on === "voice" && S.parts[c.part].on !== "drums" && folk(c.id),
    ).length;
    let loudest = 0;
    filled(J);
    rises(J, now, when);
    const D = J.drop,
      voices = J.crew.size + (J.rest ? J.rest.size * 0.6 : 0);
    for (const c of [...J.crew.values(), ...ghosts(J)]) {
      const nobody = c.id === null,
        b = nobody ? { x: J.at[0], z: J.at[1] } : folk(c.id);
      if (!b) {
        mute(c);
        continue;
      }
      const m = A.st.me,
        // (a scene is heard from the front row, wherever whoever plays may be)
        d = J.scene ? 6 : Math.hypot(b.x - m.x, b.z - m.z),
        v = d > EAR ? 0 : ((J.soft ? 0.42 : 0.86) * (b === m ? 1.1 : 1)) / (1 + (d / 46) ** 2.4),
        many = 1 / Math.sqrt(Math.max(1, voices * 0.55)),
        // (whoever sings is well over the whole band, by 7 decibels or so, and the band steps back for it: level with it, nobody hears a word. Several who sing are as loud as one another)
        over = c.on === "voice" ? (singers > 2 ? 1.25 : Math.min(2.3, 1.6 / many)) : singers ? 0.42 : 1;
      loudest = Math.max(loudest, v);
      if (!BAND.ready || v < 0.004) {
        mute(c);
        c.next = null;
        CHOIR.stop(c);
        continue;
      }
      if (!c.seat || c.seat.gone) {
        c.seat = BAND.seat();
        c.next = null;
        CHOIR.stop(c);
      }
      // (and somebody who talks is heard over it)
      c.seat.set(v * many * over * (nobody ? 0.72 : 1) * levelOf(J, c.part) * (c.lev ?? 1) * (1 - 0.5 * VOICE.room), nobody ? clamp((c.part % 5) * 0.22 - 0.44, -0.5, 0.5) : pan(b)); // prettier-ignore
      if (c.live && !nobody) {
        played(J, c);
        continue;
      }
      if (c.on === "voice") {
        CHOIR.sing(J, c, b, { p0, when, ends });
        continue;
      }
      const N = S.parts[c.part].notes;
      // (from here on: nothing that is past already)
      if (!c.next) {
        const p = Math.max(p0 + 0.03, c.from),
          n = Math.max(0, Math.floor(p / S.secs)),
          i = N.findIndex(q => q[0] + n * S.secs >= p - 0.004);
        c.next = i < 0 ? { i: 0, n: n + 1 } : { i, n };
        c.drone = -1;
      }
      const till = posAt(J, now + AHEAD);
      for (let g = 0; g < 400; g++) {
        const q = N[c.next.i],
          p = q[0] + c.next.n * S.secs;
        if (p > till || p >= ends) break;
        if (++c.next.i >= N.length) c.next = { i: 0, n: c.next.n + 1 };
        // (in the middle of a trick the run is played instead)
        if (c.flair && p >= c.flair.from - 0.005 && p < c.flair.from + c.flair.secs * 0.9) continue;
        if (p < p0 - 0.05) continue;
        if (D && p >= D.from - 0.005 && p < D.to - 0.005 && /^(drums|e?bass)$|^keytar$/.test(S.parts[c.part].on))
          continue;
        const long = q[1] / J.speed;
        if (q.g) BAND.play(c.seat, c.on, q.g, when(p) - 0.05, 0.05, q[3] * 0.6);
        BAND.play(c.seat, c.on, q[2], when(p), c.on === "drums" ? 0.1 : long * 0.94, q[3]);
      }
      // the hurdy-gurdy hums on what the tune comes home to
      if (c.on === "gurdy") {
        const bar = barFrom(J, Math.max(p0, c.from) + 0.02);
        if (bar <= till && bar > c.drone && bar < ends) {
          const next = barFrom(J, bar + 0.02),
            l = (next - bar) / J.speed;
          BAND.play(c.seat, "gurdy", 48 + S.key[0], when(bar), l * 1.02, 0.42, { drone: true });
          BAND.play(c.seat, "gurdy", 55 + S.key[0], when(bar), l * 1.02, 0.28, { drone: true });
          c.drone = bar;
        }
      }
      if (c.flair && !c.flair.told && c.flair.from < till) {
        c.flair.told = true;
        run(J, c, when);
      }
    }
    // it is counted in
    if (p0 < 0 && !J.soft && BAND.ready) {
      const gap = S.beats.length > 1 ? S.beats[1][0] - S.beats[0][0] : 0.5,
        b = folk(J.by);
      if (b) {
        if (!J.clicks || J.clicks.gone) J.clicks = BAND.seat();
        const d = Math.hypot(b.x - A.st.me.x, b.z - A.st.me.z);
        J.clicks.set(0.5 / (1 + (d / 46) ** 2), pan(b));
        for (let k = 4; k > 0; k--) {
          const p = S.beats[0][0] - k * gap;
          if (p > (J.clicked === undefined ? -99 : J.clicked) && p <= posAt(J, now + AHEAD) && p > p0 - 0.05) {
            J.clicked = p;
            BAND.play(J.clicks, "chimes", k === 4 ? 91 : 84, when(p), 0.05, 0.5);
            BAND.play(J.clicks, "drums", 42, when(p), 0.05, 0.9);
          }
        }
      }
    }
    return loudest;
  };
  // the run in the middle of a trick: up through whatever the others play just then, and a chord at the top of it. The drums have a roll of their own
  const run = (J, c, when) => {
    const S = J.song,
      f = c.flair,
      a = inSong(J, f.from),
      W = new Array(12).fill(0);
    for (const p of S.parts)
      if (p.on !== "drums")
        for (const q of p.notes) {
          if (q[0] > a + f.secs) break;
          if (q[0] + q[1] > a) W[((q[2] % 12) + 12) % 12] += Math.min(q[1], 1) * (p.name === "Chords" ? 2 : 1);
        }
    let L = W.map((v, i) => [v, i]).filter(q => q[0] > 0).sort((x, y) => y[0] - x[0]).slice(0, 4).map(q => q[1]); // prettier-ignore
    if (L.length < 3) L = (S.key[1] ? [0, 3, 7] : [0, 4, 7]).map(k => (k + S.key[0]) % 12);
    L.sort((x, y) => x - y);
    const n = Math.round(clamp((f.secs / J.speed) * 7.5, 6, 12)),
      step = (f.secs * 0.8) / n;
    // (whoever sings has the next breath already: what they do for it is seen and not heard)
    if (c.on === "voice") return;
    if (c.on === "drums") {
      for (let i = 0; i < n; i++) BAND.play(c.seat, "drums", [38, 38, 45, 45, 41, 36][Math.floor((i / n) * 6)], when(f.from + i * step), 0.1, 0.5 + (0.45 * i) / n); // prettier-ignore
      BAND.play(c.seat, "drums", 49, when(f.from + f.secs * 0.86), 1, 1);
      BAND.play(c.seat, "drums", 36, when(f.from + f.secs * 0.86), 1, 1);
      return;
    }
    const low = { bass: 31, horn: 55, whistle: 72, chimes: 72, lute: 48 }[c.on] || 57,
      note = i => {
        const k = L.length;
        let p = low + ((L[0] - low + 1200) % 12) + 12 * Math.floor(i / k) + ((L[((i % k) + k) % k] - L[0] + 12) % 12);
        return p;
      };
    // (up; the chimes go down again as well)
    for (let i = 0; i < n; i++) BAND.play(c.seat, c.on, note(c.on === "chimes" && i > n / 2 ? n - i : Math.floor((i * 8) / n)), when(f.from + i * step), step * 1.1, 0.55 + (0.35 * i) / n); // prettier-ignore
    const top = note(8);
    for (const p of /^(lute|banjo|squeezebox|fiddle|gurdy)$/.test(c.on) ? [note(3), note(5), top] : [top]) BAND.play(c.seat, c.on, p, when(f.from + f.secs * 0.86), 0.5, 0.95); // prettier-ignore
  };

  // ---- by ear: whoever plays leaves what is written and has eight notes under their fingers, the five of the scale that go with everything in the tune. On the drums eight drums. Each note goes to the others by itself
  const EIGHT = [36, 38, 42, 46, 47, 43, 49, 39],
    PADS = ["Kick", "Snare", "Hat", "Open", "Tom", "Low tom", "Crash", "Clap"];
  // the key a tune is in, by how long each of the twelve sounds in all of it: what a file says of it is often wrong
  const MAJOR = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88],
    MINOR = [6.33, 2.68, 3.52, 5.38, 2.6, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17],
    HOME = new WeakMap();
  const homeKey = S => {
    if (HOME.has(S)) return HOME.get(S);
    const W = new Array(12).fill(0);
    for (const p of S.parts)
      if (p.on !== "drums") for (const n of p.notes) W[((n[2] % 12) + 12) % 12] += Math.min(1.5, n[1]);
    const fits = (P, r) => {
      const a = W.reduce((x, y) => x + y, 0) / 12,
        b = P.reduce((x, y) => x + y, 0) / 12;
      let c = 0, d = 1e-9, e = 1e-9; // prettier-ignore
      for (let i = 0; i < 12; i++) {
        const x = W[(i + r) % 12] - a,
          y = P[i] - b;
        c += x * y;
        d += x * x;
        e += y * y;
      }
      return c / Math.sqrt(d * e);
    };
    let best = [S.key[0], S.key[1] ? 1 : 0, -9];
    for (let r = 0; r < 12; r++)
      for (const m of [0, 1]) {
        const v = fits(m ? MINOR : MAJOR, r);
        if (v > best[2]) best = [r, m, v];
      }
    HOME.set(S, best);
    return best;
  };
  const pads = (J, on) => {
    if (on === "drums") return EIGHT;
    const [r, minor] = homeKey(J.song),
      R = BAND.REACH[on] || [48, 84],
      five = minor ? [0, 3, 5, 7, 10] : [0, 2, 4, 7, 9];
    // (from the lowest of that note that leaves room for the eight above it, near the middle of what the instrument has)
    let low = Math.round((R[0] + R[1]) / 2) - 9;
    low = low - ((((low - r) % 12) + 12) % 12);
    while (low < R[0]) low += 12;
    return Array.from({ length: 8 }, (_, i) => low + five[i % 5] + 12 * Math.floor(i / 5));
  };
  // (whoever said yes to their keyboard once needn't again)
  const alive = (J, c) => c.live || (c.live = { L: [], done: 0, tr: null });
  // what came since the last picture is written down, for the ear and for the hands
  const played = (J, c) => {
    const q = c.live;
    c.many = Math.max(0, (c.many || 0) - 0.4);
    if (q.done >= q.L.length) return;
    for (; q.done < q.L.length; q.done++) {
      const n = q.L[q.done];
      if (!n.mine && BAND.ready) BAND.play(c.seat, c.on, n[2], BAND.now + 0.01, c.on === "drums" ? 0.1 : n[1], n[3]);
    }
    if (q.L.length > 24) ((q.L = q.L.slice(-16)), (q.done = q.L.length));
    // (the lowest and the highest there can be, long ago: so that a hand knows how far up a note is)
    const P = pads(J, c.on);
    q.on = c.on;
    q.tr = INSTR.track({ notes: [[-99, 0.1, Math.min(...P), 0.1], [-98, 0.1, Math.max(...P), 0.1], ...q.L] }, c.on, J.song); // prettier-ignore
  };
  const HELD = new Map(); // what is down, and what stops it: one of the eight, or "k60" on a keyboard
  const press = (id, p, v) => {
    const q = mineIn();
    if (!q || !q.c.live || !q.J.song || HELD.has(id)) return;
    const { J, c } = q,
      n = [pos(J), 0.45, p, v];
    n.mine = true;
    c.live.L.push(n);
    const end = (c.seat && BAND.ready && BAND.play(c.seat, c.on, p, BAND.now + 0.004, c.on === "drums" ? 0.1 : 6, v)) || null; // prettier-ignore
    HELD.set(id, () => {
      if (end) end();
      n[1] = Math.max(0.06, pos(J) - n[0]);
    });
    if (c.take) c.take.L.push(n);
    send({ a: "note", id: J.id, p, v: Math.round(v * 100) / 100 });
  };
  const lift = id => {
    const f = HELD.get(id);
    HELD.delete(id);
    if (f) f();
  };
  const touch8 = (i, down, v = 0.8) => {
    const q = mineIn();
    light(i, down && !!q);
    if (!down) lift(i);
    else if (q && q.c.live && q.J.song) press(i, pads(q.J, q.c.on)[i], v);
  };
  // ---- what one plays is kept as a part of its own (takes.js): from a press on, till another one or once round the tune
  const taking = () => {
    const q = mineIn();
    return !!(q && q.c.take);
  };
  const take = () => {
    const q = mineIn();
    if (!q || !q.J.song) return;
    if (!leads(q.J)) return H.toast("Whoever began the tune can keep what they play.", "It isn't your tune");
    if (q.c.take) return keepTake(q.J, q.c);
    if (!q.c.live) byEar(true);
    if (!q.c.live) return;
    q.c.take = { from: Math.max(0, pos(q.J)), L: [] };
    H.toast("Play. I keep what you play once round the tune, or until you press it again.", "Recording");
    fresh();
  };
  const keepTake = (J, c) => {
    const t = c.take,
      b = BOOK.get(J.h),
      S = J.base || J.song;
    c.take = null;
    for (const id of [...HELD.keys()]) lift(id);
    fresh();
    if (!t.L.length || !b) return H.toast("You played nothing, so there's nothing to keep.", "Nothing recorded");
    const ids = S.parts.map(p => +(p.layer || "r0").slice(1)),
      id = "r" + (Math.max(0, ...ids) + 1),
      kind = INSTR.KINDS.find(k => k.id === c.on).name.toLowerCase(),
      // (in the key it was written in: the one it is heard in comes on top)
      notes = t.L.map(n => [((n[0] % S.secs) + S.secs) % S.secs, n[1], n[2] - (c.on === "drums" ? 0 : J.key || 0), n[3]]); // prettier-ignore
    if (S.parts.length >= ABC.MOST.parts) return H.toast("There's no room for another part in it.", "The tune is full");
    const text = TAKES.layer(b.text, S, { id, name: ["", " 2", " 3", " 4", " 5", " 6", " 7", " 8", " 9"].map(n => "My " + kind + n).find(n => !S.parts.some(p => p.name === n)) || "My " + kind + " " + id.slice(1), on: c.on, notes, title: /, our take$| jam$/.test(S.title) ? "" : S.title + ", our take", three: S.three }), // prettier-ignore
      now = text && know(text);
    if (!now) return H.toast("That didn't come out as a tune. Try it once more.", "Not kept");
    becomes(J, now, 0, J.style || "");
    J.next = false; // (or it would be gone with the next tune)
    if (pick) Object.assign(pick, { h: now.h, w: 0 });
    took = now.h;
    changed(J);
    H.toast("It goes round with the rest now. Play the next one on top, or on something else.", "Kept");
  };
  const untake = (J, id) => {
    const b = BOOK.get(J.h),
      now = b && know(TAKES.without(b.text, id));
    if (!now) return;
    const S = J.base || J.song;
    for (const c of J.crew.values()) if (S.parts[c.part] && S.parts[c.part].layer === id) c.part = 0;
    took = S.parts.some(p => p.layer && p.layer !== id) ? now.h : null;
    if (pick && pick.h === b.h) Object.assign(pick, { h: now.h, w: 0 });
    becomes(J, now, 0, J.style || "");
    changed(J);
    fresh();
  };
  // as a file for other programs, with everything that is heard in it
  const asMidi = S => {
    const a = el("a");
    a.href = URL.createObjectURL(new Blob([TAKES.midi(S)], { type: "audio/midi" }));
    a.download =
      S.title
        .replace(/[^\p{L}\p{N}]+/gu, "-")
        .replace(/^-|-$/g, "")
        .toLowerCase() + ".mid";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  };
  const inBook = J => {
    const b = BOOK.get(J.h);
    if (!b) return;
    shelf();
    // (an earlier state of the same one goes)
    mine = mine.filter(q => q.j !== J.id);
    const was = pick;
    if (bring(b.text, "")) {
      const q = mine.find(q => sum(q.t) === b.h);
      if (q) ((q.j = J.id), shelve());
      if (stored(b.h)) H.toast("You'll find it under Tunes.", "In the song book");
    }
    pick = was;
    fresh();
  };
  // ---- a keyboard that is plugged in
  let plugged = null, // (what the browser gives; then the names of what there is)
    pedal = false;
  const SUNG = new Set();
  const heardKey = e => {
    const [s, p, v] = e.data,
      what = s & 0xf0,
      q = mineIn();
    if (!q) return;
    const id = "k" + p;
    if (what === 0x90 && v > 0) {
      if (H.pageOpen() && !q.c.live) return;
      if (!q.c.live) byEar(true);
      SUNG.delete(id);
      lift(id);
      press(id, p, clamp(0.25 + (v / 127) * 0.75));
    } else if (what === 0x80 || (what === 0x90 && !v)) pedal ? SUNG.add(id) : lift(id);
    else if (what === 0xb0 && p === 64) {
      pedal = v >= 64;
      if (!pedal) (SUNG.forEach(lift), SUNG.clear());
    }
  };
  const plug = async quiet => {
    if (!navigator.requestMIDIAccess) return quiet || H.toast("This browser can't listen to one. Chrome, Edge and Firefox can.", "No keyboard here"); // prettier-ignore
    try {
      plugged = plugged || (await navigator.requestMIDIAccess());
    } catch (e) {
      return quiet || H.toast("The browser wasn't allowed to listen to it.", "No keyboard");
    }
    const all = () => {
      const L = [...plugged.inputs.values()].filter(i => i.state !== "disconnected");
      for (const i of L) i.onmidimessage = heardKey;
      return L.map(i => i.name || "A keyboard");
    };
    plugged.onstatechange = () => (all(), fresh());
    const L = all();
    (H.S.jam || (H.S.jam = {})).keys = 1;
    H.keep();
    if (!quiet) H.toast(L.length ? "Play something and it's heard, pedal and all." : "Plug it in, and it works from then on.", L.length ? L[0] : "No keyboard yet"); // prettier-ignore
    fresh();
  };
  let board = null;
  const light = (i, on) => board && board.children[i] && board.children[i].classList.toggle("down", on);
  const showPads = q => {
    const on = !!(q && q.c.live && !H.pageOpen());
    if (!on) {
      if (board && !board.hidden)
        ((board.hidden = true), [...HELD.keys()].forEach(i => (typeof i === "number" ? touch8(i, false) : lift(i))));
      return;
    }
    if (!board) {
      board = el("div", "");
      board.id = "eight";
      board.setAttribute("role", "group");
      board.setAttribute("aria-label", "Play it yourself");
      for (let i = 0; i < 8; i++) {
        const b = el("button", "", el("b", "", String(i + 1)), el("span", ""));
        b.type = "button";
        b.onpointerdown = e => (e.preventDefault(), b.setPointerCapture(e.pointerId), touch8(i, true));
        b.onpointerup = b.onpointercancel = () => touch8(i, false);
        board.append(b);
      }
      document.body.append(board);
    }
    const k = q.c.on + q.J.h + (q.J.key || 0);
    if (board.dataset.k !== k) {
      board.dataset.k = k;
      pads(q.J, q.c.on).forEach((p, i) => {
        const b = board.children[i],
          c = q.c.on === "drums" ? INSTR.hue(i * 5) : INSTR.hue(p);
        b.style.setProperty("--c", "rgb(" + c.map(v => (v * 255) | 0).join() + ")");
        b.lastChild.textContent = q.c.on === "drums" ? PADS[i] : ["C", "C\u266f", "D", "E\u266d", "E", "F", "F\u266f", "G", "A\u266d", "A", "B\u266d", "B"][((p % 12) + 12) % 12]; // prettier-ignore
      });
    }
    board.hidden = false;
    board.classList.toggle("rec", !!q.c.take);
    // what each is pressed with: a key's number, or a button's own sign
    const by = document.body.classList.contains("padded") ? KEYS.padKind() : "";
    if (board.dataset.by !== by) {
      board.dataset.by = by;
      const L = by ? "\u2190\u2193\u2191\u2192" + { nintendo: "YBXA", xbox: "XAYB", ps: "\u25a1\u00d7\u25b3\u25cb" }[by] : "12345678"; // prettier-ignore
      [...board.children].forEach((b, i) => (b.firstChild.textContent = L[i]));
    }
  };
  const byEar = on => {
    const q = mineIn();
    if (!q) return;
    if (on && q.c.on === "voice")
      return H.toast("Your mouth is busy. Pick an instrument first.", "Not with your voice");
    if (!on && q.c.take) keepTake(q.J, q.c);
    for (const id of [...HELD.keys()]) lift(id);
    q.c.live = on ? { L: [], done: 0, tr: null } : null;
    if (on && !plugged && H.S.jam && H.S.jam.keys) plug(true);
    q.c.next = q.c.tr = null;
    send({ a: "live", id: q.J.id, v: on ? 1 : 0 });
    if (on && !(H.S.jam && H.S.jam.ear)) {
      H.toast((document.body.classList.contains("padded") ? "The cross and the four buttons. Press a stick in for anything else." : APP.touch ? "Tap the eight pads." : "Keys 1 to 8, or press the pads.") + " They all go with the tune.", "Play what you like"); // prettier-ignore
      (H.S.jam || (H.S.jam = {})).ear = 1;
      H.keep();
    }
    fresh();
  };
  const key = e => {
    const q = mineIn(),
      n = /^Digit([1-8])$/.exec(e.code);
    if (!n || !q || !q.c.live || H.pageOpen()) return false;
    if (!e.repeat) touch8(+n[1] - 1, true, e.shiftKey ? 1 : 0.78);
    return true;
  };
  // which of the eight a controller's button is, 0 for none
  const pad = k => {
    const q = mineIn();
    // (round from the left one on either side, whatever is written on them)
    const L = KEYS.padKind() === "nintendo" ? ["w", "b", "n", "a"] : ["w", "a", "n", "b"];
    return q && q.c.live && !H.pageOpen() ? ["left", "down", "up", "right", ...L].indexOf(k) + 1 : 0;
  };
  addEventListener("keyup", e => {
    const n = /^Digit([1-8])$/.exec(e.code);
    if (n && HELD.has(+n[1] - 1)) touch8(+n[1] - 1, false);
  });

  // ---- every picture
  let calm = 0, // how long I have stood still at it
    wayed = [],
    bits = [],
    flares = { v: 0, c: [1, 0.7, 0.3] },
    pageT = 0;
  const bodies = () => [
    A.st.me,
    ...A.st.herd,
    ...LOCALS.bodies.values(),
    ...[...TOGETHER.people.values()].map(p => p.b).filter(Boolean),
  ];
  const tick = (dt, moved) => {
    T += dt;
    const now = clock();
    // (a place is given to somebody else once its friend has gone, and their clock is another)
    for (const i of CLOCKS.keys()) if (!TOGETHER.on() || !TOGETHER.people.has(i)) CLOCKS.delete(i);
    if (!TOGETHER.on() && me() === 0) for (const J of [...JAMS.values()]) if (!leads(J)) over(J);
    evening(dt);
    homeward(dt);
    const q = mineIn(),
      m = A.st.me;
    if (q && !can()) quit();
    let loud = 0;
    for (const J of [...JAMS.values()]) {
      if (!leads(J)) {
        ask(J.by);
        retime(J);
        if (!J.song) seek(J);
        // whoever led is gone: the lowest of those who are left goes on; the others wait to hear from them
        if (!TOGETHER.people.has(J.by)) {
          for (const id of [...J.crew.keys()]) if (typeof id === "number" && id !== me() && !TOGETHER.people.has(id)) leave(J, id); // prettier-ignore
          const L = [...J.crew.keys()].filter(id => typeof id === "number").sort((a, b) => a - b);
          if (L[0] === me()) lead(J);
          else if (!L.length || T - (J.last || 0) > 9) over(J);
        } else if (J.pass === me()) lead(J);
        else if (T - (J.last || 0) > 12) over(J);
        if (!JAMS.has(J.id)) continue;
      } else {
        for (const id of [...J.crew.keys()]) if (typeof id === "number" && id !== me() && !TOGETHER.people.has(id)) ((J.n++), leave(J, id)); // prettier-ignore
        if (T - (J.told || -9) > BEAT) say(J);
      }
      if (!J.song || !J.ready) continue;
      if (!leads(J) ? !TOGETHER.visiting() : true) if ((J.call = (J.call === undefined ? 2.5 : J.call) - dt) < 0) ((J.call = rnd(1.2, 2.6)), invite(J)); // prettier-ignore
      const p = pos(J);
      loud = Math.max(loud, sound(J, now));
      // once through
      const n = p < 0 ? 0 : Math.floor(p / J.song.secs);
      if (n > (J.rounds || 0)) {
        J.rounds = n;
        if (J.next && leads(J) && !J.scene && n >= (made(J.base || J.song) ? 2 : 1)) {
          goesOn(J);
          continue;
        }
        if (J.crew.has(me())) {
          const L = [...J.crew.keys()].filter(id => typeof id === "string");
          H.played(L, n, J.crew.size);
        }
        if (!J.loop && leads(J)) {
          ending(J);
          continue;
        }
      }
    }
    heardOf += ((loud > 0.02 ? Math.min(1, loud * 1.6) : 0) - heardOf) * (1 - Math.exp(-dt * 2));
    SOUND.band(heardOf);
    // hands, feet and heads
    calm = q && !moved ? calm + dt : 0;
    if (q && calm > 0.5) opens(q.c, dt);
    showPads(q);
    if (q && q.c.take && pos(q.J) - q.c.take.from >= q.J.song.secs) keepTake(q.J, q.c);
    // (who came later hears of it as well)
    if (q && q.c.live && (q.c.live.t = (q.c.live.t || 0) + dt) > 4)
      ((q.c.live.t = 0), send({ a: "live", id: q.J.id, v: 1 }));
    const was = wayed;
    wayed = [];
    const P = [...JAMS.values()].filter(J => J.song && J.ready);
    for (const J of P) {
      const p = pos(J),
        beat = beatAt(J, p);
      for (const c of J.crew.values()) {
        const b = folk(c.id);
        if (!b) continue;
        c.k = Math.min(1, c.k + dt * 2.6);
        const f = flairOf(c, p),
          mineB = c.id === me(),
          free = mineB && HEADSET.on;
        if (free) level(J, c, dt, p);
        else if (mineB) c.lev = undefined;
        if (mineB && !free && !b.act && !b.deck && calm > 0.2 && b.amp < 0.25) A.strike(b, "jam");
        if (!free && (b.act === "jam" || (b.act === "" && !b.deck))) ways(b, beat, f);
        const at = p < c.from - 0.4 ? -9 : inSong(J, p);
        c.now = { pos: at, beat, k: c.k, flair: f, vr: free || !!(b.vrAt && b.vrAt[7]) };
        if (!free) INSTR.hold(b, c.on, trackOf(J, c), c.now);
        // (now and then they do a trick by themselves)
        if (
          typeof c.id === "string" &&
          leads(J) &&
          !J.soft &&
          !c.flair &&
          p > 12 &&
          c.on !== "voice" &&
          !(J.shown > T) &&
          Math.random() < dt * 0.008
        ) {
          // (once in a while, and then nobody for a good while: it was every few seconds with a whole band)
          J.shown = T + 50;
          trick(J, c);
          send({ a: "flair", id: J.id, w: c.id, p: c.flair.from, s: c.flair.secs });
        }
      }
    }
    // whoever dances does it in time with what is played there
    let floor = false;
    for (const b of bodies()) {
      if (b.act !== "bop") continue;
      let J = null,
        d = 90;
      for (const Q of P)
        for (const id of Q.crew.keys()) {
          const o = folk(id),
            r = o ? Math.hypot(o.x - b.x, o.z - b.z) : 99;
          if (r < d) ((d = r), (J = Q));
        }
      if (J) ways(b, beatAt(J, pos(J)), 0);
      else if (
        b === m ||
        (!b.guest && ((!TOGETHER.visiting() && A.st.herd.includes(b)) || LOCALS.bodies.get(b.name) === b))
      )
        b.stop = true;
      if (b === m) floor = true;
    }
    for (const b of was)
      if (!wayed.includes(b)) {
        b.jamWays = false;
        if (b.act !== "jam" && b.act !== "bop") b.ways = undefined;
      }
    // those with nothing to do nearby get up and dance, one after the other
    if (!TOGETHER.visiting() && (idle -= dt) < 0) {
      idle = rnd(3, 8);
      const J = P.find(J => !J.soft && J.crew.size && pos(J) > 3);
      if (J) {
        const o = folk([...J.crew.keys()][0]),
          L = o ? A.st.herd.filter(b => !b.guest && !b.held && !b.talk && !b.act && !b.fishing && !b.rider && !b.inn && !b.fly && !b.up && !b.deck && !WALK.has(b.name) && !J.crew.has(b.name) && b.K.acts && b.amp < 0.2 && Math.hypot(b.x - o.x, b.z - o.z) < 45) : []; // prettier-ignore
        if (L.length) {
          const b = one(L);
          b.look = Math.atan2(J.at[0] - b.x, J.at[1] - b.z);
          A.strike(b, "bop");
          b.t = Math.max(b.t || 0, 9);
          setTimeout(() => b.act === "bop" && (b.stop = true), rnd(9000, 20000));
        }
      }
    }
    flares.v = Math.max(0, flares.v - dt * 2.2);
    for (const b of bits) {
      b.t += dt;
      b.p = add(b.p, mul(b.v, dt));
      b.v[1] += dt * 1.2;
      b.v[0] += Math.sin(b.t * 5 + b.w) * dt * 6;
    }
    bits = bits.filter(b => b.t < b.l);
    hud(q);
    karaoke(q);
    if (pageT && (pageT -= dt) <= 0) {
      pageT = 0;
      if (H.pageOpen()) H.show();
    }
    if (floor && moved) m.stop = true;
  };
  let idle = 4;
  // ---- With a headset on one makes as if one played, and then it plays: the pipe at one's mouth, a hand at the neck of the banjo and the other at its strings. Nobody has to hit a note. The more the hand moves that strums or bows the louder it is, and with the hands away it is quiet. Whoever plays all alone finds the tune where they left it
  const level = (J, c, dt, p) => {
    const to = c.near ? c.near.k : 0,
      was = c.lev ?? 0;
    c.lev = was + (to - was) * (1 - Math.exp(-dt * (to > was ? 14 : 6)));
    if (c.lev < 0.01) c.lev = 0;
    if (!to && !c.lev && leads(J) && J.crew.size === 1 && p > 0) ((J.t0 += dt), (c.next = null));
    // (the others hear it as well)
    if (Math.abs(c.lev - (c.said ?? 1)) > 0.12 && T - (c.saidT || -9) > 0.2) {
      c.said = c.lev;
      c.saidT = T;
      send({ a: "lev", id: J.id, v: Math.round(c.lev * 100) / 100 });
    }
  };
  // where my hands are on what I play, out of the last picture of it: {k: how loud}
  const touch = (c, r) => {
    const L = HEADSET.hand("left"),
      R = HEADSET.hand("right"),
      W = INSTR.belong(A.st.me, c.on),
      REACH1 = HEADSET.unit * 0.19,
      quick = h => (h ? clamp(len(h.v) / 0.9) : 0),
      // (by the clock, however many pictures a second there are)
      fade = Math.exp(-Math.max(0, T - (c.airT ?? T)) * 2.5),
      off = (h, q) => {
        if (!h || !r.P) return 99;
        const a = b3.at(r.P, q[0]),
          v = sub(b3.at(r.P, q[1]), a),
          t = clamp(b3.dot(sub(h.at, a), v) / Math.max(1e-6, b3.dot(v, v)));
        return len(sub(h.at, add(a, mul(v, t))));
      };
    c.airT = T;
    // (hands that hang have nothing to do with it, however short the body is that they hang on)
    const low = HEADSET.eyes()[1] - HEADSET.head() * 0.47,
      hangs = h => !h || h.at[1] - HEADSET.short(h === L ? "left" : "right")[1] < low;
    if (c.on === "squeezebox") {
      // (held up before one, and pumped: no air, no sound)
      if (hangs(L) || hangs(R) || len(sub(L.at, R.at)) > HEADSET.unit) return { k: 0 };
      const pull = b3.dot(sub(L.v, R.v), b3.norm(sub(L.at, R.at)));
      c.air = Math.max(clamp(Math.abs(pull) / 0.45), (c.air || 0) * fade);
      return { k: c.air > 0.12 ? 0.35 + 0.75 * c.air : 0 };
    }
    if (c.on === "voice") return { k: 1 }; // (nothing is held, and one may wave them about)
    if (c.live || /^(drums|chimes|piano|steel)$/.test(c.on)) return { k: 1 }; // (these play by themselves, and nothing has to be hit)
    if (!W) {
      // (what is blown: a hand with it at one's mouth)
      const d = Math.min(...[L, R].map(h => (h ? len(sub(h.at, r.mouth)) : 99)));
      return { k: d < REACH1 * (c.near && c.near.k ? 2.2 : 1.8) ? 1 : 0 };
    }
    // (once it plays, a hand may stray a little further before it stops)
    const more = c.near && c.near.k ? 1.4 : 1,
      a = !hangs(L) && off(L, W[0]) < REACH1 * more,
      b = !hangs(R) && off(R, W[1]) < REACH1 * more;
    // (a strum is over in a moment, and what it was lasts a little)
    c.air = Math.max(quick(R), (c.air || 0) * fade);
    return { k: a && b ? (c.on === "fiddle" ? 0.3 : 0.55) + (c.on === "fiddle" ? 0.8 : 0.55) * c.air : 0 };
  };
  // (bare: a cane is put away as long as he plays)
  const ways = (b, beat, f) => {
    b.ways = { reach: 0, glad: 0, low: 0, look: 0, lean: 0, bare: 1, clock: beat, flare: f };
    b.jamWays = true;
    wayed.push(b);
  };
  const ending = J => {
    const L = [...J.crew.keys()].map(folk).filter(Boolean),
      had = J.crew.has(me()),
      soft = J.soft;
    send({ a: "off", id: J.id });
    over(J);
    if (soft) return void (still = rnd(12, 34));
    for (const b of L) if (b === A.st.me || !b.guest) ((b.act = ""), (b.actK = 0), b.deck || A.strike(b, "cheer"), setTimeout(() => b.act === "cheer" && (b.stop = true), 2600)); // prettier-ignore
    SOUND.chime();
    if (had) H.mine();
  };
  // everything goes quiet: one is somewhere else
  const hush = () => {
    if (mineIn()) quit();
    for (const J of [...JAMS.values()]) {
      if (leads(J)) (send({ a: "off", id: J.id }), over(J));
      else for (const c of J.crew.values()) (mute(c), (c.next = null));
    }
    if (heardOf > 0) SOUND.band((heardOf = 0));
    hud(null);
    karaoke(null);
  };

  // (right before one's own eyes, with a headset on, the glow of each note would be a fog)
  const veil = out => ({ ...out, dot: (p, r, c, a, o) => out.dot(p, r * 0.3, c, a * 0.5, o) });
  const scene = (s, out, mine) => {
    const few = H.few();
    let own = null; // (what stands in the world is handed on from picture to picture: it is added to in a copy)
    for (const J of JAMS.values()) {
      if (!J.song || !J.ready) continue;
      const p = pos(J),
        beat = beatAt(J, p),
        thump = Math.exp(-(beat - Math.floor(beat)) * 5);
      let glow = null;
      for (const c of J.crew.values()) {
        const b = folk(c.id);
        if (!b || !c.now) continue;
        // (my own with a headset on: once my body is where I am, after everybody else's)
        if (!!mine !== (c.id === me() && HEADSET.on)) continue;
        const m = s.mons.find(q => q.who === b.id && q.name === b.name);
        if (!m || !m.pose || !m.pose.L) continue;
        const d = s.cam ? len(sub(s.cam.eye, [b.x, b.y, b.z])) : 0;
        if (d > 230) continue;
        if (!own) s.world = own = s.world.slice();
        const quiet = (c.lev ?? 1) < 0.08,
          r = INSTR.draw(b, m, c.on, trackOf(J, c), quiet ? Object.assign({}, c.now, { pos: -9 }) : c.now, (mesh, M) => s.world.push({ m: mesh, M, own: c.id === me() || !!J.scene }), mine ? veil(out) : out, d < (few ? 45 : 85)); // prettier-ignore
        if (mine) c.near = touch(c, r);
        // (whoever sings is seen to)
        if (c.on === "voice") {
          const o = quiet ? null : CHOIR.now(J, c, c.now.pos);
          m.pose = Object.assign({}, m.pose, { look: !o ? "mumble" : o.round ? "wow" : o.open > 0.45 ? "talk" : "happy" }); // prettier-ignore
        }
        if (quiet) continue;
        const col = INSTR.hue(r.q.g.p);
        // a note rises from it for each that is played, in the colour it has
        const key = r.q.i + ":" + Math.floor(p / J.song.secs);
        if (r.q.on && c.shown !== key && r.q.age < 0.12) {
          c.shown = key;
          if (mine) HEADSET.buzz("right", 0.12 + 0.2 * r.q.g.v, 8);
          if (bits.length < (few ? 22 : 60) && (c.on !== "drums" || r.q.i % 2 === 0)) bits.push({ p: r.tip.slice(), v: [rnd(-2, 2), rnd(5, 8), rnd(-2, 2)], c: col, t: 0, l: rnd(0.9, 1.5), w: rnd(0, 6), r: 0.75 + 0.75 * r.q.g.v }); // prettier-ignore
          if (J.at[0] === 0 && J.at[1] === 0 && c.part === 0) ((flares.v = Math.max(flares.v, 0.5 + 0.5 * r.q.g.v)), (flares.c = col)); // prettier-ignore
        }
        if (c.now.flair && !few) for (let i = 0; i < 2; i++) if (Math.random() < 0.5) bits.push({ p: add(r.tip, [rnd(-2, 2), rnd(-1, 2), rnd(-2, 2)]), v: [rnd(-7, 7), rnd(3, 11), rnd(-7, 7)], c: INSTR.hue(Math.floor(rnd(0, 12))), t: 0, l: rnd(0.4, 0.9), w: 0, r: 0.9, star: 1 }); // prettier-ignore
        // (a round of light under their feet, on the beat)
        if (!b.deck) out.dot([b.x, b.y + 0.5, b.z], 5 + 1.6 * thump, col, 0.1 + 0.16 * thump * r.hot, { s: 0, add: 1 });
        if (c.id === me() || !glow) glow = { p: r.tip, c: col, k: r.flash };
      }
      if (glow && d2(glow.p) < 120)
        out.lamp(add(glow.p, [0, 2, 0]), 22, mix(glow.c, [1, 0.8, 0.5], 0.5), 0.25 + 0.5 * glow.k);
    }
    if (mine) return;
    for (const b of bits) {
      const k = b.t / b.l;
      // (through one's own eyes a note right before them would be as large as a house)
      if (VIEW.on && len(sub(b.p, VIEW.head().at)) < 10) continue;
      out.dot(b.p, b.r * (0.5 + Math.min(1, b.t * 5) * 0.7), b.c, Math.min(1, (1 - k) * 2), { s: b.star ? 2 : 11, add: b.star ? 1 : 0.15, r: b.star ? b.t * 6 : 0.22 * Math.sin(b.t * 6 + b.w) }); // prettier-ignore
    }
    // the fire takes part
    if (flares.v > 0.02 && !H.indoors() && Math.hypot(A.st.me.x, A.st.me.z) < 130) {
      const y = A.high(0, 0);
      for (let k = 0; k < (few ? 4 : 9); k++) {
        const q = (T * 1.4 + k * 0.37) % 1;
        out.dot([Math.sin(k * 2.4) * 1.1, y + 1.4 + q * (3 + flares.v * 5), Math.cos(k * 2.4) * 1.1], (1.5 + flares.v) * (1 - q * 0.7), mix([1, 0.62, 0.2], flares.c, 0.45), 0.85 * flares.v * (1 - q), { s: 3, add: 0.8 }); // prettier-ignore
      }
      out.lamp([0, y + 6, 0], 40, mix([1.3, 0.75, 0.3], flares.c, 0.35), 0.45 * flares.v);
    }
  };
  const d2 = p => Math.hypot(p[0] - A.st.me.x, p[2] - A.st.me.z);

  // ---- the camera is whoever's who plays, all the time (Vroku, 2027-01-01: "not locked in"). Once, as they begin, it goes round to the front of them and far enough off for the band; a hand on it stops that at once, and it isn't taken again
  const TURN = 1.7;
  const opens = (c, dt) => {
    const st = A.st,
      m = st.me;
    if (c.seen === undefined) ((c.seen = 0), (c.zoom = Math.max(st.zoom, A.cv.height > A.cv.width ? 1.7 : 1.35)));
    // (and whoever looks out of their own eyes isn't turned round at all: it was half a circle)
    if (c.seen >= TURN || VIEW.on || m.deck || H.pageOpen() || (c.seen > 0 && H.now() - A.touch() < c.seen)) return void (c.seen = c.seen < TURN && !H.pageOpen() ? TURN : c.seen); // prettier-ignore
    c.seen += dt;
    const k = 1 - Math.exp(-dt * 3.4);
    st.yaw += turn(m.yaw + 0.4 - st.yaw) * k;
    st.pitch += (0.3 - st.pitch) * k;
    st.zoom += (c.zoom - st.zoom) * k;
  };

  // ---- what the buttons say. While I play they are mine: a trick, another part, and putting it away
  const offer = () => {
    const q = mineIn();
    if (!q) return null;
    // (one button; the others fold out of it, as everywhere on foot)
    return { act: ["Show off", flair], fish: null, deck: null, rest: [["Drop it", () => drop(q.J)], ...(q.c.live ? [...(leads(q.J) ? [[q.c.take ? "Stop recording" : "Record it", take]] : []), ["Let it play by itself", () => byEar(false)]] : []), ["The band", () => H.page()], ["Put it away", quit]] }; // prettier-ignore
  };
  const others = () => {
    if (mineIn()) return [];
    const J = near();
    if (!J) return [];
    const L = [];
    if (can()) L.push(["Join in: " + J.song.title.slice(0, 26), () => join(J)]);
    if (can() && !A.st.me.deck && A.st.me.act !== "bop") L.push(["Dance", () => A.strike(A.st.me, "bop")]);
    return L;
  };

  // ---- the line over the picture: my own part goes by, each note a block, and what is at the mark is played now
  let strip = null,
    g2 = null,
    head = null,
    said = "";
  // the words to sing along to: of whoever sings near me, and of what I play if it has any. What has been sung is lit
  let lyric = null,
    lit = "";
  const WORDED = new WeakMap(),
    worded = p => {
      if (!WORDED.has(p)) WORDED.set(p, p.on !== "drums" && p.notes.some(n => n.w));
      return WORDED.get(p);
    };
  const karaoke = q => {
    if (!strip) return;
    if (!lyric) {
      lyric = el("div");
      lyric.id = "lyric";
      lyric.setAttribute("aria-hidden", "true");
      strip.after(lyric);
    }
    let J = q && q.J,
      c = q && q.c;
    const sings = J => [...J.crew.values()].find(c => c.on === "voice" && worded(J.song.parts[c.part]) && folk(c.id));
    if (!J)
      for (const o of JAMS.values()) {
        const w = o.song && o.ready && sings(o),
          b = w && folk(w.id);
        if (b && Math.hypot(b.x - A.st.me.x, b.z - A.st.me.z) < 62) ((J = o), (c = w));
      }
    else if (J.song && !(c.on === "voice" && worded(J.song.parts[c.part]))) c = sings(J) || { part: Math.max(0, J.song.parts.findIndex(worded)) }; // prettier-ignore
    const p = J && J.song ? pos(J) : -9,
      L = p < -0.7 || H.pageOpen() ? null : CHOIR.line(J, c.part, Math.max(p, 0) % J.song.secs, Math.max(0, Math.floor(p / J.song.secs))); // prettier-ignore
    const k = L ? L.k + ":" + L.i : "";
    if (k === lit) return;
    const same1 = L && lit.startsWith(L.k + ":");
    lit = k;
    lyric.hidden = !L;
    if (!L) return;
    if (!same1) lyric.replaceChildren(...L.L.map(([w, space]) => el("span", "", (space ? " " : "") + w)));
    [...lyric.children].forEach((o, i) => o.classList.toggle("sung", i < L.i));
  };
  const hud = q => {
    if (!strip) return;
    const on = !!q && !!q.J.song && !H.pageOpen();
    if (strip.hidden === on) {
      strip.hidden = !on;
      document.body.classList.toggle("jamming", on);
    }
    if (!on) return;
    const { J, c } = q,
      S = J.song,
      p = pos(J),
      s = p < 0 ? p : p % S.secs,
      W = 220,
      Hh = 30,
      X = 44,
      wide = 26, // pixels to a second,
      // (what it is called, only while it begins)
      t = p < 4 ? S.title : "";
    if (t !== said) {
      head.textContent = said = t;
      head.hidden = !t;
    }
    g2.clearRect(0, 0, W, Hh);
    const row = (n, part, mineToo) => {
      const N = part.notes,
        tr = trackOf(J, mineToo ? c : { part: n, on: part.on });
      const lo = tr.lo,
        k = Math.max(5, tr.hi - lo);
      for (const from of p >= S.secs || s > 2 ? [s, s - S.secs] : [s]) {
        let a = 0,
          b = N.length;
        const t0 = from - X / wide - 2;
        while (a < b) {
          const m = (a + b) >> 1;
          if (N[m][0] < t0) a = m + 1;
          else b = m;
        }
        for (; a < N.length; a++) {
          const x = X + (N[a][0] - from) * wide;
          if (x > W) break;
          const l = Math.max(2, Math.round(N[a][1] * wide) - 1),
            y = Math.round(Hh - 5 - ((N[a][2] - lo) / k) * (Hh - 9)),
            now = x <= X && x + l >= X - 1;
          if (mineToo) {
            const h = INSTR.hue(N[a][2]);
            g2.globalAlpha = x + l < X ? 0.35 : 1;
            g2.fillStyle = now ? "#fff" : "rgb(" + h.map(v => (v * 255) | 0).join() + ")";
            g2.fillRect(Math.round(x), y - (now ? 1 : 0), l, now ? 4 : 3);
          } else {
            g2.globalAlpha = 0.16;
            g2.fillStyle = "#fff";
            g2.fillRect(Math.round(x), y, l, 1);
          }
        }
      }
    };
    for (const [n, part] of S.parts.entries()) if (n !== c.part && part.on !== "drums" && [...J.crew.values()].some(q => q.part === n)) row(n, part, false); // prettier-ignore
    row(c.part, S.parts[c.part], true);
    g2.globalAlpha = 0.9;
    g2.fillStyle = "#ffc62e";
    g2.fillRect(X, 0, 1, Hh);
    // how far through it
    g2.globalAlpha = 0.25;
    g2.fillStyle = "#fff";
    g2.fillRect(0, Hh - 1, W, 1);
    g2.globalAlpha = 1;
    g2.fillStyle = "#ffc62e";
    g2.fillRect(0, Hh - 1, Math.round(W * clamp(s / S.secs)), 1);
    if (p < 0) {
      const gap = S.beats.length > 1 ? S.beats[1][0] - S.beats[0][0] : 0.5,
        n = Math.ceil((S.beats[0][0] - p) / gap - 0.001);
      g2.fillStyle = "#fff";
      for (let i = 0; i < Math.min(4, n); i++) g2.fillRect(6 + i * 8, 12, 5, 5);
    }
  };

  // ---- the page
  const fresh = () => (pageT = pageT || 0.12);
  const roll = part => {
    // (a part in small: all of its notes at once)
    const c = document.createElement("canvas"),
      W = (c.width = 120),
      h = (c.height = 18),
      g = c.getContext("2d"),
      N = part.notes,
      lo = Math.min(...N.map(n => n[2])),
      hi = Math.max(lo + 6, ...N.map(n => n[2])),
      secs = Math.min(24, Math.max(4, ...N.slice(-1).map(n => n[0] + n[1])));
    for (const n of N) {
      if (n[0] > secs) break;
      const q = INSTR.hue(n[2]).map(v => (v * 215) | 0);
      g.fillStyle = "rgb(" + q.join() + ")";
      g.fillRect(
        (n[0] / secs) * W,
        h - 3 - ((n[2] - lo) / (hi - lo)) * (h - 4),
        Math.max(1.5, (n[1] / secs) * W - 1),
        2,
      );
    }
    c.className = "roll";
    c.setAttribute("aria-hidden", "true");
    return c;
  };
  const btn = (c, k, f, ...L) => {
    const b = el("button", c, ...L);
    b.type = "button";
    b.dataset.k = k;
    b.onclick = () => (SOUND.pop(), f());
    return b;
  };
  const seg = (name, L, at, f) => {
    const d = el("div", "seg");
    d.setAttribute("role", "group");
    d.setAttribute("aria-label", name);
    for (const [t, v] of L) {
      const b = btn("", name + t, () => f(v), t);
      b.setAttribute("aria-pressed", v === at);
      d.append(b);
    }
    return d;
  };
  let pasting = false,
    asking = "";
  const again = () => H.show();
  const page = p => {
    const was = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.k : "";
    const q = mineIn(),
      J = q ? q.J : near();
    p.classList.add("tunes");
    // (the row of people stays where it was pushed to)
    const old = document.querySelector("#page .ones"),
      at = old ? old.scrollLeft : ones;
    setTimeout(() => {
      const e = p.querySelector(".ones");
      if (e) ((e.scrollLeft = at), (e.onscroll = () => (ones = e.scrollLeft)));
    });
    if (J && J.song) playing(p, J, q && q.c);
    else {
      if (J) p.append(el("p", "", "Somebody is playing. Their tune is still on its way to you."));
      choosing(p);
    }
    if (was) for (const e of p.querySelectorAll("[data-k]")) if (e.dataset.k === was) setTimeout(() => e.isConnected && e.focus({ preventScroll: true })); // prettier-ignore
  };
  const tools = (at, f) =>
    el(
      "div",
      "grid gear",
      ...INSTR.KINDS.map(k => {
        const b = btn("it", "on" + k.id, () => f(k.id), INSTR.icon(k.id), el("b", "", k.name));
        b.title = k.text;
        b.setAttribute("aria-pressed", k.id === at);
        b.classList.toggle("on", k.id === at);
        return b;
      }),
    );
  // ---- the band: a row for each part, with who plays it and on what. One of them is open, and there both are chosen
  let ones = 0,
    row = -1,
    view = "band"; // (before it begins: the band, the tunes, or looking for more)
  const FACES = [];
  let facing = 0;
  // (a picture of somebody is drawn when it is first wanted, one after another, so that the page is there at once)
  const face = n => {
    const u = el("img", "face");
    u.alt = "";
    if (ICONS.has(n, 48)) u.src = ICONS.icon(n, 48);
    else {
      FACES.push([u, n]);
      facing = facing || setTimeout(faces, 30);
    }
    return u;
  };
  const faces = () => {
    facing = 0;
    const q = FACES.shift();
    if (q && q[0].isConnected) q[0].src = ICONS.icon(q[1], 48);
    if (FACES.length) facing = setTimeout(faces, q && q[0].isConnected ? 16 : 0);
  };
  // (for one's own ears: nobody else hears a difference)
  const loudness = (d, S, i) => {
    const q = mineIn(),
      J = (q && q.J) || near() || (pick && { h: pick.h, w: pick.w });
    if (!J) return;
    if (q && leads(q.J) && S.parts[i].layer) d.append(el("div", "row", btn("", "untake", () => (untake(q.J, S.parts[i].layer), again()), "Take this part out"))); // prettier-ignore
    d.append(
      el("h4", "", "How loud, for you"),
      seg("How loud, for you", [["Off", 0], ["Soft", 0.45], ["Normal", 1], ["Loud", 1.7]], levelOf(J, i), v => (LEVELS.set(J.h + ":" + J.w + ":" + i, v), again())), // prettier-ignore
    );
  };
  // where it is, and a press on it goes there
  const time = s => Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0");
  const going = J => {
    const S = J.song,
      r = el("input", "going"),
      a = el("span", ""),
      b = el("span", "", time(S.secs));
    Object.assign(r, { type: "range", min: 0, max: 1, step: 0.001 });
    r.setAttribute("aria-label", "Where in the tune");
    let held = false,
      away = 0;
    const now = () => {
      // (it is put on the page a moment after it is made)
      if (!r.isConnected && ++away > 8) return clearInterval(timer);
      const p = Math.max(0, pos(J)) % S.secs;
      if (!held) ((r.value = p / S.secs), (a.textContent = time(p)));
    };
    const timer = setInterval(now, 250);
    now();
    r.oninput = () => ((held = true), (a.textContent = time(r.value * S.secs)));
    r.onchange = () => (jump(J, +r.value), (held = false));
    return el("div", "where", a, r, b);
  };
  const keySeg = (at, f) => {
    const t = at ? (at > 0 ? "+" : "\u2212") + Math.abs(at) : "As written";
    return el("div", "keyrow", el("b", "", "Key"), btn("", "keydown", () => f(Math.max(-6, at - 1)), "Lower"), el("span", "", t), btn("", "keyup", () => f(Math.min(6, at + 1)), "Higher")); // prettier-ignore
  };
  const styles = (at, f) =>
    el(
      "div",
      "chips styles",
      ...[["", "As written"], ...Object.entries(ABC.STYLES).map(([k, q]) => [k, q.name])].map(([v, t]) => {
        const b = btn("chip", "style" + v, () => f(v), t);
        b.setAttribute("aria-pressed", v === (at || ""));
        return b;
      }),
    );
  // of: for a part {who: "me", a name, "-", "", or a friend's number, on, note}; put(part, who, on); may: whether one may choose
  const band = (S, of, put, may) =>
    el(
      "div",
      "band",
      ...S.parts.map((t, i) => {
        const q = of(i),
          name = q.who === "me" ? "You" : q.who === "-" ? "Nobody" : q.who === "" ? "Anybody" : called(q.who),
          on = q.on || (typeof q.who === "string" && q.who && !/^(me|-)$/.test(q.who) ? usual(S, i, q.who) : t.on),
          b = btn(
            "role",
            "role" + i,
            () => ((row = row === i ? -1 : i), again()),
            el("span", "what", el("b", "", t.name), roll(t)),
            el("span", "who", q.who && !/^(me|-)$/.test(q.who) && typeof q.who === "string" ? face(q.who) : q.who === "me" ? face(A.st.me.name) : el("i", "sign", q.who === "-" ? "\u2013" : q.who === "" ? "?" : "\u266a"), el("span", "", el("b", "", name), q.note ? el("i", "", q.note) : null)), // prettier-ignore
            q.who === "-" ? el("span", "with") : el("span", "with", INSTR.icon(on), el("i", "", INSTR.NAME[on])),
          ),
          d = el("div", "chair" + (q.who === "me" ? " mine" : q.who === "-" ? " out" : ""), b);
        b.setAttribute("aria-expanded", row === i);
        if (row !== i) return d;
        const open = may(i);
        if (open !== true) return (d.append(typeof open === "string" ? el("p", "", open) : open), loudness(d, S, i), d); // prettier-ignore
        const one = (who, text, pic) => {
          const e = btn("one", "who" + i + who, () => put(i, who, who === "me" ? "" : q.who === who ? q.on : ""), pic, el("span", "", text)); // prettier-ignore
          e.setAttribute("aria-pressed", q.who === who);
          return e;
        };
        d.append(
          el("h4", "", "Who plays it"),
          el(
            "div",
            "ones",
            one("me", "You", face(A.st.me.name)),
            one("", "Anybody", el("i", "sign", "?")),
            one("-", "Nobody", el("i", "sign", "\u2013")),
            ...askable()
              .slice(0, 40)
              .map(b => one(b.name, H.cap(H.name(b.name)), face(b.name))),
          ),
        );
        if (q.who !== "-")
          d.append(
            el("h4", "", "On what"),
            tools(on, k => put(i, q.who, k)),
          );
        loudness(d, S, i);
        return d;
      }),
    );
  const playing = (p, J, c) => {
    const S = J.song,
      lead = leads(J);
    p.append(el("div", "nowon", el("b", "", S.title), el("span", "", (S.by ? S.by + " \u00b7 " : "") + (c ? "playing now" : "you come in with the next bar"))), going(J), c ? styles(J.style, v => (leads(J) ? (inStyle(J, v), changed(J)) : tell(J.by, { a: "do", id: J.id, z: v }), again())) : ""); // prettier-ignore
    const of = i => {
        const m = [...J.crew.values()].find(q => q.part === i),
          w = wants(J, i);
        if (m) return { who: m.id === me() ? "me" : m.id, on: m.on };
        const k = [...WALK].find(([, w]) => w.J === J && w.part === i && !w.there);
        if (k) return { who: k[0], on: k[1].on, note: "on the way" };
        return { who: w.who, on: w.on, note: w.who && w.who !== "-" ? "asked for" : "" };
      },
      put = (i, who, on) => {
        const was = of(i);
        if (who === "me")
          join(J, i, on || (was.who === "me" ? was.on : /^(drums|voice)$/.test(S.parts[i].on) || !c || c.on === "drums" ? undefined : c.on)); // prettier-ignore
        else {
          // (I can't play nothing: whoever gives their own part away takes another)
          if (was.who === "me") {
            const L = S.parts.map((_, k) => k).filter(k => k !== i && ["", "-"].includes(of(k).who));
            if (!L.length) return H.toast("Every other part is taken. Free one of them first.", "You need a part too");
            join(J, L[0]);
          }
          assign(J, i, who, on);
        }
        again();
      };
    p.append(
      band(S, of, put, i => {
        const w = of(i).who;
        if (typeof w === "number") return called(w) + " plays this one.";
        if (lead || w === "me") return true;
        return btn("go", "take" + i, () => (join(J, i), again()), c ? "Take this part" : "Play this part");
      }),
    );
    if (!c) return p.append(el("p", "", "Open a part to play it."));
    if (!lead) p.append(el("p", "", "Whoever began this tune says who else plays."));
    p.append(
      el("h3", "", "The tune"),
      el(
        "div",
        "row",
        btn("", "midi", () => asMidi(S), "Save as MIDI"),
        btn("", "book", () => inBook(J), "Put it in the song book"),
      ),
      keySeg(J.key || 0, v => (leads(J) ? (inKey(J, v), changed(J)) : tell(J.by, { a: "do", id: J.id, y: v }), again())), // prettier-ignore
      lead ? seg("Parts nobody plays", [["Hear all parts", true], ["Only who plays", false]], !!J.fill, v => ((J.fill = v), changed(J), again())) : "", // prettier-ignore
      seg("Speed", SPEEDS, J.speed, v => tempo(J, v)),
      seg(
        "At the end",
        [
          ["Play it again", 1],
          ["On to the next", 2],
          ["Stop", 0],
        ],
        J.next ? 2 : J.loop ? 1 : 0,
        v => {
          if (leads(J)) ((J.loop = !!v), (J.next = v === 2), changed(J));
          else tell(J.by, { a: "do", id: J.id, l: v });
          // (the next time round is never cut off in the middle: it stops where this one ends)
          J.loop = !!v;
          J.next = v === 2;
          again();
        },
      ),
      el("h3", "", "If you'd rather play yourself"),
      el(
        "div",
        "row",
        btn("", "ear", () => (byEar(!c.live), again()), c.live ? "Let it play by itself" : "Give me the notes"),
        lead ? btn("", "take", () => (take(), c.take ? H.shut() : again()), c.take ? "Stop recording" : "Record what I play") : "", // prettier-ignore
        btn("", "plug", () => plug(), "Use a MIDI keyboard"),
      ), // prettier-ignore
      el("div", "foot", btn("", "other", () => (quit(), (view = "tunes"), again()), "Another tune"), btn("go", "away", () => (quit(), H.shut()), "Stop playing")), // prettier-ignore
    );
  };
  // ---- tunes out of the net. The Session lets others look through its tunes (thesession.org/api), and hands them over in ABC: only what one typed goes there, and only when one asks. The other places are for going to, and bringing a file back from
  const SITES = [
      ["Mutopia", "https://www.mutopiaproject.org", "Classical music anybody may use and share"],
      ["Kunst der Fuge", "https://www.kunstderfuge.com", "Thousands of classical MIDI files"],
      ["Piano-midi.de", "http://www.piano-midi.de", "Piano pieces, played with feeling"],
      ["abcnotation.com", "https://abcnotation.com", "Folk tunes of all the world, in ABC"],
    ],
    METRES = { jig: "6/8", "slip jig": "9/8", slide: "12/8", reel: "4/4", hornpipe: "4/4", strathspey: "4/4", barndance: "4/4", march: "4/4", polka: "2/4", waltz: "3/4", mazurka: "3/4", "three-two": "3/2" }, // prettier-ignore
    PACES = { jig: 168, "slip jig": 168, slide: 174, reel: 192, hornpipe: 152, strathspey: 120, barndance: 152, march: 144, polka: 132, waltz: 138, mazurka: 138, "three-two": 168 }; // prettier-ignore
  let net = null, // {q, from, L: what was found, say, busy, page, more}
    from = "midi";
  // BitMidi lets any page look through its files and hands them over (its answers say so: access-control-allow-origin). One file at a time, for whoever asked for it, into their own song book
  const bitmidi = async (path, as) => {
    const c = new AbortController(),
      t = setTimeout(() => c.abort(), 15000);
    try {
      const r = await fetch("https://bitmidi.com/" + path, { signal: c.signal, credentials: "omit", referrerPolicy: "no-referrer" }); // prettier-ignore
      if (!r.ok) throw Error(r.status);
      return await r[as]();
    } finally {
      clearTimeout(t);
    }
  };
  const session = async path => {
    const c = new AbortController(),
      t = setTimeout(() => c.abort(), 12000);
    try {
      const r = await fetch("https://thesession.org/" + path, { signal: c.signal, credentials: "omit", referrerPolicy: "no-referrer" }); // prettier-ignore
      if (!r.ok) throw Error(r.status);
      return await r.json();
    } finally {
      clearTimeout(t);
    }
  };
  const look = async (q, page = 0) => {
    const had = page && net ? net.L : [],
      w = (net = { q, from, L: had, say: "Looking\u2026", busy: true, page });
    again();
    try {
      if (from === "midi") {
        const o = (await bitmidi("api/midi/search?q=" + encodeURIComponent(q) + "&page=" + page, "json")).result || {},
          L = (Array.isArray(o.results) ? o.results : []).filter(t => t && typeof t.name === "string" && /^\/uploads\/\d{1,9}\.mid$/.test(t.downloadUrl)); // prettier-ignore
        w.L = had.concat(L.map(t => ({ id: "m" + /\d+/.exec(t.downloadUrl)[0], name: t.name.replace(/\.(mid|midi|kar)$/i, "").replace(/_+/g, " ").slice(0, 80), file: t.downloadUrl.slice(1), type: "" }))); // prettier-ignore
        w.more = L.length >= 15 && page < 9;
      } else {
        const o = await session("tunes/search?format=json&perpage=12&q=" + encodeURIComponent(q));
        w.L = (Array.isArray(o.tunes) ? o.tunes : []).filter(t => t && Number.isInteger(t.id) && typeof t.name === "string").slice(0, 12).map(t => ({ id: t.id, name: t.name.slice(0, 60), type: String(t.type || "").slice(0, 20) })); // prettier-ignore
      }
      w.say = w.L.length ? "" : "Nothing by that name there. Try one word of it.";
    } catch (e) {
      w.say = (from === "midi" ? "BitMidi" : "The Session") + " didn't answer. Are you online?";
    }
    w.busy = false;
    if (net === w) again();
  };
  const fetched = async t => {
    const w = net;
    if (!w || w.busy) return;
    w.busy = true;
    w.say = "Fetching " + t.name + "\u2026";
    again();
    let ok = false;
    try {
      if (t.file) {
        const d = await bitmidi(t.file, "arrayBuffer");
        if (d.byteLength > MIDI.MOST.bytes || !MIDI.is(d.slice(0, 64))) throw Error("no MIDI");
        const text = MIDI.read(d, t.name);
        if (text.length > ABC.MOST.letters) H.toast("There's more in it than fits in the song book.", "Too long");
        else ok = bring(text, t.name);
      } else {
        const o = await session("tunes/" + t.id + "?format=json"),
          s = Array.isArray(o.settings) && o.settings.find(s => s && typeof s.abc === "string"),
          type = String(o.type || t.type);
        // (as one line each, or what it says would be read as more than one thing)
        const line = (v, n) =>
          String(v || "")
            .replace(/[\r\n%]/g, " ")
            .slice(0, n);
        if (s) ok = bring(["X:1", "T:" + line(o.name || t.name, 60), "C:trad., from thesession.org", "M:" + (METRES[type] || "4/4"), "L:1/8", "Q:1/4=" + (PACES[type] || 160), "K:" + line(s.key, 12), s.abc.slice(0, 20000).replace(/!\s*(?=\r?\n|$)/g, "").replace(/\r/g, "")].join("\n"), t.name); // prettier-ignore
      }
      w.say = "";
    } catch (e) {
      w.say = t.file ? "I couldn't read that one. Another version of it may do." : "The Session didn't hand it over. Try again in a moment."; // prettier-ignore
    }
    w.busy = false;
    if (ok) ((view = "band"), (row = -1), H.toast("It's in your song book.", t.name));
    again();
  };
  // VGMusic is glad of links to its pages and asks for none to its files (its FAQ), and lets no other page read them: so one goes there, and brings the file back
  const SHELVES = [["NES", "console/nintendo/nes"], ["SNES", "console/nintendo/snes"], ["Nintendo 64", "console/nintendo/n64"], ["Game Boy", "console/nintendo/gameboy"], ["GBA", "console/nintendo/gba"], ["DS", "console/nintendo/ds"], ["GameCube", "console/nintendo/gamecube"], ["Wii", "console/nintendo/wii"], ["Mega Drive", "console/sega/genesis"], ["Master System", "console/sega/master"], ["Saturn", "console/sega/saturn"], ["Dreamcast", "console/sega/dreamcast"], ["PlayStation", "console/sony/ps1"], ["PlayStation 2", "console/sony/ps2"], ["Neo Geo", "console/snk/neogeo"], ["Amiga", "computer/commodore/amiga"], ["C64", "computer/commodore/commodore"], ["Windows", "computer/microsoft/windows"], ["Arcade", "other/miscellaneous/arcade"]]; // prettier-ignore
  const link = (u, c, ...k) => {
    const a = el("a", c, ...k);
    a.href = u;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    return a;
  };
  const finding = p => {
    const i = el("input", "find"),
      midi = from === "midi",
      go = () => i.value.trim() && look(i.value.trim().slice(0, 60));
    i.type = "search";
    i.dataset.k = "find";
    i.placeholder = midi ? "A song, a game, whoever wrote it\u2026" : "Cooley's, Drowsy Maggie\u2026";
    i.value = net ? net.q : "";
    i.setAttribute("aria-label", midi ? "Look for a MIDI file on BitMidi" : "Look for a tune on The Session");
    i.onkeydown = e => {
      e.stopPropagation();
      if (e.key === "Enter") go();
    };
    p.append(
      seg("Where to look", [["MIDI files", "midi"], ["Folk tunes", "folk"]], from, v => ((from = v), (net = null), again())), // prettier-ignore
      el("div", "row", i, btn("go", "look", go, "Look")),
      el("p", "", midi ? "Over 100,000 files at BitMidi, many from games. Press one and it's in your song book. Only what you type goes there, and whose music it is, is for you to mind." : "The folk tunes of The Session (thesession.org). Only what you type goes there."), // prettier-ignore
    );
    if (net && net.say) p.append(el("p", "said", net.say));
    if (net && net.L.length) p.append(el("div", "tunelist found", ...net.L.map(t => btn("tune", "net" + t.id, () => fetched(t), el("b", "", t.name), t.type ? el("span", "", t.type) : null)))); // prettier-ignore
    if (net && net.more && !net.busy) p.append(btn("", "more", () => look(net.q, net.page + 1), "More"));
    p.append(
      el("h3", "", "VGMusic"),
      el("p", "", "Game music made by fans since 1996, over 30,000 files. Pick a machine, save the file you like there, and load it here."), // prettier-ignore
      el("div", "chips", ...SHELVES.map(([n, u]) => link("https://www.vgmusic.com/music/" + u + "/", "chip", n))),
      loading(),
      el("h3", "", "Other places"),
      el("div", "tunelist", ...SITES.map(([n, u, t]) => link(u, "tune", el("b", "", n), el("span", "", t)))),
    );
  };
  // (what was written for voices is sung, whatever one played before)
  const fits = (S, on) => (S.parts[0].on === "voice" ? "" : on);
  // one's own band, kept: who plays what sort of part on what. For another tune each gets the part of that name, or one on the same instrument, or whichever is left
  const usuals = (S, C) => {
    const s = H.S.jam && Array.isArray(H.S.jam.band) ? H.S.jam.band.filter(q => Array.isArray(q) && known(q[1])).slice(0, 8) : [], // prettier-ignore
      cast = Object.keys(C).filter(k => C[k].who && C[k].who !== "-");
    const L = [];
    if (s.length && !cast.length)
      L.push(
        btn("", "mine", () => {
          const left = S.parts.map((_, i) => i).filter(i => i !== pick.p && !C[i]);
          const give = (i, q) => ((C[i] = { who: q[1], on: INSTR.has(q[2]) ? q[2] : "" }), left.splice(left.indexOf(i), 1));
          const late = [];
          for (const q of s) {
            const i = left.find(i => S.parts[i].name === q[0]);
            i === undefined ? late.push(q) : give(i, q);
          }
          for (const q of late) {
            const i = left.find(i => S.parts[i].on === q[2]) ?? left.find(i => (S.parts[i].on === "drums") === (q[2] === "drums")); // prettier-ignore
            if (i !== undefined) give(i, q);
          }
          again();
        }, "My usual band"), // prettier-ignore
      );
    if (cast.length)
      L.push(
        btn("", "keepband", () => {
          (H.S.jam || (H.S.jam = {})).band = cast.map(k => [S.parts[k].name, C[k].who, C[k].on || usual(S, +k, C[k].who)]); // prettier-ignore
          H.keep();
          H.toast("They're there for the next tune: press My usual band.", "That's your band");
        }, "Keep this band"), // prettier-ignore
      );
    return L;
  };
  // a file of one's own: with a button, or let fall on the page
  const taken = async f => {
    if (!f) return;
    const name = f.name.replace(/\.[^.]*$/, "").slice(0, 60),
      in1 = ok => ok && ((view = "band"), (row = -1), again());
    try {
      if (MIDI.is(await f.slice(0, 64).arrayBuffer())) {
        if (f.size > MIDI.MOST.bytes) return H.toast("Up to 3 MB, please.", "Too big");
        const t = MIDI.read(await f.arrayBuffer(), name.replace(/[_-]+/g, " "));
        if (t.length > ABC.MOST.letters) return H.toast("There's more in it than fits in the song book.", "Too long"); // prettier-ignore
        return in1(bring(t, name));
      }
    } catch (e) {
      return H.toast("It begins like a MIDI file, but I can't make sense of it.", "That isn't a tune I can read");
    }
    if (f.size > ABC.MOST.letters * 2) return H.toast("That's more than a book of tunes. Up to 400 KB, please.", "Too big"); // prettier-ignore
    try {
      in1(bring(await f.text(), name));
    } catch (e) {
      H.toast("Your browser wouldn't hand it over. Copy what's in it, and paste it here.", "It wouldn't open");
    }
  };
  const loading = () => {
    const file = el("input");
    file.type = "file";
    file.accept = ".abc,.txt,.mid,.midi,.kar,.rmi,text/plain,text/vnd.abc,audio/midi,audio/x-midi";
    file.hidden = true;
    file.onchange = () => taken(file.files[0]);
    return el("div", "row", btn("", "load", () => file.click(), "Load MIDI or ABC"), btn("", "paste", () => ((pasting = !pasting), (view = "tunes"), again()), "Paste ABC"), file); // prettier-ignore
  };
  const choosing = p => {
    const S = chosen(),
      b = BOOK.get(pick.h),
      C = pick.cast || (pick.cast = {});
    if (!S.parts[pick.p]) pick.p = 0;
    p.ondragover = e => e.preventDefault();
    p.ondrop = e => (e.preventDefault(), taken(e.dataTransfer.files[0]));
    const line = (t, name, own) => {
      const h = sum(t),
        q = btn("tune", "t" + h, () => ((pick = { h: know(t).h, w: 0, p: 0, on: fits(know(t).songs[0], pick.on || (INSTR.has((H.S.jam || {}).on) ? H.S.jam.on : "")), v: pick.v, l: pick.l }), (asking = ""), (view = "band"), (row = -1), again()), el("b", "", name)); // prettier-ignore
      q.setAttribute("aria-pressed", h === pick.h);
      q.classList.toggle("on", h === pick.h);
      if (!own) return q;
      const x = btn("bin", "x" + h, () => {
        if (asking !== h) return ((asking = h), again());
        asking = "";
        mine = mine.filter(o => sum(o.t) !== h);
        shelve();
        if (pick.h === h) pick = null;
        again();
      }, asking === h ? "Sure?" : "Remove"); // prettier-ignore
      x.setAttribute("aria-label", "Remove " + name);
      return el("div", "own", q, x);
    };
    p.append(seg("What to do", [["The band", "band"], ["Tunes", "tunes"], ["Find more", "find"]], view, v => ((view = v), again()))); // prettier-ignore
    if (view === "find") return finding(p);
    if (view === "tunes") {
      p.append(loading());
      if (pasting) {
        const t = el("textarea", "code");
        t.rows = 7;
        t.placeholder = "X:1\nT:My tune\nK:G\nGABc d2d2 | \u2026";
        t.setAttribute("aria-label", "A tune in ABC");
        t.spellcheck = false;
        p.append(t, el("div", "row", btn("go", "use", () => { if (bring(t.value)) ((pasting = false), (view = "band"), again()); }, "Use this"))); // prettier-ignore
        setTimeout(() => t.isConnected && t.focus());
      }
      const mine = shelf();
      if (mine.length) p.append(el("h3", "", "Yours"), el("div", "tunelist", ...mine.map(q => line(q.t, q.n, true))));
      p.append(
        el("h3", "", "Make something up"),
        el(
          "p",
          "",
          "Pick a mood, and the band makes up a tune on the spot. It's a new one every time, and when it ends the next one comes.",
        ),
        el("div", "chips", ...TAKES.MOODS.map(([id, t]) => btn("chip", "mood" + id, () => {
          const b = know(TAKES.mood(id));
          pick = { ...(pick || {}), h: b.h, w: 0, p: 0, l: 2, cast: {}, on: INSTR.has((H.S.jam || {}).on) && H.S.jam.on !== "drums" ? H.S.jam.on : "piano" };
          view = "band";
          again();
        }, t))), // prettier-ignore
      );
      p.append(el("h3", "", "Of the isles"), el("div", "tunelist", ...TUNES.map(t => line(t, know(t).songs[0].title))));
      return;
    }
    p.append(el("div", "nowon", el("b", "", S.title), el("span", "", (S.by ? S.by + " \u00b7 " : "") + Math.floor(S.secs / 60) + ":" + String(Math.round(S.secs % 60)).padStart(2, "0")), btn("", "change", () => ((view = "tunes"), again()), "Change"))); // prettier-ignore
    if (b.songs.length > 1) {
      const s = el("select");
      s.setAttribute("aria-label", "Which tune in the file");
      b.songs.forEach((q, i) =>
        s.append(Object.assign(el("option", "", q.title), { value: i, selected: i === pick.w })),
      );
      s.onchange = () => ((pick.w = +s.value), (pick.p = 0), (pick.cast = {}), again());
      p.append(el("label", "set", el("span", "", "There are " + b.songs.length + " tunes in it"), s));
    }
    const of = i => (i === pick.p ? { who: "me", on: pick.on || S.parts[i].on } : C[i] || { who: "", on: "" }),
      mineTo = i => {
        pick.p = i;
        delete C[i];
        pick.on = S.parts[i].on === "drums" ? "drums" : pick.on === "drums" ? "" : pick.on;
      };
    p.append(
      styles(pick.style, v => ((pick.style = v), (pick.p = 0), (pick.on = fits(chosen(), pick.on)), again())),
      band(
        S,
        of,
        (i, who, on) => {
          if (who === "me") {
            if (i !== pick.p) mineTo(i);
            if (on) pick.on = on;
          } else {
            if (i === pick.p) {
              const k = S.parts.findIndex((_, k) => k !== i && !(C[k] && C[k].who && C[k].who !== "-"));
              if (k < 0) return H.toast("Every other part is taken. Free one of them first.", "You need a part too");
              mineTo(k);
            }
            for (const k in C) if (who && who !== "-" && C[k].who === who) delete C[k];
            C[i] = { who, on };
          }
          again();
        },
        () => true,
      ),
      el("div", "row", ...usuals(S, C)),
      el("h3", "", "How it goes"),
      keySeg(pick.key || 0, v => ((pick.key = v), again())),
      seg("Parts nobody plays", [["Hear all parts", true], ["Only who plays", false]], pick.fill !== false, v => ((pick.fill = v), again())), // prettier-ignore
      seg("Speed", SPEEDS, pick.v || 1, v => ((pick.v = v), again())),
      seg(
        "At the end",
        [
          ["Play it again", 1],
          ["On to the next", 2],
          ["Stop", 0],
        ],
        pick.l ?? 1,
        v => ((pick.l = v), again()),
      ),
      el("div", "foot", btn("go", "go1", begin, "Start playing")),
    );
  };

  // for a scene (tools/stage): who lives here plays a tune, {name: [part by its name or number, on what]}, from so many seconds into it on, and nobody else comes. Without a tune it is over
  const perform = (title, cast = {}, { from = 0, speed = 1, at, style = "" } = {}) => {
    for (const J of [...JAMS.values()]) if (leads(J)) (send({ a: "off", id: J.id }), over(J));
    if (!title) return 0;
    const b = [...TUNES, ...shelf().map(q => q.t)].map(know).find(b => b && b.songs[0].title === title) || know(title);
    if (!b) throw Error("no tune called " + title);
    const song = tuneOf(b, 0, style),
      who = Object.keys(cast).map(folk),
      mid = k => who.reduce((a, b) => a + b[k], 0) / who.length,
      J = { id: "scene" + Math.random().toString(36).slice(2, 8), by: me(), n: 1, h: b.h, w: 0, style, song, speed, loop: false, ready: true, soft: false, scene: true, crew: new Map(), at: at || [mid("x"), mid("z")], fire: false, t0: BAND.time(clock()) + 0.6 - from / speed, clicked: 99, rounds: 0, call: 1e9 }; // prettier-ignore
    JAMS.set(J.id, J);
    for (const [n, [part, on]] of Object.entries(cast)) {
      const i = typeof part === "number" ? part : song.parts.findIndex(p => p.name === part);
      if (!song.parts[i]) throw Error("no part called " + part + ": " + song.parts.map(p => p.name).join(", "));
      member(J, n, i, on || song.parts[i].on, from);
    }
    changed(J);
    heardOf = 1;
    return (song.secs - from) / speed;
  };
  return {
    perform,
    start: h => {
      H = h;
      A = h.api;
      INSTR.start(h);
      strip = $("jam");
      if (strip) {
        head = strip.querySelector("span");
        g2 = strip.querySelector("canvas").getContext("2d");
      }
    },
    tick,
    key,
    pad,
    byEar,
    take,
    heardKey,
    get live() {
      const q = mineIn();
      return !!(q && q.c.live);
    },
    get taking() {
      return taking();
    },
    // the same part, and whatever is being played by ear, on something else
    swapTo: on => {
      const q = mineIn();
      if (q && INSTR.has(on)) join(q.J, q.c.part, on);
    },
    drop: () => drop((mineIn() || {}).J),
    scene,
    offer,
    others,
    page,
    heard,
    hush,
    quit,
    flair,
    begin,
    join,
    pickUp,
    // what I play, or ""; how loud just now
    get playing() {
      const q = mineIn();
      return q ? q.c.on : "";
    },
    get level() {
      const q = mineIn();
      return q ? (q.c.lev ?? 1) : 0;
    },
    byFire: () => H.byFire(),
    bring,
    holds,
    live,
    near,
    seatPlaying,
    seatCanJoin: b => !!seatTarget(b),
    seatJoin,
    seatLeave,
    // do I play?
    get on() {
      return !!mineIn();
    },
    // have I recorded something that is still chosen and isn't in the song book? It is gone when the page loads again
    get unkept() {
      return !!took && !!pick && pick.h === took && !stored(took);
    },
    // is there anything of it to be heard here?
    get loud() {
      return heardOf > 0.05;
    },
    // for a film and for a look at it: another clock, and what is going on
    clock: f => (clock = f),
    get all() {
      return JAMS;
    },
    pos,
    beatAt,
    mineIn,
    LIKES,
    walk: WALK,
  };
})();
