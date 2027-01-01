// Bodies by OSC: head, hands, fingers, hips and feet of anybody on the isles, moved by messages with an address each, as VRChat has them. Its own addresses mean here what they mean there (docs.vrchat.com/docs/osc-overview, looked up 2026-12-31); what it has none for, hands above all, is beside them under /isles.
//   /avatar/parameters/GestureLeft, GestureRight          0 to 7 (gesture.js)
//   /avatar/parameters/GestureLeftWeight, ...RightWeight  0 to 1
//   /avatar/parameters/Viseme                             0 to 14: 0 is a shut mouth
//   /tracking/trackers/head/position, /rotation           x y z in metres, and degrees
//   /tracking/trackers/1 .. 8/position, /rotation         the lowest two are feet, the one nearest the middle is the hips; the others are not used yet
//   /chatbox/input                                        text, at once
//   /isles/hand/left/position, /rotation, and right       a hand: with nothing turned it is held flat, its fingers ahead and its back up
//   /isles/fingers/left, right                            five numbers, thumb to little finger: 0 straight, 1 closed
//   /isles/face                                           a word: happy, talk, sleep, shut, or nothing
//   /isles/reset                                          everything goes back to what it does by itself
// Places are Unity's, as there: x to the right, y up, z ahead, from between the feet of somebody whose eyes are 1.6 metres up, whoever they are. Turns are degrees, about z first, then x, then y.
// OSC.hear(b, address, args, secs) -> "" or what is wrong with it. b: a body, one's own or somebody's who lives here. It lasts for secs, or until it is said anew. An agent has it as the tool `osc` (seat.js); a script on the page says OSC.hear(OSC.who("cog"), ...); other programs come by tools/osc/bridge.js, which has to be asked for in Settings.
// What comes of it is the same bundle a friend with a headset sends of themselves (HEADSET.pose, stand), so whoever is over sees a player's. No arm is ever held out straight and raised, whatever is asked for (wear.js, AGENTS.md rule 9). Author: rivet.
"use strict";
const OSC = (() => {
  const TALL = 1.6, // how high the eyes are of whoever the metres are said for
    PORT = 8798,
    RAD = Math.PI / 180,
    { norm, cross } = b3,
    clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
    FACES = ["", "happy", "talk", "mumble", "sleep", "shut", "cross", "sad", "wow"];
  let H = null,
    A = null,
    T = 0,
    line = null,
    wait = 0;
  const ALL = new Map(); // body -> what was said of it
  const fresh = () => ({ till: 0, head: { p: [0, TALL, 0], r: [0, 0, 0] }, hand: {}, gest: { left: [0, 0], right: [0, 0] }, fing: {}, now: {}, track: {}, face: "", mouth: 0 }); // prettier-ignore
  // Unity's turn, as three directions: right, up, ahead. (Its x is the other way round from ours: a body's own left is +x here)
  const turn = ([x, y, z]) => {
    const [a, b, c] = [x, y, z].map(v => v * RAD),
      R = v => {
        let [p, q, r] = v;
        [p, q] = [p * Math.cos(c) - q * Math.sin(c), p * Math.sin(c) + q * Math.cos(c)];
        [q, r] = [q * Math.cos(a) - r * Math.sin(a), q * Math.sin(a) + r * Math.cos(a)];
        [p, r] = [p * Math.cos(b) + r * Math.sin(b), -p * Math.sin(b) + r * Math.cos(b)];
        return [-p, q, r];
      };
    return { x: R([1, 0, 0]), y: R([0, 1, 0]), z: R([0, 0, 1]) };
  };
  const num = (L, n, most) => L.length >= n && L.slice(0, n).every(v => typeof v === "number" && isFinite(v) && Math.abs(v) <= most); // prettier-ignore
  const hear = (b, address, args = [], secs = 60) => {
    if (!b || !b.K) return "nobody is there";
    if (typeof address !== "string") return "an address is a text that begins with /";
    const L = Array.isArray(args) ? args : [args],
      a = address.split("/").slice(1),
      last = a.at(-1);
    if (address === "/isles/reset") return (b.dry || forget(b), "");
    if (address === "/chatbox/input") return typeof L[0] === "string" ? (H.say(b, L[0].slice(0, 144)), "") : "it takes a text"; // prettier-ignore
    const q = ALL.get(b) || fresh(),
      // (still: nothing was said of them, they only sit. Now something is)
      keep = () => (b.dry ? "" : ((q.still = false), (q.till = T + clamp(+secs || 60, 0.2, 600)), ALL.set(b, q), ""));
    if (a[0] === "avatar" && a[1] === "parameters") {
      const v = typeof L[0] === "boolean" ? +L[0] : L[0],
        m = /^Gesture(Left|Right)(Weight)?$/.exec(last);
      if (!num([v], 1, 1000)) return "it takes a number";
      if (m) {
        q.gest[m[1].toLowerCase()][m[2] ? 1 : 0] = m[2] ? clamp(v, 0, 1) : clamp(Math.round(v), 0, 7);
        delete q.fing[m[1].toLowerCase()];
        return keep();
      }
      if (last === "Viseme") return ((q.mouth = v), keep());
      return "no parameter called " + last;
    }
    if (a[0] === "tracking" && a[1] === "trackers" && a.length === 4 && /^(position|rotation)$/.test(last)) {
      if (!num(L, 3, last === "position" ? 4 : 3600)) return "it takes three numbers: metres, or degrees";
      const w = a[2] === "head" ? q.head : /^[1-8]$/.test(a[2]) ? (q.track[a[2]] = q.track[a[2]] || { r: [0, 0, 0] }) : null; // prettier-ignore
      if (!w) return "trackers are head and 1 to 8";
      w[last === "position" ? "p" : "r"] = L.slice(0, 3);
      return keep();
    }
    if (a[0] === "isles" && a[1] === "hand" && /^(left|right)$/.test(a[2]) && /^(position|rotation)$/.test(last)) {
      if (!num(L, 3, last === "position" ? 4 : 3600)) return "it takes three numbers: metres, or degrees";
      const w = (q.hand[a[2]] = q.hand[a[2]] || { r: [0, 0, 0] });
      w[last === "position" ? "p" : "r"] = L.slice(0, 3);
      return keep();
    }
    if (a[0] === "isles" && a[1] === "fingers" && /^(left|right)$/.test(last)) {
      if (!num(L, 5, 10)) return "it takes five numbers, 0 to 1";
      q.fing[last] = L.slice(0, 5).map(v => clamp(v, 0, 1));
      return keep();
    }
    if (address === "/isles/face") {
      if (!FACES.includes(L[0] || "")) return "faces are " + FACES.slice(1).join(", ");
      return ((q.face = L[0] || ""), keep());
    }
    return "there is nothing at " + address;
  };
  // many at once, as an agent writes them: a line each, "/address 1 2 3 @0.5" (@: so many seconds from now) -> {ok, text}
  let due = [];
  const script = (b, text) => {
    if (typeof text !== "string") return { ok: false, text: "It takes lines of text." };
    const L = text.split(/\n|;/).map(l => l.trim()).filter(Boolean), // prettier-ignore
      bad = [],
      todo = [];
    if (!L.length || L.length > 60) return { ok: false, text: "Between 1 and 60 lines." };
    L.forEach((l, i) => {
      const w = l.split(/\s+/),
        at = /^@\d+(\.\d+)?$/.test(w.at(-1)) ? Math.min(60, +w.pop().slice(1)) : 0,
        a = w.shift(),
        v = w.map(x => (x !== "" && isFinite(x) ? +x : x)),
        // (tried on nobody first: all of it is right, or none of it is done)
        why = a === "/chatbox/input" ? "speak with say" : hear({ K: 1, dry: 1 }, a, v);
      if (why) bad.push("Line " + (i + 1) + ": " + why + ".");
      todo.push({ b, a, v, t: T + at });
    });
    if (bad.length) return { ok: false, text: bad.slice(0, 6).join("\n") };
    due = due.filter(q => q.b !== b).concat(todo);
    return { ok: true, text: "Your body does that. It lasts a minute, or until /isles/reset or stop." };
  };
  const forget = b => {
    due = due.filter(q => q.b !== b);
    if (!ALL.delete(b)) return;
    HEADSET.pose(b, null);
    b.oscs = null;
  };
  // the bundle: see `place` in headset.js. In heights of the body, as it stands
  const bundle = (b, q, dt) => {
    const e = WEAR.eye(b.name),
      k = (e ? e[1] * b.k : b.size * 0.8) / TALL / (b.size || 16), // (a metre, in heights of them)
      at = p => [-p[0] * k, p[1] * k, p[2] * k],
      h = turn(q.head.r),
      out = Array(11).fill(0),
      f7 = [0, 1, ...h.z.map(v => -v), ...h.y];
    out[0] = Math.atan2(h.z[0], h.z[2]);
    out[1] = -Math.asin(clamp(h.z[1], -1, 1));
    const curls = [];
    for (const [s, i, o] of [
      ["left", 2, 1],
      ["right", 3, -1],
    ]) {
      // prettier-ignore
      const w = q.hand[s],
        [id, hard] = q.gest[s],
        to = q.fing[s] || GESTURE.curl(id, hard);
      q.now[s] = GESTURE.ease(q.now[s], to, dt);
      curls.push(...q.now[s]);
      if (!w || !w.p) {
        f7.push(0, 0, 0, 0, 0, 0, 0);
        continue;
      }
      const m = turn(w.r);
      out[i] = at(w.p);
      // (held flat, back up: the thumb of the left hand is to the right, and of the right one to the left)
      f7.push(...m.z, ...m.x.map(v => v * o), id === 1 ? 1 : 0);
    }
    out[7] = f7;
    out[8] = at(q.head.p);
    out[9] = curls;
    out[10] = [q.gest.left[0], q.gest.right[0], b === A.st.me ? GESTURE.chosen(H.S.vrFace) : 0];
    const L = Object.values(q.track).filter(t => t.p).sort((a, b) => a.p[1] - b.p[1]); // prettier-ignore
    if (L.length > 1) {
      const F = L.slice(0, 2).sort((a, b) => a.p[0] - b.p[0]);
      out[5] = [...at(F[0].p), ...norm([turn(F[0].r).z[0], 0, turn(F[0].r).z[2] || 1e-6])];
      out[6] = [...at(F[1].p), ...norm([turn(F[1].r).z[0], 0, turn(F[1].r).z[2] || 1e-6])];
    }
    const hip = L.slice(2).sort((a, b) => Math.abs(a.p[1] - 0.95) - Math.abs(b.p[1] - 0.95))[0];
    // (from straight under the head to where they are: all of the body below the neck goes along)
    if (hip) out[4] = [0, -1, 0, ...norm(at(hip.p).map((v, i) => v - out[8][i]))];
    return out;
  };
  // All of that is said as the body has it: ahead is ahead of it. A headset says where its eyes are, which way they look and how each hand is held by the isles' own north and east, and so it has to be here (told[7] and told[8] in headset.js). For whoever faced south the head sat on the wrong side of them otherwise
  const abroad = (b, q) => {
    const c = Math.cos(b.yaw),
      n = Math.sin(b.yaw),
      turned = (L, i) => {
        const [x, z] = [L[i], L[i + 2]];
        L[i] = c * x + n * z;
        L[i + 2] = c * z - n * x;
      };
    for (const i of [2, 5, 8, 11, 15, 18]) turned(q[7], i);
    turned(q[8], 0);
    return q;
  };
  // ---- programs beside the page, by a small bridge on the player's own computer. Only when they have turned it on, and only for their own body and those who live here
  const listen = () => {
    if (!H.S.osc) return void (line && ((line.onclose = null), line.close(), (line = null)));
    if (line || T < wait) return;
    wait = T + 5;
    try {
      line = new WebSocket("ws://127.0.0.1:" + PORT);
    } catch {
      return void (line = null);
    }
    line.onmessage = e => {
      try {
        const [address, args, who] = JSON.parse(e.data);
        // (what comes in a stream is over when the stream is)
        hear(who ? OSC.who(String(who)) : A.st.me, address, args, 3);
      } catch {
        // (not for us)
      }
    };
    line.onclose = () => (line = null);
  };
  return {
    start: h => {
      H = h;
      A = h.api;
    },
    hear,
    script,
    forget,
    who: n => (n === "me" ? A.st.me : A.st.herd.find(b => b.name === n && !b.guest) || H.crew().find(b => b.name === n) || null), // prettier-ignore
    tick: dt => {
      T += dt;
      listen();
      for (const q of due) if (q.t <= T) hear(q.b, q.a, q.v);
      due = due.filter(q => q.t > T);
      // (sat down somewhere, loco.js: the same bundle)
      if (LOCO.on && !HEADSET.on) {
        const m = A.st.me;
        if (!ALL.has(m)) ALL.set(m, Object.assign(fresh(), { still: true }));
        ALL.get(m).till = T + 1;
      }
      for (const [b, q] of ALL) {
        // (whoever has a headset on is moved by that)
        if (T > q.till || (b === A.st.me && HEADSET.on)) {
          forget(b);
          continue;
        }
        const s = LOCO.on && b === A.st.me;
        HEADSET.pose(b, (b.oscs = abroad(b, q.still && s ? LOCO.bundle() : s ? LOCO.bundle(bundle(b, q, dt)) : bundle(b, q, dt))), dt); // prettier-ignore
      }
    },
    // onto what is about to be drawn of them
    scene: s => {
      for (const [b, q] of ALL) {
        const m = b.oscs && s.mons.find(m => m.who === b.id && m.name === b.name);
        if (!m) continue;
        HEADSET.stand(m, b, b.oscs);
        const look =
          q.mouth > 0
            ? "talk"
            : q.face || (b === A.st.me && GESTURE.face(q.gest.left[0], q.gest.right[0], GESTURE.chosen(H.S.vrFace)));
        if (look) m.pose = Object.assign({}, m.pose, { look });
      }
    },
    // for friends: mine, when it isn't a headset that says it
    place: () => (A && A.st.me.oscs) || null,
    holds: b => ALL.has(b),
    get state() {
      return ALL;
    },
  };
})();
