// The small map in a corner of the picture: the land about me as it lies, north up, with me in the middle, who is about, my boat and the dragon. On foot it shows a part of an island, at sea and on the dragon's back the islands round about. Pressed, it opens the sea chart (seachart.js), which has the whole.
// Its land is what everybody walks on: heights out of B3_ISLES.h, a square at a time (`tile`), kept until the land is laid out anew. So an island out of a pack, one a player made and one a friend brought are on it with nothing to add. The colours and the little ships are the sea chart's.
// On or off is S.minimap (0: off; nothing: on). It is turned over in Settings, on the page of the chart, and with L.
// isles.js calls start, tick and set. Where it isn't to be seen at all is `may` there, and for what goes by a class of the page's, #minimap in page.html.
"use strict";
const MINIMAP = (() => {
  const I = B3_ISLES,
    SEA = I.SEA,
    N = 32, // (so many samples to a side of a square)
    NEAR = { r: 170, step: 4 }, // how far one sees on foot, and how far apart the samples are
    FAR = { r: 950, step: 24 },
    KEEP = 160, // squares kept
    EVERY = 1 / 20,
    WATER = [0x3f, 0xb4, 0xd4],
    SHALLOW = [0x8f, 0xe0, 0xe4],
    ROCK = [0x8c, 0x7a, 0x66],
    // (what a map says is laid over the ground: as mapper.js paints it)
    OVER = { p: [0xcd, 0xa8, 0x74], v: [0xb8, 0xb0, 0xaa], w: SHALLOW, b: [0xa8, 0x7c, 0x50], r: [0xd8, 0xd0, 0xc4] },
    rgb = c => [c >> 16, (c >> 8) & 255, c & 255],
    mix = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t),
    cap = (v, a, b) => Math.max(a, Math.min(b, v));
  let H = null,
    box = null,
    cv = null,
    g = null,
    sheet = null, // the squares side by side, a dot to a sample
    size = 0,
    wait = 0,
    r = 0,
    laid = ""; // which land the squares are of
  const tiles = new Map(),
    on = () => !!H && H.S.minimap !== 0;
  // (an island that was lost isn't given away before one has been there)
  const lost = i => i && i.old && !MORE.mine().been[i.id];

  // a square of land: a dot to a sample, lit from the north-west
  const paint = (a, b, step) => {
    const c = document.createElement("canvas"),
      e = c.getContext("2d"),
      im = e.createImageData(N, N),
      M = N + 1,
      x0 = a * N * step,
      z0 = b * N * step,
      h = new Float32Array(M * M);
    c.width = c.height = N;
    for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) h[i + j * M] = I.h(x0 + i * step, z0 + j * step);
    for (let j = 0; j < N; j++)
      for (let i = 0; i < N; i++) {
        const y = h[i + j * M],
          x = x0 + i * step,
          z = z0 + j * step,
          isle = y > SEA - 5 ? I.at(x, z, 1.75) : null;
        let q = WATER;
        if (isle && !lost(isle)) {
          const over = isle.map && OVER[isle.map.see.g[isle.map.cellAt(x - isle.x, z - isle.z)]];
          if (y < SEA) q = over || SHALLOW;
          else {
            const u = (h[i + 1 + j * M] - y) / step,
              v = (h[i + (j + 1) * M] - y) / step;
            q = over || rgb(y < SEA + 2.6 ? isle.sand : isle.land);
            if (!over) q = mix(q, ROCK, cap((Math.hypot(u, v) - 0.7) * 0.9, 0, 0.6));
            const k = cap(1 + (u + v) * 0.22 + (y - SEA) * 0.0012, 0.68, 1.2);
            q = q.map(n => n * k);
          }
        }
        im.data.set([...q, 255], (i + j * N) * 4);
      }
    e.putImageData(im, 0, 0);
    return c;
  };
  // the squares that are to be seen, on one sheet: side by side they would show their seams. One new one at a time, those in the middle first
  const land = (x, z, R, step) => {
    const w = N * step,
      a0 = Math.floor((x - R) / w),
      b0 = Math.floor((z - R) / w),
      na = Math.floor((x + R) / w) - a0 + 1,
      nb = Math.floor((z + R) / w) - b0 + 1,
      e = sheet.getContext("2d");
    if (sheet.width !== na * N || sheet.height !== nb * N) {
      sheet.width = na * N;
      sheet.height = nb * N;
    }
    e.fillStyle = "rgb(" + WATER + ")";
    e.fillRect(0, 0, sheet.width, sheet.height);
    let next = null,
      far = 1e9;
    for (let b = b0; b < b0 + nb; b++)
      for (let a = a0; a < a0 + na; a++) {
        const k = step + "," + a + "," + b,
          t = tiles.get(k);
        if (t) {
          // (what was used last goes last)
          tiles.delete(k);
          tiles.set(k, t);
          e.drawImage(t, (a - a0) * N, (b - b0) * N);
          continue;
        }
        const d = Math.hypot((a + 0.5) * w - x, (b + 0.5) * w - z);
        if (d < far) [next, far] = [[k, a, b], d];
      }
    if (next) {
      tiles.set(next[0], paint(next[1], next[2], step));
      for (const k of tiles.keys()) {
        if (tiles.size <= KEEP) break;
        tiles.delete(k);
      }
    }
    // (a sample is the middle of its dot)
    return [a0 * w - step / 2, b0 * w - step / 2];
  };
  const PATHS = new Map(),
    path = d => PATHS.get(d) || PATHS.set(d, new Path2D(d)).get(d);
  const draw = () => {
    const st = H.api.st,
      m = st.me,
      by = H.g.aboard ? H.ship() : null,
      isle = I.at(m.x, m.z, 1.5),
      // (a small island is seen from closer by)
      wide = by || WYRM.up ? FAR.r : isle ? cap(isle.r * 1.5, 90, NEAR.r) : NEAR.r;
    // (from one to the other it goes in a moment, and not at once)
    r = !r || matchMedia("(prefers-reduced-motion:reduce)").matches ? wide : r + (wide - r) * 0.16;
    if (Math.abs(r - wide) < 1) r = wide;
    const near = r < 420,
      step = near ? NEAR.step : FAR.step,
      px = size / 2 / r, // (dots to a step)
      dot = size / 150, // (what is as large however far one sees)
      X = x => size / 2 + (x - m.x) * px,
      Z = z => size / 2 + (z - m.z) * px,
      // (is any of it on the map?)
      here = (x, z, w = 0) => Math.hypot(x - m.x, z - m.z) < r + w;
    // the land laid out anew has another name, and an island that was found is to be seen from then on
    const now = st.arena + ":" + I.L.map(i => i.id + (lost(i) ? "?" : "")).join();
    if (now !== laid) {
      laid = now;
      tiles.clear();
    }
    const [x0, z0] = land(m.x, m.z, r, step);
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.imageSmoothingEnabled = true;
    g.fillStyle = "rgb(" + WATER + ")";
    g.fillRect(0, 0, size, size);
    g.drawImage(sheet, X(x0), Z(z0), sheet.width * step * px, sheet.height * step * px);
    g.lineCap = g.lineJoin = "round";
    for (const i of I.L) {
      if (lost(i) || !here(i.x, i.z, i.r * 1.6)) continue;
      const line = (L, c, w) => {
        g.strokeStyle = c;
        g.lineWidth = w;
        g.beginPath();
        for (const [x, z] of L) g.lineTo(X(x), Z(z));
        g.stroke();
      };
      if (near) for (const L of B3_MORE.lines(i)) line(L, "#dcc08e", Math.max(1.5 * dot, 8 * px));
      const q = i.quay || i.r * 0.84;
      line([[i.x + i.dx * q, i.z + i.dz * q], [i.x + i.dx * i.end, i.z + i.dz * i.end]], "#8a6242", Math.max(2 * dot, 9 * px)); // prettier-ignore
    }
    if (near) {
      // (nor what stands on an island that was lost)
      const any = I.L.some(i => lost(i) && here(i.x, i.z, i.r * 1.75)),
        told = (x, z) => !any || !lost(I.at(x, z, 1.75));
      g.fillStyle = "#2f7d3cb0";
      g.beginPath();
      for (const [x, z] of I.trees)
        if (here(x, z, 10) && told(x, z)) {
          g.moveTo(X(x) + 9 * px, Z(z));
          g.arc(X(x), Z(z), 9 * px, 0, 7);
        }
      g.fill();
      for (const h of INDOORS.HOUSES(I)) {
        if (!here(h.x, h.z, 60) || !told(h.x, h.z)) continue;
        const [a, b] = [h.W * h.size * px, h.D * h.size * px];
        g.save();
        g.translate(X(h.x), Z(h.z));
        g.rotate(-h.yaw);
        g.fillStyle = "#b4543c";
        g.fillRect(-a / 2, -b / 2, a, b);
        g.fillStyle = "#8c3c2c";
        g.fillRect(-a / 2, -b / 2, a, b / 2);
        g.restore();
      }
    }
    // one of the chart's little pictures. rim: whatever lies farther off is at the edge, on the side where it is
    const mark = (o, d, c, k, rim) => {
      let [a, b] = [(o.x - m.x) * px, (o.z - m.z) * px];
      const l = Math.hypot(a, b),
        most = size / 2 - 13 * dot;
      if (l > most) {
        if (!rim) return;
        a *= most / l;
        b *= most / l;
      }
      g.save();
      g.translate(size / 2 + a, size / 2 + b);
      g.scale(k * dot, k * dot);
      g.fillStyle = c;
      g.strokeStyle = "#fff7e8";
      g.lineWidth = 4;
      g.lineJoin = "round";
      g.stroke(path(d));
      g.fill(path(d));
      g.restore();
    };
    for (const o of TOGETHER.visiting() ? [SHIPYARD.boat] : [...SHIPYARD.fleet, SHIPYARD.boat])
      if (o !== by) mark(o, SEACHART.SAIL[o.kind], "#5a3ea0", 0.48, o === SHIPYARD.boat);
    const w = SAVE.had("dragon") && !WYRM.up ? WYRM.b : null;
    if (w) mark(w, SEACHART.DRAGON, "#7c3cc4", 0.5);
    const round = (b, c, k, rim) => mark(b, "M-9 0A9 9 0 1 1 9 0A9 9 0 1 1-9 0Z", c, k, rim);
    if (near) for (const b of SEEK.on ? [] : H.A.st.herd.filter(b => !b.inn && !b.deck)) round(b, "#ffb52e", 0.3);
    for (const b of TOGETHER.crowd().map(p => p.b)) round(b, "#c23f7e", 0.42, true);
    // where I look, and me, pointing where I go
    const turned = (yaw, f) => {
      g.save();
      g.translate(size / 2, size / 2);
      g.rotate(yaw);
      f();
      g.restore();
    };
    turned(-st.yaw, () => {
      const e = g.createRadialGradient(0, 0, 0, 0, 0, 44 * dot);
      e.addColorStop(0, "#ffffff90");
      e.addColorStop(1, "#ffffff00");
      g.fillStyle = e;
      g.beginPath();
      g.moveTo(0, 0);
      g.arc(0, 0, 44 * dot, -Math.PI / 2 - 0.5, -Math.PI / 2 + 0.5);
      g.fill();
    });
    turned(Math.PI - (by ? by.yaw : m.yaw), () => {
      g.scale(dot, dot);
      g.fillStyle = "#e8503c";
      g.strokeStyle = "#fff7e8";
      g.lineWidth = 4;
      const d = path("M0-12L9 9L0 4.500L-9 9Z");
      g.stroke(d);
      g.fill(d);
    });
  };
  const fit = () => {
    const w = Math.round(cv.clientWidth * Math.min(2, devicePixelRatio || 1));
    if (w && w !== size) cv.width = cv.height = size = w;
  };
  const show = () => {
    const v = on() && may();
    if (box.hidden === v) {
      box.hidden = !v;
      if (v) fit();
    }
    // (put on while the page kept it away, as behind the open menu of a phone, it had no size then)
    if (v && !size) fit();
    return v && size > 0;
  };
  const set = v => {
    if (!H) return;
    // (on is how it comes, and isn't written down)
    if (v) delete H.S.minimap;
    else H.S.minimap = 0;
    wait = 0;
    show();
    H.keep();
  };
  // (indoors, away from the isles and in a game with a picture of its own there is no land about me to show)
  const may = () =>
    !(DOING.is("title away indoors studio counter boats jam") || AIM.elsewhere() || HEADSET.on || LOST.showing);
  return {
    start: h => {
      // (whoever has the isles in words sees no picture: plain.js)
      if (globalThis.ISLES_UNSEEN === true) return;
      H = h;
      box = document.getElementById("minimap");
      cv = box.querySelector("canvas");
      g = cv.getContext("2d");
      sheet = document.createElement("canvas");
      box.onclick = () => H.show("map");
      addEventListener("resize", fit);
    },
    get on() {
      return on();
    },
    // (is there one at all? Not for whoever has the isles in words, and then nothing offers to switch it)
    get there() {
      return !!H;
    },
    set,
    // (true: the key was ours)
    key: e => {
      if (!H || e.code !== "KeyL") return false;
      if (!e.repeat && may()) set(!on());
      return true;
    },
    tick: dt => {
      if (!H || (wait -= dt) > 0) return;
      wait = EVERY;
      if (show() && !document.body.classList.contains("idle")) draw();
    },
  };
})();
