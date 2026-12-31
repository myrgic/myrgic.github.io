// The studio's hair, hats, ears, tails and the like on a body that was drawn: the same words and the same shapes (PARTS and `build` in forms.js), moved and stretched till they fit the head and the back that somebody drew. A model has them as `wear`, {hat: "witch", back: "long"}: only the words are kept, and whoever draws the character works the shapes out anew, so that a hat still fits after the head was drawn larger. shape.js asks for them (`build`), the easel has the pages for choosing them. Nothing here knows the page: node can use it too. Author: Chaz's side.
"use strict";
const WORN = (() => {
  const F = () => (typeof FORMS === "undefined" ? require("./studio/forms.js").FORMS : FORMS);
  // what can be put on, and as which of the joints of the studio's models it comes. The rest of a studio character (a beard, a jacket, trousers) is painted into its body and can't be taken off it
  const HAIR = ["fringe", "back", "braid"],
    KEYS = [...HAIR, "hat", "ears", "horns", "glasses", "tail", "wings", "back2"],
    FITS = {
      hat: "hat",
      hair: "head",
      ponytail: "head",
      bunch: "head",
      bun: "head",
      braid: "head",
      ear: "head",
      horn: "head",
      glasses: "eyes",
      tail: "tail",
      wing: "wing",
      pack: "back",
      sword: "back",
      guitar: "back",
    },
    // (these are part of the head, the eye or the body in the studio)
    NOT = { ears: ["plain"], glasses: ["patch"], back2: ["shell"] };
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k),
    r2 = v => Math.round(v * 100) / 100,
    // the words there are for one of them
    words = k => Object.fromEntries(Object.entries(F().PARTS[k]).filter(([w]) => !(NOT[k] || []).includes(w))),
    knows = (k, w) => KEYS.includes(k) && own(words(k), w),
    on = wear => KEYS.filter(k => wear && wear[k] && wear[k] !== "none" && knows(k, wear[k]));

  // a shape, moved by `m`: {p: a place, k: how much larger in x, y and z}
  const moved = (s, m) => {
    const o = JSON.parse(JSON.stringify(s)),
      [kx, ky, kz] = m.k,
      k = Math.cbrt(kx * ky * kz),
      put = p => m.p(p).map(r2),
      by = (v, f) => Math.max(0.05, r2(v * f));
    if (o.at) o.at = put(o.at);
    if (s.shape === "ball") o.r = o.turn || typeof o.r === "number" ? [].concat(o.r).map(v => by(v, k)) : o.r.map((v, i) => by(v, m.k[i])); // prettier-ignore
    if (s.shape === "ball") {
      if (o.r.length === 1) o.r = o.r[0];
      o.like = Math.max(...[].concat(s.r));
    }
    if (s.shape === "ring") {
      o.r = [].concat(o.r).map(v => Math.max(0.2, r2(v * k)));
      o.thick = [].concat(o.thick).map(v => by(v, k));
      if (o.r.length === 1) o.r = o.r[0];
      if (o.thick.length === 1) o.thick = o.thick[0];
    }
    if (s.shape === "spike") o.r = by(o.r, k);
    if (s.shape === "lock") {
      o.mid = put(o.mid);
      o.wide = by(o.wide, k);
      o.thick = by(o.thick, k);
    }
    if (s.path) o.path = s.path.map(p => [...put(p), ...p.slice(3).map((v, i) => by(v, p.length < 5 ? k : i ? kz : kx))]); // prettier-ignore
    if (s.shape === "cloth") {
      const at = y => r2(m.p([0, y, 0])[1]);
      o.rings = s.rings.map(([y, w, d, ...q]) => [at(y), Math.max(0.1, r2(w * kx)), Math.max(0.1, r2(d * kz)), ...q]);
      if (o.mid) o.mid = (p => [p[0], p[2]])(put([o.mid[0], s.rings[0][0], o.mid[1]]));
      else o.mid = (p => [p[0], p[2]])(put([0, s.rings[0][0], 0]));
      if (o.about) o.about = put(o.about);
      if (o.thick) o.thick = Math.max(0.06, r2(o.thick * k));
    }
    for (const r of o.paint || [])
      for (const w of ["above", "below", "front", "back", "in", "out"])
        if (own(r, w)) r[w] = r2(w === "above" || w === "below" ? m.p([0, r[w], 0])[1] : w === "front" || w === "back" ? m.p([0, 0, r[w]])[2] : r[w] * kx); // prettier-ignore
    return o;
  };

  // how much room there is: of all these corners the box that nearly all are in (a horn or an ear that is drawn sticks out of it)
  const box = V => {
    const q = (i, t, f = v => v[i]) => {
      const L = V.map(f).sort((a, b) => a - b);
      return L[Math.max(0, Math.min(L.length - 1, Math.round(t * (L.length - 1))))];
    };
    return V.length
      ? { x: q(0, 0.94, v => Math.abs(v[0])), front: q(2, 0.97), back: q(2, 0.03), top: q(1, 0.98) }
      : null;
  };

  // wear: the words. q: the model, for its colours, its eyes and its joints. B: the drawn body as sculpt.js made it
  // {parts: as shape.js has them, colours: those that the model has no colour for yet}
  const put = (wear, q, B) => {
    const L = on(wear);
    if (!L.length) return { parts: [], colours: {} };
    const S = F(),
      none = Object.fromEntries(KEYS.map(k => [k, "none"])),
      kind = S.start("figure"),
      look = {
        ...kind,
        part: { ...kind.part, ...none, muzzle: "none", coat: "plain", beard: "none", glow: "none", neck: "none", jacket: "none", ...Object.fromEntries(L.map(k => [k, wear[k]])) }, // prettier-ignore
      },
      made = S.build(look),
      a = S.measure(look),
      J = Object.fromEntries(Object.entries(q.drawn.J).map(([k, p]) => [k, B.put(p)])),
      all = n => B.parts.filter(p => p.name === n).flatMap(p => p.V),
      // the head: its middle, and half of how wide, high and deep it is
      c = B.put(B.hc),
      r = B.hs.map(v => v * B.scale),
      h = 2.27 * r[1],
      chin = c[1] - 1.1 * r[1],
      head = {
        k: [(0.97 * r[0]) / (0.475 * a.h), h / a.h, (0.98 * r[2]) / (0.45 * a.h)],
        p: ([x, y, z]) => [x * head.k[0], chin + (y - a.b) * head.k[1], c[2] + (z + 0.01 * a.h) * head.k[2]],
      },
      // a hat goes over what is there, hair that was drawn as well
      over = box(all("head").filter(v => v[1] > chin + 0.62 * h && v[1] < chin + 1.5 * h)),
      hat = (() => {
        if (!over) return head;
        const wide = Math.max(0.97 * r[0], Math.min(over.x, 1.7 * r[0])),
          front = Math.min(c[2] + 1.8 * r[2], Math.max(c[2] + 0.9 * r[2], over.front)),
          back = Math.max(c[2] - 1.8 * r[2], Math.min(c[2] - 0.9 * r[2], over.back)),
          top = Math.max(chin + h * 0.97, Math.min(over.top, chin + 1.35 * h)),
          k = [wide / (0.475 * a.h), Math.max(h, top - chin) / a.h, (front - back) / (0.9 * a.h)];
        // (the brim stays where it is, above the eyes: only what is over it goes up)
        const lift = Math.max(0, top - chin - h);
        return { k, p: ([x, y, z]) => [x * k[0], chin + (y - a.b) * head.k[1] + lift * Math.min(1, Math.max(0, ((y - a.b) / a.h - 0.6) / 0.35)), (front + back) / 2 + (z + 0.01 * a.h) * k[2]] }; // prettier-ignore
      })();
    // glasses sit before the eyes, wherever those were put
    const eyes = () => {
      const e = made.eyes.at,
        at = q.eyes ? [q.eyes.at[0] * r[0], c[1] + q.eyes.at[1] * r[1]] : [e[0] * head.k[0], head.p([0, e[1], 0])[1]],
        kx = Math.max(0.35 * head.k[0], at[0] / e[0]),
        near = all("head").filter(v => Math.abs(v[1] - at[1]) < 0.18 * r[1] && Math.abs(Math.abs(v[0]) - at[0]) < 0.3 * r[0]), // prettier-ignore
        z = near.length ? Math.max(...near.map(v => v[2])) : c[2] + r[2],
        z0 = 0.475 * a.h;
      // (the sides go back to the ears as far as the head is deep)
      return { k: [kx, Math.min(kx, head.k[1]), head.k[2]], p: ([x, y, w]) => [Math.abs(x) > e[0] * 1.7 ? Math.sign(x) * Math.max(Math.abs(x) * kx, 1.02 * r[0]) : x * kx, at[1] + (y - e[1]) * Math.min(kx, head.k[1]), z + 0.02 * h + (w - z0) * head.k[2]] }; // prettier-ignore
    };
    // the back: as broad as they are, and behind what was drawn there
    const u = (0.5 * h + 0.17 * Math.max(0, chin)) / a.u,
      slab = (y, d) => box(["body"].flatMap(all).filter(v => Math.abs(v[1] - y) < d && Math.abs(v[0]) < 0.3 * r[0] + 0.5)), // prettier-ignore
      yS = J.shoulder[1],
      yH = J.hip[1],
      aC = a.yH + (a.yS - a.yH) * 0.74,
      flat = made.parts.find(p => FITS[p.name] === "back" || p.name === "wing"),
      zB = flat ? flat.at[2] : -0.3 * a.u,
      back = (() => {
        const ky = (yS - yH) / (a.yS - a.yH),
          y = v => yH + (v - a.yH) * ky,
          s = slab(y(aC), 0.25 * (yS - yH)) || { front: 0.3 * a.u * u, back: -0.3 * a.u * u },
          f = -zB,
          z = v => (v < zB ? s.back + (v - zB) * u : v > f ? s.front + (v - f) * u : s.back + ((v - zB) / (f - zB)) * (s.front - s.back)); // prettier-ignore
        return { k: [u, ky, u], p: ([x, w, v]) => [x * u, y(w), z(v)] };
      })(),
      wing = {
        k: [u, u, u],
        p: ([x, y, z]) => [x * u, back.p([0, a.yS, 0])[1] + (y - a.yS) * u, back.p([0, 0, z])[2]],
      },
      tail = (() => {
        const t = made.parts.find(p => p.name === "tail");
        if (!t) return wing;
        const y = yH + (t.at[1] - a.yH) * u,
          s = slab(y, 0.12 * h),
          z = (s ? s.back : -0.22 * a.u * u) + 0.06 * a.u * u;
        return { k: [u, u, u], p: ([x, v, w]) => [x * u, y + (v - t.at[1]) * u, z + (w - t.at[2]) * u] };
      })(),
      to = { head, hat, tail, wing, back, eyes: null };
    const parts = made.parts
      .filter(p => own(FITS, p.name))
      .map(p => {
        const m = (to[FITS[p.name]] = to[FITS[p.name]] || eyes()),
          at = m.p(p.at).map(r2);
        if (p.pair) at[0] = Math.max(0.01, at[0]);
        return { ...p, at, shapes: p.shapes.map(s => moved(s, m)) };
      });
    return { parts, colours: dyes(made, parts, q.colours) };
  };
  // the colours these parts have that aren't there yet. (Hair is darker underneath, whatever colour it is)
  const dyes = (made, parts, there) => {
    const text = JSON.stringify(parts),
      hair = there.hair && (there.hair.c || there.hair),
      L = Object.entries(made.colours).filter(([k]) => !own(there, k) && text.includes('"' + k + '"'));
    return Object.fromEntries(L.map(([k, v]) => [k, k === "tips" && hair ? F().tipsOf(hair) : v]));
  };
  // which colours come with these words beside those that are `there`, for whoever wants to change them
  const colours = (wear, there = {}) => {
    const S = F(),
      kind = S.start("figure"),
      none = Object.fromEntries(KEYS.map(k => [k, "none"])),
      m = S.build({ ...kind, part: { ...kind.part, ...none, glow: "none", ...Object.fromEntries(on(wear).map(k => [k, wear[k]])) } }); // prettier-ignore
    return dyes(m, m.parts.filter(p => own(FITS, p.name)), there); // prettier-ignore
  };
  return { KEYS, HAIR, words, knows, on, put, colours };
})();
