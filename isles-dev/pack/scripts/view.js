// From where one sees the isles: from a way off, as ever; over the shoulder; or out of one's own eyes. Q goes from one to the next, and so does coming nearer (a wheel, two fingers, a controller's shoulders) than the nearest there is; it is under Settings as well, and among what there is to do.
// Out of one's own eyes there is a HEAD, and the camera is only what looks out of it: where the head is (upon the body as it is posed, on foot, on a bench, on a deck that leans), and which way it is turned. The body goes after the head: it stands still while one looks about, and turns once one has turned far enough. Whoever looks down sees it, without its head. A headset gives the turn of the head and a little of its place, and all else can stay as it is: docs/rfcs/vr.md.
// Whatever has a camera of its own (the spyglass, cards, a race, swimming, the dragon) has it as before, and gives it back.
// isles.js: start, tick, eye (after all others), scene (last), key, nearer, wheel (steering without turning round); area/area.js reads st.near for the view over the shoulder. Author: wingnut.
"use strict";
const VIEW = (() => {
  const { sub } = b3,
    TAU = Math.PI * 2,
    NAMES = ["", "shoulder", "eyes"],
    SAYS = { "": "From a way off", shoulder: "Over the shoulder", eyes: "Through your own eyes" },
    // how wide one sees, from top to bottom of the picture
    WIDE = { narrow: 0.9, "": 1.08, wide: 1.28 },
    clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
    calm = matchMedia("(prefers-reduced-motion:reduce)");
  let H = null,
    A = null,
    T = 0,
    how = "", // what is wished for
    worn = false, // is it a headset that looks
    lies = null, // with a headset on: asks headset.js where head and hands are, for wear.js
    near = 0, // how far over the shoulder it is already
    on = false, // are these my own eyes just now
    was = null, // [pitch] of before
    body = 0, // which way the body stands
    turning = false,
    ship = null, // [who carries me, which way that lay]
    rel = null, // where the joint of the head is, from the feet, in the world's directions: [x, y, z]
    push = 1, // how hard somebody goes on coming nearer, or drawing back
    pushT = 0,
    dot = null;
  const turned = a => a - TAU * Math.round(a / TAU);
  const feet = m => (m.deck ? [m.deck[12], m.deck[13], m.deck[14]] : [m.x, m.y + (m.up || 0), m.z]);
  const size = m => m.size || 16;
  const set = (v, quiet) => {
    if (!NAMES.includes(v)) v = "";
    if (v === how) return;
    how = v;
    push = 1;
    H.S.view = v;
    H.keep();
    if (!quiet) H.say(SAYS[v]);
    if (v !== "eyes") free();
    // (over the shoulder one stands behind him: he turns round to what is being looked at)
    const m = A.st.me;
    if (v === "shoulder" && !m.act && !m.deck && !H.walks()) m.want = A.st.yaw + Math.PI;
  };
  const next = () => set(NAMES[(NAMES.indexOf(how) + 1) % 3]);
  // ---- a mouse that looks about without a button held. The browser gives it back with Escape, and so does whatever has to be clicked on
  const free = () => {
    if (document.pointerLockElement === A.cv) document.exitPointerLock();
  };
  const grab = () => {
    if (!on || worn || H.busy() || !matchMedia("(pointer:fine)").matches || !A.cv.requestPointerLock) return;
    const p = A.cv.requestPointerLock();
    if (p && p.catch) p.catch(() => {});
  };
  const locked = () => document.pointerLockElement === A.cv;
  const listen = () => {
    document.addEventListener("mousemove", e => {
      // (now and then a browser tells of a leap across the whole screen that nobody made)
      if (locked() && on && Math.abs(e.movementX) < 300 && Math.abs(e.movementY) < 300) A.turnBy(e.movementX * 0.0026, e.movementY * 0.0023); // prettier-ignore
    });
    A.cv.addEventListener("mousedown", e => {
      if (!on || e.button !== 0) return;
      if (!locked()) return grab();
      e.preventDefault();
      H.act();
    });
  };
  // ---- the head
  const head = () => {
    const m = A.st.me,
      f = feet(m),
      s = size(m),
      r = rel || [0, 0, 0, s * 0.84],
      a = A.st.yaw;
    // (a little before the neck: else one would look down into one's own collar)
    return {
      at: [f[0] + r[0] - Math.sin(a) * s * 0.13, f[1] + r[3], f[2] + r[2] - Math.cos(a) * s * 0.13],
      yaw: a,
      tip: A.st.pitch,
    };
  };
  const eye = () => {
    const may = (worn || how === "eyes") && H.can();
    if (may !== on) {
      on = may;
      const st = A.st;
      if (on) {
        was = st.pitch;
        st.pitch = 0.04;
        body = st.yaw + Math.PI;
        rel = null;
        ship = null;
      } else {
        if (was !== null) st.pitch = Math.max(0.16, was);
        was = null;
        free();
      }
      document.body.classList.toggle("eyes", on);
    }
    if (!on) return null;
    const q = head(),
      p = q.tip,
      e = q.at,
      tall = A.cv.height > A.cv.width ? 1.14 : 1;
    return { eye: e, to: sub(e, [Math.sin(q.yaw) * Math.cos(p) * 40, Math.sin(p) * 40, Math.cos(q.yaw) * Math.cos(p) * 40]), fov: (WIDE[H.S.sight] || WIDE[""]) * tall, focus: 200 }; // prettier-ignore
  };
  // what is in the middle of what I see, and can be done something with: said beside the dot
  const aim = () => {
    const p = A.st.pitch,
      a = A.st.yaw;
    return on && !worn && H.holds() ? AIM.aimed(head().at, [-Math.sin(a) * Math.cos(p), -Math.sin(p), -Math.cos(a) * Math.cos(p)]) : null; // prettier-ignore
  };
  const point = dt => {
    if ((aimT -= dt) > 0 || !dot) return;
    aimT = 0.08;
    const q = aim(),
      t = q ? q[0] : "";
    if (t !== dot.dataset.t) ((dot.dataset.t = t), dot.classList.toggle("on", !!t));
  };
  let aimT = 0,
    round = 0;
  const tick = dt => {
    // (somebody else has the camera, a horse's or a balloon's, and nobody asks eye(): my own eyes are closed here)
    if (on && how !== "eyes" && !worn) eye();
    T += dt;
    point(dt);
    const st = A.st,
      m = st.me;
    if (T - pushT > 0.9) push = 1;
    // (at the wheel of a ship there is no room behind one's shoulder for her sails, and none in a house)
    const want = how === "shoulder" && !worn && !H.helm() && !H.indoors() ? 1 : 0;
    near += (want - near) * (1 - Math.exp(-dt * 5));
    if (Math.abs(want - near) < 0.002) near = want;
    st.near = near > 0 ? near : 0;
    if (locked() && H.busy()) free();
    if (!on || !H.holds()) return;
    // what carries me turns me with it
    const o = H.carrier();
    if (o) {
      if (!ship || ship[0] !== o) {
        // (whoever has just come aboard looks ahead)
        ship = [o, o.yaw];
        if (!H.walks() && !(worn && o.gentle)) {
          round += turned(o.yaw + Math.PI - st.yaw);
          st.yaw = o.yaw + Math.PI;
        }
      }
      // (deck.js brings the eyes four fifths of the way already)
      const by = turned(o.yaw - ship[1]);
      st.yaw += by * (H.walks() && !worn ? 0.2 : 1);
      round += by;
      body += by;
      ship[1] = o.yaw;
    } else ship = null;
    // the body goes after the head: at once when one walks, and else not before one has looked well round
    const face = st.yaw + Math.PI,
      off = turned(face - body),
      goes = m.amp > 0.25;
    if (Math.abs(off) > 1 || goes) turning = true;
    if (turning) body += off * (1 - Math.exp(-dt * (goes ? 12 : 6)));
    if (!goes && Math.abs(off) < 0.06) turning = false;
    if (worn && lies) body = HEADSET.yaw;
    if (!goes && !m.act && !m.deck && !H.walks()) m.want = body;
  };
  // which of its parts hang on the head
  const PARTS = new Map(),
    above = p => {
      const k = p.L.map(q => q[0]).join();
      let r = PARTS.get(k);
      if (!r) {
        r = p.L.map(() => false);
        p.L.forEach((q, i) => (r[i] = /^(p\d+)?head$/.test(q[0])));
        PARTS.set(k, r);
      }
      return r;
    };
  const NONE = [0, 0, 0, 0, 0, 0, 0, 0, 0];
  const scene = (s, cam) => {
    if (!on || !H.holds()) return;
    const m = A.st.me,
      me = s.mons.find(q => q.who === m.id && q.name === m.name);
    s.lens = null;
    // (on its way in, or out: he is whole till the camera is all but there)
    const q0 = head().at,
      there = worn || !cam || Math.hypot(cam.eye[0] - q0[0], cam.eye[1] - q0[1], cam.eye[2] - q0[2]) < size(m) * 0.55;
    if (there) {
      s.all = s.mons;
      // (in a house one is within its walls: they stay, roof and all, and what they hide isn't drawn, src/b3dgl.js)
      if (s.cut) s.cut = Object.assign({ within: true }, s.cut);
      s.mons = s.mons.filter(q => q.who !== "hat" + m.id);
    }
    if (!me || !me.pose) return;
    const rig = MODELS.has(m.name) && MODELS.of(m.name).rig;
    let L = me.pose.L;
    const i = rig ? rig.findIndex(r => /^(p\d+)?head$/.test(r[0])) : above(me.pose).indexOf(true);
    // the body as it stands under the head, whichever way its feet are going
    const by = m.deck || m.act ? 0 : turned(body - m.yaw);
    if (Math.abs(by) > 0.01) me.M = b3.mm(b3.mm(b3.trs([me.M[12], me.M[13], me.M[14]], by), b3.trs([-me.M[12], -me.M[13], -me.M[14]])), me.M); // prettier-ignore
    // where the joint of his head is, as he moves by himself
    const k = Math.hypot(me.M[4], me.M[5], me.M[6]),
      joint = () => {
        const { m: p, o } = me.pose.L[i],
          r = rig[i];
        return b3.at(
          me.M,
          [0, 1, 2].map(j => p[j * 3] * r[2] + p[j * 3 + 1] * r[3] + p[j * 3 + 2] * r[4] + o[j]),
        );
      },
      // (the eyes are higher than the joint, by as much as they are when one stands)
      up = i < 0 || !rig ? 0 : Math.max(size(m) * 0.12, size(m) * 0.84 - rig[i][3] * k),
      at = i < 0 || !rig ? null : joint();
    // (in a headset he hangs from my head, and nothing but his legs moves by itself: wear.js)
    if (worn && lies) (WEAR.on(me, lies()), (L = me.pose.L));
    if (i < 0 || !rig) return;
    const r = rig[i],
      p = L[i].m,
      o = L[i].o,
      c = [2, 3, 4].map((_, j) => p[j * 3] * r[2] + p[j * 3 + 1] * r[3] + p[j * 3 + 2] * r[4] + o[j]),
      f = feet(m),
      to = [at[0] - f[0], 0, at[2] - f[2], at[1] - f[1] + up],
      w = rel ? 1 - Math.exp(-(worn ? 1.2 : calm.matches ? 2.5 : 9) / 60) : 1;
    rel = rel ? rel.map((v, j) => v + (to[j] - v) * w) : to;
    if (!there) return;
    // and what hangs on it: gone for these eyes, and there for the sun and for the water (bare, src/b3dgl.js)
    const gone = L.map((_, j) => {
      for (let q = j, n = 0; q >= 0 && n < 12; q = rig[q][1], n++) if (q === i) return true;
      return false;
    });
    me.bare = Object.assign({}, me.pose, {
      L: L.map((q, j) => (gone[j] ? Object.assign({}, q, { m: NONE, o: c }) : q)),
    });
  };
  return {
    start: h => {
      H = h;
      A = h.api;
      how = NAMES.includes(H.S.view) ? H.S.view : "";
      dot = document.getElementById("aim");
      if (dot) dot.hidden = false;
      listen();
    },
    tick,
    eye,
    scene,
    set,
    aim,
    // a headset is put on, or taken off
    worn: v => ((worn = v), v || (lies = null)),
    lay: v => (lies = v),
    // whoever has a headset on is turned round once, to look at what now begins: a is where to
    face: a => {
      if (worn) round += turned(a + Math.PI - A.st.yaw);
    },
    // how far whatever carries me has turned since that was last asked. In a headset only that may turn the world: a game that holds the camera still would hold one's head
    carried: () => {
      const v = round;
      round = 0;
      return v;
    },
    // how far before, beside and above the feet the head is
    get rel() {
      return rel;
    },
    // which way the body stands, and how far it is turned round from where the feet go
    get body() {
      return body;
    },
    next,
    head,
    NAMES,
    SAYS,
    get how() {
      return how;
    },
    get on() {
      return on;
    },
    key: e => {
      if (e.code !== "KeyQ" || e.repeat) return e.code === "KeyQ";
      next();
      // (a key is the player's own doing, and only then does a browser let go of the pointer)
      if (how === "eyes") setTimeout(grab, 60);
      return true;
    },
    // nearer than the nearest is the next view, and further off the one before. True: it was that
    nearer: k => {
      const i = NAMES.indexOf(how);
      if (!H.can()) return false;
      if (i === 0 && (k > 1 || A.st.zoom > 0.37)) return false;
      pushT = T;
      // (further in than one's own eyes there is nothing: that is not kept, or one would have to go all the way back out of it)
      push = i === 2 && k < 1 ? 1 : push * k;
      if (push < 0.8 && i < 2) set(NAMES[H.helm() ? 2 : i + 1]);
      else if (push > 1.25 && i > 0) {
        set(NAMES[H.helm() ? 0 : i - 1]);
        if (i === 1) A.st.zoom = Math.max(A.st.zoom, 0.55);
      }
      return true;
    },
    // at a wheel or a tiller, seen from there, to the side is to the side of the ship, wherever one looks: [dx, dz] as the rest wants it
    wheel: (dx, dz, yaw) => {
      if (!on) return [dx, dz];
      const c = Math.cos(A.st.yaw),
        s = Math.sin(A.st.yaw),
        x = c * dx - s * dz,
        y = s * dx + c * dz,
        l = Math.min(1, Math.max(-y, Math.abs(x) * 0.55)),
        a = yaw - x * 1.5;
      return l > 0.12 ? [Math.sin(a) * l, Math.cos(a) * l] : [0, 0];
    },
  };
})();
