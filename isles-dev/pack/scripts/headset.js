// The isles in a headset (WebXR, out of a browser on a computer that the headset hangs on: a Quest 3 by Link, Air Link, Steam or Virtual Desktop). One stands where one's character stands, as high as they are, with their body under one's head and their hands where one's own are. docs/HANDOVER.md says how far it is, docs/rfcs/vr.md where it goes.
// The rig is where the floor of one's room lies on the isles: at the feet of whoever one is, turned by `rig`. st.yaw is that and the turn of the head together, so that walking, the body and a ship that turns are what they are in view.js. A metre is `unit` long: so much that both have their eyes equally high.
// Left stick: walk (pushed right over: run). Right stick: turn; pressed in: measure me again. Triggers: what E does. A: jump, B: F, X: R, Y: the spyglass. What they do just now is written on a small board below what one looks at.
// isles.js calls start; area/area.js gives A.shows (a moment and a picture) and asks st.eyes3 to draw it. Author: wingnut.
"use strict";
const HEADSET = (() => {
  const TAU = Math.PI * 2,
    TURN = 2.4, // how fast one turns, a second
    KEYS = { left: { 0: "KeyE", 4: "KeyR", 5: "KeyV" }, right: { 0: "KeyE", 4: "Space", 5: "KeyF" } },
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
    held = new Map(),
    again = false,
    anew = false, // to be measured at the next picture
    was = 0,
    pace = 1 / 72,
    slow = 0,
    fine = 1,
    board = null,
    said = "",
    at = null;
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
    let sx = 0,
      sz = 0,
      run = false;
    hands = {};
    for (const q of S.inputSources) {
      const g = q.gamepad,
        side = q.handedness;
      if (q.gripSpace) hands[side] = q.gripSpace;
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
        if (Math.abs(x) > 0.18) rig -= ((x - Math.sign(x) * 0.18) / 0.82) * TURN * dt;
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
        key(on ? "keydown" : "keyup", KEYS[side][b]);
      }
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
  // ---- the board: a few words that hang in the air, and come along when one has looked well away from them
  const write = t => {
    const cv = document.createElement("canvas"),
      L = t.split("\n");
    cv.width = 190;
    cv.height = L.length * 15 + 8;
    const x = cv.getContext("2d", { willReadFrequently: true });
    x.fillStyle = "#12324a";
    x.fillRect(0, 0, cv.width, cv.height);
    x.fillStyle = "#fff";
    x.font = "bold 11px sans-serif";
    x.textBaseline = "top";
    L.forEach((l, i) => x.fillText(l, 6, 6 + i * 15, cv.width - 12));
    const d = x.getImageData(0, 0, cv.width, cv.height).data;
    for (let i = 3; i < d.length; i += 4) d[i] = 255;
    return { w: cv.width, h: cv.height, low: 0, rgba: new Uint8Array(d) };
  };
  const fold = t => (t.length > 200 ? t.slice(0, 198) + "…" : t).match(/.{1,36}(\s|$)|\S{36}/g) || [];
  const words = (s, e, yaw) => {
    const t = H.heard()
      .flatMap(fold)
      .slice(-6)
      .concat(H.offers(), [Math.round(1 / pace) + " pictures a second, " + Math.round(FINE[fine][0] * 100) + "%"])
      .join("\n");
    if (t !== said) ((said = t), (board = write(t)));
    if (at === null || Math.abs(turned(yaw - at)) > 0.6) at = yaw;
    const d = unit * 2.4;
    s.sprites = (s.sprites || []).concat([{ p: [e[0] - Math.sin(at) * d, e[1] - unit * 1.05, e[2] - Math.cos(at) * d], img: board, k: unit * 0.0115 }]); // prettier-ignore
  };
  // the finished scene, once for each eye
  const draw = s => {
    if (!S || !pose) return;
    const b = base(s.cam),
      far = (s.env && s.env.far) || 900,
      near = 1.2,
      wide = s.sprites;
    s.hole = null;
    s.lens = null;
    pose.views.forEach((v, i) => {
      const t = v.transform.matrix,
        [r, u, k] = [0, 4, 8].map(q => way([t[q], t[q + 1], t[q + 2]])),
        e = place([t[12], t[13] + (floor ? 0 : tall), t[14]], b),
        dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2],
        P = Float32Array.from(v.projectionMatrix),
        q = layer.getViewport(v);
      P[10] = (far + near) / (near - far);
      P[14] = (2 * far * near) / (near - far);
      if (!i) words(s, e, A.st.yaw);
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
    s.sprites = wide;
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
    reach(f);
    A.shows(Math.min(0.05, gap));
  };
  const off = () => {
    for (const c of held.values()) key("keyup", c);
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
      mid = at = null;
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
