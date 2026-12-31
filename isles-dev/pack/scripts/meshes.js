// Ready-made shapes that a pack brings: meshes as tools/blender/ writes them (src/hd2dbugs.js has some), with the colours they are to have. They are many times as large as all the rest of a pack, so they are in the browser's database and not with the packs, and are read before the game begins (area.js waits for PACKS.before). A pack with any goes to a friend only between dev versions of the game (lend.js); a release neither sends nor takes one.
//   {n: corners, t: triangles, rig: [[name, parent, x, y, z, role, side, share, 0]], st: stamps, ln: lines, mats: [[4 colours]], A the first in the stamps, ink: [2 colours], gait, z: all the corners, deflated, in base 64; pal: ["#rrggbb"], shiny: the same for a shiny one, face: whose drawn face it has (hd2dmon.js), or one of its own as the kit writes it}
//   and, if they are there: stance, looks (the face happy, asleep, talking), glow and lined (materials), room, and in gait how it walks and runs
// A critter has one by `shape`, and a character by body {by: "mesh", shape} (character.js): whoever is made of such a shape is in made.js as {mesh: "pack:word"}, and is the stand-in while that pack is away.
// check is the way in, for it looks at every number: what gets by it can be drawn without harm. packs.js calls all of this. Author: Cog.
"use strict";
const MESHES = (() => {
  const MOST = {
      corners: 40000,
      triangles: 50000,
      z: 240000,
      parts: 32,
      stamps: 40,
      lines: 60,
      mats: 24,
      pal: 64,
      cells: 1000,
      stamping: 16e6,
      painting: 160e6,
      lining: 7e6,
      same: 3e6,
      strokes: 160,
      painted: 60000,
      points: 4000,
    },
    ROLES = [
      ...["", "head", "leg", "foot", "ear", "tail", "arm", "elbow", "jaw", "spine", "wing", "fin", "tip"],
      // (whoever is somebody, and no critter, has these as well)
      ...["shin", "fingers", "hair", "hang", "wheel", "prop"],
    ],
    PLANS = ["quad", "biped", "flyer"],
    has = (o, k) => typeof k === "string" && Object.hasOwn(o, k),
    obj = v => !!v && typeof v === "object" && !Array.isArray(v),
    whole = (v, a, b) => Number.isInteger(v) && v >= a && v <= b,
    real = (v, a, b) => Number.isFinite(v) && v >= a && v <= b,
    list = (v, n, f) => Array.isArray(v) && v.length <= n && v.every(f),
    hue = c => typeof c === "string" && /^#[0-9a-f]{6}$/i.test(c);

  const line = (v, n) => Array.isArray(v) && v.length === n && v.every(Number.isFinite),
    // how somebody walks or runs (B3_GAIT in src/b3dbody.js), each number as far as ours go and a little on
    STEPS = {
      duty: [0.2, 0.85],
      stride: [0.1, 1],
      lift: [0, 4],
      knee: [0, 2.5],
      droop: [0, 2],
      sway: [0, 2],
      roll: [0, 0.4],
      twist: [0, 0.5],
      bounce: [0, 2],
      arm: [0, 1.5],
      elbow: [0, 2],
      bend: [0, 1],
      tail: [0, 1],
      lean: [-0.3, 0.6],
      nod: [0, 0.4],
      thud: [0, 2],
      thrust: [0, 2],
      lag: [0, 2],
      rock: [0, 0.5],
      hops: [0, 1],
      beats: [1, 6],
    },
    steps = (v, q) =>
      obj(v) &&
      Object.keys(v).every(k =>
        k === "at"
          ? obj(v.at) && Object.keys(v.at).every(n => q.rig.some(r => r[0] === n) && real(v.at[n], 0, 1))
          : has(STEPS, k) && real(v[k], ...STEPS[k]),
      );
  // whoever walks has shins on legs and feet on either, and from hip to knee to ankle there is a way to go, up, down, forward or back: the stride is worked out from it (legOf in hd2dmon.js)
  const stands = ({ rig }) => {
    const way = (a, b) => Math.hypot(a[3] - b[3], a[4] - b[4]) > 0.05,
      on = { shin: ["leg"], foot: ["leg", "shin"] };
    return rig.every((r, i) => {
      if (on[r[5]]) return r[1] >= 0 && on[r[5]].includes(rig[r[1]][5]);
      if (r[5] !== "leg") return true;
      const k = rig.findIndex(o => o[5] === "shin" && o[1] === i),
        f = rig.find(o => o[5] === "foot" && (o[1] === i || (k >= 0 && o[1] === k))),
        ground = f || [0, 0, 0, 0, r[4]];
      return way(r, ground) && (k < 0 || (way(r, rig[k]) && way(rig[k], ground)));
    });
  };
  // how many cells the engine paints for its faces, all moods together: a drawing by strokes as large as they reach (facePaint in hd2dmon.js), a stamp four times as fine each way (b3MonMesh in b3dgl.js)
  const wide = a => (a ? a.split("/").length * Math.max(...a.split("/").map(r => r.length)) * 16 : 0),
    painted = q => {
      const size = L => {
          let X = 0.5,
            Y = 0.5;
          for (const [k, v] of L)
            if (k === "e" || k === "h") {
              X = Math.max(X, Math.abs(v[0]) + v[2]);
              Y = Math.max(Y, Math.abs(v[1]) + v[3]);
            } else
              for (let i = k === "l" ? 1 : 0; i < v.length; i += 2) {
                X = Math.max(X, Math.abs(v[i]) + 0.25);
                Y = Math.max(Y, Math.abs(v[i + 1]) + 0.25);
              }
          return Math.ceil(X * 2) * 8 * Math.ceil((Y * 2) / 1.08) * 8;
        },
        at = q.st.map(s => wide(s[7])),
        L = q.looks || {},
        // (eyes, and whatever a mood changes, are drawn again for each mood)
        again = new Set([...q.st.keys()].filter(i => q.st[i][8]));
      let n = 0;
      for (const [who, S] of Array.isArray(q.face) ? q.face : [])
        if (who === "+") n += size(S);
        else for (const c of String(who)) at[+c] = Math.max(at[+c], size(S));
      for (const k of Object.keys(L)) for (const f of L[k]) again.add(f[0]);
      n += at.reduce((a, b) => a + b, 0);
      for (const i of again) n += wide(q.st[i][8]);
      for (const k of Object.keys(L))
        for (const i of again) {
          const f = L[k].find(f => f[0] === i);
          n += f ? size(f[2]) + wide(f[3]) : at[i];
        }
      return n;
    };
  // strokes of a face (facePaint in src/hd2dmon.js): [kind, numbers, material]
  const strokes = (v, q) =>
    list(
      v,
      24,
      s =>
        Array.isArray(s) &&
        s.length === 3 &&
        list(s[1], 120, x => real(x, -9, 9)) &&
        (s[0] === "e" || s[0] === "h"
          ? s[1].length === 4 && s[1][2] > 0 && s[1][3] > 0
          : s[0] === "l"
            ? s[1].length > 4 && s[1].length % 2 === 1
            : s[0] === "p" && s[1].length > 5 && s[1].length % 2 === 0) &&
        typeof s[2] === "string" &&
        s[2].length === 1 &&
        s[2] !== "/" &&
        art(s[2], q),
    );
  // a face of its own: [[which stamps, "01" for a pair, or "+" for a new one, strokes, where]]
  const drawn = (v, q) =>
      list(
        v,
        MOST.stamps,
        f =>
          Array.isArray(f) &&
          (f.length === 2 || f.length === 3) &&
          (f[0] === "+"
            ? line(f[2], 7) && whole(f[2][0], 0, q.rig.length - 1)
            : (whole(f[0], 0, 9) || (typeof f[0] === "string" && /^\d{1,2}$/.test(f[0]))) &&
              [...String(f[0])].every(c => +c < q.st.length) &&
              (f.length === 2 || line(f[2], 6))) &&
          (f[2] || []).every(x => real(x, -200, 200)) &&
          strokes(f[1], q),
      ),
    MOODS = ["shut", "sleep", "happy", "talk"],
    // what may be there and needn't
    MORE = {
      face: (v, q) => (typeof v === "string" ? /^[a-z0-9_]{1,24}$/.test(v) : drawn(v, q)),
      // how they stand
      stance: (v, q) =>
        obj(v) &&
        Object.keys(v).every(k =>
          k === "joints"
            ? obj(v.joints) &&
              Object.keys(v.joints).every(
                n => q.rig.some(r => r[0] === n) && line(v.joints[n], 3) && v.joints[n].every(x => real(x, -3.2, 3.2)),
              )
            : ["head", "tail", "arm", "swing", "wing", "jaw"].includes(k) && real(v[k], -2, 2),
        ),
      // how much wider than others the picture of them has to be
      room: v => real(v, 0.5, 2),
      // the face when it is another: [[stamp, 1 for the right one of a pair, strokes, the small one]]
      looks: (v, q) =>
        obj(v) &&
        Object.keys(v).every(
          k =>
            MOODS.includes(k) &&
            list(
              v[k],
              MOST.stamps,
              f =>
                Array.isArray(f) &&
                (f.length === 3 || f.length === 4) &&
                whole(f[0], 0, q.st.length - 1) &&
                whole(f[1], 0, 1) &&
                strokes(f[2], q) &&
                (f.length === 3 || art(f[3], q)),
            ),
        ),
      // materials that shine by themselves, and those with an outline of their own
      glow: (v, q) => list(v, MOST.mats, e => whole(e, 0, q.mats.length - 1)),
      lined: (v, q) => list(v, MOST.mats, e => whole(e, 0, q.mats.length - 1)),
    };

  // ---- what is wrong with one, in words; "" if nothing is
  const FIELDS = {
    n: v => whole(v, 3, MOST.corners),
    t: v => whole(v, 1, MOST.triangles),
    pal: v => list(v, MOST.pal, hue) && v.length > 1,
    rig: v =>
      list(
        v,
        MOST.parts,
        (r, i) =>
          Array.isArray(r) &&
          r.length === 9 &&
          typeof r[0] === "string" &&
          r[0].length <= 16 &&
          // (parts are looked up by name)
          !(r[0] in {}) &&
          // (a part hangs on one before it, so that none hangs on itself)
          whole(r[1], i ? 0 : -1, i - 1) &&
          r.slice(2, 5).every(x => real(x, -200, 200)) &&
          ROLES.includes(r[5]) &&
          // (a wheel says what it turns about)
          (r[5] === "wheel" ? line(r[6], 3) && r[6].every(x => real(x, -1, 1)) : real(r[6], -4, 4)) &&
          real(r[7], -10, 10) &&
          real(r[8], -10, 10),
      ) && v.length > 0,
    mats: (v, q) => {
      const n = Array.isArray(q.pal) ? q.pal.length - 1 : -1,
        one = e =>
          whole(e, 0, n) ||
          (Array.isArray(e) && e.length === 3 && whole(e[0], 0, n) && whole(e[1], 0, n) && real(e[2], 0, 1));
      return list(v, MOST.mats, r => Array.isArray(r) && r.length === 4 && r.every(one)) && v.length > 0;
    },
    // (a letter for each in the kit; nothing here reads it)
    mk: v => typeof v === "string" && v.length <= MOST.mats + 1 && /^[!-~]*$/.test(v),
    ink: (v, q) => Array.isArray(v) && v.length === 2 && v.every(e => whole(e, 0, q.pal.length - 1)),
    st: (v, q) =>
      list(
        v,
        MOST.stamps,
        s =>
          Array.isArray(s) &&
          s.length === 9 &&
          whole(s[0], 0, q.rig.length - 1) &&
          s.slice(1, 7).every(x => real(x, -200, 200)) &&
          art(s[7], q) &&
          (s[8] === 0 || art(s[8], q)),
      ),
    ln: (v, q) =>
      list(
        v,
        MOST.lines,
        l =>
          Array.isArray(l) &&
          l.length === 3 &&
          whole(l[0], 0, q.rig.length - 1) &&
          whole(l[1], 0, q.mats.length - 1) &&
          list(l[2], 300, x => real(x, -200, 200)) &&
          l[2].length % 3 === 0,
      ),
    gait: (v, q) =>
      obj(v) &&
      PLANS.includes(v.plan) &&
      Object.keys(v).every(
        k =>
          k === "plan" ||
          (k === "acts" && v[k] === 1) ||
          (["walk", "run"].includes(k) && steps(v[k], q)) ||
          (["bob", "roll", "lean", "quick", "up"].includes(k) && real(v[k], k === "quick" ? 0.1 : -30, 30)),
      ),
    z: v => typeof v === "string" && v.length <= MOST.z && v.length % 4 === 0 && /^[A-Za-z0-9+/]+={0,2}$/.test(v),
  };
  // a stamp: rows of materials, A the first, and "." where there is nothing
  const art = (v, q) =>
    typeof v === "string" &&
    // (rows and width, and not only letters: a short row costs as much as the widest)
    v.length <= 400 &&
    v.split("/").length <= 16 &&
    v.split("/").every(r => r.length <= 24) &&
    [...v].every(c => c === "." || c === "/" || whole(c.charCodeAt(0) - 65, 0, q.mats.length - 1));
  // a drawn face may bring stamps of its own, on a part by its number: only a shape that has that part can wear it
  const wears = (q, face) =>
    !has(MON_FACE, face) ||
    MON_FACE[face].every(([who, , at]) => who !== "+" || whole(at && at[0], 0, q.rig.length - 1));
  const wrong = q => {
    if (!obj(q)) return "has to be in { }";
    for (const k of Object.keys(q))
      if (!has(FIELDS, k) && !has(MORE, k) && k !== "shiny") return 'there is nothing called "' + k.slice(0, 30) + '"';
    // (in this order: those further down speak of those further up)
    for (const k of ["n", "t", "pal", "rig", "mats", "mk", "ink", "st", "ln", "gait", "z"])
      if (!has(q, k) || !FIELDS[k](q[k], q)) return k + " isn't right";
    if (q.shiny !== undefined && !(FIELDS.pal(q.shiny) && q.shiny.length === q.pal.length)) return "shiny isn't right";
    for (const k of Object.keys(MORE)) if (q[k] !== undefined && !MORE[k](q[k], q)) return k + " isn't right";
    if (typeof q.face === "string" && !wears(q, q.face)) return "face is for a shape with more parts";
    const area = v => (v ? v.split("/").length * Math.max(...v.split("/").map(r => r.length)) : 0),
      cells = q.st.reduce((s, v) => s + area(v[7]) + area(v[8]), 0);
    const all = [...(Array.isArray(q.face) ? q.face.map(f => f[1]) : []), ...Object.values(q.looks || {}).flatMap(L => L.map(f => f[2]))].flat(); // prettier-ignore
    if (all.length > MOST.strokes || all.reduce((n, s) => n + s[1].length, 0) > MOST.points) return "there is too much drawn on its face"; // prettier-ignore
    if ((q.gait.walk || q.gait.run) && !stands(q))
      return "rig isn't right for somebody who walks: a shin hangs on a leg, a foot on a leg or a shin, and hip, knee and ankle are not at one height and depth";
    // (the engine sets each dot of a stamp against each triangle, and each point of a line against each corner, as one is first seen: so there is an end to that as well. The largest of ours come to less than half)
    if (cells > MOST.cells || cells * q.t > MOST.stamping) return "st is too much for so many triangles";
    if (q.ln.reduce((s, v) => s + v[2].length / 3, 0) * q.n > MOST.lining) return "ln is too much for so many corners";
    const paint = painted(q);
    if (paint > MOST.painted || (paint / 16) * q.t > MOST.painting) return "what is drawn on its face is too large, or too much of it"; // prettier-ignore
    return "";
  };
  // the corners themselves, unpacked by the browser, which stops at what was said and never runs on
  const inside = async q => {
    const size = q.n * 11 + q.t * 6,
      o = new Uint8Array(size);
    let at = 0;
    try {
      const r = new Blob([Uint8Array.from(atob(q.z), c => c.charCodeAt(0))])
        .stream()
        .pipeThrough(new DecompressionStream("deflate-raw"))
        .getReader();
      for (;;) {
        const { done, value } = await r.read();
        if (done) break;
        if (at + value.length > size) {
          r.cancel().catch(() => {});
          return "z holds more than it says";
        }
        o.set(value, at);
        at += value.length;
      }
    } catch (e) {
      return "z can't be unpacked";
    }
    if (at !== size) return "z holds less than it says";
    const { n } = q,
      t = q.t * 3;
    for (let i = 0; i < n; i++) {
      if (o[n * 9 + i] >= q.mats.length) return "z speaks of a material that isn't there";
      if (o[n * 10 + i] >= q.rig.length) return "z speaks of a part that isn't there";
    }
    // (corners at one point are smoothed each with each)
    const pos = [0, 1, 2].map(a => {
        let v = 0;
        return Int16Array.from(
          { length: n },
          (_, i) => (v = (v + (o[a * 2 * n + i] | (o[(a * 2 + 1) * n + i] << 8))) & 65535),
        );
      }),
      spots = new Map();
    for (let i = 0; i < n; i++) {
      const k = pos.map(L => Math.round(L[i] / 2)).join();
      spots.set(k, (spots.get(k) || 0) + 1);
    }
    let same = 0;
    for (const v of spots.values()) same += v * v;
    if (same > MOST.same) return "z has too many corners at one point";
    let top = 0;
    for (let i = 0; i < t; i++) {
      const v = top - (o[n * 11 + i] | (o[n * 11 + t + i] << 8));
      if (v < 0 || v >= n) return "z speaks of a corner that isn't there";
      if (v === top) top++;
    }
    return "";
  };
  // L: {word: shape}. All that is wrong, a dozen at most
  const check = async L => {
    if (!obj(L)) return ["shapes: has to be {word: shape}"];
    const bad = [];
    for (const [k, q] of Object.entries(L)) {
      const w = wrong(q) || (await inside(q));
      if (w) bad.push("shapes." + k.slice(0, 32) + ": " + w);
      if (bad.length > 11) break;
    }
    return bad;
  };

  // ---- where they are kept: beside the album, in the browser's database, a pack at a time
  const KEY = "pack:",
    base = () =>
      new Promise((ok, no) => {
        const q = indexedDB.open("isles", 1);
        q.onupgradeneeded = () => q.result.createObjectStore("kept");
        q.onerror = q.onblocked = () => no(new Error("no database"));
        q.onsuccess = () => ok(q.result);
        // (and one that never answers is none)
        setTimeout(no, 8000, new Error("no database"));
      }),
    ask = async (how, f) => {
      const db = await base();
      try {
        return await new Promise((ok, no) => {
          const t = db.transaction("kept", how),
            q = f(t.objectStore("kept"));
          t.oncomplete = () => ok(q.result);
          t.onerror = t.onabort = () => no(new Error("not kept"));
        });
      } finally {
        db.close();
      }
    };
  // sum: of the pack they belong to, so that shapes of another version are never taken for these
  const keep = (id, sum, shapes) => ask("readwrite", o => o.put({ sum, shapes }, KEY + id)),
    forget = id => ask("readwrite", o => o.delete(KEY + id)),
    read = async (id, sum) => {
      const q = await ask("readonly", o => o.get(KEY + id));
      return obj(q) && q.sum === sum && obj(q.shapes) ? q.shapes : null;
    };

  // ---- from now on there is something of that name with that shape
  const put = (k, { face, shiny, ...D }) => {
    HD_MONS[k] = Object.assign(D, { odd: shiny });
    if (D.stance) MON_STANCE[k] = D.stance;
    if (Array.isArray(face)) {
      MON_FACE[k] = face;
      if (shiny) MON_FACE[k + "_shiny"] = face;
    }
    if (typeof face !== "string" || !wears(D, face)) return;
    for (const T of [MON_FACE, MON_STANCE, MON_EYE, MON_LOOK, MON_DOT, MON_SMALL])
      for (const n of [k, k + "_shiny"]) if (has(T, face)) T[n] = T[face];
  };

  // ---- a shape as somebody's body: "pack:word" is what a character says (body.shape in character.js)
  const REF = /^[a-z0-9][a-z0-9_-]{0,23}:[a-z0-9][a-z0-9_-]{0,15}$/,
    isRef = v => typeof v === "string" && REF.test(v),
    here = new Map(), // {pack:word: the shape, or what was opened of it}
    lend = (id, shapes) => {
      for (const k of Object.keys(shapes)) here.set(id + ":" + k, { raw: shapes[k] });
    },
    // {D, parts, front, face, from}, as made.js has them, or null if its pack isn't on
    body = ref => {
      const q = here.get(ref);
      if (!q) return null;
      if (!q.built) {
        const { face, shiny, ...D } = q.raw,
          own = typeof face === "string" ? (has(MON_FACE, face) && wears(D, face) ? MON_FACE[face] : []) : face || [],
          k = "body:" + ref;
        // (opened the way the engine opens each of its own, and then taken out of the list of them again)
        HD_MONS[k] = Object.assign(D, { face: own });
        const M = monModel(k);
        delete HD_MONS[k];
        delete MON_M[k];
        q.built = { D, parts: M.parts, front: M.front, face: own, from: D.mats.map((_, i) => "b" + i) };
      }
      return q.built;
    };
  // the same as a boat (patrol.js): the name it is drawn by, or "" if its pack isn't here
  const boat = ref => {
    if (!here.has(ref)) return "";
    const k = "boat:" + ref;
    if (!has(HD_MONS, k)) put(k, here.get(ref).raw);
    return k;
  };
  return { check, keep, forget, read, put, isRef, lend, body, boat };
})();
