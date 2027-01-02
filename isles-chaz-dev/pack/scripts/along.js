// The same isles on several of my devices: a code, as a QR code, a link or typed in, joins two of them once, and from then on whichever is played hands the isles on to the others by itself. They lie in between at a small service of ours (tools/saves/), sealed here with that code, which is never sent: whoever keeps them can't read them, and without the code nobody gets them back.
//   ALONG.open              is this offered here? Only in the dev builds online, for now
//   ALONG.due               somebody has come by a link of mine: the page for it is shown, and no title
//   ALONG.page(p)           the page in the book; ALONG.part(): the button to it, for Settings and for the first page
//   ALONG.start(h)          isles.js, once the isles are there. ALONG.check() and .push() for a script
// NOTHING IS WRITTEN OVER THAT ISN'T KNOWN TO BE OLDER. "isles.along" beside a save says which one the service had last when the two were the same (rev), and whether anything was played here since (mine). Newer there and not played here: it is taken over. Played here and not newer there: it is handed on. Both: what can't be spent twice is joined (`joined`), and where that isn't enough whoever plays is asked, and the one they don't go on with stays, as isles of its own beside these.
// The service takes a save only onto the one it was made from, so two devices at once can't lose each other's either. mark: the number of a handing on that went out and wasn't heard of again: by it a device knows its own.
// What a save says of the device (DEVICE) stays on the device. Not in it either: the pictures of the album, packs as files (a save opens without them and waits for them), and the keys of agents.
//
// HOW THEY GO: as a constellation of engrams (Chaz, 2026-12-31). A sealed map, and pieces that are sealed each by itself; only those that changed are sent. The save itself stays as it is: it is taken apart here on the way out (`apart`) and put together on the way in (`whole`).
//   the map   {form: 1, wide, build: {commit, version}, played, has: [entry, ...]}
//   an entry  {kind: "engram", id, form: 1, lies: where its piece lies at the service}, or one that only points at what isn't in here, a pack or a module somebody else keeps, or an engram that lives elsewhere: {kind: "pack", id, key: its author's open key, n: that version or a newer one, hash: "sha256:…" over the text as it is stored, at: [where it may be found]}. kind and id are always there, the rest as far as it is known
//   id        for life. "isle": the engram of the isle itself, all that the place remembers: the land, the bag, the days. "greenhorn:cog": Cog's on Greenhorn Isle, as "pack:thing" in packs.js. "city", "above", "below": mine in those worlds
//   form      the number of how a piece is written. It goes up whenever a version that is out can't read what is written now
// WHAT THIS VERSION DOESN'T KNOW IT KEEPS: an entry of another kind, a higher form, or one that points somewhere, stays as it came in the save (S.odd: [{e: the entry, v: what its piece held}]), goes along again with everything else, and is said on the page. Nothing is fetched or run because an entry points at it. This version writes no `at`: where a pack is followed is the device's own business (courier.js).
// The isle's engram is one piece on purpose. Whoever plays changes the land, the bag and the days at once, and a coin is out of the bag because a lamp stands on the land: put together from two devices there could be both, or neither. So where both were played one isle goes on, unless all of that was changed on one of the two only. The engrams of Greenhorn Isle trade with nothing outside it: of those each goes on that was played, wherever that was (`choose`). City, Above and Below pay in and out of the bag, and go with the isle.
// WHERE BOTH WERE PLAYED each part of the save, a name right under it, is held against what it was when the two were last the same (`parts` in "isles.along": a digest of each). Three sorts:
//   JOIN      grows and is never spent: the book of fish, who came by, first times, best scores, the log. These are joined. Nothing is paid out twice by that: whatever was paid stands in the rest, and the rest comes from one device
//   SMALL     where one stands, the clock, the weather, which shells of this tide are picked up (what they came to is in the purse): no reason to ask anybody
//   the rest  trades with each other: the land, the bag, boats, critters, the worlds, and every part nobody has thought of yet. It comes from the one device that changed it, all of it. If both did, whoever plays is asked
// Before that both are put by as they were ("isles.along.joins", the last three), and the page gives them back as isles of their own. No room for that: no joining, one is asked.
"use strict";
const ALONG = (() => {
  const AT = "https://isles-saves.myrgic.com/saves/",
    WAS = "isles.along.was",
    KEPT = "isles.along",
    JOINS = "isles.along.joins", // [{at, mine, theirs}], the newest first: two saves as text
    FORM = 1, // (of the map and of each piece. A map with a higher one is left alone, and so is a save with more steps behind it than this version knows)
    WORLDS = ["city", "above", "below"],
    ENGRAMS = 50, // (as many go by themselves, the rest with the isle; the service takes 64 pieces)
    STEP = 2048, // (each piece is filled up to a round size, so that from outside one sees little of how much is in it)
    BESIDE = ["isles.name", "isles.key", "isles.songs"], // (the door's key goes along, so that the link friends have is good on each)
    DEVICE = ["dots", "dots0", "gfx", "detail", "ink", "retro", "light", "view", "mix", "sound", "tune", "voice", "scroll", "pad", "padSwap", "minimap", "mirror", "buzz", "vrTall", "vrGlow", "vrFine", "vrBy", "vrBody", "vrFace", "vrLine", "vrShow", "vrSize", "osc", "padJump", "leaf"], // prettier-ignore
    LETTERS = "0123456789ABCDEFGHJKMNPQRSTVWXYZ", // (nothing that is read for something else)
    HASH = /#along=([\w-]+)/,
    here = ENVIRONMENT.here,
    open = location.origin === "https://myrgic.com" && !!here && ["shared-dev", "personal-dev"].includes(here.id) && !!(globalThis.crypto && crypto.subtle), // prettier-ignore
    EVERY = 12e4, // (as often is it handed on while somebody plays)
    STALE = 6e4, // (after that long without a stir or a look, somebody may have played elsewhere)
    ROOM = 2e7, // (as much may come unpacked, all together)
    down = new Set(), // the keys and fingers that are down
    text = new TextEncoder();
  const PLACE = ["at", "boat", "fleet"], // (where I am and where my boats lie: always from the same device, or somebody stands on an island without one)
    SMALL = ["beach", "last", "clock", "weather", "winter", "closeups", "run", "sight", "paper", "aside", "reel", "locoHead", "locoLast"]; // prettier-ignore
  let H = null,
    wide = 0, // (how many steps this version's saves have: OLDSAVES. Not known until the isles are there)
    looked = 0, // when it was last known what the service has
    stirs = 0,
    heard = 0, // when a key or a finger was last pressed
    asking = false, // a first stir waits for an answer from there
    both = null, // {rev, q}: played there and here
    newer = false,
    how = "", // what the page says of it
    off = false, // (this page is on its way out)
    shown = false, // (the code is only seen once somebody has asked for it)
    came = null;

  // ---- the code, and what is made of it
  const plain = t => {
      const m = HASH.exec(String(t)),
        c = (m ? m[1] : String(t)).toUpperCase().replace(/[\s-]/g, "").replace(/O/g, "0").replace(/[IL]/g, "1");
      return c.length === 16 && [...c].every(a => LETTERS.includes(a)) ? c : "";
    },
    pretty = c => c.match(/.{4}/g).join("-"),
    hex = b => [...new Uint8Array(b)].map(v => v.toString(16).padStart(2, "0")).join(""),
    dice = n => crypto.getRandomValues(new Uint8Array(n)),
    make = () => [...dice(16)].map(v => LETTERS[v & 31]).join(""),
    link = c => location.origin + location.pathname + "#along=" + c;
  // (each build has its own: isles from a newer one could be more than an older one understands)
  const keys = async code => {
    const k = await crypto.subtle.importKey("raw", text.encode(code), "HKDF", false, ["deriveBits", "deriveKey"]),
      by = what => ({ name: "HKDF", hash: "SHA-256", salt: text.encode("isles-along"), info: text.encode(what + "|" + here.id) }); // prettier-ignore
    return {
      id: hex(await crypto.subtle.deriveBits(by("id"), k, 128)),
      token: hex(await crypto.subtle.deriveBits(by("token"), k, 256)),
      seal: await crypto.subtle.deriveKey(by("seal"), k, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]), // prettier-ignore
    };
  };
  // (no more than fits in a browser's storage a few times over: what comes could unpack without end)
  const through = async (b, S, left = { n: ROOM }) => {
    const L = [];
    for (const r = new Blob([b]).stream().pipeThrough(new S("gzip")).getReader(); ;) {
      const { done, value } = await r.read();
      if (done) break;
      if ((left.n -= value.length) < 0) throw (r.cancel().catch(() => {}), new Error("too much"));
      L.push(value);
    }
    return new Uint8Array(await new Blob(L).arrayBuffer());
  };
  // a piece: packed or not, how long it is, then itself, filled up with nothing. as: what it is, so that one can't be passed off as another
  const seal = async (k, q, as) => {
    let b = text.encode(JSON.stringify(q)),
      packed = 0;
    if (globalThis.CompressionStream) ((b = await through(b, CompressionStream)), (packed = 1));
    const full = new Uint8Array(Math.ceil((b.length + 5) / STEP) * STEP);
    full[0] = packed;
    new DataView(full.buffer).setUint32(1, b.length);
    full.set(b, 5);
    const iv = dice(12),
      c = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: text.encode(as) }, k.seal, full)), // prettier-ignore
      all = new Uint8Array(12 + c.length);
    all.set(iv);
    all.set(c, 12);
    let t = "";
    for (let i = 0; i < all.length; i += 0x8000) t += String.fromCharCode(...all.subarray(i, i + 0x8000));
    return btoa(t).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  };
  const unseal = async (k, t, as, left) => {
    const all = Uint8Array.from(atob(t.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0)),
      full = new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: all.slice(0, 12), additionalData: text.encode(as) }, k.seal, all.slice(12))); // prettier-ignore
    let b = full.slice(5, 5 + new DataView(full.buffer).getUint32(1));
    if (full[0]) b = await through(b, DecompressionStream, left);
    return JSON.parse(new TextDecoder().decode(b));
  };
  const thing = o => !!o && typeof o === "object" && !Array.isArray(o),
    named = e => e.kind + " " + e.id + (e.form > 1 ? " " + e.form : ""),
    // an engram that is in here and that this version can read
    ours = o => o.e.kind === "engram" && o.e.form === FORM && thing(o.v),
    digest = async v => hex(await crypto.subtle.digest("SHA-256", text.encode(JSON.stringify(v)))).slice(0, 24),
    odd = S => (Array.isArray(S.odd) ? S.odd.filter(o => o && thing(o.e)) : []);

  // ---- a save taken apart: [{e: an entry, v: what its piece holds}], those that point somewhere without v
  const apart = (save, beside) => {
    const { odd: _, album, ...S } = save,
      L = [];
    for (const k of DEVICE) delete S[k];
    if (thing(S.greenhorn) && thing(S.greenhorn.who)) {
      const rest = {};
      for (const [w, v] of Object.entries(S.greenhorn.who))
        if (L.length < ENGRAMS && thing(v)) L.push({ e: { kind: "engram", id: "greenhorn:" + w, form: FORM }, v });
        else rest[w] = v;
      S.greenhorn = { ...S.greenhorn, who: rest };
    }
    for (const w of WORLDS)
      if (thing(S[w])) {
        L.push({ e: { kind: "engram", id: w, form: FORM }, v: S[w] });
        delete S[w];
      }
    const on = Array.isArray(S.packs) ? S.packs : [],
      here = PACKS.list.filter(q => on.includes(q.pack.id));
    for (const q of here) L.push({ e: { kind: "pack", id: q.pack.id, name: q.pack.name, ...(q.pack.seal && { key: q.pack.seal.key, n: q.pack.seal.n }) }, text: PACKS.textOf(q) }); // prettier-ignore
    // (a pack that is on and isn't on this device is said as it came; one that was turned off is let go)
    const mine = new Set(L.map(o => named(o.e)));
    L.push(...odd(save).filter(({ e }) => !mine.has(named(e)) && (e.kind !== "pack" || on.includes(e.id))));
    L.unshift(
      { e: { kind: "engram", id: "isle", form: FORM }, v: S },
      { e: { kind: "door", id: "door", form: FORM }, v: beside },
    );
    // (as it is this moment, and not as it will be when something here has been waited for)
    return JSON.parse(JSON.stringify(L));
  };
  // and together again: {save, beside}, or null if there is no isle in it that this version can read
  const whole = L => {
    const isle = L.find(o => ours(o) && o.e.id === "isle"),
      door = L.find(o => named(o.e) === "door door");
    if (!isle) return null;
    const save = { ...isle.v },
      left = [];
    for (const o of L) {
      const { e, v } = o,
        w = /^greenhorn:(.+)$/s.exec(e.id);
      if (o === isle || o === door) continue;
      if (!ours(o)) left.push(o);
      else if (w && w[1] !== "__proto__") {
        const G = thing(save.greenhorn) ? save.greenhorn : {};
        save.greenhorn = { ...G, who: { ...(thing(G.who) ? G.who : {}), [w[1]]: v } };
      } else if (WORLDS.includes(e.id)) save[e.id] = v;
      else left.push(o);
    }
    if (left.length) save.odd = left;
    else delete save.odd;
    return { save, beside: door && thing(door.v) ? door.v : {} };
  };
  // ---- both were played: what can be joined, and how. a goes before b where there is no telling
  const number = v => typeof v === "number" && Number.isFinite(v),
    most = (a, b) => (number(a) && number(b) ? Math.max(a, b) : (a ?? b)),
    // (a time: 0 is none yet)
    least = (a, b) => (number(a) && number(b) ? (a && b ? Math.min(a, b) : a || b) : (a ?? b)),
    each = f => (a, b) => {
      if (!thing(a) || !thing(b)) return a ?? b;
      const out = { ...a };
      for (const k of Object.keys(b)) if (k !== "__proto__") out[k] = Object.hasOwn(a, k) ? f(a[k], b[k], k) : b[k];
      return out;
    },
    score = each(most),
    timed = each((a, b, k) =>
      k === "best" || k === "ways" ? (thing(a) ? each(least)(a, b) : least(a, b)) : most(a, b),
    ),
    JOIN = {
      fish: each((a, b) => {
        if (!thing(a) || !thing(b)) return a ?? b;
        const top = b.best > a.best ? b : a;
        return { ...b, ...a, n: most(a.n, b.n), best: top.best, by: top.by, first: least(a.first, b.first) };
      }),
      met: each((a, b) => (thing(a) && thing(b) ? { ...b, ...a, n: most(a.n, b.n), first: least(a.first, b.first) } : (a ?? b))), // prettier-ignore
      have: each(most),
      firsts: each(most),
      bonds: each(most),
      sighted: (a, b) => (Array.isArray(a) && Array.isArray(b) ? [...new Set([...b, ...a])] : (a ?? b)),
      log: (a, b) => {
        if (!Array.isArray(a) || !Array.isArray(b)) return a ?? b;
        const L = new Map([...a, ...b].map(q => [JSON.stringify(q), q]));
        return [...L.values()].sort((p, q) => q[0] - p[0]).slice(0, 60);
      },
      archery: score,
      surf: score,
      stones: score,
      sled: score,
      tag: score,
      raced: timed,
      rowed: timed,
      sky: timed,
      sought: timed,
    };
  // (the same whichever way round its names were written)
  const even = v =>
    Array.isArray(v)
      ? v.map(even)
      : thing(v)
        ? Object.fromEntries(Object.keys(v).sort().map(k => [k, even(v[k])])) // prettier-ignore
        : v;
  const vacant = v => v === null || (typeof v === "object" && Object.values(v).every(vacant));
  // the parts of a save as they are held against each other, {name: what counts of it}: without what is the device's, and what goes by itself (`apiece`) or is said by each device in its own way
  const counted = save => {
    const q = JSON.parse(JSON.stringify(save)),
      kinds = [q.boat, ...(Array.isArray(q.fleet) ? q.fleet : [])].map(b => (Array.isArray(b) ? b[3] : null));
    for (const k of [...DEVICE, ...PLACE, "album"]) delete q[k];
    if (thing(q.greenhorn)) delete q.greenhorn.who;
    // (what a new day or tide lays out by itself, and a meal wearing off. Whatever one got by it is in the pantry, the purse or the count beside it)
    if (thing(q.more)) {
      for (const k of ["day", "tide", "shaken", "got", "buff", "tick"]) delete q.more[k];
      if (thing(q.more.errands)) q.more.errands = q.more.errands.n || undefined;
    }
    q.odd = odd(save).filter(o => o.e.kind !== "pack").map(o => JSON.stringify(even(o))).sort(); // prettier-ignore
    q.boats = kinds.filter(Boolean).sort();
    // (a part that was only laid out, with nothing in it yet, is as good as none: the jar for critters)
    for (const k of Object.keys(q)) if (vacant(q[k])) delete q[k];
    return q;
  };
  const partsOf = async save =>
    Object.fromEntries(
      await Promise.all(Object.entries(counted(save)).map(async ([k, v]) => [k, (await digest(even(v))).slice(0, 12)])),
    );
  const joins = () => {
    try {
      const L = JSON.parse(localStorage.getItem(SLOTS.at(JOINS)));
      return Array.isArray(L) ? L.filter(q => q && typeof q.mine === "string" && typeof q.theirs === "string") : [];
    } catch (e) {
      return [];
    }
  };
  // as many of them as there is room for, and some over: the isles themselves need it more. false: not even the first, and then it is as it was
  const putBy = L => {
    const k = SLOTS.at(JOINS),
      had = localStorage.getItem(k);
    for (; L.length; L = L.slice(0, -1))
      try {
        const t = JSON.stringify(L);
        if (t.length > 6e5) continue;
        localStorage.setItem(k, t + " ".repeat(2e5));
        localStorage.setItem(k, t);
        return true;
      } catch (e) {}
    try {
      if (had) localStorage.setItem(k, had);
    } catch (e) {}
    return false;
  };

  // what came, opened: the map with save, beside, L (its pieces) and known: {the name of a piece: [where it lies, its digest]}. It throws where a piece is missing or can't be read
  const unpack = async (k, r) => {
    const left = { n: ROOM },
      map = await unseal(k, r.map, "map", left);
    if (map.form !== FORM) return { ...map, tooNew: true };
    if (map.has.length > 500 || new Set(map.has.map(e => e.lies).filter(Boolean)).size < map.has.filter(e => e.lies).length) throw new Error("no such map"); // prettier-ignore
    const known = {},
      L = await Promise.all(
        map.has.map(async ({ lies, ...e }) => {
          if (typeof lies !== "string") return { e };
          const v = await unseal(k, r.pieces[lies], named(e), left);
          known[named(e)] = [lies, await digest(v)];
          return { e, v };
        }),
      ),
      q = whole(L);
    return q ? { ...map, ...q, L, known, parts: await partsOf(q.save) } : { ...map, tooNew: true };
  };
  // [status, what it says]; 0: it can't be reached
  const ask = async (k, method, more = "", body) => {
    const end = new AbortController(),
      late = setTimeout(() => end.abort(), 20000),
      sent = body && JSON.stringify(body);
    try {
      const r = await fetch(AT + k.id + more, {
        method,
        headers: { authorization: "Bearer " + k.token, ...(sent && { "content-type": "application/json" }) },
        body: sent,
        credentials: "omit",
        referrerPolicy: "no-referrer",
        cache: "no-store",
        signal: end.signal,
        // (it still arrives when the page is shut; browsers allow that for so much and no more)
        keepalive: !!sent && sent.length < 6e4,
      });
      return [r.status, await r.json().catch(() => ({}))];
    } catch (e) {
      return [0, {}];
    } finally {
      clearTimeout(late);
    }
  };

  // ---- what is known here of these isles: {code, rev, mine, mark, at: when they were the same, played, known: {the name of a piece: [where it lies, its digest]}, sent: the same for what went out under mark, parts: the digest of each part of the save when they were the same, partsSent}
  const state = (id = SLOTS.on) => {
      try {
        const q = JSON.parse(localStorage.getItem(SLOTS.at(KEPT, id)));
        return q && plain(q.code) === q.code && Number.isSafeInteger(q.rev) ? q : null;
      } catch (e) {
        return null;
      }
    },
    // (where there is no room it stays as it was: whoever depends on it looks)
    keepState = q => {
      try {
        SLOTS.put(KEPT, JSON.stringify(q));
      } catch (e) {}
    },
    set = o => {
      const q = state();
      if (q && SLOTS.same()) keepState({ ...q, ...o });
    },
    forget = () => {
      if (SLOTS.same()) localStorage.removeItem(SLOTS.at(KEPT));
      both = null;
      newer = shown = false;
    },
    linked = () => open && !off && SLOTS.same() && state();
  // two tabs with the same isles take turns
  let line = Promise.resolve();
  const turn = f =>
    navigator.locks ? navigator.locks.request("isles.along." + SLOTS.on, f) : (line = line.then(f, f)); // prettier-ignore

  // is whoever plays in the middle of something that the save doesn't know of, so that loading the page again would throw it away? An island or a character that is being made, a race, a battle
  const WAIT = "What was played on your other device comes in here once you have finished what you are at.";
  // (not the first evening: that goes on for days, and is in the save)
  const busy = () =>
    !!H &&
    (!!MADE.unfinished ||
      JAM.unkept ||
      SAILRACE.on ||
      DOING.is("table game away rings studio counter boats arrival carry"));
  const wait = () => {
    const t = JAM.unkept && !JAM.on ? "What was played on your other device comes in here once the tune you recorded is in the song book. Play it and put it there, or choose another one." : WAIT; // prettier-ignore
    if (how !== t) H.toast(t, "Your other devices");
    how = t;
    return "later";
  };
  const company = () => !!H && (TOGETHER.visiting() || TOGETHER.on());
  const beside = () => Object.fromEntries(BESIDE.map(n => [n, localStorage.getItem(SLOTS.at(n))]));
  // what goes along of these isles: {map, put, keep} for the service, and known, for when it has them
  const packed = async (k, st) => {
    const was = st.known || {},
      known = {},
      put = {},
      keep = [],
      // (as it is written down, for that is all of it)
      S = saved(),
      L = apart(S, beside()),
      map = {
        form: FORM,
        rev: st.rev + 1, // (so that an old one can't be shown as a new one)
        wide: S.wide || 0,
        build: ENGINE.pack.build || {},
        played: st.played || Date.now(),
        has: [],
      };
    for (const { e, v, text: t } of L) {
      if (v === undefined) {
        map.has.push(t ? { ...e, hash: "sha256:" + hex(await crypto.subtle.digest("SHA-256", text.encode(t))) } : e);
        continue;
      }
      const n = named(e),
        d = await digest(v);
      if (Object.hasOwn(was, n) && was[n][1] === d) keep.push((known[n] = was[n])[0]);
      else put[(known[n] = [hex(dice(8)), d])[0]] = await seal(k, v, n);
      map.has.push({ ...e, lies: known[n][0] });
    }
    return { known, parts: await partsOf(S), body: { map: await seal(k, map, "map"), put, keep } };
  };
  const tooNew = q => q.tooNew || !(q.wide <= wide);
  // An older version loses whatever it doesn't know inside of what it does (a boat that is new, a thing that was put out). So one that is no longer what lies at its own address leaves alone what another version wrote: loading it again is all it takes
  const stale = async q => {
    const mine = (ENGINE.pack.build || {}).commit;
    if (!mine || !q.build || q.build.commit === mine) return false;
    try {
      const r = await fetch("pack/pack.json", { cache: "no-store" });
      return r.ok && ((await r.json()).build || {}).commit !== mine;
    } catch (e) {
      return false; // (it lies nowhere, or can't be asked: then the steps of the save have to do)
    }
  };
  const sound = q => !!q.save && typeof q.save === "object" && q.save.v === 1 && !!q.save.fish;
  // isles that came, put where a number of mine is. own: what the device says there. It throws where there is no room, and then all is as it was
  const lay = (id, q, st, own = {}) => {
    const all = {
        [SLOTS.KEY]: JSON.stringify({ ...q.save, album: [], ...own }),
        ...Object.fromEntries(BESIDE.map(k => [k, (q.beside || {})[k]])),
        [KEPT]: st && JSON.stringify(st),
      },
      write = (k, v) =>
        typeof v === "string" ? localStorage.setItem(SLOTS.at(k, id), v) : localStorage.removeItem(SLOTS.at(k, id)),
      was = Object.keys(all).map(k => [k, localStorage.getItem(SLOTS.at(k, id))]);
    try {
      for (const [k, v] of Object.entries(all)) write(k, v);
    } catch (e) {
      // (first what takes up room goes, and then all of it comes back)
      for (const [k] of was) localStorage.removeItem(SLOTS.at(k, id));
      for (const [k, v] of was) write(k, v);
      throw e;
    }
  };
  const mineOf = S => Object.fromEntries(DEVICE.filter(k => S && S[k] !== undefined).map(k => [k, S[k]]));
  const saved = () => {
    try {
      return JSON.parse(localStorage.getItem(SLOTS.at(SLOTS.KEY))) || {};
    } catch (e) {
      return {};
    }
  };
  const again = () => {
    off = true;
    H ? H.reload() : location.reload();
  };
  // the newer ones from there take the place of these. Those that were here are kept until the next time, if there is room (WAS): something may have come of the last key by itself, a walk or a sail, after they were handed on
  const over = (q, rev, st, mine = 0, word = "") => {
    const had = localStorage.getItem(SLOTS.at(SLOTS.KEY)),
      { album } = saved();
    lay(
      SLOTS.on,
      q,
      { code: st.code, rev, mine, mark: "", at: Date.now(), played: q.played, known: q.known, parts: q.parts },
      // (the pictures lie in the save where the browser has no drawer for them)
      { ...mineOf(saved()), ...(Array.isArray(album) && { album }) },
    );
    try {
      localStorage.removeItem(SLOTS.at(WAS));
      if (!mine && had && !both) localStorage.setItem(SLOTS.at(WAS), had);
    } catch (e) {}
    SLOTS.renew(); // (another tab that has the old ones open is not to write them back)
    try {
      SLOTS.choose(SLOTS.on);
      sessionStorage.setItem("isles.along.came", word || (!both && localStorage.getItem(SLOTS.at(WAS)) ? "kept" : "1"));
    } catch (e) {}
    again();
  };
  const FULL = "There is no room for them in this browser. Save some isles to a file, then delete them here.",
    JOINED = ["What you did on your other device is in here as well now. How both were before is kept under Settings, You, Your other devices.", "Your isles are joined"], // prettier-ignore
    MANY = "That is as many isles as fit in this browser. Save some to a file, then delete them here.";

  // ---- is there something newer? "same", "over" (it is being taken over), "both", "later", "gone", "newer" or "off"
  const look = async () => {
    const st = linked();
    if (!st) return "off";
    const k = await keys(st.code),
      [n, r] = await ask(k, "GET", "?rev=" + st.rev);
    if (!linked() || state().code !== st.code) return "off";
    if (n === 404) {
      if (!st.rev) return "same"; // (it was never there yet)
      forget();
      how = "The copy between your devices was deleted. These isles stay here, by themselves.";
      if (H) H.toast(how, "Your other devices");
      return "gone";
    }
    if (n !== 200) return "later";
    looked = Date.now();
    if (r.rev === st.rev || (st.mark && r.mark === st.mark)) {
      // (the last one is my own: it had arrived after all)
      set({ rev: r.rev, mark: "", at: Date.now(), ...(r.rev !== st.rev && { known: st.sent || {}, parts: st.partsSent }), sent: undefined, partsSent: undefined }); // prettier-ignore
      both = null;
      return "same";
    }
    let q;
    try {
      q = await unpack(k, r);
    } catch (e) {
      how = "What came from your other device can't be read. Nothing here was changed.";
      return "later";
    }
    if (!linked() || state().code !== st.code) return "off";
    if (!wide && typeof OLDSAVES !== "undefined") wide = OLDSAVES.WIDE;
    // (still loading. Online the game comes in pieces, and what it is made from is known last of all; `greet` looks again)
    if (!wide || !ENGINE.pack) {
      looked = 0; // (there is something newer: a first stir still waits for the answer)
      return "later";
    }
    if (tooNew(q) || !sound(q) || (await stale(q))) {
      newer = true;
      return "newer";
    }
    newer = false;
    if (q.rev !== undefined && q.rev !== r.rev) {
      how = "What came from your other device can't be read. Nothing here was changed.";
      return "later";
    }
    if (H && !H.settling()) H.keep();
    if (!linked()) return "off";
    if (state().mine) {
      if (!H) {
        looked = 0; // (joined or asked about once the isles are there: `greet`)
        return "later";
      }
      if (company()) {
        how = "Once your friends have gone, what was played on your other device comes in here.";
        return "later";
      }
      const a = await join(q, r.rev, st);
      if (a) return a;
      both = { rev: r.rev, q };
      return "both";
    }
    if (company()) return "later";
    if (busy()) return wait();
    try {
      over(q, r.rev, st);
      return "over";
    } catch (e) {
      how = FULL;
      return "later";
    }
  };
  // both were played. "over", "joined", "later", or "" where whoever plays has to be asked
  const join = async (q, rev, st, go = 3) => {
    const was = st.parts,
      S = saved(),
      said = S => {
        const { last, ...v } = counted(S);
        return JSON.stringify([v, (S.greenhorn || {}).who]);
      },
      many = S => Object.keys((S.greenhorn || {}).who || {}).length > ENGRAMS;
    // (isles with other steps behind them aren't held against each other)
    if (!thing(was) || S.wide !== q.save.wide || many(S) || many(q.save)) return "";
    const mine = await partsOf(S),
      theirs = q.parts,
      L = apart(S, beside()),
      some = await apiece(L, q, st),
      // (the engrams that are held against each other by themselves: whoever was played on Greenhorn Isle, and what lies beside the save, my name and the key of my door)
      alone = id => /^(engram greenhorn:|door door$)/.test(id),
      mineOnes = L.filter(o => alone(named(o.e)) && o.v !== undefined),
      hers = Object.fromEntries(await Promise.all(mineOnes.map(async o => [named(o.e), await digest(o.v)]))),
      had = id => ((st.known || {})[id] || [])[1],
      there = id => (q.known[id] || [])[1],
      door = "door door",
      // (also where both came to the same: twenty-six shells here and there may have been won twice)
      moved = [mine, theirs].map(p =>
        [...new Set([...Object.keys(p), ...Object.keys(was)])].filter(
          k => p[k] !== was[k] && !Object.hasOwn(JOIN, k) && !SMALL.includes(k),
        ),
      );
    if (hers[door] !== had(door)) moved[0].push(door);
    if (there(door) !== had(door)) moved[1].push(door);
    if (moved[0].length && moved[1].length) return "";
    // (somebody who was played on both)
    for (const id of new Set([...Object.keys(hers), ...Object.keys(q.known).filter(alone)]))
      if (hers[id] !== there(id) && hers[id] !== had(id) && there(id) !== had(id)) return "";
    if (!linked() || state().code !== st.code) return "off";
    // (somebody plays on while this is worked out: then it is looked at again)
    if (!H.keep() || company()) return "";
    if (said(saved()) !== said(S)) return go ? join(q, rev, st, go - 1) : "";
    if (moved[1].length && (busy() || !["", "along"].includes(BOOK.at()))) return wait();
    const own = localStorage.getItem(SLOTS.at(SLOTS.KEY)),
      before = localStorage.getItem(SLOTS.at(JOINS));
    if (!putBy([{ at: Date.now(), mine: own, theirs: JSON.stringify({ ...q.save, album: [] }) }, ...joins()].slice(0, 3))) return ""; // prettier-ignore
    if (moved[1].length) {
      const save = JSON.parse(JSON.stringify(q.save));
      for (const [k, f] of Object.entries(JOIN)) {
        const v = f(save[k], S[k]);
        if (v !== undefined) save[k] = v;
      }
      for (const k of SMALL) if (mine[k] !== was[k] && theirs[k] === was[k] && S[k] !== undefined) save[k] = S[k];
      wear(save, some, true);
      try {
        over({ ...q, save }, rev, st, 1, "joined");
      } catch (e) {
        localStorage.removeItem(SLOTS.at(JOINS));
        try {
          if (before) localStorage.setItem(SLOTS.at(JOINS), before);
        } catch (e) {}
        return "";
      }
      return "over";
    }
    // (into the isles as they are open here, so that nothing has to load again)
    const T = JSON.parse(JSON.stringify(q.save));
    for (const [k, f] of Object.entries(JOIN)) {
      const v = f(H.S[k], T[k]);
      if (v === undefined) continue;
      if (thing(v) && thing(H.S[k])) Object.assign(H.S[k], v);
      else H.S[k] = v;
    }
    for (const k of SMALL) if (k !== "last" && theirs[k] !== was[k] && mine[k] === was[k] && T[k] !== undefined) H.S[k] = T[k]; // prettier-ignore
    wear(H.S, some, false);
    LESSONS.anew(); // (whoever stands on Greenhorn Isle goes on with the one that came)
    both = null;
    set({ rev, mark: "", mine: 1, known: q.known, parts: q.parts });
    H.keep();
    H.toast(...JOINED);
    return "joined";
  };
  const hand = async () => {
    let st = linked();
    if (!st || !H || H.settling() || both || newer || !st.mine) return "off";
    if (!((H.S.wide || 0) <= wide)) return "off";
    if (st.mark) {
      const a = await look();
      if (a !== "same" && a !== "joined") return a;
      st = linked();
      if (!st) return "off";
    }
    let kept = H.keep();
    if (!kept && linked() && localStorage.getItem(SLOTS.at(WAS))) {
      // (what was put aside is the first to make room)
      localStorage.removeItem(SLOTS.at(WAS));
      kept = H.keep();
    }
    if (!kept && linked() && localStorage.getItem(SLOTS.at(JOINS))) {
      localStorage.removeItem(SLOTS.at(JOINS));
      kept = H.keep();
    }
    if (!linked()) return "off";
    if (!kept) return ((how = FULL), "later");
    const n = stirs,
      mark = hex(dice(8)),
      k = await keys(st.code),
      { known, parts, body } = await packed(k, st);
    if (!linked()) return "off";
    set({ mark, sent: known, partsSent: parts });
    if (state().mark !== mark) return ((how = FULL), "later"); // (nothing goes out that couldn't be known again)
    const [s, r] = await ask(k, "PUT", "", { base: st.rev, mark, ...body });
    if (!linked() || state().code !== st.code) return "off";
    if (s === 200) {
      looked = Date.now();
      set({
        rev: r.rev,
        mark: "",
        at: looked,
        known,
        parts,
        sent: undefined,
        partsSent: undefined,
        ...(n === stirs && !down.size && { mine: 0 }),
      });
      how = "";
      return "same";
    }
    if (s === 409 || s === 404) return look();
    // (a piece that should be there isn't: all of them the next time)
    if (s === 412) set({ known: {}, mark: "" });
    how = s === 413 ? "These isles are too large to go along." : s === 429 || s === 503 ? "There is no room for them just now. It is tried again by itself." : "It can't be reached just now. It is tried again by itself."; // prettier-ignore
    return "later";
  };
  const redraw = () => {
    const p = document.getElementById("page");
    // (not while one is asked whether one is sure)
    if (H && document.getElementById("book").open && p.dataset.tab === "along" && !came && state() && !p.querySelector("[data-sure]")) H.show("along"); // prettier-ignore
  };
  const told = f => async () => {
    const was = both,
      a = await turn(f);
    if (H && both && !was) {
      H.toast("They were played on another device too. Which are to go on?", "Your other devices");
      if (!document.getElementById("book").open && !company()) H.show("along");
    }
    redraw();
    return a;
  };
  // (isles that were just joined are handed on at once, so that the other device has them too. If somebody was quicker again it is for the next time)
  const on = f => async () => {
    const a = await f();
    return a === "joined" ? ((await hand()) === "same" ? "same" : "joined") : a;
  };
  const check = told(on(look)),
    push = told(on(hand));

  // ---- somebody plays here. Before the first of it counts it is asked whether they played elsewhere meanwhile, but nobody waits long for that
  const stir = () => {
    const st = linked();
    if (!st || !H || H.settling()) return;
    stirs++;
    if (st.mine) {
      if (Date.now() - (st.played || 0) > 3e4) set({ played: Date.now() });
      return;
    }
    if (asking) return;
    const count = () => {
      if (asking && linked()) set({ mine: 1, played: Date.now() });
      asking = false;
    };
    asking = true;
    if (Date.now() - looked < STALE) return count();
    setTimeout(count, 4000);
    check().then(count, count);
  };
  const hands = e => {
    if (!e.isTrusted) return;
    down.add(e.code || "p" + e.pointerId);
    const now = Date.now(),
      again = now - heard < 2000;
    heard = now;
    if (!again || !(state() || {}).mine) stir();
    else stirs++;
  };
  const lets = e => down.delete(e.code || "p" + e.pointerId) && stirs++;
  const awake = () => (linked() && state().mine ? push() : check());

  // ---- the page
  const at = t => BOOK.ago(t) + ", " + new Date(t).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  const fetchBy = async code => {
    const k = await keys(code),
      [n, r] = await ask(k, "GET");
    if (n === 404) throw new Error("Nothing lies under that code here. It only works in the build it was made in: this is " + here.name + "."); // prettier-ignore
    if (n !== 200) throw new Error("It can't be reached just now. Try it again in a moment.");
    let q;
    try {
      q = await unpack(k, r);
    } catch (e) {
      throw new Error("What lies there can't be read.");
    }
    if (tooNew(q) || (await stale(q))) throw new Error("Those isles were played in a newer version than this one. Load the page again, and then try once more."); // prettier-ignore
    if (!sound(q)) throw new Error("What lies there can't be read.");
    return { code, rev: r.rev, q };
  };
  const nameOf = q =>
    String((q.beside && q.beside["isles.name"]) || "").slice(0, 16) || H.cap(H.name(String(q.save.me || "")));
  // isles from another device, put here: in the place of ones nobody has begun, or beside mine
  const bring = async ({ code, rev, q }) => {
    if (company()) return "Say goodnight to your friends first.";
    const had = SLOTS.list().find(s => (state(s.id) || {}).code === code);
    if (had) {
      if (had.on) return "These are those already.";
      H.openSlot(had.id);
      return "";
    }
    const st = { code, rev, mine: 0, mark: "", at: Date.now(), played: q.played, known: q.known, parts: q.parts };
    try {
      if (H.settling() && SLOTS.same() && !SLOTS.begun()) {
        lay(SLOTS.on, q, st);
        SLOTS.renew();
        SLOTS.choose(SLOTS.on);
        again();
        return "";
      }
      const id = SLOTS.add(SLOTS.NEW);
      if (!id) return MANY;
      try {
        lay(id, q, st, mineOf(H.S));
      } catch (e) {
        SLOTS.drop(id);
        throw e;
      }
      await H.clean(id); // (what was left of whoever had the number before)
      H.openSlot(id);
      return "";
    } catch (e) {
      return FULL;
    }
  };
  // the engrams of Greenhorn Isle that were played on one device only since the two were the same: {who: [mine or not, the record]}
  const apiece = async (L, q, st) => {
    const was = st.known || {},
      out = {},
      all = [L, q.L].map(L => new Map(L.filter(o => ours(o) && /^greenhorn:/.test(o.e.id)).map(o => [o.e.id, o.v]))); // prettier-ignore
    for (const id of new Set([...all[0].keys(), ...all[1].keys()])) {
      const had = (was["engram " + id] || [])[1],
        moved = await Promise.all(all.map(async m => m.has(id) && (await digest(m.get(id))) !== had));
      if (moved[0] !== moved[1]) out[id.slice(10)] = [moved[0], all[moved[0] ? 0 : 1].get(id)];
    }
    return out;
  };
  const wear = (S, some, mine) => {
    for (const [w, [here, v]] of Object.entries(some))
      if (here === mine) {
        if (!thing(S.greenhorn)) S.greenhorn = {};
        if (!thing(S.greenhorn.who)) S.greenhorn.who = {};
        S.greenhorn.who[w] = v;
      }
  };
  // which isle is to go on. The other stays, beside it and by itself
  const choose = theirs =>
    turn(async () => {
      const b = both,
        st = linked();
      if (!b || !st) return "";
      if (company()) return "Say goodnight to your friends first.";
      let id = null;
      try {
        H.keep();
        const some = await apiece(apart(saved(), beside()), b.q, st);
        if (!linked() || company()) return "Try that again.";
        id = SLOTS.add(JSON.stringify(theirs ? { ...saved(), album: [] } : { ...b.q.save, ...mineOf(H.S), album: [] }));
        if (!id) return MANY;
        await H.clean(id);
        if (!linked()) throw new Error();
        if (theirs) {
          const save = JSON.parse(JSON.stringify(b.q.save)),
            n = Object.values(some).filter(v => v[0]).length;
          wear(save, some, true);
          over({ ...b.q, save }, b.rev, st, n ? 1 : 0);
          return "";
        }
        // (the one beside comes without the key to the door: that belongs to the one that goes on)
        wear(H.S, some, false);
        LESSONS.anew();
        both = null;
        H.keep();
        set({ rev: b.rev, mark: "", mine: 1, known: b.q.known, parts: b.q.parts });
        await hand();
        return "";
      } catch (e) {
        if (id && both) SLOTS.drop(id);
        return FULL;
      }
    });
  const page = p => {
    const { el } = H,
      st = linked(),
      said = el("p", "said", how),
      tell = t => (said.textContent = t),
      row = (...k) => el("div", "row", ...k),
      button = (t, f, c = "") => {
        const b = el("button", c, t);
        b.onclick = async () => {
          if (b.disabled) return;
          b.disabled = true;
          try {
            await f(b);
          } catch (e) {
            tell((e && e.message) || String(e));
          }
          b.disabled = false;
        };
        return b;
      };
    said.setAttribute("role", "status");
    if (came) {
      const c = came,
        put = el("p", "", "Looking for your isles…");
      p.append(put, said);
      const find = () =>
        fetchBy(c).then(
          f => {
            if (!put.isConnected || came !== c) return;
            put.textContent = nameOf(f.q) + "'s isles, last played " + at(f.q.played) + ".";
            put.after(
              el(
                "p",
                "dim",
                H.settling()
                  ? "They open here, and stay in step with your other device from then on. Only do this with isles of your own."
                  : "They come beside the isles that are here, which stay as they are, and keep in step with your other device. Only do this with isles of your own.", // prettier-ignore
              ),
              row(
                button(
                  "Bring them here",
                  async () => {
                    const no = await bring(f);
                    if (no) tell(no);
                  },
                  "go",
                ),
                button("Not now", () => ((came = null), H.show(H.settling() ? "first" : "along"))),
              ),
            );
          },
          e => {
            if (!put.isConnected || came !== c) return;
            put.textContent = e.message;
            put.after(
              row(
                button("Try again", () => H.show("along"), "go"),
                button("Back", () => ((came = null), H.show(H.settling() ? "first" : "along"))),
              ),
            );
          },
        );
      find();
      return;
    }
    const enter = () => {
      const i = el("input", "code"),
        l = el("label", "", "The code from your other device");
      i.id = "alongcode";
      l.htmlFor = i.id;
      i.autocomplete = "off";
      i.spellcheck = false;
      i.placeholder = "ABCD-EFGH-JKMN-PQRS";
      const go = button("Find them", () => {
        const c = plain(i.value);
        if (!c) return tell("A code has sixteen letters and numbers.");
        came = c;
        how = "";
        H.show("along");
      });
      i.onkeydown = e => {
        if (e.key === "Enter") go.click();
      };
      return [l, i, row(go)];
    };
    if (H.settling())
      return p.append(
        el("p", "", "On the device that has your isles, open Settings, You, Your other devices. It shows a code. Point this device's camera at it, or type it in here."), // prettier-ignore
        ...enter(),
        said,
        row(button("Back", () => H.show("first"))),
      );
    // what was here before the last ones came
    const before = () => {
      const [last, ...rest] = joins();
      if (last)
        p.append(
          el("p", "dim", "They were played on two devices, and joined " + at(last.at) + ". How they were before that is kept here."), // prettier-ignore
          row(
            button("Bring back both as they were", async () => {
              const L = [];
              for (const t of [last.mine, last.theirs]) {
                let id = null,
                  no = MANY;
                try {
                  id = SLOTS.add(t);
                } catch (e) {
                  no = FULL;
                }
                if (!id) {
                  for (const i of L) SLOTS.drop(i);
                  return tell(no);
                }
                L.push(id);
                await H.clean(id);
              }
              rest.length ? putBy(rest) : localStorage.removeItem(SLOTS.at(JOINS));
              H.toast("They are under Settings, You, Your isles. The joined ones go on here.", "Beside these now");
              H.show("along");
            }),
          ),
        );
      const old = localStorage.getItem(SLOTS.at(WAS));
      if (old)
        p.append(
          row(
            button("Bring back what was here before", async () => {
              const id = SLOTS.add(old);
              if (!id) return tell(MANY);
              await H.clean(id);
              localStorage.removeItem(SLOTS.at(WAS));
              H.toast("They are under Settings, You, Your isles.", "Beside these now");
              H.show("along");
            }),
          ),
        );
    };
    if (!st) {
      p.append(
        el("p", "", "Play these isles on your phone, and go on with them at your desk. You join two devices once, with a code, and they keep in step from then on."), // prettier-ignore
        row(
          button(
            "Show a code",
            async () => {
              if (company()) return tell("Say goodnight to your friends first.");
              tell("One moment…");
              how = "";
              const code = make();
              keepState({ code, rev: 0, mine: 1, mark: "", at: 0, played: Date.now() });
              if (!state()) return tell(FULL);
              if ((await turn(hand)) !== "same") {
                const t = how || "It can't be reached just now. Try it again in a moment.";
                forget();
                how = "";
                // (it may have arrived all the same, and nobody would have the code)
                keys(code).then(k => ask(k, "DELETE"));
                return tell(t);
              }
              shown = true;
              H.show("along");
            },
            "go",
          ),
        ),
        said,
        el("h3", "", "I have a code"),
        ...enter(),
        el("p", "dim", "Between your devices they lie at a service of ours, sealed with the code, so that we can't read them. They stay there until you delete them, or until nobody has played them for a year. The album's pictures, packs you loaded, agents' keys, and the picture and sound settings stay on each device."), // prettier-ignore
      );
      before();
      return;
    }
    if (both)
      return p.append(
        el("p", "", "These isles were played here and on another device, each without the other. Which are to go on? The others stay in this browser, beside them, as isles of their own. Characters who only played on Greenhorn Isle on one of the two keep that either way."), // prettier-ignore
        row(
          button("Those from here, " + at(st.played || Date.now()), async () => {
            const no = await choose(false);
            if (no) return tell(no);
            H.toast("The others are under Settings, You, Your isles.", "These go on");
            H.show("along");
          }),
          button("Those from there, " + at(both.q.played), async () => {
            const no = await choose(true);
            if (no) tell(no);
          }),
        ),
        said,
      );
    p.append(
      el(
        "p",
        "",
        newer
          ? "They were played in a newer version on another device. Load the page again to go on with them here. Until then nothing here is handed on."
          : st.mine
            ? "In step, last at " + at(st.at) + ". What you do is handed on every two minutes, and when you leave."
            : "In step, since " + at(st.at) + ".",
      ),
    );
    const L = odd(H.S),
      packs = L.filter(o => o.e.kind === "pack" && !PACKS.list.some(q => q.pack.id === o.e.id)),
      rest = L.filter(o => o.e.kind !== "pack").length;
    // (words out of a pack somebody else made)
    if (packs.length) p.append(el("p", "dim", "Packs that aren't on this device, and wait until you load them here: " + packs.map(o => TOGETHER.clean(String(o.e.name || o.e.id), 40)).join(", ") + ".")); // prettier-ignore
    if (rest) p.append(el("p", "dim", rest + (rest > 1 ? " things" : " thing") + " in these isles this version doesn't know. They are kept as they are, and go along.")); // prettier-ignore
    before();
    if (shown) {
      const f = el("input", "code");
      f.readOnly = true;
      f.id = "alonglink";
      f.setAttribute("aria-label", "The link");
      f.value = link(st.code);
      f.onfocus = () => f.select();
      const code = el("b", "", pretty(st.code));
      code.id = "alongshown";
      p.append(
        el(
          "div",
          "sharing",
          el("figure", "", QR.svg(f.value, "A QR code of the link"), el("figcaption", "", "Point your phone's camera at it")), // prettier-ignore
          el(
            "div",
            "",
            el("p", "", "Or type this code on the other device, in Settings, You, Your other devices, or on its first page:"), // prettier-ignore
            el("p", "", code),
            f,
            row(
              button("Copy the link", async b => (b.textContent = (await SHARE.copy(f.value, f)) ? "Copied" : "Copy the link")), // prettier-ignore
              button("Hide it", () => ((shown = false), H.show("along"))),
            ),
            el("p", "dim", "It is a key: whoever has it has these isles. An app on an iPhone's home screen keeps to itself, so type the code there."), // prettier-ignore
          ),
        ),
      );
    } else
      p.append(
        row(
          button("Add a device", () => ((shown = true), H.show("along")), "go"),
          button("Look now", async () => {
            how = "";
            const a = await awake();
            if (a === "later" && !how) how = "It can't be reached just now. It is tried again by itself.";
            if (!off) H.show("along");
          }),
        ),
      );
    const sure = (t, ask, f) => {
      const b = button(t, async () => {
        if (!b.dataset.sure) {
          b.dataset.sure = Date.now();
          b.textContent = ask;
          return;
        }
        if (Date.now() - b.dataset.sure > 600) await f();
      });
      b.addEventListener("keydown", e => e.repeat && e.preventDefault());
      return b;
    };
    p.append(
      said,
      el("h3", "", "Stop"),
      row(
        sure("Stop on this device", "Sure? These stay here, by themselves", async () => {
          await turn(async () => forget());
          how = "";
          H.show("along");
        }),
        sure("Delete the copy", "Sure? All your devices stop keeping in step", async () => {
          const no = await turn(async () => {
            const s = linked();
            if (!s) return "";
            const [n] = await ask(await keys(s.code), "DELETE");
            if (n !== 200 && n !== 404) return "It can't be reached just now, so the copy is still there.";
            forget();
            return "";
          });
          if (no) return tell(no);
          how = "The copy is deleted. The isles on each device stay.";
          H.show("along");
        }),
      ),
    );
  };

  // ---- a link of mine: the code is taken out of the address at once, so that it isn't passed on with it
  const follow = () => {
    const m = HASH.exec(location.hash);
    if (!m) return;
    try {
      history.replaceState(history.state, "", location.pathname + location.search);
    } catch (e) {}
    const c = plain(m[1]);
    if (!open || !c) return;
    came = c;
    if (H) H.show("along");
  };
  follow();
  // (asked at once, while everything else is still loading: so whoever comes back waits less)
  const first = linked() ? new Promise(ok => setTimeout(ok, 0)).then(() => check()).catch(() => "later") : null; // prettier-ignore

  return {
    open,
    page,
    check,
    push,
    get due() {
      return !!came;
    },
    part: (word = "Your other devices") => {
      if (!open) return [];
      const b = H.el("button", "", word);
      b.onclick = () => ((how = ""), H.show("along"));
      return [b];
    },
    start: h => {
      H = h;
      if (!open) return;
      wide = H.wide;
      addEventListener("hashchange", follow);
      for (const k of ["keydown", "pointerdown"]) addEventListener(k, hands, { capture: true, passive: true });
      for (const k of ["keyup", "pointerup", "pointercancel"])
        addEventListener(k, lets, { capture: true, passive: true });
      addEventListener("blur", () => down.clear());
      setInterval(() => {
        const pads = navigator.getGamepads ? [...navigator.getGamepads()] : [];
        if (
          pads.some(g => g && (g.buttons.some(b => b.pressed) || g.axes.some(a => Math.abs(a) > 0.5))) ||
          ROUTINE.on || SEAT.any() || TOGETHER.on() // prettier-ignore
        )
          stir();
      }, 1500);
      setInterval(() => !document.hidden && linked() && state().mine && push(), EVERY);
      document.addEventListener("visibilitychange", () => {
        if (document.hidden) {
          down.clear();
          push();
        } else awake();
      });
      addEventListener("online", awake);
      let was = null;
      try {
        was = sessionStorage.getItem("isles.along.came");
        sessionStorage.removeItem("isles.along.came");
      } catch (e) {}
      if (was === "joined") H.toast(...JOINED);
      else if (was)
        H.toast(
          "As you left them on your other device." +
            (was === "kept" ? " What was here is kept under Settings, You, Your other devices." : ""),
          "Your isles are here",
        );
    },
    // once the first page or the title is up: whoever came by a link sees what it is about
    greet: () => {
      if (!open) return;
      if (came) H.show("along");
      else if (first)
        first
          .then(a => (a === "later" && !both ? check() : a))
          .then(() => both && !document.getElementById("book").open && H.show("along"));
    },
  };
})();
