// The stage: somebody's people do what a script says, a moment at a time. Films are made on it (tools/stage/stage.js), and the game plays its scenes on it (core/scenes.js says how one is written). Author: Rivet.
// Whoever is cast has no mind of their own any more: the game's own orders to them (walk there, stand still, say something) are not passed on, and they do what the stage says and nothing else. Everybody else goes on with their day.
//   const stage = STAGING()       a stage, put up. There is one at a time; window.STAGE is it
//   STAGE.set({cast, isle, at})   for a film: who acts, and where the middle of the stage is. The isles are cleared, the player's own body gets out of the picture, and the page shows nothing but what is said
//   STAGE.enter({cast, isle, at, live})   for the game: nobody is sent away. live: the player goes on playing, and nothing of the picture is touched. "me" is whoever plays, and so is anybody in the cast whom they are just now
//   STAGE.start([task])   what they do next; STAGE.done(id)      STAGE.shot(q)   from where it is seen; STAGE.lens is where that is
//   STAGE.tick(seconds)   a moment, before the game's own. Whoever puts the stage up calls it      STAGE.end()   everybody has their own mind back
// It takes orders that are data, and never waits for anything by itself.
// Places are [x, z] from the middle of the stage, or somebody's name, or {by, side, away} (tools/stage/stage.js: beside, ahead, behind).
"use strict";
const STAGING = () => {
  const A = ISLES.api,
    I = B3_ISLES,
    TAU = Math.PI * 2,
    FOV = 0.8,
    clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
    turn = a => ((((a + Math.PI) % TAU) + TAU) % TAU) - Math.PI,
    round = v => Math.round(v * 100) / 100,
    actors = new Map(), // name: {name, b, task: {legs, hands, mouth}, holds}
    props = new Map(), // name: {thing, x, z, yaw, size}
    tasks = new Map(), // those that aren't done
    warned = [];
  let O = [0, 0],
    isle = null,
    seen = false,
    cam = null, // {kind, who, ...}
    lens = null, // where it is: {eye, to}
    clock = 0, // how long the stage is up
    talk = -9, // till when somebody is heard, by the film's own clock (T begins anew with each shot)
    hash = 7,
    T = 0;
  let home = null, // what it was like before
    live = false, // does the player go on playing meanwhile?
    game = false; // is it a scene of the game's own, and no film?
  // what mixes the sound: a film's own desk, or the game's
  const DESK = window.FILM || SOUND;
  const warn = t => warned.includes(t) || warned.push(t);
  const fail = t => {
    throw new Error("stage: " + t);
  };

  // ---- their orders come from here alone
  const go = A.go,
    staged = b => b && b.onStage;
  A.go = (b, ...a) => (staged(b) ? undefined : go(b, ...a));
  const strike = A.strike;
  const deaf = (b, a) => (staged(b) ? false : strike(b, a));
  A.strike = deaf;

  // Faces nobody was drawn with, made out of the one they have: a brow over each eye, as steep as it is meant, and their own mouth turned over or open. Whoever has no drawn eyes (a pair of shades) has only a mouth to do it with
  const MOODS = ["happy", "talk", "sleep", "shut", "cross", "sad", "wow"];
  const faces = n => {
    const D = HD_MONS[n];
    if (!D || !D.face || D.staged) return;
    D.staged = true;
    const L = (D.looks = { ...(D.looks || {}) }),
      xs = q =>
        q[0] === "e" || q[0] === "h"
          ? [q[1][0] - q[1][2], q[1][0] + q[1][2]]
          : (q[0] === "l" ? q[1].slice(1) : q[1]).filter((_, i) => !(i % 2)),
      ys = q =>
        q[0] === "e" || q[0] === "h"
          ? [q[1][1] - q[1][3], q[1][1] + q[1][3]]
          : (q[0] === "l" ? q[1].slice(1) : q[1]).filter((_, i) => i % 2),
      add = (look, i, m, art) => (L[look] = L[look] || []).push([i, m, art, 0]);
    for (const k of ["cross", "sad", "wow"]) L[k] = [];
    for (const [w, art] of D.face) {
      const pair = typeof w === "string" && w.length === 2,
        L0 = pair ? [+w[0], +w[1]] : [+w],
        at = D.st[L0[0]];
      if (!at || D.rig[at[0]][5] !== "head" || !art.length) continue;
      const X = art.flatMap(xs),
        Y = art.flatMap(ys),
        w0 = Math.max(...X.map(Math.abs)),
        top = Math.max(...Y),
        dark = (art.find(q => q[0] === "l") || art[0]).at(-1),
        t = Math.max(0.2, w0 * 0.2);
      if (pair || Math.abs(at[1]) > 0.9) {
        // (x goes outward in a pair; an eye by itself is said as it is seen, so its brow leans by the side it is on)
        const o = pair || at[1] > 0 ? 1 : -1,
          bot = Math.min(...Y),
          tall = top - bot,
          // a lid: what is over a slanted line is gone, whatever colour the eye has, and the brow lies along it
          lid = (inner, outer) => {
            const y = x => top - tall * (inner + ((outer - inner) * (x * o + w0)) / (2 * w0)),
              cut = L => {
                const out = [];
                L.forEach((a, i) => {
                  const b = L[(i + 1) % L.length],
                    p = y(a[0]) - a[1],
                    q = y(b[0]) - b[1];
                  if (p >= 0) out.push(a);
                  if (p >= 0 !== q >= 0) out.push([0, 1].map(k => a[k] + ((b[k] - a[k]) * p) / (p - q)));
                });
                return out.flat();
              },
              two = L => L.reduce((M, v, i) => (i % 2 ? M.at(-1).push(v) : M.push([v]), M), []);
            const drawn = art.flatMap(([a, q, c]) => {
              if (a === "h") return q[1] < y(q[0]) ? [[a, q, c]] : [];
              if (a === "l") {
                const L = two(q.slice(1)).filter(v => v[1] <= y(v[0]));
                return L.length > 1 ? [[a, [q[0], ...L.flat()], c]] : [];
              }
              const L = cut(a === "e" ? Array.from({ length: 20 }, (_, i) => [q[0] + q[2] * Math.cos((i * TAU) / 20), q[1] + q[3] * Math.sin((i * TAU) / 20)]) : two(q)); // prettier-ignore
              return L.length > 5 ? [["p", L, c]] : [];
            });
            const e = w0 * 1.02;
            return [...drawn, ["l", [t, -e, y(-e) + t * 0.9, 0, y(0) + t * 0.9, e, y(e) + t * 0.9], dark]];
          },
          eye = k => art.map(([a, q, c]) => [a, q.map((v, i) => (a === "l" && !i ? v : v * k)), c]);
        L0.forEach((i, m) => {
          add("cross", i, m, lid(0.62, 0));
          add("sad", i, m, lid(0.02, 0.6));
          add("wow", i, m, [...eye(1.14), ["l", [t, -w0 * 0.8, top + tall * 0.2, 0, top + tall * 0.32, w0 * 0.8, top + tall * 0.2], dark]]); // prettier-ignore
        });
      } else if (w0 > 0.3) {
        const mid = (Math.max(...Y) + Math.min(...Y)) / 2,
          over = art.map(([a, q, c]) => [
            a,
            q.map((v, i) => ((a === "l" ? i > 0 && i % 2 === 0 : i === 1 || (a === "p" && i % 2)) ? 2 * mid - v : v)),
            c,
          ]);
        // (a beak or teeth aren't turned over)
        const small = w0 < 1.6;
        for (const k of ["cross", "sad"]) add(k, L0[0], 0, small ? over : art);
        add("wow", L0[0], 0, small ? [["e", [0, mid, Math.min(0.5, w0 * 0.5), Math.min(0.62, w0 * 0.62)], dark]] : art);
      }
    }
    A.R.forget(n);
  };
  const kindSize = n => {
    if (!HD_MONS[n]) {
      const L = Object.keys(HD_MONS).filter(k => k.includes(n.replace(/^._/, "")));
      fail("there is no model called " + n + (L.length ? ". There is " + L.slice(0, 8).join(", ") : ""));
    }
    const q = A.being(n, 0, 0);
    // (a hat, a crate, a chess piece is as large as it was modelled, and what is put out as large as the game puts it out)
    if (!WORDS.names[n] && q.size === 11 && !HD_MONS[n].own && !HD_MONS[n].tall) {
      q.k = (WORDS.things.find(w => w.id === n) || {}).k || 1;
      if (/^[hid]_/.test(n)) q.k *= 0.5; // (what is worn and eaten is made for a head of 4, and heads here are half that)
      q.size = q.K.hi * q.k;
    }
    return q;
  };
  const wear = (a, model) => {
    const q = kindSize(model),
      b = a.b;
    Object.assign(b, { name: model, K: q.K, size: q.size, k: q.k, r: q.r, live: {}, body: {}, head: undefined, pace: undefined }); // prettier-ignore
    a.model = model;
    faces(model);
  };
  // ---- what the stage stands on. out: from a place on it to the world. foot: how high one stands at (x, z) who comes from the height h there, or null where nobody can; G: how high the floor is; low: what the camera stays above. A ship has a measure of its own, and a height is one in that
  const LAND = {
    kind: "land",
    out: p => [O[0] + p[0], O[1] + p[1]],
    G: (x, z) => I.h(x, z),
    low: (x, z) => I.h(x, z),
    start: b => I.h(b.x, b.z),
    foot: (b, x, z, h) => {
      if (!clear(b, x, z)) return null;
      const g = base.G(x, z);
      return Math.abs(g - h) > 3 ? null : g;
    },
  };
  let base = LAND;
  const ground = (x, z) => base.G(x, z);
  // a room: the measure of the house, across and toward its door
  const inRoom = h => ({ ...LAND, kind: "room", h, out: p => h.at(p[0], p[1]), G: () => h.y, low: () => h.y, start: () => h.y, foot: (b, x, z) => (clear(b, x, z) && inside(h, x, z, 1.5) ? h.y : null) }); // prettier-ignore
  const inside = (h, x, z, by = 0) => {
    const [a, b] = h.to(x, z);
    return Math.abs(a) < h.iw - by && Math.abs(b) < h.id - by;
  };
  // a place that isn't on the isles
  const elsewhere = () => ({ ...LAND, kind: "away", G: (x, z) => A.high(x, z), low: (x, z) => A.high(x, z), start: b => A.high(b.x, b.z) }); // prettier-ignore
  // the deck of a ship that lies or sails out there. x across, z ahead, in the world's units; within her own she is so many times smaller
  const LEVELS = [7.5, 17.5];
  const onDeck = (o, plan) => {
    const H = ISLES.ships[o.kind],
      q = { ...LAND, kind: "ship", o, plan, k: H.size, M: null };
    q.y0 = -1.6 - H.draught;
    q.turnTo = (u, w) => {
      const c = Math.cos(o.yaw),
        n = Math.sin(o.yaw);
      return [o.x + c * u + n * w, o.z - n * u + c * w];
    };
    q.to = (x, z) => {
      const c = Math.cos(o.yaw),
        n = Math.sin(o.yaw),
        u = x - o.x,
        w = z - o.z;
      return [(c * u - n * w) / q.k, (n * u + c * w) / q.k];
    };
    q.out = p => q.turnTo(p[0], p[1]);
    q.free = (x, z, h) => (plan ? plan.free(x, z, h) : null);
    q.G = (x, z) => {
      const l = q.to(x, z),
        f = LEVELS.map(h => q.free(l[0], l[1], h)).find(v => v !== null);
      return q.y0 + (f === undefined || f === null ? LEVELS[0] : f) * q.k;
    };
    q.low = () => 0.6;
    q.start = b => (b.aboard ? b.aboard.y : LEVELS[0]);
    q.foot = (b, x, z, h) => q.free(...q.to(x, z), h);
    q.hull = () => q.M || A.b3.trs([o.x, q.y0, o.z], o.yaw, [q.k, q.k, q.k]);
    return q;
  };
  // where somebody is on the deck, said to the world: their place, and the frame they are drawn in
  const aboard = b => {
    const l = b.aboard;
    if (!l) return;
    const [x, z] = base.turnTo(l.x * base.k, l.z * base.k);
    Object.assign(b, { x, z, y: base.y0 + l.y * base.k, up: 0 });
    b.deck = A.b3.mm(base.hull(), A.b3.trs([l.x, l.y, l.z], b.yaw - base.o.yaw, [b.k / base.k, b.k / base.k, b.k / base.k])); // prettier-ignore
  };
  // a step. On a deck the game has nobody walk where they are told, so it is done here with the same feet
  const move = (b, dx, dz, run, dt) => {
    if (!b.aboard) return go(b, dx, dz, run, dt);
    const on = Math.hypot(dx, dz) > 0.12,
      l = b.aboard;
    if (on) b.stop = true;
    b.actK = clamp(b.actK + (b.act && !b.stop ? dt * 2.6 : -dt * 4.5), 0, 1);
    if (b.actK === 0 && b.stop) Object.assign(b, { act: "", stop: false });
    if (on && b.actK < 0.15) {
      const v = A.speed(b, 0) * (run ? 1.9 : 0.85) * dt,
        a0 = Math.atan2(dx, dz) - base.o.yaw,
        here = base.free(l.x, l.z, l.y);
      // (what is in the way is gone round by the side there is room)
      for (const e of [0, 0.5, -0.5, 1, -1, 1.5, -1.5]) {
        const u = l.x + (Math.sin(a0 + e) * v) / base.k,
          w = l.z + (Math.cos(a0 + e) * v) / base.k,
          g = base.free(u, w, l.y);
        if (g === null && here !== null) continue;
        Object.assign(l, { x: u, z: w, y: g === null ? l.y : l.y + (g - l.y) * Math.min(1, dt * 14) });
        break;
      }
      b.want = Math.atan2(dx, dz);
      b.yaw += turn(b.want - b.yaw) * (1 - Math.exp(-dt * 8));
      b.run += ((run ? 1 : 0) - b.run) * (1 - Math.exp(-dt * 6));
      A.tread(b, v, dt);
      b.amp += (1 - b.amp) * (1 - Math.exp(-dt * 9));
    } else {
      b.amp *= Math.exp(-dt * 8);
      b.run *= Math.exp(-dt * 8);
    }
    aboard(b);
  };
  const put = (a, [x, z], yaw) => {
    Object.assign(a.b, { x, z, ph: 0, y: ground(x, z) + 30, up: 0, uv: 0, amp: 0, run: 0, act: "", actK: 0, stop: false, head: undefined, body: {}, live: {}, pace: undefined, slid: 0 }); // prettier-ignore
    a.b.aboard = a.b.deck = null;
    if (USES.holds(a.b)) USES.leave(a.b);
    a.b.inn = base.kind === "room" ? base.h : null;
    if (base.kind === "ship") {
      // (the nearest place where there are boards to stand on)
      const [u, w] = base.to(x, z);
      let l = null;
      for (let i = 0; i < 160 && !l; i++) {
        const e = i * 2.4,
          r = 0.5 * Math.sqrt(i),
          p = [u + Math.cos(e) * r, w + Math.sin(e) * r];
        for (const h of LEVELS) if (!l && base.free(p[0], p[1], h) !== null) l = { x: p[0], z: p[1], y: h };
      }
      a.b.aboard = l || { x: u, z: w, y: LEVELS[0] };
      if (!l) warn(a.name + " has no boards to stand on there");
      a.b.yaw = a.b.want = yaw === undefined ? base.o.yaw : yaw;
      aboard(a.b);
    } else A.settleIn(a.b);
    if (base.kind === "room" && !inside(base.h, a.b.x, a.b.z)) warn(a.name + " stands outside the room");
    if (Math.hypot(a.b.x - x, a.b.z - z) > 3) warn(a.name + " can't stand at that place, and was put " + Math.round(Math.hypot(a.b.x - x, a.b.z - z)) + " away from it"); // prettier-ignore
    if (base.kind !== "ship" && ground(a.b.x, a.b.z) < -1.2) warn(a.name + " stands in the water");
    if (yaw !== undefined) a.b.yaw = yaw;
    // (nothing of where they were about to turn before)
    Object.assign(a.b, { want: a.b.yaw, to: undefined, look: undefined });
  };
  const actor = n => actors.get(n) || fail(n + " isn't in the cast");
  const width = b => b.K.wd * b.k,
    ahead = b => [Math.sin(b.yaw), Math.cos(b.yaw)];
  // a place, in the world. for: who goes there (they keep their distance by their size)
  const place = (p, who) => {
    if (Array.isArray(p)) return base.out(p);
    if (typeof p === "string") {
      if (props.has(p)) return [props.get(p).x, props.get(p).z];
      p = { by: p, side: "near" };
    }
    if (p.by === undefined) fail("where is " + JSON.stringify(p) + "?");
    const o = actor(p.by).b,
      b = who && who.b,
      far = p.away === undefined ? (o.size + (b ? b.size : o.size)) * 0.36 : p.away,
      [s, c] = ahead(o),
      // (near: on the side they come from, but before the other's face rather than behind their back)
      dir =
        p.side === "ahead"
          ? [s, c]
          : p.side === "behind"
            ? [-s, -c]
            : p.side === "left"
              ? [c, -s]
              : p.side === "right"
                ? [-c, s]
                : (() => {
                    const d = b ? [b.x - o.x, b.z - o.z] : [s, c],
                      l = Math.hypot(...d) || 1,
                      e = [d[0] / l + s * 0.6, d[1] / l + c * 0.6],
                      m = Math.hypot(...e) || 1;
                    return [e[0] / m, e[1] / m];
                  })();
    return [o.x + dir[0] * far, o.z + dir[1] * far];
  };

  // ---- a way round whatever stands about: squares of 3, straightened afterwards
  const CELL = 3;
  const clear = (b, x, z) => !A.blocked(Object.assign({}, b, { x: 1e6, z: 1e6, y: undefined, r: b.r + 0.6 }), x, z);
  const straight = (b, p, q, h) => {
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]),
      n = Math.ceil(l / 1.5);
    for (let i = 1; i <= n; i++) {
      h = base.foot(b, p[0] + ((q[0] - p[0]) * i) / n, p[1] + ((q[1] - p[1]) * i) / n, h);
      if (h === null) return null;
    }
    return h;
  };
  const route = (b, to) => {
    const from = [b.x, b.z];
    const h0 = base.start(b);
    if (straight(b, from, to, h0) !== null) return [to];
    const key = (i, j) => i * 4096 + j,
      at = (i, j) => [from[0] + i * CELL, from[1] + j * CELL],
      goal = [Math.round((to[0] - from[0]) / CELL), Math.round((to[1] - from[1]) / CELL)],
      open = [[0, 0, 0, null, 0, h0]],
      best = new Map([[key(0, 0), 0]]);
    let end = null,
      n = 0;
    while (open.length && n++ < 9000) {
      let k = 0;
      for (let i = 1; i < open.length; i++) if (open[i][4] < open[k][4]) k = i;
      const c = open.splice(k, 1)[0];
      if (Math.hypot(c[0] - goal[0], c[1] - goal[1]) < 1.5) {
        end = c;
        break;
      }
      for (let u = -1; u < 2; u++)
        for (let v = -1; v < 2; v++) {
          if (!u && !v) continue;
          const i = c[0] + u,
            j = c[1] + v,
            g = c[2] + Math.hypot(u, v),
            q = key(i, j);
          if (Math.abs(i) > 120 || Math.abs(j) > 120 || (best.has(q) && best.get(q) <= g)) continue;
          const p = at(i, j);
          const h = base.foot(b, ...p, c[5]);
          if (h === null) continue;
          best.set(q, g);
          open.push([i, j, g, c, g + Math.hypot(i - goal[0], j - goal[1]), h]);
        }
    }
    if (!end) return null;
    const L = [to];
    for (let c = end; c[3]; c = c[3]) L.unshift(at(c[0], c[1]));
    // (only the corners)
    const W = [];
    let p = from,
      h = h0,
      i = 0;
    while (i < L.length) {
      let j = L.length - 1;
      while (j > i && straight(b, p, L[j], h) === null) j--;
      const g = straight(b, p, L[j], h);
      if (g !== null) h = g;
      W.push((p = L[j]));
      i = j + 1;
    }
    return W;
  };

  // ---- what an arm can reach. Worked out from the model: how high the shoulder is, how long the arm, how far the belly comes out where the thing is held
  const ARMS = new Map();
  const arms = b => {
    const id = b.name;
    if (ARMS.has(id)) return ARMS.get(id);
    const M = A.b3 && monModel(id),
      R = M.D.rig,
      up = R.findIndex(r => r[5] === "arm" && r[6] > 0),
      el = R.findIndex(r => r[5] === "elbow" && r[1] === up);
    let q = null;
    if (up >= 0) {
      const s = R[up].slice(2, 5),
        last = M.parts[el < 0 ? up : el].p;
      let far = 0;
      for (let i = 0; i < last.length; i += 3) far = Math.max(far, Math.hypot(...[0, 1, 2].map(k => last[i + k] - (el < 0 ? s : R[el].slice(2, 5))[k]))); // prettier-ignore
      q = {
        s,
        // (to the palm, not to the finger tips)
        l: (el < 0 ? 0 : Math.hypot(...[0, 1, 2].map(k => R[el][2 + k] - s[k]))) + far * 0.8,
        belly: (y0, y1) => {
          const p = M.parts[0].p;
          let f = 0;
          for (let i = 0; i < p.length; i += 3) if (p[i + 1] > y0 && p[i + 1] < y1) f = Math.max(f, p[i + 2]);
          return f;
        },
      };
    }
    ARMS.set(id, q);
    return q;
  };
  // where a thing is for whoever holds it, in their own measure: {ahead, y, side: how far out the hands are}
  const grasp = (a, thing, how) => {
    const b = a.b,
      m = arms(b),
      K = thing.K,
      k = thing.size / K.hi / b.k,
      deep = Math.max(K.fr, -K.bk) * k,
      wide = K.wd * k,
      high = K.hi * k;
    if (!m) {
      warn(a.name + " has no arms: " + thing.name + " hangs before them");
      return { ahead: b.K.fr * 0.9 + deep, y: b.K.hi * 0.4, side: 0 };
    }
    // (in one hand: beside them, a little ahead, by the lower part of it)
    if (how === "right" || how === "left")
      return {
        one: how === "left" ? 1 : -1,
        ahead: m.s[2] + m.l * 0.62,
        y: m.s[1] - m.l * 0.52,
        side: m.s[0] * 0.95,
        hand: m.s[2] + m.l * 0.6,
        up: high * 0.12,
        low: high * 0.18,
      };
    const top = how === "up",
      side = Math.min(wide * 0.9, m.s[0] * 0.8);
    let y = top ? b.K.hi + 0.3 : m.s[1] - m.l * 0.55,
      out = top ? 0 : m.belly(y - 2, y + 4) + deep * 0.75;
    const reach = () => Math.hypot(side - m.s[0], y + high * 0.35 - m.s[1], out - deep * 0.5 - m.s[2]);
    if (top && reach() > m.l) {
      warn(a.name + "'s arms don't go over their head: they hold " + thing.name + " before their chest");
      return grasp(a, thing, "chest");
    }
    for (let i = 0; i < 40 && reach() > m.l * 0.94; i++) {
      out -= 0.12;
      y += (m.s[1] - y) * 0.05;
    }
    return { ahead: out, y, side, hand: out - deep * 0.5, up: high * 0.35 };
  };

  // ---- drawing what is held and what lies about, and leaving out the player's own body
  const was = LOOSE.scene,
    wasAway = AWAY.scene,
    itsEye = AWAY.eye,
    sprite = SPRITES.of,
    crawl = BUGS.scene;
  const draw = (s, name, thing, x, y, z, yaw) => {
    const K = A.kindOf(thing.name),
      k = thing.size / K.hi,
      c = Math.cos(yaw) * k,
      q = Math.sin(yaw) * k;
    s.mons.push({ who: "stage-" + name, name: thing.name, pose: A.monPose(thing.name, { ph: 0, amp: 0, run: 0, t: 0, id: 0, yaw: 0, fine: 1 }), M: [c, 0, -q, 0, 0, k, 0, 0, q, 0, c, 0, x, y, z, 1], pal: K.pal, palKey: thing.name, flash: [1, 1, 1, 0], ink: K.ink, tint: null, shut: false }); // prettier-ignore
  };
  // whoever happens to stand between the camera and those it looks at, or right before the lens, isn't in this picture (Rook put an eye to it in the first one)
  const aside = s => {
    const v = [lens.to[0] - lens.eye[0], lens.to[2] - lens.eye[2]],
      far = Math.hypot(...v) || 1,
      wide = Math.max(8, ...cam.who.map(n => actors.get(n.split(".")[0])).filter(Boolean).map(a => Math.abs(((a.b.x - lens.eye[0]) * v[1] - (a.b.z - lens.eye[2]) * v[0]) / far))); // prettier-ignore
    const gone = new Set();
    for (const b of A.st.herd) {
      if (staged(b)) continue;
      const d = [b.x - lens.eye[0], b.z - lens.eye[2]],
        t = (d[0] * v[0] + d[1] * v[1]) / far,
        u = Math.abs(d[0] * v[1] - d[1] * v[0]) / far;
      if (t > -14 && t < far + 12 && u < wide * Math.max(0.35, t / far) + b.size * 0.8) gone.add(b.id);
    }
    if (gone.size) s.mons = s.mons.filter(m => !gone.has(m.who) && !gone.has(+String(m.who).replace(/^hat/, "")));
  };
  const scene = (s, out) => {
    world = s.world || world;
    // (and what is a model of its own and none of ours: a chess piece, a boat, a statue)
    const ours = new Set([me0(), ...[...actors.values()].map(a => a.b.id)]);
    models = s.mons.filter(m => m.M && !ours.has(m.who) && !String(m.who).startsWith("stage-")).map(m => {
      const K = A.kindOf(m.name),
        k = Math.hypot(m.M[0], m.M[1], m.M[2]);
      return K && { n: m.name, x: m.M[12], y: m.M[13], z: m.M[14], h: K.hi * k, r: K.wd * k * 0.8 };
    }).filter(q => q && q.h > 3); // prettier-ignore
    const me = A.st.me;
    // (whoever plays is in no scene they aren't cast for)
    if (!live && !staged(me)) s.mons = s.mons.filter(m => m.who !== me.id && m.who !== "hat" + me.id);
    if (game && lens && cam) aside(s);
    for (const [n, p] of props) if (!p.p) draw(s, n, p, p.x, ground(p.x, p.z), p.z, p.yaw);
    for (const a of actors.values())
      for (const h of a.hands.values()) {
        const b = a.b,
          [u, v] = ahead(b),
          x = h.at.one ? h.at.side * h.at.one : 0; // (their left is +)
        draw(s, a.name + h.at.one, h, b.x + (u * h.at.ahead + v * x) * b.k, b.y + b.up + (h.at.y - (h.at.low || 0)) * b.k, b.z + (v * h.at.ahead - u * x) * b.k, b.yaw); // prettier-ignore
      }
    // on a ship they are drawn where she is in this very picture, and everybody has the face they were asked for
    if (base.kind === "ship") {
      const o = base.o,
        m = s.mons.find(m => m.name === o.kind && Math.hypot(m.M[12] - o.x, m.M[14] - o.z) < 3);
      if (m) base.M = m.M;
    }
    for (const a of actors.values()) {
      const m = s.mons.find(m => m.who === a.b.id);
      if (!m) continue;
      if (a.b.aboard) (aboard(a.b), (m.M = a.b.deck));
      const look = a.speaks > T && (HD_MONS[a.b.name].looks || {}).talk && Math.floor(T * 9) % 2 ? "talk" : a.mood;
      if (look) m.pose = { ...m.pose, look };
    }
  };
  LOOSE.scene = (s, out) => {
    was(s, out);
    if (base.kind !== "away") scene(s, out);
  };
  // (away from the isles it is another script's scene. In Rince City everybody is a picture of themselves, and the player's is left out before it is made)
  AWAY.scene = (s, out) => {
    const me = A.st.me;
    SPRITES.of = (b, ...a) => (b === me && !live && !staged(me) ? null : sprite(b, ...a));
    // (the houses between the eye and whoever plays are taken down there: for this picture that is whoever it looks at)
    const at = [me.x, me.z];
    if (lens) [me.x, me.z] = [lens.to[0], lens.to[2]];
    wasAway(s, out);
    [me.x, me.z] = at;
    SPRITES.of = sprite;
    scene(s, out);
  };
  const hold = (a, name, how, size) => {
    const q = kindSize(name);
    if (how && !["chest", "up", "left", "right", "hand"].includes(how))
      fail("one holds a thing chest, up, left or right, not " + how);
    const h = { name, K: q.K, size: size || q.size };
    how = how === "hand" ? "right" : how || "chest";
    h.at = grasp(a, h, how);
    // (two hands for one thing, or one for each)
    if (h.at.one) a.hands.delete("both");
    else a.hands.clear();
    a.hands.set(h.at.one ? how : "both", h);
  };

  // ---- the camera
  const PARTS = { feet: [0, 0.17], legs: [0, 0.45], hands: [0.3, 0.6], waist: [0.42, 1.03], back: [0.38, 1.03], all: [0, 1.03] }; // prettier-ignore
  const headFrom = b => {
    const R = monModel(b.name).D.rig,
      h = R.find(r => r[5] === "head");
    return h ? h[3] / b.K.hi : 0.7;
  };
  const subject = s => {
    const [n, part = "all"] = String(s).split(".");
    if (props.has(n)) {
      const p = props.get(n);
      return { n, x: p.x, z: p.z, y0: ground(p.x, p.z), y1: ground(p.x, p.z) + p.size, w: (p.K.wd * p.size) / p.K.hi };
    }
    const b = actor(n).b,
      q = part === "face" || part === "head" ? [headFrom(b) - 0.02, 1.02] : PARTS[part];
    if (!q) fail("no part called " + part + ": " + Object.keys(PARTS).concat("face").join(", "));
    const y = b.y + b.up,
      arm = part === "face" || part === "feet" ? 0.75 : 1;
    const [x, z] = actor(n).leaves || [b.x, b.z];
    return { n, part, b, x, z, y0: y + q[0] * b.size, y1: y + q[1] * b.size, w: width(b) * arm };
  };
  const ASPECT = innerWidth / innerHeight,
    TAN = Math.tan(FOV / 2);
  // What the island is made of, near the stage, as triangles: only so is it known that a board hides somebody and its posts don't. Made once, from what the land is made of anyhow
  const GRID = 8;
  let grid = null;
  const lay = () => {
    const was = STREAM.near;
    let F;
    STREAM.near = i => i.id === isle.id;
    try {
      F = b3Arena(base.kind === "away" ? isle.id : "isles", {
        tod: base.kind === "away" ? isle.id : "day",
        faces: true,
      }).faces;
    } finally {
      STREAM.near = was;
    }
    grid = new Map();
    const v = F.v;
    for (let o = 0; o + 9 < v.length; o += 10) {
      const x0 = Math.min(v[o], v[o + 3], v[o + 6]),
        x1 = Math.max(v[o], v[o + 3], v[o + 6]),
        z0 = Math.min(v[o + 2], v[o + 5], v[o + 8]),
        z1 = Math.max(v[o + 2], v[o + 5], v[o + 8]);
      if (x1 < O[0] - 170 || x0 > O[0] + 170 || z1 < O[1] - 170 || z0 > O[1] + 170 || x1 - x0 > 80 || z1 - z0 > 80) continue; // prettier-ignore
      if (v[o + 9] === 1) continue; // (water)
      const t = v.slice(o, o + 9);
      for (let i = Math.floor(x0 / GRID); i <= Math.floor(x1 / GRID); i++)
        for (let j = Math.floor(z0 / GRID); j <= Math.floor(z1 / GRID); j++) {
          const k = i * 65536 + j;
          if (!grid.has(k)) grid.set(k, []);
          grid.get(k).push(t);
        }
    }
  };
  // and what stands there that has a shape of its own: whatever is in the scene now as it was handed to the card
  let world = [],
    models = [];
  const me0 = () => A.st.me.id;
  const own = () => {
    if (!window.CORNERS) return;
    for (const q of world) {
      const m = q && q.m && CORNERS.has(q.m) ? q.m : q,
        v = CORNERS.get(m);
      if (!v || m.laid) continue;
      m.laid = true;
      for (let o = 0; o + 32 < v.length; o += 33) {
        const t = [0, 1, 2, 11, 12, 13, 22, 23, 24].map(i => v[o + i]);
        if (Math.abs(t[0] - O[0]) > 170 || Math.abs(t[2] - O[1]) > 170) continue;
        for (
          let i = Math.floor(Math.min(t[0], t[3], t[6]) / GRID);
          i <= Math.floor(Math.max(t[0], t[3], t[6]) / GRID);
          i++
        )
          // prettier-ignore
          for (let j = Math.floor(Math.min(t[2], t[5], t[8]) / GRID); j <= Math.floor(Math.max(t[2], t[5], t[8]) / GRID); j++) { // prettier-ignore
            const k = i * 65536 + j;
            if (!grid.has(k)) grid.set(k, []);
            grid.get(k).push(t);
          }
      }
    }
  };
  // does the line from e, so long, along the unit d, go through a triangle before its end?
  const hits = (t, e, d, l) => {
    const ax = t[3] - t[0],
      ay = t[4] - t[1],
      az = t[5] - t[2],
      bx = t[6] - t[0],
      by = t[7] - t[1],
      bz = t[8] - t[2],
      px = d[1] * bz - d[2] * by,
      py = d[2] * bx - d[0] * bz,
      pz = d[0] * by - d[1] * bx,
      det = ax * px + ay * py + az * pz;
    if (Math.abs(det) < 1e-7) return false;
    const sx = e[0] - t[0],
      sy = e[1] - t[1],
      sz = e[2] - t[2],
      u = (sx * px + sy * py + sz * pz) / det;
    if (u < 0 || u > 1) return false;
    const qx = sy * az - sz * ay,
      qy = sz * ax - sx * az,
      qz = sx * ay - sy * ax,
      v = (d[0] * qx + d[1] * qy + d[2] * qz) / det;
    if (v < 0 || u + v > 1) return false;
    const w = (bx * qx + by * qy + bz * qz) / det;
    return w > 0.5 && w < l;
  };
  // (the lamps are in the land itself, and in no list of things that is asked here: one stood right before Rivet's face)
  const posts = (e, t) => {
    const x = t[0] - e[0],
      z = t[2] - e[2],
      n = x * x + z * z || 1;
    return (B3_MORE.POSTS || []).some(([a, c]) => {
      const u = ((a - e[0]) * x + (c - e[2]) * z) / n;
      if (u < 0 || u > 0.97 || Math.hypot(e[0] + x * u - a, e[2] + z * u - c) > 1.6) return false;
      const y = e[1] + (t[1] - e[1]) * u - ground(a, c);
      return y > -1 && y < 19;
    });
  };
  // what lies between two points: the name of it, or ""
  const between = (e, t, not) => {
    if (base.kind === "ship") return amidships(e, t) || others(e, t, not);
    if (!grid) lay();
    own();
    const D = [0, 1, 2].map(i => t[i] - e[i]),
      l = Math.hypot(...D),
      d = D.map(v => v / l),
      done = new Set();
    for (let s = 0; s <= l; s += GRID / 3) {
      const k = Math.floor((e[0] + d[0] * s) / GRID) * 65536 + Math.floor((e[2] + d[2] * s) / GRID);
      if (done.has(k)) continue;
      done.add(k);
      for (const q of grid.get(k) || []) if (hits(q, e, d, l - 0.4)) return "something that stands there";
    }
    if (posts(e, t)) return "a lamp post";
    return others(e, t, not);
  };
  // (masts, sails and rails, in her own measure)
  let hullTris = null;
  const amidships = (e, t) => {
    if (!hullTris) {
      hullTris = new Map();
      const n = 3;
      for (const P of monModel(base.o.kind).parts)
        for (let i = 0; i + 2 < P.I.length; i += 3) {
          const q = [0, 1, 2].flatMap(j => [0, 1, 2].map(a => P.p[P.I[i + j] * 3 + a]));
          for (let a = Math.floor(Math.min(q[0], q[3], q[6]) / n); a <= Math.floor(Math.max(q[0], q[3], q[6]) / n); a++)
            for (
              let c = Math.floor(Math.min(q[2], q[5], q[8]) / n);
              c <= Math.floor(Math.max(q[2], q[5], q[8]) / n);
              c++
            ) {
              const k = a * 65536 + c;
              if (!hullTris.has(k)) hullTris.set(k, []);
              hullTris.get(k).push(q);
            }
        }
    }
    const L = p => {
        const [u, w] = base.to(p[0], p[2]);
        return [u, (p[1] - base.y0) / base.k, w];
      },
      a = L(e),
      D = L(t).map((v, i) => v - a[i]),
      l = Math.hypot(...D),
      d = D.map(v => v / l),
      done = new Set();
    for (let s = 0; s <= l; s += 1) {
      const k = Math.floor((a[0] + d[0] * s) / 3) * 65536 + Math.floor((a[2] + d[2] * s) / 3);
      if (done.has(k)) continue;
      done.add(k);
      for (const q of hullTris.get(k) || []) if (hits(q, a, d, l - 0.4)) return "the ship";
    }
    return "";
  };
  const others = (e, t, not) => {
    const D = [0, 1, 2].map(i => t[i] - e[i]),
      l = Math.hypot(...D),
      d = D.map(v => v / l);
    for (let s = 1; s < l - 1; s += 1.2) {
      const p = e.map((v, i) => v + d[i] * s);
      for (const q of A.st.props)
        if (base.kind !== "room" && q.r > 0.8 && Math.hypot(q.x - p[0], q.z - p[2]) < q.r * 0.8 && p[1] < ground(q.x, q.z) + (q.h || q.size || 12)) return q.name + ", put out there,"; // prettier-ignore
      for (const q of base.kind === "land" || base.kind === "away" ? models : [])
        if (Math.hypot(q.x - p[0], q.z - p[2]) < q.r && p[1] > q.y && p[1] < q.y + q.h) return "a " + q.n;
      for (const a of actors.values())
        if (!not.includes(a.name) && !a.gone && Math.hypot(a.b.x - p[0], a.b.z - p[2]) < width(a.b) * 0.6 && p[1] < a.b.y + a.b.size) return a.name; // prettier-ignore
    }
    return "";
  };
  // where the camera would be for this shot, off by so many degrees and raised by so much
  const aim = (q, off, rise) => {
    const S = q.who.map(subject),
      n = S.length,
      mid = [0, 0, 0],
      last = S[n - 1];
    for (const s of S) {
      mid[0] += s.x / n;
      mid[2] += s.z / n;
    }
    let y0 = Math.min(...S.map(s => s.y0)),
      y1 = Math.max(...S.map(s => s.y1));
    const talks = !["close", "over"].includes(q.kind);
    let yaw,
      dist,
      el = q.kind === "close" && S[0].part === "feet" ? 0.16 : 0.06;
    if (q.kind === "over") {
      // past the shoulder of the first, at the second
      const [a, b] = S,
        d = Math.atan2(a.x - b.x, a.z - b.z);
      yaw = d + 0.32 + off;
      mid[0] = b.x + (a.x - b.x) * 0.15;
      mid[2] = b.z + (a.z - b.z) * 0.15;
      y0 = b.y0 + (b.y1 - b.y0) * 0.35;
      y1 = b.y1 + 1;
      dist = Math.hypot(a.x - b.x, a.z - b.z) + a.b.size * 0.95;
      el = 0.12;
    } else {
      if (n > 1) {
        // across the line between them, from the side they show their faces to
        const d = Math.atan2(last.x - S[0].x, last.z - S[0].z) + Math.PI / 2,
          f = S.reduce((v, s) => v + (s.b ? Math.cos(turn(s.b.yaw - d)) : 0), 0);
        yaw = (cam === q && q.sideOf !== undefined ? q.sideOf : (q.sideOf = f < 0 ? -1 : 1)) > 0 ? d : d + Math.PI;
      } else {
        const back = q.kind === "behind" || S[0].part === "back";
        yaw = (S[0].b ? (q.yaw0 === undefined || q.kind === "follow" ? S[0].b.yaw : q.yaw0) : 0) + (back ? Math.PI : 0) + (back ? 0.15 : 0.32); // prettier-ignore
      }
      yaw += off;
      // so far away that all of it is in the picture, with room over a head for what it says
      const e = [Math.cos(yaw), -Math.sin(yaw)],
        room = q.kind === "close" && S[0].part === "feet" ? 1.5 : 1.12;
      let w = 0;
      for (const s of S) w = Math.max(w, Math.abs((s.x - mid[0]) * e[0] + (s.z - mid[2]) * e[1]) + s.w);
      if (talks) y1 += (y1 - y0) * 0.16;
      dist = Math.max((((y1 - y0) / 2) * room) / TAN, (w * 1.18) / (TAN * ASPECT)) + Math.max(...S.map(s => s.w)) * 0.5;
      if (q.kind === "wide") dist *= 1.7;
    }
    dist *= q.dist || 1;
    if (q.side !== undefined) yaw += (q.side * Math.PI) / 180;
    if (q.high !== undefined) el = (q.high * Math.PI) / 180;
    el += rise;
    mid[1] = (y0 + y1) / 2;
    if (q.move) {
      const t = (T - q.since) * (q.speed || 1);
      if (q.move === "in") dist *= Math.exp(-0.05 * t);
      else if (q.move === "out") dist *= Math.exp(0.05 * t);
      else yaw += (q.move === "left" ? -1 : 1) * 0.06 * t;
    }
    const from = () => {
      const eye = [mid[0] + Math.sin(yaw) * Math.cos(el) * dist, mid[1] + Math.sin(el) * dist, mid[2] + Math.cos(yaw) * Math.cos(el) * dist]; // prettier-ignore
      eye[1] = Math.max(eye[1], base.low(eye[0], eye[2]) + 1.6);
      return eye;
    };
    let eye = from();
    // (who stands nearer is larger: back, and to the side, until everybody is whole in the picture)
    if (n > 1 && q.kind !== "over")
      for (let k = 0; k < 24; k++) {
        const l = { eye, to: mid },
          L = S.flatMap(s => [-1, 1].flatMap(a => [s.y0, s.y1].map(y => project(l, [s.x + Math.cos(yaw) * s.w * a, y, s.z - Math.sin(yaw) * s.w * a])))); // prettier-ignore
        if (L.some(p => !p)) {
          dist *= 1.15;
          eye = from();
          continue;
        }
        const x0 = Math.min(...L.map(p => p[0])),
          x1 = Math.max(...L.map(p => p[0])),
          y = Math.max(...L.map(p => Math.abs(p[1])));
        if (x1 - x0 > 1.72 || y > 0.93) dist *= 1.07;
        const off = ((x0 + x1) / 2) * dist * TAN * ASPECT * 0.8;
        mid[0] += Math.cos(yaw) * off;
        mid[2] -= Math.sin(yaw) * off;
        eye = from();
        if (x1 - x0 <= 1.72 && y <= 0.93 && Math.abs(x0 + x1) < 0.08) break;
      }
    return { eye, to: mid, S };
  };
  const RAD = Math.PI / 180;
  // the first angle from which nothing is in the way, the nearest to the one that was meant
  const choose = q => {
    let best = null;
    const names = q.who.map(s => String(s).split(".")[0]);
    // (into a room one looks from above: the roof is off, and the walls on this side are cut down)
    for (const rise of base.kind === "room"
      ? q.kind === "close"
        ? [0.05, 0.25, 0.5]
        : [0.42, 0.6, 0.25]
      : [0, 0.12, 0.28])
      for (const off of q.exact ? [0] : [0, 10, -10, 20, -20, 32, -32, 46, -46, 62, -62]) {
        const a = aim(q, off * RAD, rise);
        let bad = 0,
          why = "";
        for (const s of a.S) {
          // (his middle from foot to head, and both his sides)
          const e = [a.eye[2] - s.z, s.x - a.eye[0]],
            l = Math.hypot(...e) || 1;
          for (const [h, u] of [
            [0.12, 0],
            [0.5, 0],
            [0.9, 0],
            [0.35, 0.7],
            [0.35, -0.7],
            [0.75, 0.6],
            [0.75, -0.6],
          ]) {
            // prettier-ignore
            const w = between(a.eye, [s.x + (e[0] / l) * s.w * u, s.y0 + (s.y1 - s.y0) * h, s.z + (e[1] / l) * s.w * u], q.kind === "over" ? names : [s.n]); // prettier-ignore
            if (w) (bad++, (why = w + " is before " + s.n));
          }
        }
        // (a face is seen from in front, or it isn't seen: rather a twig before it than the back of a head)
        const cost = bad * 1.5 + Math.abs(off) / (q.kind === "close" ? 16 : 40) + rise * 3;
        if (!best || cost < best.cost) best = { cost, off: off * RAD, rise, bad, why };
        if (!bad && !off && !rise) break;
      }
    if (best.bad) warn("in the shot " + q.label + ", " + best.why + " from everywhere that was tried");
    return best;
  };
  const point = (l, d) => {
    lens = l;
    // (in the game it is one camera among others: scenes.js hands it on)
    if (game) return;
    A.st.free = { eye: l.eye.slice() };
    const v = [0, 1, 2].map(i => l.to[i] - l.eye[i]);
    A.st.yaw = Math.atan2(v[0], v[2]) + Math.PI;
    A.st.pitch = -Math.atan2(v[1], Math.hypot(v[0], v[2]));
  };
  // where a point is in the picture, -1 to 1 each way, or null behind the camera
  const project = (lens, p) => {
    const f = [0, 1, 2].map(i => lens.to[i] - lens.eye[i]),
      l = Math.hypot(...f),
      F = f.map(v => v / l),
      h = Math.hypot(F[0], F[2]),
      R = [-F[2] / h, 0, F[0] / h],
      U = [R[1] * F[2] - R[2] * F[1], R[2] * F[0] - R[0] * F[2], R[0] * F[1] - R[1] * F[0]],
      d = p.map((v, i) => v - lens.eye[i]),
      z = d[0] * F[0] + d[1] * F[1] + d[2] * F[2],
      dot = B => d[0] * B[0] + d[1] * B[1] + d[2] * B[2];
    return z < 0.5 ? null : [dot(R) / (z * TAN * ASPECT), dot(U) / (z * TAN)];
  };
  const onScreen = p => (lens ? project(lens, p) : null);
  const inFrame = b => {
    const p = onScreen([b.x, b.y + b.size * 0.5, b.z]);
    return !!p && Math.abs(p[0]) < 1.12 && Math.abs(p[1]) < 1.3;
  };

  // ---- what they are told, one after another for their legs, their hands and their mouth
  // what can be sat on, lain in or used, and by which word
  const SEAT = { w_bench: "sit", w_deckchair: "sit", w_beanbag: "sit", w_picnic: "sit", fs_stool: "sit", w_swing: "sit", w_hammock: "sleep", w_drums: "use", w_piano: "use", w_telescope: "use" }; // prettier-ignore
  const DO = {
    // to the nearest thing of that kind, or to the one that is meant, and onto it
    use: (t, a, dt) => {
      const b = a.b;
      if (t.sat) return T - t.sat > 0.9;
      if (base.kind === "room") {
        // (in a house the chairs are the house's)
        const L = base.h.do.filter(
            q =>
              q.seat &&
              ![...actors.values()].some(o => o !== a && Math.hypot(o.b.x - q.seat[0], o.b.z - q.seat[1]) < 3),
          ),
          q = t.q || (t.q = L.sort((p, q) => Math.hypot(p.x - b.x, p.z - b.z) - Math.hypot(q.x - b.x, q.z - b.z))[0]);
        if (!q) return (warn("there is nothing to sit on in here"), true);
        const d = [q.x - b.x, q.z - b.z],
          l = Math.hypot(...d);
        t.t1 = (t.t1 || 0) + dt;
        if (l > 2.5 && t.t1 < 8) return (move(b, d[0] / l, d[1] / l, false, dt), (t.moved = true), false);
        Object.assign(b, { x: q.seat[0], z: q.seat[1], yaw: q.turn ?? b.yaw, want: q.turn ?? b.yaw, amp: 0 });
        if (q.seat.length > 2) b.y = q.seat[2];
        strike(b, q.act || "sit");
        t.moved = false;
        t.sat = T;
        a.seat = q;
        return false;
      }
      if (!t.p) {
        const want = t.on && props.get(t.on),
          name = t.on && !want ? (t.on.startsWith("w_") || t.on.startsWith("fs_") ? t.on : "w_" + t.on) : "",
          L = want ? [want.p] : A.st.props.filter(p => SEAT[p.name] && (!name || p.name === name) && (!t.act || SEAT[p.name] === t.act) && Math.hypot(p.x - b.x, p.z - b.z) < 140); // prettier-ignore
        t.p = L.sort((p, q) => Math.hypot(p.x - b.x, p.z - b.z) - Math.hypot(q.x - b.x, q.z - b.z))[0];
        if (!t.p || !SEAT[t.p.name]) return (warn(a.name + " finds nothing to " + (t.act || "sit on") + (t.on ? " called " + t.on : "") + " within reach"), true); // prettier-ignore
        // (as near as one gets on foot, on the side one comes from or any other)
        const p = t.p,
          d = Math.atan2(b.x - p.x, b.z - p.z);
        for (const r of [p.r + b.r + 1.5, p.r + b.r + 4])
          for (const k of [0, 0.6, -0.6, 1.3, -1.3, 2, -2, 2.8, 3.6])
            if (!t.to && route(b, [p.x + Math.sin(d + k) * r, p.z + Math.cos(d + k) * r]) && clear(b, p.x + Math.sin(d + k) * r, p.z + Math.cos(d + k) * r)) t.to = [p.x + Math.sin(d + k) * r - O[0], p.z + Math.cos(d + k) * r - O[1]]; // prettier-ignore
        if (!t.to) t.to = [b.x - O[0], b.z - O[1]];
        t.sub = { what: "walk", to: t.to, t0: T };
      }
      if (t.sub) {
        const there = DO.walk(t.sub, a, dt);
        t.moved = t.sub.moved && !there;
        if (!there) return false;
        t.sub = null;
      }
      A.strike = strike;
      const r = USES.settle(b, SEAT[t.p.name]);
      A.strike = deaf;
      if (!r || r.full)
        return (warn(a.name + (r ? " finds the " + r.name + " taken" : " can't get onto the " + t.p.name)), true);
      t.sat = T;
      return false;
    },
    walk: (t, a, dt) => {
      const b = a.b;
      if (!t.way) {
        const to = t.off ? off(a, t.off) : place(t.to, a);
        // (the camera lets them go)
        if (t.off) a.leaves = [b.x, b.z];
        t.goal = to;
        t.way = route(b, to);
        if (base.kind === "ship" && t.way) t.way = t.way.map(p => ({ l: base.to(...p) })); // (she may be under way)
        if (!t.way) {
          warn(a.name + " finds no way to " + JSON.stringify(t.off || t.to));
          t.way = [base.kind === "ship" ? { l: base.to(...to) } : to];
        }
        t.stuck = 0;
      }
      const p = t.way[0].l ? base.turnTo(t.way[0].l[0] * base.k, t.way[0].l[1] * base.k) : t.way[0],
        d = [p[0] - b.x, p[1] - b.z],
        l = Math.hypot(...d),
        x = b.x,
        z = b.z;
      if (l < (t.way.length > 1 ? 2.2 : 1.1)) {
        t.way.shift();
        if (!t.way.length) return true;
        return false;
      }
      if (USES.holds(b)) USES.leave(b);
      move(b, d[0] / l, d[1] / l, !!t.run, dt);
      t.moved = true;
      if (t.off && T - t.t0 > 0.5 && !inFrame(b)) return true;
      t.stuck = Math.hypot(b.x - x, b.z - z) < 0.02 && b.actK < 0.1 ? t.stuck + dt : 0;
      if (t.stuck > 1.2 || T - t.t0 > 30) {
        warn(a.name + " got stuck " + Math.round(l) + " before a corner of the way");
        return true;
      }
      return false;
    },
    turn: (t, a, dt) => {
      const b = a.b,
        [x, z] = t.camera ? [lens.eye[0], lens.eye[2]] : typeof t.to === "string" && actors.has(t.to) ? [actor(t.to).b.x, actor(t.to).b.z] : place(t.to), // prettier-ignore
        want = Math.atan2(x - b.x, z - b.z),
        d = turn(want - b.yaw);
      b.yaw = b.want = b.yaw + clamp(d, -dt * 4.2, dt * 4.2);
      return Math.abs(d) < 0.04;
    },
    act: (t, a) => {
      const b = a.b;
      if (!t.on) {
        if (!strike(b, t.act)) {
          warn(a.name + " can't " + t.act);
          return true;
        }
        t.on = true;
      }
      if (t.keep) return T - t.t0 > 0.6;
      if (T - t.t0 > t.secs) {
        b.stop = true;
        return true;
      }
      return false;
    },
    say: (t, a) => {
      if (!t.on) {
        const box = document.getElementById("says"),
          n = box.children.length;
        a.b.tone = tone(a, t);
        SPEECH.say(a.b, t.text, t.secs);
        for (const e of [...box.children].slice(n)) e.classList.add("staged");
        for (const e of [...box.children]) if (!ISLES.g.says.some(s => s.el === e) && e.classList.contains("say")) e.remove(); // prettier-ignore
        a.speaks = T + t.text.length / 42 + 0.15;
        t.on = ISLES.g.says.at(-1);
        if (t.on) t.on.el.classList.add("staged");
        // (a voice and no bubble: somebody out of the picture, or who tells it)
        if (t.on && t.unseen) t.on.el.style.display = "none";
        const p = onScreen([a.b.x, a.b.y + a.b.size * 1.1, a.b.z]);
        if (seen && !t.unseen && (!p || Math.abs(p[0]) > 0.95 || p[1] > 1.4)) warn(a.name + " says " + JSON.stringify(t.text) + " outside the picture"); // prettier-ignore
      }
      // (nobody is cut off in the middle of a sentence, and the mouth moves for as long as one hears it: tongue.js. In the game it takes a moment till a voice is made)
      if (!t.voiced && T - t.t0 < 2) {
        const voice = TONGUE.state.heard.find(h => h.b === a.b && !h.play.over);
        if (voice) {
          t.voiced = true;
          // (only to be read, as a thought is)
          if (t.silent) voice.play.stop();
          else {
            t.secs = Math.max(t.secs, T - t.t0 + voice.play.secs + 0.3);
            a.speaks = T + voice.play.secs;
            talk = Math.max(talk, heardAt() + voice.play.secs + 0.15);
            // (and the bubble stays as long)
            if (t.on && typeof t.on === "object") t.on.t = Math.max(t.on.t, t.secs - (T - t.t0));
          }
          if (!t.silent && !game) spoken.push({ who: a.name, text: t.text, from: heardAt(), secs: voice.play.secs, unseen: !!t.unseen }); // prettier-ignore
        } else if (!game && !t.silent && !t.mute) ((t.mute = true), spoken.push({ who: a.name, text: t.text, from: heardAt(), secs: 0, unseen: !!t.unseen })); // prettier-ignore
      }
      return T - t.t0 > t.secs;
    },
    wait: t => T - t.t0 > t.secs,
  };
  // the edge of the picture, and a good way past it
  const off = (a, way) => {
    const b = a.b,
      f = [lens.to[0] - lens.eye[0], lens.to[2] - lens.eye[2]],
      l = Math.hypot(...f),
      r = [-f[1] / l, f[0] / l],
      v = { right: r, left: [-r[0], -r[1]], away: [f[0] / l, f[1] / l] }[way] || fail("off goes left, right or away, not " + way); // prettier-ignore
    // (as far as there is dry land and a way, and rather aslant than into the sea)
    for (const far of base.kind === "land" || base.kind === "away" ? [90, 70, 50, 35] : [30, 22, 15, 10])
      for (const k of [0, 0.3, -0.3, 0.6, -0.6, 0.9, -0.9]) {
        const c = Math.cos(k),
          s = Math.sin(k),
          p = [b.x + (v[0] * c - v[1] * s) * far, b.z + (v[1] * c + v[0] * s) * far];
        if ((base.kind !== "land" || ground(...p) > 1) && base.foot(b, ...p, base.kind === "land" ? ground(...p) : base.start(b)) !== null && route(b, p)) return p; // prettier-ignore
      }
    return [b.x + v[0] * 40, b.z + v[1] * 40];
  };
  const spoken = [],
    heardAt = () => (window.FILM ? FILM.at() : clock);
  // How a line is said. Everybody has a voice of their own, and this is what becomes of it: so many times as high, as fast, as lively
  const TONES = {
      whisper: { air: 1, speed: 0.92, loud: 0.62 },
      softly: { breath: 0.07, speed: 0.92, range: 0.85, loud: 0.8 },
      sad: { f0: 0.94, speed: 0.84, range: 0.6, breath: 0.04, loud: 0.85 },
      tired: { f0: 0.93, speed: 0.78, range: 0.55, breath: 0.06, loud: 0.8 },
      warm: { f0: 0.97, speed: 0.93, range: 1.1, breath: 0.03 },
      excited: { f0: 1.13, speed: 1.12, range: 1.4, loud: 1.1 },
      cross: { f0: 1.03, speed: 1.05, range: 0.75, rough: 0.05, loud: 1.1 },
      shout: { f0: 1.26, range: 1.4, rough: 0.02, loud: 1.25 },
      flat: { range: 0.3 },
      slowly: { speed: 0.76 },
      quickly: { speed: 1.25 },
    },
    tone = (a, t) => {
      if (!t.how && !t.voice) return null;
      const w = { ...((a.b.tone = null), TONGUE.of(a.b)), ...t.voice },
        o = { ...t.voice };
      for (const h of [].concat(t.how || [])) {
        const q = TONES[h] || fail("nobody says it " + h + ": " + Object.keys(TONES).join(", "));
        for (const k in q) {
          if (k === "loud" || k === "air") o[k] = q[k];
          else if (k === "breath" || k === "rough") o[k] = w[k] = (w[k] || 0) + q[k];
          else o[k] = w[k] = (w[k] || (k === "f0" ? 128 : 1)) * q[k];
        }
      }
      return o;
    };
  // who can be heard, and from which side: as they are in the picture, and nobody is lost for being a few steps off
  const ears = () => {
    DESK.dip(heardAt() < talk);
    // (live it is the player who listens, as ever)
    if (!lens) return;
    for (const a of actors.values()) {
      const b = a.b,
        d = Math.hypot(b.x - lens.eye[0], b.z - lens.eye[2]),
        p = onScreen([b.x, b.y + b.size, b.z]);
      b.heard = { vol: 0.8 * clamp(1.15 - d / 420, 0.35, 1), pan: p ? clamp(p[0] * 0.4, -0.55, 0.55) : 0 };
    }
  };
  const LANE = { use: "legs", walk: "legs", turn: "legs", act: "hands", say: "mouth", wait: "none" };
  const NOW = {
    at: t => put(actor(t.who), place(t.to, actor(t.who)), t.yaw),
    face: t => {
      const b = actor(t.who).b,
        [x, z] = place(t.to);
      b.yaw = b.want = Math.atan2(x - b.x, z - b.z);
    },
    wear: t => wear(actor(t.who), t.model),
    hold: t => hold(actor(t.who), t.thing, t.how, t.size),
    drop: t => (t.how ? actor(t.who).hands.delete(t.how) : actor(t.who).hands.clear()),
    mood: t => {
      if (t.mood && !MOODS.includes(t.mood)) fail("no face called " + t.mood + ": " + MOODS.join(", "));
      const a = actor(t.who);
      if (t.mood && !((HD_MONS[a.b.name].looks || {})[t.mood] || []).length)
        warn(a.name + " has no face for " + t.mood);
      a.mood = t.mood || "";
    },
    // something is heard, by its name in SOUND (packs/isles/sound/sound.js), with what that one wants to be told
    sound: t => {
      if (typeof SOUND[t.name] !== "function" || /^(start|tick|into|hush|band|under|utter|mix|level)$/.test(t.name)) fail("nothing sounds like " + t.name + ": " + Object.keys(SOUND).filter(k => typeof Object.getOwnPropertyDescriptor(SOUND, k).value === "function").join(", ")); // prettier-ignore
      for (let i = 0; i < (t.times || 1); i++) setTimeout(() => SOUND[t.name](...(t.with || [])), i * 1000 * (t.every || 0.4)); // prettier-ignore
    },
    mix: t => DESK.desk(t.level, t.dips, t.secs),
    rest: t => {
      const b = actor(t.who).b;
      b.stop = true;
      if (USES.holds(b)) USES.leave(b);
    },
    give: t => {
      const a = actor(t.who),
        o = actor(t.to);
      if (!a.hands.size) fail(t.who + " has nothing to give");
      const k = t.of && a.hands.has(t.of) ? t.of : [...a.hands.keys()].at(-1),
        { name, size } = a.hands.get(k);
      a.hands.delete(k);
      hold(o, name, t.how, size);
    },
    prop: t => {
      const was = props.get(t.name);
      if (was) {
        if (was.p) A.st.props.splice(A.st.props.indexOf(was.p), 1);
        props.delete(t.name);
        if (was.p) A.replant();
      }
      if (!t.thing) return;
      const q = kindSize(t.thing),
        [x, z] = place(t.to),
        size = t.size || q.size,
        r = { name: t.thing, K: q.K, size, x, z, yaw: t.yaw || 0, p: null };
      // (what somebody could put out is put out: one walks round it and sits on it)
      if (base.kind !== "ship" && t.thing.startsWith("w_")) {
        r.p = A.place(t.thing, x, z, size / q.K.hi, r.yaw);
        A.replant();
      }
      props.set(t.name, r);
    },
  };

  // ---- a moment
  const tick = dt => {
    clock += dt;
    if (actors.size) ears();
    T += dt;
    const busy = new Set();
    for (const t of [...tasks.values()]) {
      const lane = LANE[t.what] === "none" ? "" : t.who + "/" + LANE[t.what];
      if (lane && busy.has(lane)) continue; // (one after another)
      if (lane) busy.add(lane);
      if (t.t0 === undefined) t.t0 = T;
      if (DO[t.what](t, t.who && actor(t.who), dt)) tasks.delete(t.id);
    }
    for (const a of actors.values()) {
      const b = a.b;
      if (live && b === A.st.me) continue;
      if (b !== A.st.me) b.hold = 1e9;
      // (whoever sits on something is held there by that)
      if (USES.holds(b)) {
        USES.live(b, dt);
        b.actK = Math.min(1, b.actK + dt * 2.6);
        continue;
      }
      b.job = b.path = b.then = null;
      // (whoever isn't on their way stands: and only then are they told so)
      if (![...tasks.values()].some(t => t.who === a.name && (t.what === "walk" || t.what === "use") && t.moved))
        move(b, 0, 0, false, dt);
      for (const { at: h } of a.hands.values()) {
        const [u, v] = ahead(b),
          y = b.y + b.up + (h.y + (h.up || 0)) * b.k;
        for (const s of h.one ? [h.one] : h.side ? [1, -1] : [])
          GRIP.hold(b, s, [b.x + (u * h.hand + v * h.side * s) * b.k, y, b.z + (v * h.hand - u * h.side * s) * b.k], 0.2, 1, true); // prettier-ignore
      }
    }
    // (she carries the camera along)
    if (base.kind === "ship" && base.v) {
      const o = base.o,
        d = [Math.sin(o.yaw) * base.v * dt, Math.cos(o.yaw) * base.v * dt];
      o.x += d[0];
      o.z += d[1];
      if (lens) for (const p of [lens.eye, lens.to]) ((p[0] += d[0]), (p[2] += d[1]));
      for (const a of actors.values()) aboard(a.b);
    }
    if (cam) {
      const l = aim(cam, cam.off, cam.rise);
      if (cam.steady) l.eye = lens.eye;
      const k = cam.fresh ? 1 : 1 - Math.exp(-dt * (cam.kind === "follow" ? 5 : 1.6));
      cam.fresh = false;
      point({ eye: l.eye.map((v, i) => (lens ? lens.eye[i] : v) * (1 - k) + v * k), to: l.to.map((v, i) => (lens ? lens.to[i] : v) * (1 - k) + v * k) }); // prettier-ignore
    }
    if (seen) {
      const s = JSON.stringify([
        lens && [lens.eye.map(round), lens.to.map(round)],
        [...actors.values()].map(a => [a.b.name, round(a.b.x), round(a.b.z), round(a.b.up), round(a.b.yaw), round(a.b.ph), round(a.b.amp), a.b.act, a.mood, [...a.hands].map(([k, h]) => k + h.name)]), // prettier-ignore
        [...props].map(([n, p]) => [n, p.name, p.x, p.z, p.yaw]),
        ISLES.g.says.map(q => [q.text, round(q.t)]),
      ]);
      for (let i = 0; i < s.length; i++) hash = (Math.imul(hash, 31) + s.charCodeAt(i)) | 0;
    }
  };
  // everybody has their own mind again, those who were sent home are back, and nothing of the stage is left
  const end = () => {
    if (!home) return;
    for (const n of [...props.keys()]) NOW.prop({ name: n });
    A.go = go;
    A.strike = strike;
    LOOSE.scene = was;
    AWAY.scene = wasAway;
    AWAY.eye = itsEye;
    BUGS.scene = crawl;
    if (!game) A.st.free = null;
    DESK.dip(false);
    for (const a of actors.values()) {
      if (live && a.b === A.st.me) continue;
      if (USES.holds(a.b)) USES.leave(a.b);
      Object.assign(a.b, { onStage: false, aboard: null, deck: null, live: {}, body: {}, act: "", actK: 0, stop: false, head: undefined, job: "", path: null, look: undefined, heard: null, tone: null }); // prettier-ignore
    }
    if (game) return leave();
    // (everybody where they were before, as they were)
    for (const [b, q] of home.were) Object.assign(b, q);
    if (!home.away) A.st.herd.splice(0, 1e9, ...home.all.slice(0, home.all.length - home.crew));
    ISLES.g.crew.push(...home.all.slice(home.all.length - home.crew));
    Object.assign(WORDS.lines, home.lines);
    home.style.remove();
    if (home.ship) {
      ISLES.fleet.splice(ISLES.fleet.indexOf(home.ship), 1);
    }
    for (const s of ISLES.g.says) s.el.remove();
    ISLES.g.says = [];
    if (home.away) AWAY.out("");
    else {
      Object.assign(A.st.me, { x: home.me[0], z: home.me[1], y: 60 });
      A.settleIn(A.st.me);
    }
    actors.clear();
    tasks.clear();
    base = LAND;
    grid = hullTris = null;
    cam = lens = home = null;
    return A.st.herd;
  };

  // after a scene of the game: whoever was in it goes on from where they are, those who were fetched from elsewhere are back there, and whoever was made for it is gone
  const leave = () => {
    for (const a of actors.values()) {
      const q = home.were.get(a.b);
      if (live && a.b === A.st.me) continue;
      if (a.model !== q.name) Object.assign(a.b, { name: q.name, K: q.K, size: q.size, k: q.k, r: q.r });
      delete a.b.hold;
      if (a.b === A.st.me) continue;
      Object.assign(a.b, { held: q.held, hold: 0, isle: q.isle, inn: q.inn, held0: undefined });
      if (q.far) Object.assign(a.b, { x: q.x, y: q.y, z: q.z, yaw: q.yaw, want: q.yaw });
      if (q.made) A.st.herd.splice(A.st.herd.indexOf(a.b), 1);
    }
    for (const q of ISLES.g.says) if (q.el.classList.contains("staged")) q.el.remove();
    ISLES.g.says = ISLES.g.says.filter(q => q.el.isConnected);
    actors.clear();
    tasks.clear();
    base = LAND;
    grid = hullTris = null;
    cam = lens = home = null;
    return A.st.herd;
  };

  // the place with the most room on the island: dry, flat, and nothing standing there
  const roomy = () => {
    let best = null;
    const free = (x, z) =>
      ground(x, z) > 1 &&
      !A.blocked({ x: 1e6, z: 1e6, r: 3, low: -3, K: {} }, x, z) &&
      (base.kind === "away" || !I.trees.some(t => Math.hypot(t[0] - x, t[1] - z) < 7));
    for (let u = -isle.r; u <= isle.r; u += 8)
      for (let w = -isle.r; w <= isle.r; w += 8) {
        const x = isle.x + u,
          z = isle.z + w,
          h = ground(x, z);
        if (Math.hypot(u, w) > isle.r || !free(x, z)) continue;
        let r = 6;
        for (; r < 48; r += 6) {
          let ok = true;
          for (let k = 0; k < 12 && ok; k++) {
            const a = x + Math.sin((k / 12) * TAU) * r,
              c = z + Math.cos((k / 12) * TAU) * r;
            ok = free(a, c) && Math.abs(ground(a, c) - h) < 0.6 + r * 0.05;
          }
          if (!ok) break;
        }
        if (!best || r > best.r) best = { x, z, r };
      }
    if (!best || best.r < 18)
      warn("there is hardly room for a stage on " + isle.name + ": say at, or take another island");
    return best ? [best.x, best.z] : [isle.x, isle.z];
  };

  return (window.STAGE = {
    tick,
    end,
    // the way there, for a place that isn't simply there: the player's own body goes ahead. Some time has to go by before set
    go: q => {
      const me = A.st.me,
        p = AWAY.place(q.isle);
      home = { me: [me.x, me.z], away: false };
      if (p) {
        // (whoever comes for the first time is shown round, and that has a camera of its own)
        const S = p.mine();
        S.come = S.come || 1;
        AWAY.eye = () => null;
        AWAY.go(p);
        home.away = true;
        return;
      }
      isle = I.L.find(i => i.id === q.isle || i.name === q.isle) || fail("no island or place called " + q.isle + ": " + I.L.map(i => i.id).join(", ") + "; " + ["city", "above", "below", "cabin", "greenhorn"].filter(AWAY.place).join(", ")); // prettier-ignore
      if (q.room) {
        const L = INDOORS.HOUSES(I).filter(h => Math.hypot(h.cx - isle.x, h.cz - isle.z) < isle.r + 30),
          h = q.room === true ? L[0] : L.find(h => h.key === q.room);
        if (!h) fail(L.length ? "no house called " + q.room + " there: " + L.map(h => h.key).join(", ") : "there is no house on " + isle.name); // prettier-ignore
        Object.assign(me, { x: h.cx, z: h.cz, y: 40 });
        me.y = I.h(h.cx, h.cz) + 1;
      } else Object.assign(me, { x: isle.x, z: isle.z, y: 60 });
    },
    enter: q => {
      const me = A.st.me;
      game = true;
      live = !!q.live;
      isle = I.L.find(i => i.id === q.isle || i.name === q.isle) || fail("no island called " + q.isle);
      if (q.room) {
        if (!INDOORS.at) fail("whoever plays isn't in a house");
        base = inRoom(INDOORS.at);
        O = [INDOORS.at.cx, INDOORS.at.cz];
      } else O = [isle.x + q.at[0], isle.z + q.at[1]];
      home = { game: true, were: new Map() };
      for (const n of q.cast) {
        const [name, model = name] = n.split(":"),
          // (whoever one is plays themself)
          b =
            model === "me" || me.name === model ? me : A.st.herd.find(b => b.name === model && !b.onStage && !b.guest);
        const made = !b,
          o = b || A.being(model, ...O) || fail("nobody is called " + model),
          far = o !== me && Math.hypot(o.x - O[0], o.z - O[1]) > 170;
        home.were.set(o, { name: o.name, K: o.K, size: o.size, k: o.k, r: o.r, x: o.x, y: o.y, z: o.z, yaw: o.yaw, held: o.held, isle: o.isle, inn: o.inn, far, made }); // prettier-ignore
        if (made) A.st.herd.push(o);
        if (USES.holds(o)) USES.leave(o);
        // (live, whoever plays is only somebody to walk up to)
        if (o !== me || !live) Object.assign(o, { onStage: true, talk: null, act: "", actK: 0, stop: false, goal: null, look: undefined }); // prettier-ignore
        if (o !== me) Object.assign(o, { held: 1, hold: 1e9, isle, fishing: null, deck: null, rider: null, crewT: 0 });
        actors.set(name, { name, b: o, model: o.name, hands: new Map(), mood: "", speaks: 0, gone: made || far });
        // (a face made for it means that their body is made anew: only where a scene asks for one)
        if (q.moods) faces(o.name);
      }
      // (somebody who was fetched is nowhere to be seen till they are given a place)
      for (const a of actors.values()) if (a.gone) Object.assign(a.b, { x: O[0], z: O[1], y: -400 });
      return true;
    },
    // is it somebody who isn't in this scene, and better says nothing meanwhile?
    hushes: b => game && !live && !staged(b),
    // is that actor still waiting for a place?
    gone: n => actor(n).gone,
    warned: () => warned.splice(0),
    get lens() {
      return lens;
    },
    set: q => {
      const me = A.st.me;
      if (home.away) {
        if (!AWAY.on) fail("it takes longer to get to " + q.isle);
        base = elsewhere();
        isle = ISLES.g.isle;
        O = [0, 0];
        O = q.at || AWAY.place(q.isle).spot.slice(); // (where one comes in)
      } else if (q.room) {
        if (!INDOORS.at) fail("nobody got into the house");
        base = inRoom(INDOORS.at);
        O = [INDOORS.at.cx, INDOORS.at.cz];
      } else if (q.ship) {
        const k = q.ship === true ? "sloop" : q.ship;
        if (!ISLES.ships[k]) fail("no ship called " + k + ": " + Object.keys(ISLES.ships).join(", "));
        if (!DECK.PLAN[k])
          fail("on the " + k + " there is no deck to walk about on: " + Object.keys(DECK.PLAN).join(", "));
        // out where it is deep, off the island's landing stage or whichever way there is room
        const from = Math.atan2(isle.dx, isle.dz);
        let at = null;
        for (const far of [190, 260, 340, 430])
          for (let i = 0; i < 16 && !at; i++) {
            const a = from + ((i % 2 ? -1 : 1) * Math.ceil(i / 2) * TAU) / 16,
              x = isle.x + Math.sin(a) * (isle.r + far),
              z = isle.z + Math.cos(a) * (isle.r + far);
            if ([0, 1, 2, 3, 4, 5, 6, 7].every(j => [0, 45, 90].every(r => I.h(x + Math.sin(j * 0.785) * r, z + Math.cos(j * 0.785) * r) < -8))) at = [x, z, a + 1.2]; // prettier-ignore
          }
        if (!at) fail("there is no room for a ship off " + isle.name);
        const o = Object.assign({}, ISLES.boat, {
          kind: k,
          x: at[0],
          z: at[1],
          yaw: at[2],
          v: q.sails ? 14 : 0,
          tr: 0,
          live: {},
          sea: undefined,
          wk: undefined,
          load: undefined,
        });
        ISLES.fleet.push(o);
        home.ship = o;
        base = onDeck(o, DECK.PLAN[k]);
        base.v = q.sails ? (q.sails === true ? 14 : q.sails) : 0;
        O = [o.x, o.z];
      } else O = q.at ? [isle.x + q.at[0], isle.z + q.at[1]] : roomy();
      // (only the picture, and what is said on the stage)
      const c = document.createElement("style");
      c.textContent = "body>*:not(canvas):not(#says){visibility:hidden!important}#says>:not(.staged){display:none!important}#says>.staged{visibility:visible!important}#says>.staged *{visibility:visible}"; // prettier-ignore
      document.head.append(c);
      const all = [...A.st.herd, ...ISLES.g.crew];
      Object.assign(home, { style: c, lines: { ...WORDS.lines }, models: new Map(), all, crew: ISLES.g.crew.length, were: new Map(all.map(b => [b, { x: b.x, z: b.z, y: b.y, yaw: b.yaw, isle: b.isle, held: b.held, hold: b.hold, inn: b.inn, deck: b.deck, size: b.size, name: b.name, K: b.K, k: b.k, r: b.r }])) }); // prettier-ignore
      // (everybody on the isles goes home but those who are wanted, and the critters aren't seen, or a snail as large as a dog is in every other picture)
      if (!q.critters) BUGS.scene = () => {};
      ISLES.g.crew.length = 0;
      // (elsewhere the list is theirs who live there: they go on with their day in it, and are not seen)
      if (home.away) A.st.herd = [];
      else A.st.herd.length = 0;
      for (const n of q.cast) {
        const [name, model = name] = n.split(":"),
          b = all.find(b => b.name === model && !b.onStage) || A.being(model, ...O);
        if (!b) fail("nobody is called " + model + ": " + Object.keys(WORDS.names).join(", "));
        Object.assign(b, { onStage: true, held: 1, hold: 1e9, isle: ISLES.g.isle && home.away ? ISLES.g.isle : isle, inn: null, talk: null, fishing: null, deck: null, rider: null, crewT: 0, goal: null, look: undefined }); // prettier-ignore
        A.st.herd.push(b);
        const a = { name, b, model, hands: new Map(), mood: "", speaks: 0 };
        actors.set(name, a);
        home.models.set(name, model);
        faces(model);
        // (till they are given a place they wait where nobody looks)
        Object.assign(b, { x: O[0], z: O[1], y: 60 });
        a.gone = true;
      }
      // (the player's body stays about, for the game goes by it: which island is near, whether the roof is off. On a ship it waits ashore)
      if (base.kind === "land") {
        Object.assign(me, { x: O[0], z: O[1], y: 60 });
        A.settleIn(me);
      }
      for (const k in WORDS.lines) WORDS.lines[k] = ["..."];
      return base.kind === "land"
        ? [O[0] - isle.x, O[1] - isle.z].map(Math.round)
        : base.kind === "away"
          ? O.map(Math.round)
          : null;
    },
    start: L => {
      for (const t of L)
        if (NOW[t.what]) {
          NOW[t.what](t);
          if (t.who && (t.what === "at" || t.what === "wear")) actor(t.who).gone = actor(t.who).gone && t.what !== "at";
        } else tasks.set(t.id, t);
    },
    done: id => !tasks.has(id),
    // whoever reads faster than that is spoken: on with it
    hurry: id => {
      const t = tasks.get(id);
      if (!t || t.t0 === undefined) return;
      for (const h of TONGUE.state.heard) if (t.who && h.b === actor(t.who).b) h.play.stop();
      if (t.who) actor(t.who).speaks = T;
      if (t.on && typeof t.on === "object") t.on.t = 0;
      talk = -9;
      tasks.delete(id);
    },
    left: () => [...tasks.values()].map(t => (t.who || "") + " " + t.what),
    // a new shot: whatever was under way is over, unless keep
    shot: q => {
      if (!q.keep) {
        for (const [id, t] of tasks) if (!t.fresh) tasks.delete(id);
        for (const s of ISLES.g.says) s.el.remove();
        ISLES.g.says = [];
        talk = -9;
      }
      // (each shot has a clock of its own and begins from rest, or a change in one would be seen in all that come after)
      for (const t of tasks.values()) if (t.t0 !== undefined) t.t0 -= T;
      T = 0;
      for (const a of actors.values()) {
        a.leaves = null;
        a.speaks = 0;
        if (!q.keep && USES.holds(a.b)) continue;
        if (!q.keep) Object.assign(a.b, { amp: 0, run: 0, ph: 0, act: "", actK: 0, stop: false, head: undefined, pace: undefined, live: {}, body: {} }); // prettier-ignore
      }
      q.since = T;
      q.label = q.label || q.kind + " " + q.who.join(", ");
      if (q.who.length === 1 && q.kind !== "follow" && actors.has(q.who[0].split(".")[0])) q.yaw0 = actor(q.who[0].split(".")[0]).b.yaw; // prettier-ignore
      for (const s of q.who) if (actors.has(s.split(".")[0]) && actor(s.split(".")[0]).gone) fail(s + " is in a shot and hasn't been given a place yet: " + s + ".at([x, z])"); // prettier-ignore
      cam = null;
      const c = choose(q);
      cam = Object.assign(q, { off: c.off, rise: c.rise, fresh: true });
      lens = null;
      point(aim(cam, cam.off, cam.rise));
    },
    seen: v => (seen = v),
    // all that was said aloud: [{who, text, from, secs}]
    spoken: () => spoken,
    take: () => {
      const r = { digest: (hash >>> 0).toString(36), warn: warned.splice(0) };
      hash = 7;
      return r;
    },
    // is everybody who is in the shot in the picture?
    check: () => {
      for (const s of cam ? cam.who : []) {
        const a = actors.get(s.split(".")[0]);
        if (a && !a.leaves && !inFrame(a.b) && s.split(".").length === 1) warn(a.name + " is out of the picture in " + cam.label); // prettier-ignore
      }
    },
    place,
    actors,
    world: () => world,
    // (for whoever builds on it: how many triangles there are about, and what is between two points)
    look: (e, t) => (grid || lay(), e ? between(e, t, []) : [...grid.values()].reduce((n, L) => n + L.length, 0)),
  });
};
