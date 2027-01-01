// The isles in a headset (WebXR, out of a browser on a computer that the headset hangs on: a Quest 3 by Link, Air Link, Steam or Virtual Desktop). One stands where one's character stands, as high as they are, with their body under one's head and their hands where one's own are. docs/HANDOVER.md says how far it is, docs/rfcs/vr.md where it goes.
// The rig is where the floor of one's room lies on the isles: at the feet of whoever one is, turned by `rig`. st.yaw is that and the turn of the head together, so that walking, the body and a ship that turns are what they are in view.js. A metre is `unit` long: so much that both have their eyes equally high.
// Left stick: walk (pushed right over: run). Right stick: turn. Either pressed in: the radial menu (radial.js). Trigger: what that hand points at, or else what E does. Grip: what that hand is at. A: jump, B: F and back (in the water A comes up and B goes down), X: R, Y: the book. Held up, the left hand has a menu over it; the book hangs in the air and is pressed with either hand (pane.js), and a stick rolls it.
// isles.js calls start; area/area.js gives A.shows (a moment and a picture) and asks st.eyes3 to draw it. Author: wingnut.
"use strict";
const HEADSET = (() => {
  const TAU = Math.PI * 2,
    TURN = 2.4, // how fast one turns, a second
    KEYS = {
      left: { 1: "grab", 0: "pull", 4: "KeyR", 5: "book" },
      right: { 1: "grab", 0: "pull", 4: "Space", 5: "KeyF" },
    },
    // how finely each eye is drawn, against what the headset asks for. It may go down two steps by itself when pictures come late, and no further: less than that is seen at once, and looks broken (Rince, 2026-12-30). A step that made nothing faster is taken back, for then it is the page that is slow and not the card
    FINE = [1, 0.9, 0.8],
    turned = a => a - TAU * Math.round(a / TAU);
  let H = null,
    A = null,
    S = null, // the session
    there = false,
    ref = null,
    layer = null,
    rig = 0,
    last = 0,
    unit = 10,
    tall = 0, // how high the eyes of whoever wears it are, in metres
    mid = null, // where in the room one stood to begin with
    floor = true,
    pose = null,
    hands = {},
    rays = {},
    held = new Map(),
    again = false,
    anew = false, // to be measured at the next picture
    was = 0,
    pace = 1 / 72,
    best = 1 / 72,
    calm = null, // which way the picture on the monitor looks: after the head, and smoothly
    slow = 0,
    good = 0, // for how long there has been time to spare
    tried = null, // {pace, t}: what it was like before the last step down, and since when
    stuck = false,
    rich = 2, // the most of the extras there may be, by what has been too much already
    had = 0, // and what there was of them on the screen
    fine = 0,
    lift = 0, // how far the floor is moved so that whoever sits, or says how tall they are, has their eyes where their character's are
    still = 0, // for how long the head has been held as one holds it with a headset on
    sized = false,
    where0 = null,
    pads = {},
    over = null, // at a table: {rig, unit, mid, b}
    tells = null; // my head and hands, for friends
  // how finely just now, and what whoever wears it has chosen
  const sharp = () => (H.S.vrFine > 0 ? clamp(H.S.vrFine, 0.5, 1) : FINE[fine]),
    clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
    up1 = () => (floor ? lift : tall),
    buzz = (side, k = 0.35, ms = 14) => {
      const a = pads[side] && pads[side].hapticActuators && pads[side].hapticActuators[0];
      if (a && a.pulse) a.pulse(k, ms);
    };
  const key = (type, code) => dispatchEvent(new KeyboardEvent(type, { code, cancelable: true, bubbles: true }));
  // a place in the room, as one on the isles
  const place = (p, base) => {
    const c = Math.cos(rig),
      s = Math.sin(rig),
      x = (p[0] - mid[0]) * unit,
      z = (p[2] - mid[1]) * unit;
    return [base[0] + c * x + s * z, base[1] + p[1] * unit, base[2] - s * x + c * z];
  };
  const way = v => {
    const c = Math.cos(rig),
      s = Math.sin(rig);
    return [c * v[0] + s * v[2], v[1], -s * v[0] + c * v[2]];
  };
  // and from the isles into the room
  const away = v => {
    const c = Math.cos(rig),
      s = Math.sin(rig);
    return [c * v[0] - s * v[2], v[1], s * v[0] + c * v[2]];
  };
  const back = (p, base) => {
    const d = away([(p[0] - base[0]) / unit, 0, (p[2] - base[2]) / unit]);
    return [d[0] + mid[0], (p[1] - base[1]) / unit - up1(), d[2] + mid[1]];
  };
  // where the floor of the room is
  const base = cam => {
    const m = A.st.me,
      f = m.deck ? [m.deck[12], m.deck[13], m.deck[14]] : [m.x, m.y + (m.up || 0), m.z],
      h = eyes();
    // (whatever has a camera of its own is seen from where that is; and whoever sits down sits lower)
    if (!VIEW.on || !H.holds()) return cam ? [cam.eye[0], cam.eye[1] - h, cam.eye[2]] : f;
    // (only as far as somebody really sits or crouches: what a body does by itself, breathing and stepping, would shake the world)
    {
      const z = (m.size || 16) * 0.84,
        e = VIEW.rel;
      if (e) f[1] += Math.min(0, e[3] - z * 0.88) * large();
    }
    if (pose && SWIM.on) {
      const y = f[1] + (pose.transform.position.y + up1()) * unit;
      f[1] += SWIM.clear(y) - y;
    }
    f[1] -= LOCO.drop;
    // (whoever swims or lies has their head a good way from their feet)
    const o = VIEW.rel;
    if (o && Math.hypot(o[0], o[2]) > (A.st.me.size || 16) * 0.3) return [f[0] + o[0], f[1], f[2] + o[2]];
    // (and nothing that goes by where one looks: the headset says itself how eyes go round a neck, and a world that slid along by a hand's breadth felt wrong and shook. Vroku, 2026-12-30)
    return f;
  };
  // how high my eyes are there: where they are on the face I have, and that body as large as I like to feel
  const large = () => clamp(H.S.vrSize || 0.9, 0.4, 1.6),
    eyes = () => {
      const m = A.st.me,
        e = WEAR.eye(m.name);
      return (e ? e[1] * m.k : (m.size || 16) * 0.8) * large();
    };
  // Every controller has its sticks and buttons where the browser's common order puts them, or hasn't got them. Vive's have a round pad and no stick: the pad under a thumb is the stick there, and pressed it is a button. Those with no A and B (Vive, Windows headsets) have them on that pad: its upper half A or X, its lower half B or Y. On the left of a Vive, where the pad is for walking, pressed is running, and the pages are on the menu over that hand
  const clicks = {},
    gone = {},
    // a worn stick: whether its controller tells when a thumb is on it, where it lies when none is, and since when it has lain there
    thumbed = {},
    middle = {};
  const hold = (g, side) => {
    const on = i => !!(g.buttons[i] && g.buttons[i].pressed),
      ax = g.axes,
      stick = ax.length > 3,
      pad = g.buttons[2],
      few = g.buttons.length < 5;
    let x = (stick ? ax[2] : 0) || 0,
      y = (stick ? ax[3] : 0) || 0;
    // (what a stick says that nobody touches is only where it has come to lie: nobody walks off for that, and it is the middle from then on. A hard push is believed without a touch as well, for that may be worn out, too)
    if (stick && g.buttons[3]) {
      const t = g.buttons[3],
        q = middle[side] || (middle[side] = { x: 0, y: 0, at: [x, y], since: 0 }),
        now = performance.now();
      if (t.touched) thumbed[side] = true;
      if (Math.hypot(x - q.at[0], y - q.at[1]) > 0.02) ((q.at = [x, y]), (q.since = now));
      if (thumbed[side] && !t.touched && !t.pressed && Math.hypot(x, y) < 0.5) {
        if (now - q.since > 250) [q.x, q.y] = [x, y];
        if (now - q.since > 250 || Math.hypot(x, y) < 0.3) x = y = 0;
      } else [x, y] = A.fromMiddle(x, y, q);
    }
    if (!stick && pad && (pad.touched || pad.pressed)) [x, y] = [ax[0] || 0, ax[1] || 0];
    const walks = !stick && side === "left";
    if (few && on(2) && !walks) clicks[side] = clicks[side] || ((ax[1] || 0) < 0 ? 4 : 5);
    // (nothing, and not 0: that is the number of the trigger, and it was held for ever)
    else clicks[side] = null;
    // (what is pressed on the right pad of a Vive isn't meant to turn as well)
    if (clicks[side] && !stick) x = y = 0;
    return { x, y, run: walks && on(2), press: i => on(i) || clicks[side] === i };
  };
  const input = dt => {
    let roll = 0,
      sx = 0,
      sz = 0,
      run = false;
    let wx = 0,
      wy = 0;
    hands = {};
    rays = {};
    pads = {};
    const open = !!H.book();
    for (const q of S.inputSources) {
      const g = q.gamepad,
        side = q.handedness;
      if (q.gripSpace) hands[side] = q.gripSpace;
      if (q.targetRaySpace) rays[side] = q.targetRaySpace;
      if (g) pads[side] = g;
      if (!g || !KEYS[side]) continue;
      const c = hold(g, side),
        { x, y } = c,
        l = Math.hypot(x, y);
      // (a thumb pressed on either stick has the wheel come up: one of the two may be past it. It has both sticks then, whichever is pushed further, and the same press takes what is chosen)
      {
        const p = !!(g.buttons[3] && g.buttons[3].pressed);
        if (p && !pushed[side] && !open && !over) {
          if (RADIAL.on) RADIAL.take();
          else ((wheel.at = null), H.wheel());
        }
        pushed[side] = p;
      }
      if (RADIAL.on) {
        if (l >= Math.hypot(wx, wy)) [wx, wy] = [x, y];
      } else if (side === "left" && l > 0.18) {
        const k = Math.min(1, (l - 0.18) / 0.7) / l;
        [sx, sz, run] = [x * k, y * k, (l > 0.95 && g.axes.length > 3) || c.run];
      }
      if (side === "right" && !RADIAL.on) {
        // (smoothly, and no dark rim about it: who plays here has had a headset on for years. Vroku, 2026-12-29)
        if (Math.abs(y) > 0.18) roll = y;
        const by = Math.abs(x) > 0.18 ? ((x - Math.sign(x) * 0.18) / 0.82) * TURN * dt : 0;
        // (at a table it is the table that turns)
        if (over) over.rig -= by;
        else if (!open) rig -= by;
      }
      for (const b in KEYS[side]) {
        const n = side + b,
          is = c.press(+b);
        // (a worn button lets go for an instant while it is held: less than three hundredths of a second of that is none)
        gone[n] = is || !held.has(n) ? 0 : gone[n] + dt;
        const on = is || (held.has(n) && gone[n] < 0.03);
        if (on === held.has(n)) continue;
        // (in the water B goes down, as A comes up. What was pressed is what is let go)
        const does = on ? (SWIM.on && KEYS[side][b] === "KeyF" && !open ? "KeyC" : KEYS[side][b]) : held.get(n);
        if (on) held.set(n, does);
        else held.delete(n);
        if (RADIAL.on && b !== "5") {
          // (any of them takes what is chosen, but for the grip, which one closes without meaning to)
          if (on && does !== "grab") RADIAL.take();
        } else if (RADIAL.on && side === "right") on && RADIAL.back();
        else if (does === "pull") on && pull(side);
        else if (does === "grab") on && grab(side);
        // (at chess, in a rowing race, at the cards and behind the camera the way out is a sign on the screen, and nobody sees that with a headset on: this does what it says)
        else if (does === "book" && !open && /\b(attable|atfire|shooting)\b/.test(document.body.className))
          on && document.getElementById("getup").click();
        // (and B leaves a telescope, as it does everything else)
        else if (does === "KeyF" && !open && USES.on && USES.state.how === "scope") on && USES.up();
        else if (does === "book") on && (open ? H.shut() : (RADIAL.shut(), H.show("map")));
        // (over a page B goes back, and the rest is let be)
        else if (open) on && does === "KeyF" && H.shut();
        else key(on ? "keydown" : "keyup", does);
      }
    }
    if (RADIAL.on) ((sx = sz = roll = 0), RADIAL.stick(wx, wy, dt));
    // (over a page the sticks roll it)
    if (open) {
      const q = dots.right || dots.left,
        by = sz + roll;
      if (q && q.q === book && Math.abs(by) > 0.15)
        (PANE.roll(book.on, q.x, q.y, by * 900 * dt), (book.t = Math.min(book.t, 0.05)));
      sx = sz = 0;
    }
    A.stick.x = sx;
    A.stick.y = sz;
    A.stick.hard = run;
  };
  const pushed = {},
    wheel = { at: null };
  let tracked = null,
    steps = null; // {lean, feet}: what my body does for them, on the isles
  // what my fingers do, as they are on the controller
  const bent = {},
    made = {},
    fingers = (side, g) => {
      const q = i => (g && g.buttons[i]) || {},
        // (the thumb rests on the stick, on A or B, or on the plate beside them)
        thumb = [2, 3, 4, 5, 6].some(i => q(i).touched || q(i).pressed),
        G = GESTURE.of({
          grip: q(1).value || 0,
          trigger: q(0).value || 0,
          on: q(0).touched || q(0).pressed,
          thumb,
          was: made[side],
        }),
        holds = !!g && (q(1).value || 0) > 0.35 && full(side);
      made[side] = G.id;
      bent[side] = GESTURE.ease(bent[side], GESTURE.curl(G.id, G.w, holds), gapNow);
      return { curl: bent[side], gesture: holds ? 0 : G.id };
    },
    // is there something in that hand?
    full = side => CLASP.holds(side) || HELD.holds(side) || WINTER.holds(side) || (H.line() && side === H.rod());
  const facing = {}, // which way my body is
    // how far a hand is closed: by the grip, and a little by the trigger
    gripped = g =>
      g ? Math.max((g.buttons[1] && g.buttons[1].value) || 0, ((g.buttons[0] && g.buttons[0].value) || 0) * 0.6) : 0;
  let used = "right", // the hand that pressed something last
    palms = {},
    gapNow = 0.02,
    carrying = null; // {side, room, yaw}: the mirror in a hand
  const rayOf = (f, side) => {
    const p = rays[side] && f.getPose(rays[side], ref);
    return p ? way([-p.transform.matrix[8], -p.transform.matrix[9], -p.transform.matrix[10]]) : null;
  };
  // The body hangs from the head: its neck is under it wherever one steps or leans in the room, and further back the more one looks down, as one's own neck bends. Else one would look into one's own collar.
  // Each hand goes to where the hand is that holds the controller; shoulder and elbow follow (src/b3dbody.js) and the rest of him keeps still. A hand is where mine is as far as the arm goes, and further out it points there
  const reach = f => {
    const m = A.st.me,
      seen = VIEW.on && H.holds();
    tells = null;
    const now1 = {};
    if (!seen || over) return ((palms = {}), VIEW.lay(null));
    const b = base(),
      t0 = pose.transform.matrix,
      n = m.size || 16,
      thumbs = {},
      turns = {},
      told = [turned(A.st.yaw + Math.PI - m.yaw), A.st.pitch],
      feet = m.deck ? [m.deck[12], m.deck[13], m.deck[14]] : [m.x, m.y + (m.up || 0), m.z];
    for (const side in hands) {
      const p = f.getPose(hands[side], ref);
      if (!p || (side !== "left" && side !== "right")) continue;
      const s = side === "left" ? 1 : -1,
        t = p.transform.position,
        k = p.transform.matrix;
      const to = place([t.x, t.y + up1(), t.z], b);
      thumbs[s] = way([-k[8], -k[9], -k[10]]);
      // (which way its fingers go, held out flat, and its thumb: a grip has them along its own -Y and -Z)
      turns[s] = {
        room: [t.x, t.y, t.z],
        f: [-k[4], -k[5], -k[6]],
        t: [-k[8], -k[9], -k[10]],
        fist: gripped(pads[side]),
        ...fingers(side, pads[side]),
      };
      {
        // (how fast it goes, in metres a second of the room: a ship that turns under one doesn't count)
        const q = palms[side],
          r = [t.x, t.y, t.z],
          v = q && q.room && gapNow > 0 ? way(V.mul(V.sub(r, q.room), 1 / gapNow)) : [0, 0, 0],
          g1 = pads[side];
        // (what is thrown goes as fast as the hand did at its fastest just before: it is slowing down already when it opens)
        const lately = [{ v: q ? V.mix(q.v, v, 0.7) : v, t: 0 }, ...((q && q.lately) || []).map(o => ({ v: o.v, t: o.t + gapNow })).filter(o => o.t < 0.1)], // prettier-ignore
          fling = lately.reduce((a, b) => (V.len(b.v) > V.len(a.v) ? b : a)).v;
        now1[side] = { lately, fling, at: V.add(to, WEAR.off(facing, s)), raw: to, room: r, turn: turns[s], d: rayOf(f, side) || thumbs[s], grip: !!(g1 && g1.buttons[1] && g1.buttons[1].pressed), v: q ? V.mix(q.v, v, 0.5) : v, yaw: Math.atan2(k[8], k[10]) }; // prettier-ignore
      }
      {
        // (from the feet, turned as the body is, in heights of him)
        const [x, z, c, q] = [to[0] - feet[0], to[2] - feet[2], Math.cos(m.yaw), Math.sin(m.yaw)];
        told[s > 0 ? 2 : 3] = [(c * x - q * z) / n, (to[1] - feet[1]) / n, (q * x + c * z) / n];
      }
    }
    // hips and feet, from trackers
    {
      const o = TRACKERS.does(tracked, t0);
      steps = null;
      if (o) {
        const I = b3Limbs(m.name),
          s = n / I.hi,
          foot = q => {
            const p = place([q.p[0], 0, q.p[2]], b);
            return (
              q && { p: [p[0], feet[1] + (I.legs[0].ankle[1] || 1) * s + Math.max(0, q.up) * unit, p[2]], f: way(q.f) }
            );
          };
        steps = {
          lean: o.lean && o.lean.map(way),
          feet: { 1: o.left && foot(o.left), "-1": o.right && foot(o.right) },
        };
        const c = Math.cos(m.yaw),
          q = Math.sin(m.yaw),
          near = v => [c * v[0] - q * v[2], v[1], q * v[0] + c * v[2]].map(v => +v.toFixed(3));
        // (after the two hands: how the body leans, and each foot with the way it points)
        told[4] = steps.lean ? steps.lean.flatMap(near) : 0;
        for (const [i, k] of [[5, 1], [6, -1]]) { const f = steps.feet[k]; told[i] = f ? [...near(V.mul(V.sub(f.p, feet), 1 / n)), ...near(f.f)] : 0; } // prettier-ignore
      }
    }
    // (or as they are when one sits, loco.js)
    if (!steps && LOCO.on) {
      const q = LOCO.steps(place([t0[12], t0[13] + up1(), t0[14]], b), null, feet[1]),
        c = Math.cos(m.yaw),
        s = Math.sin(m.yaw),
        near = v => [c * v[0] - s * v[2], v[1], s * v[0] + c * v[2]];
      told[4] = q.lean.flatMap(near);
      for (const [i, k] of [[5, 1], [6, -1]]) told[i] = [...near(V.mul(V.sub(q.feet[k].p, feet), 1 / n)), ...near(q.feet[k].f)]; // prettier-ignore
      told[11] = [1, -1].flatMap(k => near(q.feet[k].knee));
    }
    palms = now1;
    // Whoever wears it is the anchor (Vroku, 2026-12-30). Asked when the picture is made, for he has taken a step by then: hands and body would be a picture behind
    const room = [t0[12], t0[13], t0[14]],
      basis0 = [0, 4, 8].map(i => [t0[i], t0[i + 1], t0[i + 2]]),
      whole = () => {
        const b = base(),
          on = p => place([p[0], p[1] + up1(), p[2]], b),
          H1 = {};
        for (const s in turns) { const q = turns[s]; H1[s] = { p: on(q.room), f: way(q.f), t: way(q.t), fist: q.fist, curl: q.curl }; } // prettier-ignore
        return { eye: on(room), basis: basis0.map(way), hands: H1 };
      };
    {
      const q = whole();
      facing.yaw = facing.yaw === undefined ? undefined : facing.yaw + turned(rig - facing.rig);
      facing.rig = rig;
      WEAR.faces(facing, q.basis, q.eye, q.hands, gapNow, unit);
      told[7] = [turned(facing.yaw - m.yaw), large(), ...q.basis[2], ...q.basis[1]].concat(...[1, -1].map(s => (q.hands[s] ? [...q.hands[s].f, ...q.hands[s].t, q.hands[s].fist] : [0, 0, 0, 0, 0, 0, 0]))).map(v => +v.toFixed(2)); // prettier-ignore
      told[8] = q.eye.map((v, i) => +((v - feet[i]) / n).toFixed(3));
      told[9] = [1, -1].flatMap(s => (turns[s] ? turns[s].curl.map(v => +v.toFixed(2)) : [0.3, 0.3, 0.3, 0.3, 0.3]));
      told[10] = [...[1, -1].map(s => (turns[s] ? turns[s].gesture : 0)), GESTURE.chosen(H.S.vrFace)];
    }
    VIEW.lay(() => {
      const q = whole();
      return Object.assign(q, { k: m.k * large(), yaw: facing.yaw, floor: base()[1] + LOCO.drop, legs: !m.act && !SWIM.on, steps: steps || (LOCO.on ? LOCO.steps(q.eye, null, base()[1] + LOCO.drop) : null), keep: facing }); // prettier-ignore
    });
    tells = told;
  };
  // ---- what one reads and presses. All of it is said in metres of the room, so that it stays where it is while one looks about it: a pane is {cv, v, c: its middle, r, u: its own right and up, w, h, hit}
  // where a friend's hands are, as they last said it, on its way to there: {1: the left, -1: the right}, each {p, f: fingers, t: thumb, fist, curl}
  // (asked: where their own hand is, and not where that of the body they are in ends)
  const friend = (b, asked) => {
    const w = b.vrAt,
      hands = {};
    if (!w || !w[7]) return hands;
    const e = w[7],
      c = Math.cos(b.yaw),
      n = Math.sin(b.yaw),
      z = b.size || 16,
      at = b.deck ? [b.deck[12], b.deck[13], b.deck[14]] : [b.x, b.y + (b.up || 0), b.z];
    for (const [s, i, j] of [
      [1, 2, 8],
      [-1, 3, 15],
    ])
      // prettier-ignore
      if (w[i] && b3.len(e.slice(j, j + 3)) > 0.1) {
        const v = w[i];
        hands[s] = { p: b3.add(asked ? at : b3.add(at, WEAR.off(b, s)), [(c * v[0] + n * v[2]) * z, v[1] * z, (-n * v[0] + c * v[2]) * z]), f: b3.norm(e.slice(j, j + 3)), t: b3.norm(e.slice(j + 3, j + 6)), fist: clamp(e[j + 6], 0, 1), curl: w[9] ? w[9].slice(s > 0 ? 0 : 5, s > 0 ? 5 : 10) : undefined }; // prettier-ignore
      }
    return hands;
  };
  const V = b3,
    ray = f => {
      // (out of either hand; the right one is the one that shows)
      const L = {};
      for (const side in rays) {
        const p = f.getPose(rays[side], ref);
        if (!p) continue;
        const m = p.transform.matrix;
        L[side] = { o: [m[12], m[13], m[14]], d: V.norm([-m[8], -m[9], -m[10]]) };
      }
      return L;
    },
    meets = (q, l) => {
      const n = V.cross(q.r, q.u),
        k = V.dot(l.d, n);
      if (Math.abs(k) < 1e-4) return null;
      const t = V.dot(V.sub(q.c, l.o), n) / k;
      if (t < 0.02 || t > 6) return null;
      const p = V.sub(V.add(l.o, V.mul(l.d, t)), q.c),
        x = V.dot(p, q.r) / q.w + 0.5,
        y = 0.5 - V.dot(p, q.u) / q.h;
      return x >= 0 && x <= 1 && y >= 0 && y <= 1 ? { q, x, y, t } : null;
    },
    faces = (c, e) => {
      // (upright toward whoever reads it, and leant back a little when it is low)
      const n = V.norm(V.sub(e, c)),
        r = V.norm(V.cross([0, 1, 0], n));
      return { r, u: V.cross(n, r) };
    };
  // the menu on the left hand: what is being said, what can be done here, and the pages of the book. It is painted as the wheel is (radial.js): dark glass, the pale cards of the game on it, what goes first in yellow
  const PAGES = [["Map", "map"], ["Bag", "team"], ["Create", "things"], ["Journal", "journal"], ["Settings", "set"], ["Mirror", ""]]; // prettier-ignore
  const SIGN = {
    map: "M3.500 6.500l5.500-2 6 2 5.500-2v13l-5.500 2-6-2-5.500 2zM9 4.500v13M15 6.500v13",
    things: "=[data-tab=things]",
    journal: "=[data-tab=journal]",
    team: "M5.500 8.500h13l1 12h-15zM9 11V7a3 3 0 0 1 6 0v4",
    set: "=[data-tab=set]",
    "": "M12 3.500c4 0 6 3 6 6.500s-2 6.500-6 6.500S6 13.500 6 10s2-6.500 6-6.500M12 16.500v4M8.500 20.500h7M9.500 10.500l4-4",
  };
  const wrist = { cv: null, v: 0, t: "", rows: [], over: -1, rate: 0, at: -9 };
  const fold = t => (t.length > 150 ? t.slice(0, 148) + "…" : t).match(/.{1,38}(\s|$)|\S{38}/g) || [];
  const list = () => {
    // (how many pictures: every two seconds, or all of this would be painted again with each of them)
    const now = performance.now() / 1000;
    if (now - wrist.at > 2) ((wrist.at = now), (wrist.rate = Math.round(1 / pace)));
    const say = H.heard().flatMap(fold).slice(-5),
      can = H.offers(),
      key = JSON.stringify([say, can.map(q => q[0]), wrist.over, wrist.rate, fine, A.R.rich]);
    if (key === wrist.t) return;
    wrist.t = key;
    if (!wrist.cv) wrist.cv = document.createElement("canvas");
    const cv = wrist.cv,
      { draw, font, INK, SUN } = RADIAL,
      ROW = 48,
      W = 440,
      Q = 1.5; // (so many dots to each of these)
    wrist.rows = [];
    const lines = say.length ? say.length * 25 + 30 : 0,
      tall1 = 12 + lines + can.length * ROW + 74 + 22;
    cv.width = W * Q;
    cv.height = tall1 * Q;
    const g = cv.getContext("2d");
    g.scale(Q, Q);
    g.textBaseline = "middle";
    const card = (x, y, w, h, r, c, line) => {
      g.beginPath();
      g.roundRect(x, y, w, h, r);
      g.fillStyle = c;
      g.fill();
      if (line) ((g.strokeStyle = line), (g.lineWidth = 4), g.stroke());
    };
    const glass = g.createLinearGradient(0, 0, 0, tall1);
    glass.addColorStop(0, "#153a54ee");
    glass.addColorStop(1, "#0e2a3ff2");
    card(1, 1, W - 2, tall1 - 2, 30, glass);
    g.strokeStyle = "#ffffff38";
    g.lineWidth = 2;
    g.stroke();
    let y = 12;
    if (say.length) {
      card(12, y, W - 24, lines - 8, 20, "#fffdf7");
      g.fillStyle = INK;
      g.font = font(19, 600);
      say.forEach((l, i) => g.fillText(l, 28, y + 24 + i * 25, W - 56));
      y += lines;
    }
    // (one that is pressed: where, and whether a hand points at it)
    const row = (x, y, w, h, f) =>
      wrist.rows.push([x / W, y / tall1, (x + w) / W, (y + h) / tall1, f]) - 1 === wrist.over;
    can.forEach(([t, f], i) => {
      const at = row(12, y, W - 24, ROW, f);
      card(12, y + 3, W - 24, ROW - 7, 20, at || !i ? SUN : "#fffdf7", at ? "#fff" : "");
      draw(g, "~" + t, 38, y + ROW / 2, 24, INK);
      g.fillStyle = INK;
      g.font = font(20);
      g.fillText(t, 62, y + ROW / 2 + 1, W - 24 - 62);
      y += ROW;
    });
    const w = (W - 20) / PAGES.length;
    g.textAlign = "center";
    PAGES.forEach(([t, p], i) => {
      const x = 10 + i * w,
        at = row(x, y, w, 74, () => (p ? H.show(p) : glass1()));
      if (at) card(x + 3, y + 6, w - 6, 62, 18, SUN);
      draw(g, SIGN[p], x + w / 2, y + 28, 28, at ? INK : "#fff");
      g.fillStyle = at ? INK : "#fff";
      g.font = font(13, 700);
      g.fillText(t, x + w / 2, y + 55, w - 8);
    });
    g.textAlign = "left";
    g.fillStyle = "#a9c4d4a0";
    g.font = font(12, 600);
    // (if it says 100% and looks bad, it is the way to the headset that is too narrow, and not us)
    g.fillText(wrist.rate + " pictures a second, drawn at " + Math.round(sharp() * 100) + "%, extras " + A.R.rich, 24, tall1 - 15); // prettier-ignore
    wrist.v++;
  };
  const glass1 = () => {
    const t = pose.transform.matrix;
    MIRROR.toggle(A.R.gl, [t[12], t[13], t[14]], Math.atan2(t[8], t[10]), -up1());
  };
  // a page of the book, in front of whoever opened it: it stays there till it is shut
  const book = { cv: null, v: 0, t: 0, c: null, on: null, mark: null };
  let panes = [],
    dots = {}; // where each hand points: {pane, x, y, t} or {offer, t}
  const near = (f, dt) => {
    const e = [pose.transform.position.x, pose.transform.position.y, pose.transform.position.z],
      L = ray(f),
      root = H.book();
    panes = [];
    if (root) {
      if (book.on !== root || !book.c) {
        const t = pose.transform.matrix,
          a = Math.atan2(t[8], t[10]);
        // (a card of somebody's lies lower than a page, or it would hide whoever it is that speaks)
        const low = over ? -0.02 : root.tagName === "DIALOG" ? 0.12 : 0.5,
          off = over ? 1.7 : 1.25;
        book.c = [e[0] - Math.sin(a) * off, e[1] - low, e[2] - Math.cos(a) * off];
        Object.assign(book, faces(book.c, e), { on: root, t: 0 });
      }
      if (!book.cv) book.cv = document.createElement("canvas");
      if ((book.t -= dt) <= 0) {
        book.t = 0.14;
        PANE.paint(root, book.cv, Math.min(2, 1500 / Math.max(1, root.offsetWidth)), book.mark);
        book.v++;
      }
      const k = over ? Math.min(2.2 / book.cv.width, 1.6 / book.cv.height) : Math.min(1.45 / book.cv.width, 1.25 / book.cv.height); // prettier-ignore
      book.w = book.cv.width * k;
      book.h = book.cv.height * k;
      panes.push(book);
    } else {
      book.on = book.c = book.mark = null;
      list();
      const p = hands.left && f.getPose(hands.left, ref),
        q = p && p.transform.position,
        w = 0.27,
        h = (w * wrist.cv.height) / wrist.cv.width,
        // (over the hand; and without one, low before whoever looks)
        t = pose.transform.matrix,
        a = Math.atan2(t[8], t[10]),
        c = q ? [q.x, q.y + 0.09 + h / 2, q.z] : [e[0] - Math.sin(a) * 0.6, e[1] - 0.35, e[2] - Math.cos(a) * 0.6];
      // (it is only there while the hand is held up to be read)
      if (
        !q ||
        (q.y > e[1] - 0.44 &&
          !CLASP.busy &&
          !JAM.on &&
          !(palms.left && (YARD.about(palms.left.at) || HELD.about(palms.left.at) || HELD.about(palms.left.raw))))
      )
        panes.push(Object.assign(wrist, faces(c, e), { c, w, h }));
    }
    // the wheel (radial.js)
    if (RADIAL.on && !root) {
      if (!wheel.at) {
        // (before whoever looks, a little to the left and below, and it stays there)
        const t = pose.transform.matrix,
          a = Math.atan2(t[8], t[10]) + 0.2;
        wheel.at = [e[0] - Math.sin(a) * 0.6, e[1] - 0.13, e[2] - Math.cos(a) * 0.6];
      }
      panes = [Object.assign(wheel, RADIAL.pane, faces(wheel.at, e), { c: wheel.at, w: 0.34, h: 0.38 })];
    }
    // (what the mirror can do, while one has the menu up)
    if (MIRROR.up && !root && panes.includes(wrist)) {
      const q = MIRROR.panel(e);
      panes.push(Object.assign(q, faces(q.c, e)));
      q.over = -1;
    }
    dots = {};
    let row = -1;
    const b = base();
    for (const side in L) {
      const l = L[side];
      let hit = null;
      // (the hand with a menu over it, or beside the wheel, points at nothing: its line went right across what one reads)
      const own = side === "left" && (panes.includes(wrist) || panes.includes(wheel));
      for (const q of panes) {
        if (q === wrist && side === "left") continue;
        const m = meets(q, l);
        // (one can point at the wheel as well, with the hand that doesn't hold it)
        if (m && q === wheel && side === "right") RADIAL.point(m.x, m.y);
        if (m && (!hit || m.t < hit.t)) hit = m;
      }
      if (hit && hit.q === wrist) row = wrist.rows.findIndex(r => hit.x >= r[0] && hit.x <= r[2] && hit.y >= r[1] && hit.y <= r[3]); // prettier-ignore
      if (hit && hit.q !== wrist && hit.q.rows) hit.q.over = hit.q.rows.findIndex(r => hit.x >= r[0] && hit.x <= r[2] && hit.y >= r[1] && hit.y <= r[3]); // prettier-ignore
      if (hit && hit.q === book && (side === "right" || !L.right || !dots.right))
        book.mark = PANE.over(root, hit.x, hit.y);
      if (!hit && !root && VIEW.on && H.holds()) {
        const from = place([l.o[0], l.o[1] + up1(), l.o[2]], b),
          to = way(l.d),
          far = p => clamp(Math.hypot(p[0] - from[0], p[1] - from[1], p[2] - from[2]) / unit, 0.3, 12);
        // (what lies on a table and has a word on it: cards, dishes)
        let near1 = 0.99;
        for (const f of TOUCH.live)
          for (const t of f()) {
            const c = V.dot(V.norm(V.sub(t.p, from)), to);
            if (c > near1) ((near1 = c), (hit = { tag: t, word: t.textContent, t: far(t.p) }));
          }
        const o = !hit && AIM.aimed(from, to);
        if (o) {
          const w = o.on;
          hit = { offer: o, word: o[0], t: far(w.deck ? [w.deck[12], w.deck[13] + (w.size || 9) / 2, w.deck[14]] : [w.x, (w.y || 0) + (w.up || 0) + (w.size || 9) / 2, w.z]) }; // prettier-ignore
        }
      }
      // (a line out of either hand, always: one has to see where one points before one can point)
      const is = hit ? hit.word || (hit.q !== wrist && hit.q.rows ? "m" + hit.q.over : hit.q === wrist ? "w" + wrist.rows.findIndex(r => hit.x >= r[0] && hit.x <= r[2] && hit.y >= r[1] && hit.y <= r[3]) : hit.q === book && book.mark ? "b" + book.mark.textContent : "") : ""; // prettier-ignore
      if (is && !/^[wm]-1$/.test(is) && is !== felt[side]) buzz(side);
      felt[side] = is;
      dots[side] = Object.assign(hit || { t: 3, idle: true, own }, { l, live: !!is && !/^[wm]-1$/.test(is) });
    }
    wrist.over = row;
  };
  // a trigger: what that hand points at; and with nothing there, what E does
  const pull = side => {
    used = side;
    const q = dots[side];
    if (q && q.q === wrist) {
      const r = wrist.rows[wrist.over];
      if (r) (SOUND.tap(), r[4]());
    } else if (q && q.q && q.q.rows) {
      const r = q.q.rows[q.q.over];
      if (r) (SOUND.tap(), r[4]());
    } else if (q && q.q === book) (SOUND.tap(), PANE.press(book.on, q.x, q.y), (book.t = 0));
    else if (q && q.tag) q.tag.click();
    else if (q && q.offer) H.takeUp(q.offer);
    else if (!H.book()) H.press("act");
    buzz(side, 0.6, 25);
  };
  // a fist: what that hand is at, within its reach
  const grab = side => {
    const l = dots[side] && dots[side].l;
    if (!l || H.book() || !VIEW.on) return;
    const h = palms[side];
    if (h && MIRROR.near(h.room)) return (buzz(side, 0.7, 30), MIRROR.held(true), (carrying = { side, room: h.room, yaw: h.yaw })); // prettier-ignore
    // (what my character's hand is at, or my own, if that is further off than their arm goes: nobody is to miss out for having short ones)
    if (h && (HELD.takes(side, h.at) || HELD.takes(side, h.raw))) return buzz(side, 0.8, 30);
    if (CLASP.takes(side)) return;
    const q = H.reached(place([l.o[0], l.o[1] + up1(), l.o[2]], base()));
    if (q) return (buzz(side, 0.7, 30), H.takeUp(q));
    // (nothing there but snow: a handful of it, for whoever reaches down)
    if (h && h.room[1] + up1() < tall * 0.5 && WINTER.takes(side)) buzz(side, 0.5, 30);
  };
  const felt = {};
  let learnt = false;
  const LINE = document.createElement("canvas");
  LINE.width = LINE.height = 4;
  // (white where there is nothing, yellow on what can be pressed; it fades toward its end)
  const [FAINT, LIVE] = [
    ["255,255,255", 0.55],
    ["255,205,60", 1],
  ].map(([c, k]) => {
    const cv = document.createElement("canvas"),
      g = ((cv.width = 4), (cv.height = 64), cv.getContext("2d")),
      f = g.createLinearGradient(0, 0, 0, 64);
    f.addColorStop(0, `rgba(${c},${k * (k < 1 ? 0.05 : 0.8)})`);
    f.addColorStop(1, `rgba(${c},${k})`);
    g.fillStyle = f;
    g.fillRect(0, 0, 4, 64);
    return cv;
  });
  LINE.getContext("2d").fillStyle = "#fff";
  LINE.getContext("2d").fillRect(0, 0, 4, 4);
  // a square of the room, w metres by h, as it lies on the isles
  const flatAt = (b, c, r, u, w, h) => {
    const [x, y, z, o] = [way(V.mul(r, w * unit)), way(V.mul(u, h * unit)), way(V.cross(r, u)), place([c[0], c[1] + up1(), c[2]], b)]; // prettier-ignore
    return new Float32Array([...x, 0, ...y, 0, ...z, 0, ...o, 1]);
  };
  // is that hand pointing at something, or only hanging there? A line with nothing at its end is there while the hand is held up and points about where one looks, and not when it holds something. "all": always, "at": never without something at its end
  const points = (side, d) => {
    const how = H.S.vrLine;
    if (how === "all" || how === "at") return how === "all";
    const m = pose.transform.matrix,
      q = palms[side];
    return !(q && (q.grip || HELD.holds(side) || JAM.on || PALMS.lifted() || (side === H.rod() && !!H.line()))) && -(d[0] * m[8] + d[1] * m[9] + d[2] * m[10]) > (pointed[side] ? 0.6 : 0.72) ? (pointed[side] = true) : (pointed[side] = false); // prettier-ignore
  };
  const pointed = {};
  const hung = b => {
    const at = p => place([p[0], p[1] + up1(), p[2]], b),
      flat = (c, r, u, w, h) => {
        const [x, y, z, o] = [way(V.mul(r, w * unit)), way(V.mul(u, h * unit)), way(V.cross(r, u)), at(c)];
        return new Float32Array([...x, 0, ...y, 0, ...z, 0, ...o, 1]);
      },
      L = panes.map(q => ({ cv: q.cv, v: q.v, M: flat(q.c, q.r, q.u, q.w, q.h) })),
      e = pose.transform.position;
    for (const side in dots) {
      const { l, t } = dots[side],
        far = V.add(l.o, V.mul(l.d, t)),
        c = V.add(l.o, V.mul(l.d, t / 2)),
        r = V.norm(V.cross(l.d, V.sub([e.x, e.y, e.z], c)));
      if (!dots[side].idle || (points(side, l.d) && !dots[side].own)) L.push({ cv: dots[side].live ? LIVE : FAINT, v: 1, M: flat(c, r, l.d, 0.005, t) }); // prettier-ignore
      if (dots[side].idle) continue;
      const q = faces(far, [e.x, e.y, e.z]);
      L.push({ cv: LINE, v: 1, M: flat(far, q.r, q.u, 0.007 + 0.007 * t, 0.007 + 0.007 * t) });
      // (what it would do, beside where it ends)
      if (dots[side].word) {
        // (as large to the eye however far off it is)
        const n = name(dots[side].word),
          k = 0.00085 * Math.max(0.6, t);
        L.push({
          cv: n,
          v: 1,
          M: flat(V.add(far, [0, 0.05 * Math.max(1, t), 0]), q.r, q.u, n.width * k, n.height * k),
        });
      }
    }
    return L;
  };
  const NAMES = new Map(),
    name = t => {
      let cv = NAMES.get(t);
      if (cv) return cv;
      if (NAMES.size > 60) NAMES.clear();
      cv = document.createElement("canvas");
      let g = cv.getContext("2d");
      g.font = "700 28px sans-serif";
      cv.width = Math.ceil(g.measureText(t).width) + 40;
      cv.height = 48;
      g = cv.getContext("2d");
      g.font = "700 28px sans-serif";
      g.fillStyle = "#12324ae6";
      g.beginPath();
      g.roundRect(0, 0, cv.width, 48, 24);
      g.fill();
      g.fillStyle = "#fff";
      g.textBaseline = "middle";
      g.fillText(t, 20, 25);
      NAMES.set(t, cv);
      return cv;
    };
  // What whoever stands by sees on the monitor: the picture of one eye, turned back by as much as the head trembles, level, and only its middle, so that there is some to spare all round. Nothing is drawn twice for it (S.cam.into.show, src/b3dgl.js)
  // Nothing of it unless it is asked for (Settings, On the monitor): then the last picture would stand there as if the game had stopped, so a word is there instead
  const onlook = ([r, u, k], P) => {
    const shown = H.S.vrShow === "on";
    document.body.classList.toggle("visored", !shown);
    if (!shown) return null;
    const w = 1 - Math.exp(-pace * 5);
    if (!calm || V.dot(calm, k) < 0.75) calm = k.slice();
    calm = V.norm(V.mix(calm, k, w));
    const x = V.norm(V.cross(Math.abs(calm[1]) > 0.97 ? u : [0, 1, 0], calm)),
      y = V.cross(calm, x),
      M = [x, y, calm].flatMap(a => [V.dot(a, r), V.dot(a, u), V.dot(a, k)]);
    return { M: new Float32Array(M), P: [P[0], P[5], P[8], P[9]], tan: 0.62 };
  };
  // the finished scene, once for each eye
  const draw = (s, staged) => {
    if (!S || !pose) return;
    // (a battle is on a table before whoever fights it, and they stand over it: as if the room were `over`)
    // (what carries me turns me with it: a ship, the speedboat, the dragon. Nothing else does, or a game that holds its camera still would hold my head)
    rig += VIEW.carried();
    {
      const t = pose.transform.matrix;
      A.st.yaw = last = rig + Math.atan2(t[8], t[10]);
      A.st.pitch = Math.asin(clamp(t[9], -1, 1));
    }
    const mine = [rig, unit, mid],
      eyes1 = [];
    if (staged && over) [rig, unit, mid] = [over.rig, over.unit, over.mid];
    const b = staged && over ? over.b() : base(s.cam),
      far = (s.env && s.env.far) || 900,
      near = 1.2;
    s.hole = null;
    s.lens = null;
    // (nothing out of focus, no glow about bright things and no rim, unless it is asked for: in a headset one's own eyes see to that)
    if (!H.S.vrGlow) {
      s.post = Object.assign({}, s.post, { bloom: 0, dof: 0, vig: 0, speed: 0 });
      if (s.look) s.look = Object.assign({}, s.look, { glow: 0, film: 0, edge: 0 });
    }
    // (on a ship the mirror sails along whatever was chosen: it would be a mile off in a minute)
    if (!staged) MIRROR.anchor((c, n) => [place([c[0], c[1] + up1(), c[2]], b), way(n)], (c, n) => [back(c, b), away(n)], !!A.st.me.deck); // prettier-ignore
    const own = hung(b),
      go = (s, q) => A.R.draw(s, Math.round(q.width * sharp()), Math.round(q.height * sharp()), 2, 1, 1);
    pose.views.forEach((v, i) => {
      const t = v.transform.matrix,
        [r, u, k] = [0, 4, 8].map(q => way([t[q], t[q + 1], t[q + 2]])),
        e = place([t[12], t[13] + up1(), t[14]], b),
        dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2],
        P = Float32Array.from(v.projectionMatrix),
        q = layer.getViewport(v);
      P[10] = (far + near) / (near - far);
      P[14] = (2 * far * near) / (near - far);
      s.cam = {
        eye: e,
        to: [e[0] - k[0] * 40, e[1] - k[1] * 40, e[2] - k[2] * 40],
        fov: 2 * Math.atan(1 / P[5]),
        focus: 200,
        V: new Float32Array([r[0], u[0], k[0], 0, r[1], u[1], k[1], 0, r[2], u[2], k[2], 0, -dot(r, e), -dot(u, e), -dot(k, e), 1]), // prettier-ignore
        PJ: P,
        near,
        again: i > 0,
        into: { f: layer.framebuffer, at: [q.x, q.y, q.width, q.height], show: i ? null : onlook([r, u, k], P) },
      };
      eyes1.push(e);
      s.panes = staged
        ? own
        : [
            ...MIRROR.pane(
              i,
              (c, r, u, w, h) => flatAt(b, c, r, u, w, h),
              [t[12], t[13], t[14]],
              [0, 4, 8].map(q => [t[q], t[q + 1], t[q + 2]]),
            ),
            ...own,
          ];
      go(s, q);
    });
    if (!staged && MIRROR.on) MIRROR.draw(s, eyes1, { place: p => place([p[0], p[1] + up1(), p[2]], b), way, unit, whole: s.all || s.mons }, s => go(s, layer.getViewport(pose.views[0]))); // prettier-ignore
    [rig, unit, mid] = mine;
  };
  // so high are the eyes of whoever wears it: a metre is as long as makes that my character's height
  const measure = h => {
    const said = H.S.vrTall ? H.S.vrTall / 100 - 0.11 : 0; // (one's eyes are so far below the top of one's head)
    tall = said || clamp(h, 0.9, 2.2);
    lift = floor ? tall - clamp(h, 0.5, 2.3) : 0;
    unit = eyes() / tall;
    // Or by the arms, as VRChat has it: a metre is as long as makes that my arm theirs. Then hands are right without any stretching, and the floor isn't where mine is, for the eyes stay where theirs are
    const a = H.S.vrBy === "arms" && b3Limbs(A.st.me.name),
      q = a && a.arms[1];
    if (q && q.E) {
      const l = V.len(V.sub(q.E, q.S)) + V.len(V.sub(q.H, q.E)),
        mine = (tall + 0.11) * 0.36; // (from the shoulder to the middle of a hand, for somebody that tall)
      unit = clamp((l * A.st.me.k * large()) / mine, unit * 0.55, unit * 1.4);
      tall = eyes() / unit;
      lift = floor ? tall - clamp(h, 0.5, 2.3) : 0;
    }
  };
  // whoever walks about in their room walks about on the isles: the character comes along, as far as nothing is in the way, and what one sees stays as it is
  const walks = (t, dt) => {
    const m = A.st.me;
    if (!VIEW.on || m.deck || m.act || m.up || m.air || H.busy() || H.book()) return;
    const x = t[12] - mid[0],
      z = t[14] - mid[1],
      l = Math.hypot(x, z);
    if (l < 0.12) return;
    const k = ((l - 0.12) / l) * (1 - Math.exp(-dt * 8)),
      d = way([x * k * unit, 0, z * k * unit]);
    if (A.blocked(m, m.x + d[0], m.z + d[2])) return;
    m.x += d[0];
    m.z += d[2];
    mid = [mid[0] + x * k, mid[1] + z * k];
  };
  // over a table: its middle an arm's length ahead and well below one's eyes, a metre across
  const table = t => {
    const q = H.table();
    if (!q) return (over = null);
    if (over) return;
    const a = Math.atan2(t[8], t[10]),
      o = [t[12] - Math.sin(a) * 0.72, t[13] - 0.62, t[14] - Math.cos(a) * 0.72];
    over = { rig: q.yaw - Math.PI - a, unit: q.wide / 1.05, mid: [t[12], t[14]] };
    over.b = () => {
      const c = Math.cos(rig),
        s = Math.sin(rig),
        x = (o[0] - mid[0]) * unit,
        z = (o[2] - mid[1]) * unit;
      return [q.at[0] - c * x - s * z, q.at[1] - o[1] * unit, q.at[2] + s * x - c * z];
    };
    book.c = null;
  };
  // is there time enough? pace is how long a picture takes
  const keepUp = gap => {
    pace += (Math.min(gap, 0.5) - pace) * 0.05;
    // (each headset has a pace of its own, 72 to 120)
    // (a browser on a computer doesn't say which: then it is the best there has been, seen often enough)
    if (gap > 1 / 150 && gap < 1 / 60) best += (gap - best) * (gap < best ? 0.1 : 0.002);
    const due = 1 / (S.frameRate || 1 / best);
    slow = pace > 1.2 * due ? slow + gap : 0;
    good = pace < 1.08 * due ? good + gap : 0;
    // What goes first is what a strong card is given to do beyond the plain picture: shadows from further off, more of the land, grass (R.more, 0 to 3). On a screen the game finds out by itself how much of it there is time for (area/area.js), and that stands still while a headset is on: whoever had a good card was given all of it, twice over (Rince, 2026-12-31: 35 pictures a second, and 23 where most stands about). Here it begins low, and goes up by one only after there has been time to spare for a while; if that was too much it goes back and stays there. The last level is never used
    const more = A.R.rich;
    if (!H.S.detail) {
      if (slow > 2.5 && more > 0) {
        A.R.more(more - 1);
        rich = more - 1;
        slow = good = 0;
        return;
      }
      if (good > 15 && !fine && more < rich) {
        A.R.more(more + 1);
        good = 0;
        return;
      }
    }
    if (H.S.vrFine) return;
    if (tried) {
      if ((tried.t += gap) < 5) return;
      if (pace > tried.pace * 0.94) ((fine = Math.max(0, fine - 1)), (stuck = true));
      tried = null;
      slow = 0;
    } else if (slow > 5 && !stuck && fine < FINE.length - 1) ((tried = { pace, t: 0 }), (fine += 1), (slow = 0));
    else if (good > 25 && fine > 0) ((fine -= 1), (good = 0));
  };
  const beat = (now, f) => {
    if (!S) return;
    S.requestAnimationFrame(beat);
    pose = f.getViewerPose(ref);
    if (!pose) return;
    const t = pose.transform.matrix,
      gap = was ? (now - was) / 1000 : 1 / 72;
    was = now;
    if (mid === null || anew) {
      mid = [t[12], t[14]];
      rig = A.st.yaw - Math.atan2(t[8], t[10]);
      last = A.st.yaw;
      if (!anew) (measure(1.6), (sized = false));
      else ((sized = false), (still = 1));
      anew = false;
    }
    // How tall somebody is can only be told once it is on their head: held up, level, and still for a moment. The first picture is often taken while it lies in their hands (and then all of the isles are of the wrong size, and no hand is where it should be: Rince, 2026-12-30)
    if (!sized) {
      const p = [t[12], t[13], t[14]],
        calm = where0 && Math.hypot(p[0] - where0[0], p[1] - where0[1], p[2] - where0[2]) < 0.05,
        worn = S.visibilityState === "visible" && Math.abs(t[9]) < 0.45 && (!floor || (p[1] > 0.85 && p[1] < 2.3));
      if (!calm) where0 = p;
      still = calm && worn ? still + gap : 0;
      if (still > 1)
        (TRACKERS.learn(tracked, t), (sized = true), (still = 0), measure(floor ? t[13] : 1.6), (mid = [t[12], t[14]]));
    }
    keepUp(gap);
    tracked = TRACKERS.at(!!H.S.vrBody, t);
    // (turned on, or put on, later than the headset)
    if (tracked && !learnt) (TRACKERS.learn(tracked, t), (learnt = true));
    else if (!tracked) learnt = false;
    table(t);
    gapNow = Math.max(0.004, gap);
    if (carrying) {
      const h = palms[carrying.side];
      if (!h || !h.grip) ((carrying = null), MIRROR.held(false));
      else {
        MIRROR.move(V.sub(h.room, carrying.room), turned(h.yaw - carrying.yaw));
        Object.assign(carrying, { room: h.room, yaw: h.yaw });
      }
    }
    input(Math.min(0.05, gap));
    A.st.yaw = last = rig + Math.atan2(t[8], t[10]);
    A.st.pitch = Math.asin(Math.max(-1, Math.min(1, t[9])));
    A.turnBy(0, 0);
    if (!over) walks(t, Math.min(0.05, gap));
    near(f, gap);
    reach(f);
    CLASP.tick(Math.min(0.05, gap));
    A.shows(Math.min(0.05, gap));
  };
  const off = () => {
    for (const c of held.values()) if (!/^(pull|book)$/.test(c)) key("keyup", c);
    held.clear();
    S = pose = null;
    A.st.eyes3 = null;
    document.body.classList.remove("visored");
    if (!H.S.detail) A.R.more(had);
    A.stick.x = A.stick.y = 0;
    A.st.pitch = 0.1;
    VIEW.worn(false);
    over = tells = carrying = null;
    facing.yaw = undefined;
    palms = {};
    MIRROR.off();
    TRACKERS.shut();
    tracked = steps = null;
    A.st.me.sees = null;
  };
  const on = async () => {
    if (S) return S.end();
    try {
      const s = await navigator.xr.requestSession("immersive-vr", { optionalFeatures: ["local-floor"] }),
        gl = A.R.gl;
      if (gl.makeXRCompatible) await gl.makeXRCompatible();
      layer = new XRWebGLLayer(s, gl, { antialias: false, depth: false, stencil: false });
      s.updateRenderState({ baseLayer: layer });
      floor = true;
      ref = await s.requestReferenceSpace("local-floor").catch(() => ((floor = false), s.requestReferenceSpace("local"))); // prettier-ignore
      s.addEventListener("end", off);
      mid = null;
      was = slow = 0;
      fine = 0;
      had = A.R.rich;
      rich = 2;
      if (!H.S.detail) A.R.more(Math.min(had, 1));
      sized = stuck = false;
      still = lift = 0;
      tried = over = null;
      if ("fixedFoveation" in layer) layer.fixedFoveation = 0;
      // (taken off and put on again, perhaps by somebody else)
      s.addEventListener("visibilitychange", () => s.visibilityState === "visible" && ((sized = false), (still = 0)));
      S = s;
      VIEW.worn(true);
      A.st.eyes3 = draw;
      s.requestAnimationFrame(beat);
    } catch (e) {
      H.say("The headset said no: " + (e && e.message ? e.message : e));
    }
  };
  return {
    start: h => {
      H = h;
      A = h.api;
      if (!navigator.xr || !navigator.xr.isSessionSupported) return;
      navigator.xr.isSessionSupported("immersive-vr").then(
        y => (there = y),
        () => {},
      );
    },
    // (is there a headset at all? Only then Settings speak of one, and nothing else ever does)
    get there() {
      return there;
    },
    toggle: on,
    // a hand on the isles: {at, d: which way it points, grip: is it a fist, v: metres a second, fling: the same at its fastest in the last tenth of one}
    hand: side => palms[side] || null,
    // the same at this very moment, for what is drawn in it: {at: the middle of the fist, f: which way its fingers would point, t: which way its thumb does, as a rod in it goes, d}. Without it whatever is held would trail a picture behind the hand
    fist: side => {
      const q = palms[side];
      return q && pose ? { at: V.add(place([q.room[0], q.room[1] + up1(), q.room[2]], base()), WEAR.off(facing, side === "left" ? 1 : -1)), f: way(q.turn.f), t: way(q.turn.t), d: q.d } : null; // prettier-ignore
    },
    get used() {
      return palms[used] ? used : palms.right ? "right" : palms.left ? "left" : "";
    },
    buzz,
    get unit() {
      return unit;
    },
    get yaw() {
      return facing.yaw === undefined ? VIEW.body : facing.yaw;
    },
    // how high my own head is over the floor, on the isles, and how large I am there against how large my character is
    head: () => (pose ? (pose.transform.position.y + up1()) * unit : eyes()),
    get size() {
      return large();
    },
    // where the eyes are on the isles
    eyes: () => {
      if (!pose || !mid) return VIEW.head().at;
      const t = pose.transform.position;
      return place([t.x, t.y + up1(), t.z], base());
    },
    mirror: () => glass1(),
    // (what was said about one's height has changed)
    measure: () => S && ((sized = false), (still = 0)),
    // ---- for friends: [how far the head is turned from the body, how far it is bent down, the left hand, the right one], each hand from the feet in heights of the body; and what came of somebody else's, held to what a body can do
    place: () => ((tells || OSC.place()) ? Array.from({ length: 12 }, (_, i, L = tells || OSC.place()) => (Array.isArray(L[i]) ? L[i].map(v => +v.toFixed(i === 7 || i === 9 ? 2 : 3)) : i < 2 ? +L[i].toFixed(2) : 0)) : undefined), // prettier-ignore
    seen: q => {
      if (!Array.isArray(q)) return null;
      const ok = (v, a) => typeof v === "number" && isFinite(v) && Math.abs(v) <= a;
      if (!ok(q[0], 7) || !ok(q[1], 2)) return null;
      const row = (v, n, a) => (Array.isArray(v) && v.length === n && v.every(x => ok(x, a)) ? v : null);
      return [q[0], q[1], ...[2, 3].map(i => (Array.isArray(q[i]) && [0, 1, 2].every(j => ok(q[i][j], 2.5)) ? q[i].slice(0, 3) : null)), row(q[4], 6, 1.1), row(q[5], 6, 2.5), row(q[6], 6, 2.5), row(q[7], 22, 7), row(q[8], 3, 2.5), row(q[9], 10, 1), row(q[10], 3, 7), row(q[11], 6, 1.5)]; // prettier-ignore
    },
    hands: friend,
    // (as far as my own hand is from where that of my character ends)
    short: side => WEAR.off(facing, side === "left" ? 1 : -1),
    // a friend's hips and feet, on what is about to be drawn of them
    stand: (m, b, q) => {
      if (!q || !m || !(q[4] || q[5] || q[6] || (q[7] && q[8]))) return;
      const c = Math.cos(b.yaw),
        n = Math.sin(b.yaw),
        z = b.size || 16,
        out = v => [c * v[0] + n * v[2], v[1], -n * v[0] + c * v[2]],
        at = b.deck ? [b.deck[12], b.deck[13], b.deck[14]] : [b.x, b.y + (b.up || 0), b.z],
        foot = (v, i) => v && { p: V.add(at, V.mul(out(v.slice(0, 3)), z)), f: out(v.slice(3)), knee: q[11] ? out(q[11].slice(i, i + 3)) : undefined }, // prettier-ignore
        steps = q[4] || q[5] || q[6] ? { lean: q[4] && [out(q[4].slice(0, 3)), out(q[4].slice(3))], feet: { 1: foot(q[5], 0), "-1": foot(q[6], 3) } } : null, // prettier-ignore
        w = b.vrAt;
      // (the same body as they see themselves in: wear.js)
      if (q[7] && q[8] && w && w[7] && w[8]) {
        const e = w[7],
          back = V.norm(e.slice(2, 5)),
          right = V.norm(V.cross(V.len(V.cross(e.slice(5, 8), back)) > 0.05 ? e.slice(5, 8) : [0, 1, 0.01], back)),
          hands = friend(b, true);
        if (WEAR.on(m, { k: b.k * clamp(e[1], 0.4, 1.6), eye: V.add(at, V.mul(w[8], z)), basis: [right, V.cross(back, right), back], yaw: b.yaw + e[0], floor: at[1], hands, legs: !b.act, steps, keep: b })) {
          const look = q[10] && GESTURE.face(...q[10]);
          if (look && !b.act) m.pose = Object.assign({}, m.pose, { look });
          return;
        } // prettier-ignore
      }
      if (steps) TRACKERS.stand(m, steps);
    },
    pose: (b, q, dt = 1 / 60) => {
      if (!q) return void (b.sees = b.vrAt = null);
      // (ten times a second it comes, and in between it is on its way)
      const w = b.vrAt || (b.vrAt = [q[0], q[1], q[2] && q[2].slice(), q[3] && q[3].slice()]),
        // (a quarter of the way with each of sixty pictures a second, and as fast with any other number)
        k = 1 - Math.exp(-dt * 17.3),
        s = b.size || 16,
        f = b.deck ? [b.deck[12], b.deck[13], b.deck[14]] : [b.x, b.y + (b.up || 0), b.z];
      // (are their feet put somewhere? mood.js)
      w.feet = !!(q[5] || q[6]);
      w[0] += turned(q[0] - w[0]) * k;
      w[1] += (q[1] - w[1]) * k;
      const a = b.yaw + clamp(turned(w[0]), -1.05, 1.05);
      b.sees = [f[0] + Math.sin(a) * Math.cos(w[1]) * 40, f[1] + s * 0.84 - Math.sin(w[1]) * 40, f[2] + Math.cos(a) * Math.cos(w[1]) * 40]; // prettier-ignore
      for (const i of [7, 8, 9]) {
        if (!q[i]) w[i] = null;
        else if (!w[i]) w[i] = q[i].slice();
        else for (let j = 0; j < q[i].length; j++) w[i][j] += (i === 7 && !j ? turned(q[i][j] - w[i][j]) : q[i][j] - w[i][j]) * k; // prettier-ignore
      }
      if (b.act && !w[7]) return;
      for (const i of [2, 3]) {
        if (!q[i]) {
          w[i] = null;
          continue;
        }
        if (!w[i]) w[i] = q[i].slice();
        for (let j = 0; j < 3; j++) w[i][j] += (q[i][j] - w[i][j]) * k;
        if (w[7]) continue;
        const [x, y, z] = w[i].map(v => v * s),
          c = Math.cos(b.yaw),
          n = Math.sin(b.yaw),
          at = [f[0] + c * x + n * z, f[1] + y, f[2] - n * x + c * z];
        at.bow = 0;
        GRIP.hold(b, i === 2 ? 1 : -1, at, 0.25, 1, true);
      }
    },
    get on() {
      return !!S;
    },
    // (for a script)
    get state() {
      return { unit, tall, rig, lift, sized, fine: sharp(), pace, dots, over: !!over, tells };
    },
  };
})();
