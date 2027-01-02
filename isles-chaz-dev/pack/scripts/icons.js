// Little pictures of whoever and whatever there is, as data URLs: the game draws its own model once, small, and the sky behind it is taken away.
//   ICONS.icon(n, px)      n by its short name ("slowbrow", "f_koi", "w_bench"), px wide and high. Made once and kept
//   ICONS.has(n, px)       whether it was made already
//   ICONS.portrait(n, px, turn, as, now, near)   the same, made anew each time, and turned
//   ICONS.clear(cv, n)     what is on that canvas, without what is behind it
// For isles.js: ICONS.start({api, thing}) before the first of them, api: that of area.js, thing: how a model is put into a picture.
"use strict";
const ICONS = (() => {
  let H = null,
    env = null,
    SIDE = null;
  const EMPTY = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==",
    ICON = new Map(),
    forget = n => {
      for (const k of [...ICON.keys()]) if (k.startsWith(n)) ICON.delete(k);
    },
    icon = (n, px = 64) => {
      if (MODELS.want(n)) return EMPTY + "#" + px + " " + encodeURIComponent(n); // (its shape is still being fetched: not kept, and wherever it is on the page it is put in once it is there)
      const k = n + px;
      let u = ICON.get(k);
      if (!u) ICON.set(k, (u = portrait(n, px)));
      return u;
    },
    // (one after another, with room between for whoever is playing)
    fill = () => {
      for (const i of document.querySelectorAll('img[src^="' + EMPTY + '#"]')) {
        const [px, n] = i.src.slice(EMPTY.length + 1).split(/ |%20/);
        if (MODELS.soon(decodeURIComponent(n))) continue;
        i.src = icon(decodeURIComponent(n), +px);
        return void setTimeout(fill, 30);
      }
    },
    // A small picture of its own on the card, and what is in it, as a canvas. (Never on the canvas of the game: a canvas is wiped when its size is set, and until the next picture of the game came the whole of it was black)
    aside = px => {
      if (SIDE && SIDE.px === px) return SIDE;
      const g = H.api.cv.getContext("webgl2");
      // (a page that draws nothing, such as the one in words, has no card: whoever is asked for there is left blank)
      if (!g)
        return { f: null, read: () => Object.assign(document.createElement("canvas"), { width: px, height: px }) };
      if (SIDE) {
        g.deleteFramebuffer(SIDE.f);
        g.deleteTexture(SIDE.t);
      }
      const t = g.createTexture(),
        f = g.createFramebuffer(),
        p = new Uint8Array(px * px * 4);
      g.activeTexture(g.TEXTURE0);
      g.bindTexture(g.TEXTURE_2D, t);
      g.texStorage2D(g.TEXTURE_2D, 1, g.RGBA8, px, px);
      g.bindFramebuffer(g.FRAMEBUFFER, f);
      g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, t, 0);
      const read = () => {
        g.bindFramebuffer(g.FRAMEBUFFER, f);
        g.readPixels(0, 0, px, px, g.RGBA, g.UNSIGNED_BYTE, p);
        g.bindFramebuffer(g.FRAMEBUFFER, null);
        const c = document.createElement("canvas"),
          x = ((c.width = c.height = px), c.getContext("2d")),
          q = x.createImageData(px, px);
        // (the card counts its rows from below)
        for (let j = 0; j < px; j++) q.data.set(p.subarray(j * px * 4, (j + 1) * px * 4), (px - 1 - j) * px * 4);
        for (let i = 3; i < q.data.length; i += 4) q.data[i] = 255;
        x.putImageData(q, 0, 0);
        return c;
      };
      return (SIDE = { px, t, f, read });
    },
    // as: colours of its own {pal, key}, for somebody who is still being made. near: a part of them only, [how high its middle is, how wide], as the model is measured
    portrait = (n, px, turn, as, now, near) => {
      if (globalThis.UNPAINTED === "without icons") return EMPTY; // (tests/unpainted.js: a picture that nobody paints needs no working out either)
      if (MODELS.want(n)) return EMPTY;
      const K = H.api.kindOf(n),
        wd = near ? near[1] : Math.max(K.hi + K.up, (K.fr - K.bk) * 1.02, K.wd * 2),
        fish = /^f_/.test(n) && !/boot|bottle|moon/.test(n),
        yaw = turn !== undefined ? turn : fish ? -1.15 : -0.5,
        d = (wd / 2 / Math.tan(0.1)) * 1.08,
        to = near
          ? [0, near[0], 0]
          : [(Math.sin(yaw) * (K.fr + K.bk)) / 2, K.hi / 2 + K.up, (Math.cos(yaw) * (K.fr + K.bk)) / 2];
      const into = aside(px);
      if (!env) env = b3Arena("plain", { tod: "day" }).env;
      H.api.R.draw(
        {
          cam: { eye: [to[0], to[1] + d * 0.2, to[2] + d], to, fov: 0.2, into: { f: into.f, at: [0, 0, px, px] } },
          env: Object.assign({}, env, { fog: [9e3, 9.9e3, 0, 0] }),
          time: 0,
          world: [],
          mons: [
            Object.assign(
              H.thing("i", n, H.api.b3.trs([0, 0, 0], yaw, [1, 1, 1])),
              now === undefined
                ? null
                : { pose: H.api.monPose(n, { ph: 0, amp: 0, run: 0, t: now, id: 0, yaw: 0, fine: 1 }), shut: false },
              as ? { pal: as.pal, palKey: as.key } : null,
            ),
          ],
          fx: null,
          post: { bloom: 0, vig: 0, dof: 0, sat: 1, fade: [0, 0, 0, 0] },
        },
        px * 4,
        px * 4,
        4,
        4,
        1,
      );
      return clear(into.read(), px);
    };
  // (the sky behind it taken away: whatever has the colour of the corners, from the edges in)
  MODELS.comes(fill);
  const clear = (cv, n = 64) => {
    const c = document.createElement("canvas");
    c.width = c.height = n;
    const x = c.getContext("2d", { willReadFrequently: true });
    x.drawImage(cv, 0, 0);
    const d = x.getImageData(0, 0, n, n),
      p = d.data,
      seen = new Uint8Array(n * n),
      q = [];
    for (let i = 0; i < n; i++) q.push(i, n * (n - 1) + i, i * n, i * n + n - 1);
    const r = [p[0], p[1], p[2]],
      off = i => Math.abs(p[i * 4] - r[0]) + Math.abs(p[i * 4 + 1] - r[1]) + Math.abs(p[i * 4 + 2] - r[2]);
    // (and what is seen of it through a ring: a patch of its very colour, and not a dot)
    for (let i = 0; i < n * (n - 2); i++)
      if ([0, 1, 2, 3].every(k => (i % n) + k < n && off(i + k) < 5 && off(i + n + k) < 5)) q.push(i);
    while (q.length) {
      const i = q.pop();
      if (seen[i]) continue;
      seen[i] = 1;
      if (off(i) > 36) continue;
      p[i * 4 + 3] = 0;
      const u = i % n;
      if (u) q.push(i - 1);
      if (u < n - 1) q.push(i + 1);
      if (i >= n) q.push(i - n);
      if (i < n * (n - 1)) q.push(i + n);
    }
    x.putImageData(d, 0, 0);
    return c.toDataURL();
  };
  return {
    start: q => ((H = q), MODELS.forgets(forget)),
    icon,
    portrait,
    clear,
    has: (n, px = 64) => ICON.has(n + px),
  };
})();
