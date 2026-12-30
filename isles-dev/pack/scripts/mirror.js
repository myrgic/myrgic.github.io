// A mirror to stand before, in a headset: one is put up from the menu on the hand, stands where one wants it, and is taken away again there. As in VRChat it is off until somebody asks for it, for the isles are drawn once more for it; to keep that small each eye's picture in it is made in every other picture only.
// What is seen in a mirror is what one would see from behind it, through its frame, from as far behind as one stands before it. That is all this does: a camera there, whose picture ends at the four corners of the mirror. headset.js calls draw after both eyes, and hangs pane() among its own. Author: wingnut.
"use strict";
const MIRROR = (() => {
  const { add, sub, mul, dot, cross } = b3,
    WIDE = 1.1, // metres
    TALL = 1.9,
    PX = 640;
  let at = null, // {c: its middle in the room, r, u, n: to its right, up, and out of it}
    gl = null,
    T = null,
    turn = 0;
  const make = () => {
    const h = Math.round((PX * TALL) / WIDE);
    T = [0, 1].map(() => {
      const t = gl.createTexture(),
        f = gl.createFramebuffer();
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, PX, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      for (const [k, v] of [
        [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
        [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
        [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
        [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
      ])
        gl.texParameteri(gl.TEXTURE_2D, k, v);
      gl.bindFramebuffer(gl.FRAMEBUFFER, f);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
      return { t, f, h };
    });
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  };
  // the picture in it for one eye. place, way: from the room to the isles; eye: where that eye is on the isles; go(s): draws it as large as an eye is drawn
  const draw = (s, views, { place, way, unit, whole }, go) => {
    if (!at) return;
    const i = turn++ % views.length,
      e = views[i],
      c = place(at.c),
      [r, u, n] = [at.r, at.u, at.n].map(way),
      d = dot(sub(e, c), n);
    // (from behind there is nothing in it)
    if (d < unit * 0.05) return;
    if (!T) make();
    const w = WIDE * unit,
      h = TALL * unit,
      p = sub(e, mul(n, 2 * d)),
      x = mul(r, -1),
      k = mul(n, -1),
      o = sub(c, p),
      ox = dot(o, x),
      oy = dot(o, u),
      far = (s.env && s.env.far) || 900,
      P = new Float32Array(16);
    P[0] = (2 * d) / w;
    P[5] = (2 * d) / h;
    P[8] = (2 * ox) / w;
    P[9] = (2 * oy) / h;
    P[10] = (far + d) / (d - far);
    P[11] = -1;
    P[14] = (2 * far * d) / (d - far);
    const cam = s.cam,
      mons = s.mons,
      panes = s.panes;
    s.cam = {
      eye: p,
      to: add(p, mul(n, 40)),
      fov: 2 * Math.atan(h / 2 / d),
      focus: 200,
      V: new Float32Array([x[0], u[0], k[0], 0, x[1], u[1], k[1], 0, x[2], u[2], k[2], 0, -dot(x, p), -dot(u, p), -dot(k, p), 1]), // prettier-ignore
      PJ: P,
      near: d,
      again: true,
      into: { f: T[i].f, at: [0, 0, PX, T[i].h] },
    };
    // (in here I have a head, and my hat on it)
    s.mons = whole.map(m => (m.bare ? Object.assign({}, m, { bare: null }) : m));
    s.panes = null;
    go(s);
    // (or whoever wipes the picture before the next one wipes this)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    s.cam = cam;
    s.mons = mons;
    s.panes = panes;
  };
  return {
    // put up before whoever asks, or taken away. e: where their eyes are in the room, a: which way they look, floor: how high the floor is there
    toggle: (g, e, a, floor) => {
      gl = g;
      if (at) return (at = null);
      const n = [Math.sin(a), 0, Math.cos(a)];
      at = {
        c: [e[0] - n[0] * 1.3, floor + TALL / 2 + 0.05, e[2] - n[2] * 1.3],
        r: cross([0, 1, 0], n),
        u: [0, 1, 0],
        n,
      };
      return at;
    },
    draw,
    // what hangs there for eye i, as headset.js hangs its own
    pane: (i, flat) => {
      if (!at || !T) return [];
      const neg = v => mul(v, -1);
      return [{ tex: T[i % 2].t, deep: true, M: flat(at.c, neg(at.r), neg(at.u), WIDE, TALL) }];
    },
    // carried by a hand that has hold of it: by so much, and round by so much
    near: p => {
      if (!at) return false;
      const d = sub(p, at.c);
      return (
        Math.abs(dot(d, at.r)) < WIDE / 2 + 0.12 && Math.abs(d[1]) < TALL / 2 + 0.12 && Math.abs(dot(d, at.n)) < 0.22
      );
    },
    move: (d, a) => {
      if (!at) return;
      at.c = add(at.c, d);
      const c = Math.cos(a),
        s = Math.sin(a),
        n = at.n;
      at.n = [c * n[0] + s * n[2], 0, -s * n[0] + c * n[2]];
      at.r = cross([0, 1, 0], at.n);
    },
    off: () => (at = null),
    get on() {
      return !!at;
    },
  };
})();
