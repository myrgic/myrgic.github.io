// The words over the picture: what somebody says, over their head; names, signs and prices, at what they belong to. Where two would lie in the same place the later goes above the other, and what a friend typed stays at the edge when they are out of sight.
// What has words of its own gives them with a `tags` of its own: {el, b: whose, t, ...}. tag: a name, under the feet; i: an island's name or a sign, which gives way to the buttons; who: a friend typed it; far: from how far off it is seen; box: it isn't over anybody, but in the box below.
//   CAPTIONS.lay()   after every picture, once it is known from where it was seen (PICTURE.cam)
// For isles.js: CAPTIONS.start({A, g}).
"use strict";
const CAPTIONS = (() => {
  let H;
  const MEASURED = new WeakMap();
  const lay = () => {
    const E = PICTURE.cam;
    if (!E) return;
    const V = H.A.b3,
      f = V.norm(V.sub(E.to, E.eye)),
      r = V.norm(V.cross(f, [0, 1, 0])),
      u = V.cross(r, f),
      t = Math.tan(E.fov / 2),
      w = innerWidth,
      h = innerHeight;
    // (words that would lie over somebody else's go above them)
    const said = [],
      full = UI.taken();
    for (const s of [
      ...H.g.says,
      ...TOGETHER.tags(),
      ...SEAT.tags(),
      ...ISLENAMES.now(),
      ...AWAY.tags(),
      ...MARKET.tags(),
      ...GREEN.tags(),
      ...PATCH.tags(),
    ]) {
      if (s.box) continue;

      const b = s.b,
        // (a friend on their dragon is where she is, on her back)
        up =
          TOGETHER.on() &&
          !b.deck &&
          [...TOGETHER.people.values()].find(
            p => p.b === b && ((p.wyrm && p.wyrm.rider) || (p.steed && p.steed.rider)),
          ),
        // (the dragon or the horse that carries them)
        mount = up && (p => (p.steed && p.steed.rider ? p.steed : p.wyrm))(up),
        on1 = up ? [mount.x, mount.y + (s.tag ? 0 : mount.size * 0.62), mount.z] : b.deck ? [b.deck[12], b.deck[13], b.deck[14]] : [b.x, b.y + b.up, b.z], // prettier-ignore
        y =
          on1[1] +
          (b.size || 0) *
            (s.tag
              ? -0.12
              : b.K && !b.K.legs
                ? 1.04
                : b.act === "sit"
                  ? 0.68
                  : b.act === "bench" || b.act === "table"
                    ? 0.84
                    : b.act === "sleep"
                      ? 0.4
                      : 1.04),
        d = V.sub([on1[0], y, on1[2]], E.eye),
        z = V.dot(d, f),
        x0 = (0.5 + V.dot(d, r) / ((z * t * w) / h) / 2) * w,
        q0 = (0.5 - V.dot(d, u) / (z * t) / 2) * h,
        // what a friend typed is never lost: from far off, from behind or from out of the picture it stands at its edge, on the side they are on, with their name
        pin = !!s.who && !(z > 3 && z < 190 && x0 > -40 && x0 < w + 40 && q0 > 20 && q0 < h),
        [x, q] = !pin ? [x0, q0] : z > 3 ? [Math.max(0, Math.min(w, x0)), Math.max(90, Math.min(h * 0.5, q0))] : [V.dot(d, r) > 0 ? w : 0, h * 0.4], // prettier-ignore
        // (an island's name stands back where the page says which one this is)
        on =
          pin ||
          (z > 3 && z < (s.far || 190) && x > -40 && x < w + 40 && q > 20 && q < h && !(s.i && x < 210 && q < 125));
      s.el.style.visibility = on ? "" : "hidden";
      if (s.who && s.pin !== pin) s.el.classList.toggle("far", (s.pin = pin));
      if (on) {
        // (measured when what it says is new: to measure it is to have the whole page laid out)
        const said1 = s.el.textContent + w + pin,
          M = MEASURED.get(s.el),
          size = M && M[0] === said1 && M[1] ? M : [said1, s.el.offsetWidth, s.el.offsetHeight];
        if (size !== M) MEASURED.set(s.el, size);
        const e = size[1] / 2,
          tall = size[2],
          cx = Math.round(Math.max(e + 8, Math.min(w - e - 8, x)));
        let cy = Math.round(s.tag ? q + tall : Math.max(tall + 58, q - 10));
        if (!s.tag && !s.i) {
          for (let n = 0; n < 4; n++) {
            const o = said.find(
              o => Math.abs(o[0] - cx) < o[2] + e + 4 && cy > o[1] - o[3] - 2 && cy - tall < o[1] + 2,
            );
            if (!o || o[1] - o[3] - 4 < tall + 4) break;
            cy = o[1] - o[3] - 4;
          }
          said.push([cx, cy, e, tall]);
        }
        // (a sign's name or a price doesn't lie on a button: there it isn't shown)
        if (
          s.i !== undefined &&
          full.some(o => cx + e > o.left && cx - e < o.right && cy > o.top && cy - tall < o.bottom)
        )
          s.el.style.visibility = "hidden";
        s.el.style.transform = "translate(-50%,-100%) translate(" + cx + "px," + cy + "px)";
      }
    }
  };
  return {
    lay,
    start: h => {
      H = h;
    },
  };
})();
