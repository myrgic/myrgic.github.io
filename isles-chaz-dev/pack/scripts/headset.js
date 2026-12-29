// The isles in a headset (WebXR, out of a browser on a computer that the headset hangs on: a Quest 3 by Link, Air Link, Steam or Virtual Desktop). One stands where one's character stands, as high as they are, with their body under one's head and their hands where one's own are. docs/HANDOVER.md says how far it is, docs/rfcs/vr.md where it goes.
// The rig is where the floor of one's room lies on the isles: at the feet of whoever one is, turned by `rig`. st.yaw is that and the turn of the head together, so that walking, the body and a ship that turns are what they are in view.js. A metre is `unit` long: so much that both have their eyes equally high.
// Left stick: walk (pushed right over: run). Right stick: turn; pressed in: measure me again. Trigger: what that hand points at, or else what E does. A: jump, B: F and back, X: R, Y: the book. Held up, the left hand has a menu over it; the book hangs in the air and is pressed with either hand (pane.js), and a stick rolls it.
// isles.js calls start; area/area.js gives A.shows (a moment and a picture) and asks st.eyes3 to draw it. Author: wingnut.
"use strict";
const HEADSET = (() => {
  const TAU = Math.PI * 2,
    TURN = 2.4, // how fast one turns, a second
    KEYS = { left: { 0: "pull", 4: "KeyR", 5: "book" }, right: { 0: "pull", 4: "Space", 5: "KeyF" } },
    // how finely each eye is drawn, against what the headset asks for, and how smooth its edges are. A computer draws it (the headset hangs on it by a cable or through the air: Vroku, 2026-12-29), so it begins with all there is, and goes down a step whenever it can't keep up. From PLAIN on the rest is made simpler as well
    FINE = [[1, 2], [0.85, 2], [0.7, 0], [0.55, 0], [0.42, 0], [0.32, 0]], // prettier-ignore
    PLAIN = 2,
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
    slow = 0,
    fine = 1;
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
  // where the floor of the room is
  const base = cam => {
    const m = A.st.me,
      f = m.deck ? [m.deck[12], m.deck[13], m.deck[14]] : [m.x, m.y + (m.up || 0), m.z],
      h = eyes();
    // (whatever has a camera of its own is seen from where that is; and whoever sits down sits lower)
    if (!VIEW.on || !H.holds()) return cam ? [cam.eye[0], cam.eye[1] - h, cam.eye[2]] : f;
    f[1] += Math.min(0, VIEW.head().at[1] - f[1] - h);
    // (a little before the neck, as in view.js)
    const a = A.st.yaw,
      l = (A.st.me.size || 16) * 0.07;
    f[0] -= Math.sin(a) * l;
    f[2] -= Math.cos(a) * l;
    return f;
  };
  const eyes = () => (A.st.me.size || 16) * 0.84;
  const input = dt => {
    let roll = 0,
      sx = 0,
      sz = 0,
      run = false;
    hands = {};
    rays = {};
    const open = !!H.book();
    for (const q of S.inputSources) {
      const g = q.gamepad,
        side = q.handedness;
      if (q.gripSpace) hands[side] = q.gripSpace;
      if (q.targetRaySpace) rays[side] = q.targetRaySpace;
      if (!g || !KEYS[side]) continue;
      const x = g.axes[2] || 0,
        y = g.axes[3] || 0,
        l = Math.hypot(x, y);
      if (side === "left" && l > 0.18) {
        const k = Math.min(1, (l - 0.18) / 0.7) / l;
        [sx, sz, run] = [x * k, y * k, l > 0.95 || !!(g.buttons[3] && g.buttons[3].pressed)];
      }
      if (side === "right") {
        // (smoothly, and no dark rim about it: who plays here has had a headset on for years. Vroku, 2026-12-29)
        if (Math.abs(y) > 0.18) roll = y;
        if (Math.abs(x) > 0.18 && !open) rig -= ((x - Math.sign(x) * 0.18) / 0.82) * TURN * dt;
        // (the stick pressed in: measured anew, for whoever has sat down, stood up or walked off)
        const p = !!(g.buttons[3] && g.buttons[3].pressed);
        if (p && !again) anew = true;
        again = p;
      }
      for (const b in KEYS[side]) {
        const on = !!(g.buttons[b] && g.buttons[b].pressed),
          n = side + b;
        if (on === held.has(n)) continue;
        if (on) held.set(n, KEYS[side][b]);
        else held.delete(n);
        const does = KEYS[side][b];
        if (does === "pull") on && pull(side);
        else if (does === "book") on && (open ? H.shut() : H.show("map"));
        // (over a page B goes back, and the rest is let be)
        else if (open) on && does === "KeyF" && H.shut();
        else key(on ? "keydown" : "keyup", does);
      }
    }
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
  // The body hangs from the head: its neck is under it wherever one steps or leans in the room, and further back the more one looks down, as one's own neck bends. Else one would look into one's own collar.
  // Each hand goes to where the hand is that holds the controller; shoulder and elbow follow (src/b3dbody.js) and the rest of him keeps still. A hand is where mine is as far as the arm goes, and further out it points there
  const reach = f => {
    const m = A.st.me,
      seen = VIEW.on && H.holds();
    if (!seen) return VIEW.lay(null);
    const b = base(),
      t0 = pose.transform.matrix,
      n = m.size || 16,
      far = Math.max(-1.2, Math.min(1.2, t0[12] - mid[0])),
      on = Math.max(-1.2, Math.min(1.2, t0[14] - mid[1])),
      went = way([far * unit, 0, on * unit]),
      a = VIEW.body,
      back = n * (0.03 + 0.13 * Math.max(0, Math.sin(A.st.pitch))),
      by = [went[0] - Math.sin(a) * back, 0, went[2] - Math.cos(a) * back],
      thumbs = {},
      free = !(m.act || H.busy()),
      feet = m.deck ? [m.deck[12], m.deck[13], m.deck[14]] : [m.x, m.y + (m.up || 0), m.z];
    for (const side in hands) {
      const p = free && f.getPose(hands[side], ref);
      if (!p || (side !== "left" && side !== "right")) continue;
      const s = side === "left" ? 1 : -1,
        t = p.transform.position,
        k = p.transform.matrix;
      const to = place([t.x, t.y + (floor ? 0 : tall), t.z], b);
      thumbs[s] = way([-k[8], -k[9], -k[10]]);
      // (what is said here is moved and turned with the body afterwards, view.js: so the other way round before)
      const u = to[0] - by[0] - feet[0],
        w = to[2] - by[2] - feet[2],
        g = m.deck ? 0 : m.yaw - a,
        o = [feet[0] + Math.cos(g) * u + Math.sin(g) * w, to[1], feet[2] - Math.sin(g) * u + Math.cos(g) * w];
      o.bow = 0;
      GRIP.hold(m, s, o, 0.25, 1, true);
    }
    VIEW.lay({ by, thumbs });
  };
  // ---- what one reads and presses. All of it is said in metres of the room, so that it stays where it is while one looks about it: a pane is {cv, v, c: its middle, r, u: its own right and up, w, h, hit}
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
  // the menu on the left hand: what is being said, what can be done here, and the pages of the book
  const PAGES = [["Map", "map"], ["Bag", "things"], ["Journal", "fish"], ["Who I am", "team"], ["Settings", "set"]]; // prettier-ignore
  const wrist = { cv: null, v: 0, t: "", rows: [], over: -1 };
  const fold = t => (t.length > 150 ? t.slice(0, 148) + "…" : t).match(/.{1,34}(\s|$)|\S{34}/g) || [];
  const list = () => {
    const say = H.heard().flatMap(fold).slice(-5),
      can = H.offers(),
      key = JSON.stringify([say, can.map(q => q[0]), wrist.over, Math.round(1 / pace), fine]);
    if (key === wrist.t) return;
    wrist.t = key;
    if (!wrist.cv) wrist.cv = document.createElement("canvas");
    const cv = wrist.cv,
      ROW = 44,
      W = 440;
    wrist.rows = [];
    const lines = say.length ? say.length * 26 + 18 : 0,
      tall1 = 12 + lines + can.length * ROW + 58 + 26;
    cv.width = W;
    cv.height = tall1;
    const g = cv.getContext("2d");
    g.fillStyle = "#12324af2";
    g.beginPath();
    g.roundRect(0, 0, W, tall1, 22);
    g.fill();
    g.textBaseline = "middle";
    let y = 12;
    g.fillStyle = "#fff";
    g.font = "500 20px sans-serif";
    say.forEach((l, i) => g.fillText(l, 18, y + 18 + i * 26, W - 36));
    y += lines;
    const row = (x, y, w, h, t, f, main) => {
      const n = wrist.rows.length;
      wrist.rows.push([x / W, y / tall1, (x + w) / W, (y + h) / tall1, f]);
      g.fillStyle = n === wrist.over ? "#ffc62e" : main ? "#fff" : "#2c5672";
      g.beginPath();
      g.roundRect(x, y + 3, w, h - 6, 16);
      g.fill();
      g.fillStyle = n === wrist.over || main ? "#12324a" : "#fff";
      g.fillText(t, x + 14, y + h / 2 + 1, w - 28);
    };
    g.font = "700 22px sans-serif";
    for (const [t, f] of can) (row(10, y, W - 20, ROW, t, f, true), (y += ROW));
    g.font = "700 17px sans-serif";
    PAGES.forEach(([t, p], i) => row(8 + i * 85, y + 6, 84, 46, t, () => H.show(p), false));
    g.fillStyle = "#a9c4d4";
    g.font = "500 14px sans-serif";
    // (how fast it is and how finely drawn: for us, in a dev build, and not for whoever plays)
    if (/dev/i.test((document.getElementById("version") || {}).textContent))
      g.fillText(Math.round(1 / pace) + " pictures a second, " + Math.round(FINE[fine][0] * 100) + "%", 18, tall1 - 14);
    wrist.v++;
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
        const low = root.tagName === "DIALOG" ? 0.12 : 0.5;
        book.c = [e[0] - Math.sin(a) * 1.25, e[1] - low, e[2] - Math.cos(a) * 1.25];
        Object.assign(book, faces(book.c, e), { on: root, t: 0 });
      }
      if (!book.cv) book.cv = document.createElement("canvas");
      if ((book.t -= dt) <= 0) {
        book.t = 0.14;
        PANE.paint(root, book.cv, Math.min(2, 1500 / Math.max(1, root.offsetWidth)), book.mark);
        book.v++;
      }
      const k = Math.min(1.45 / book.cv.width, 1.25 / book.cv.height);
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
      if (!q || q.y > e[1] - 0.44) panes.push(Object.assign(wrist, faces(c, e), { c, w, h }));
    }
    dots = {};
    let over = -1;
    const b = base();
    for (const side in L) {
      const l = L[side];
      let hit = null;
      for (const q of panes) {
        if (q === wrist && side === "left") continue;
        const m = meets(q, l);
        if (m && (!hit || m.t < hit.t)) hit = m;
      }
      if (hit && hit.q === wrist) over = wrist.rows.findIndex(r => hit.x >= r[0] && hit.x <= r[2] && hit.y >= r[1] && hit.y <= r[3]); // prettier-ignore
      if (hit && hit.q === book && side === "right") book.mark = PANE.over(root, hit.x, hit.y);
      if (!hit && side === "right" && !root && VIEW.on && H.holds()) {
        const o = H.aimed(place([l.o[0], l.o[1] + (floor ? 0 : tall), l.o[2]], b), way(l.d));
        if (o) hit = { offer: o, t: 1.2 };
      }
      if (hit) dots[side] = Object.assign(hit, { l });
    }
    wrist.over = over;
  };
  // a trigger: what that hand points at; and with nothing there, what E does
  const pull = side => {
    const q = dots[side];
    if (q && q.q === wrist) {
      const r = wrist.rows[wrist.over];
      if (r) (SOUND.tap(), r[4]());
    } else if (q && q.q === book) (SOUND.tap(), PANE.press(book.on, q.x, q.y), (book.t = 0));
    else if (q && q.offer) H.takeUp(q.offer);
    else if (!H.book()) H.press("act");
  };
  const LINE = document.createElement("canvas");
  LINE.width = LINE.height = 4;
  const hung = b => {
    const at = p => place([p[0], p[1] + (floor ? 0 : tall), p[2]], b),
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
      L.push({ cv: LINE, v: 1, M: flat(c, r, l.d, 0.004, t) });
      const q = faces(far, [e.x, e.y, e.z]);
      L.push({ cv: LINE, v: 1, M: flat(far, q.r, q.u, 0.014, 0.014) });
      // (what it would do, beside where it ends)
      if (dots[side].offer) {
        const n = name(dots[side].offer[0]);
        L.push({ cv: n, v: 1, M: flat(V.add(far, [0, 0.06, 0]), q.r, q.u, n.width * 0.0009, n.height * 0.0009) });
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
  // the finished scene, once for each eye
  const draw = s => {
    if (!S || !pose) return;
    const b = base(s.cam),
      far = (s.env && s.env.far) || 900,
      near = 1.2;
    s.hole = null;
    s.lens = null;
    s.panes = hung(b);
    pose.views.forEach((v, i) => {
      const t = v.transform.matrix,
        [r, u, k] = [0, 4, 8].map(q => way([t[q], t[q + 1], t[q + 2]])),
        e = place([t[12], t[13] + (floor ? 0 : tall), t[14]], b),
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
        into: { f: layer.framebuffer, at: [q.x, q.y, q.width, q.height] },
      };
      A.R.draw(s, Math.round(q.width * FINE[fine][0]), Math.round(q.height * FINE[fine][0]), FINE[fine][1], 1, 1);
    });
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
      anew = false;
      mid = [t[12], t[14]];
      tall = floor && t[13] > 0.6 ? t[13] : 1.6;
      unit = eyes() / Math.max(0.9, Math.min(2.2, tall));
      rig = A.st.yaw - Math.atan2(t[8], t[10]);
      last = A.st.yaw;
    }
    pace += (Math.min(gap, 0.5) - pace) * 0.05;
    // (each headset has a pace of its own, 72 to 120. The first seconds are no measure: things are still being made ready)
    slow = pace > 1.2 / (S.frameRate || 72) ? slow + gap : 0;
    if (slow > 4 && fine < FINE.length - 1) {
      fine += 1;
      slow = 0;
      if (fine === PLAIN) H.fine(true);
    }
    // (what turned me since the last picture, a ship or a camera, turns the room)
    rig += turned(A.st.yaw - last);
    input(Math.min(0.05, gap));
    A.st.yaw = last = rig + Math.atan2(t[8], t[10]);
    A.st.pitch = Math.asin(Math.max(-1, Math.min(1, t[9])));
    A.turnBy(0, 0);
    near(f, gap);
    reach(f);
    A.shows(Math.min(0.05, gap));
  };
  const off = () => {
    for (const c of held.values()) if (!/^(pull|book)$/.test(c)) key("keyup", c);
    held.clear();
    S = pose = null;
    A.st.eyes3 = null;
    A.stick.x = A.stick.y = 0;
    A.st.pitch = 0.1;
    VIEW.worn(false);
    H.fine(false);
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
    get on() {
      return !!S;
    },
    // (for a script)
    get state() {
      return { unit, tall, rig, fine: FINE[fine][0], pace };
    },
  };
})();
