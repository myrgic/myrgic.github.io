// The wheel: up to eight things round a middle, one of which one points at with a stick and takes with any button. A thumb pressed on either stick has it come up, in a headset, where it hangs before one, and with a controller; on a keyboard R does.
// It is made for sticks that have been about: what was pointed at last stays chosen when the stick springs back, so nothing has to be held and pressed at once; a stick that rests a little to one side is taken as resting, from where it was when the wheel came up; one has to go well into the next slice before it changes; and a button that gives two presses for one gives one.
//   RADIAL.open(list), RADIAL.shut()     list: () => [{name, sign (see `sign`), run, hue: a colour of its own, shuts: it is done with even if it has an on, more: () => list, on: () => is it so already, dial: {get, set, name}}]
//   RADIAL.stick(x, y, dt)              right and down are more than 0, as a controller says it
//   RADIAL.take(), RADIAL.back()         the chosen one; one step back, or shut
// more: another wheel behind it. dial: up and down with the stick turns something from 0 to 1 for as long as one likes, and a press keeps it. keys.js says what is on it (`wheel` there), headset.js hangs it up. Author: rivet.
"use strict";
const RADIAL = (() => {
  const TAU = Math.PI * 2,
    N = 512,
    IN = 88,
    OUT = 244,
    clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
    turned = a => a - TAU * Math.round(a / TAU);
  let H = null,
    path = [], // [{list, sel, name}]
    cv = null,
    v = 0,
    drawn = "",
    rest = null, // where the stick lies when nobody touches it
    since = 0,
    last = -9,
    dial = null,
    box = null;
  const now = () => performance.now() / 1000,
    top = () => path.at(-1) || null,
    items = () => (top() ? top().L : []),
    sel = () => (top() ? top().sel : -1);
  const fill = q => {
    q.L = q.list().filter(Boolean).slice(0, 8);
    if (q.sel >= q.L.length) q.sel = -1;
    return q;
  };
  const open = (list, name = "") => {
    path = [fill({ list, sel: -1, name })];
    dial = rest = null;
    since = last = now();
    show();
    H.tick();
  };
  const shut = () => {
    if (!path.length) return;
    path = [];
    dial = null;
    show();
  };
  // (one press is one press, however often a worn button says so)
  const once = () => {
    const t = now();
    if (t - last < 0.22) return false;
    last = t;
    return true;
  };
  const pick = i => {
    const q = top();
    if (!q || i === q.sel || !(i >= 0 && i < q.L.length)) return;
    q.sel = i;
    H.click();
  };
  const take = () => {
    if (!path.length || !once()) return;
    if (dial) return void ((dial = null), H.tick());
    const q = items()[sel()];
    if (!q) return;
    H.tick();
    if (q.more) path.push(fill({ list: q.more, sel: -1, name: q.name }));
    else if (q.dial) dial = q.dial;
    else {
      q.run();
      // (what is switched on or off stays to be seen; anything else is done with)
      if ((q.on || q.stays) && !q.shuts) fill(top());
      else shut();
    }
    rest = null;
  };
  const back = () => {
    if (!path.length || !once()) return;
    if (dial) dial = null;
    else if (path.length > 1) path.pop();
    else shut();
    rest = null;
  };
  const stick = (x, y, dt = 1 / 60) => {
    if (!path.length) return;
    const l0 = Math.hypot(x, y);
    // (where it rests: looked at for a moment, and only if that is anything like the middle)
    if (!rest) {
      if (l0 > 0.42) return void (rest = [0, 0]);
      rest = [x, y];
    }
    x -= rest[0];
    y -= rest[1];
    const l = Math.hypot(x, y);
    if (dial) {
      if (Math.abs(y) > 0.3) dial.set(clamp(dial.get() + Math.sign(y) * ((Math.abs(y) - 0.3) / 0.7) * dt * 0.7, 0, 1));
      return;
    }
    if (l < 0.5) return;
    aim(Math.atan2(x, -y));
  };
  // a: round from the top, to the right
  const aim = a => {
    const n = items().length;
    if (!n) return;
    const w = TAU / n,
      s = sel();
    if (s >= 0 && Math.abs(turned(a - s * w)) < w * 0.5 + 0.1) return;
    pick(((Math.round(a / w) % n) + n) % n);
  };
  // a place on it, 0 to 1 across and down -> is that on the wheel? What lies there is chosen
  const point = (x, y) => {
    const u = (x - 0.5) * N,
      w = y * TALL - N / 2,
      l = Math.hypot(u, w);
    if (l > OUT + 14) return false;
    if (l > IN) pick(Math.round(((Math.atan2(u, -w) + TAU) % TAU) / (TAU / items().length)) % items().length);
    return true;
  };
  // ---- how it looks: a ring of dark glass with line icons on it, a light that slides to what is chosen, and the middle, as pale as the game's other cards, that says it in words. Everything is drawn in the measure of 512 across, three dots to two of those
  const Q = 1.5,
    TALL = 572, // (with the line of buttons under it)
    INK = "#173349",
    SUN = "#ffc62e",
    font = (z, w = 800) => w + " " + z + 'px "Isles", ui-rounded, "SF Pro Rounded", "Nunito", system-ui, sans-serif',
    calm = matchMedia("(prefers-reduced-motion: reduce)"),
    look = { a: 0, on: 0, up: 0, deep: 0, s: -1 }, // where the light is, how bright, how far the wheel has come up
    SIGNS = new Map();
  // a sign: "pose:chair" is somebody in that pose, out of the pose itself; "=#photo" the icon of that button of the page; "~Sit down" the one the game has for those words; anything else a path, 24 by 24
  const sign = q => {
    if (SIGNS.has(q)) return SIGNS.get(q);
    const P = new Path2D();
    let fill = null;
    if (q.startsWith("pose:")) {
      const f = LOCO.figure(q.slice(5));
      if (!f) return null;
      for (const l of f.lines) l.forEach((v, i) => (i ? P.lineTo(...v) : P.moveTo(...v)));
      ((fill = new Path2D()), fill.arc(...f.head, 0, TAU));
    } else if (/^[=~]/.test(q)) {
      const e = q[0] === "~" ? UI.drawing(q.slice(1)) : document.querySelector(q.slice(1) + " svg");
      if (!e) return null;
      for (const c of e.querySelectorAll("path,circle,rect")) {
        const n = k => +c.getAttribute(k) || 0;
        if (c.tagName === "path") P.addPath(new Path2D(c.getAttribute("d")));
        else if (c.tagName === "circle") (P.moveTo(n("cx") + n("r"), n("cy")), P.arc(n("cx"), n("cy"), n("r"), 0, TAU));
        else P.roundRect(n("x"), n("y"), n("width"), n("height"), n("rx"));
      }
    } else P.addPath(new Path2D(q));
    const o = { P, fill, w: q.startsWith("pose:") ? 2.7 : 1.9 };
    SIGNS.set(q, o);
    return o;
  };
  const draw = (g, q, x, y, z, c) => {
    // (a small picture that is there already: an instrument's)
    if (q && q.getContext) {
      g.imageSmoothingEnabled = false;
      return g.drawImage(q, x - z * 0.55, y - z * 0.55, z * 1.1, z * 1.1);
    }
    const o = q && sign(q);
    if (!o) return;
    g.save();
    g.translate(x - z / 2, y - z / 2);
    g.scale(z / 24, z / 24);
    g.strokeStyle = g.fillStyle = c;
    g.lineWidth = o.w;
    g.lineCap = g.lineJoin = "round";
    g.stroke(o.P);
    if (o.fill) g.fill(o.fill);
    g.restore();
  };
  const slice = (g, c, r0, r1, a, w) => {
    // (as wide at its inner edge as at its outer one, for the gap)
    const t = 5;
    g.beginPath();
    g.arc(c, c, r1, a - w / 2 + t / r1, a + w / 2 - t / r1);
    g.arc(c, c, r0, a + w / 2 - t / r0, a - w / 2 + t / r0, true);
    g.closePath();
  };
  const paint = (dt = 0) => {
    const L = items(),
      s = sel(),
      n = Math.max(1, L.length),
      w = TAU / n,
      e = calm.matches ? 1 : 1 - Math.exp(-dt * 22);
    // (another wheel, or this one just come up: from small to its size, and the light where it belongs)
    if (look.deep !== path.length + (top() ? top().name : "")) ((look.deep = path.length + (top() ? top().name : "")), (look.up = calm.matches ? 1 : 0.55), (look.on = 0), (look.s = -1)); // prettier-ignore
    look.up += (1 - look.up) * e;
    if (s >= 0) {
      if (look.s < 0) look.a = s * w;
      look.a += turned(s * w - look.a) * e;
      look.s = s;
    }
    look.on += ((s >= 0 ? 1 : 0) - look.on) * e;
    const how = HEADSET.on ? [["Trigger", "Choose"], ["B", path.length > 1 || dial ? "Back" : "Close"]] : document.body.classList.contains("padded") ? [[H.pad("a"), "Choose"], [H.pad("b"), path.length > 1 || dial ? "Back" : "Close"]] : [], // prettier-ignore
      key = JSON.stringify([path.length, L.map(q => [q.name, q.on ? q.on() : 0]), s, dial && Math.round(dial.get() * 100), Math.round(look.a * 200), Math.round(look.on * 40), Math.round(look.up * 200), how]); // prettier-ignore
    if (key === drawn && cv) return;
    drawn = key;
    if (!cv) ((cv = document.createElement("canvas")), (cv.width = N * Q), (cv.height = TALL * Q));
    const g = cv.getContext("2d"),
      c = N / 2,
      z = 0.86 + 0.14 * look.up;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, cv.width, cv.height);
    g.scale(Q, Q);
    g.globalAlpha = Math.min(1, look.up * 1.15);
    g.translate(c, c);
    g.scale(z, z);
    g.translate(-c, -c);
    g.textAlign = "center";
    g.textBaseline = "middle";
    // the glass
    const glass = g.createRadialGradient(c, c, IN, c, c, OUT);
    // (while something is turned one looks at what comes of it, and that is often right behind)
    glass.addColorStop(0, dial ? "#0e2a3f55" : "#0e2a3fe6");
    glass.addColorStop(1, dial ? "#153a5422" : "#153a54cc");
    g.beginPath();
    g.arc(c, c, OUT, 0, TAU);
    g.arc(c, c, IN, TAU, 0, true);
    g.fillStyle = glass;
    g.fill();
    g.beginPath();
    g.arc(c, c, OUT - 1, 0, TAU);
    g.strokeStyle = "#ffffff38";
    g.lineWidth = 2;
    g.stroke();
    // the light
    if (look.on > 0.02 && !dial) {
      g.save();
      g.globalAlpha *= look.on;
      g.shadowColor = "#ffc62e90";
      g.shadowBlur = 22 * Q;
      slice(g, c, IN + 13, OUT - 9, look.a - TAU / 4, w);
      const sun = g.createRadialGradient(c, c, IN, c, c, OUT);
      sun.addColorStop(0, "#ffdd72");
      sun.addColorStop(1, SUN);
      g.fillStyle = g.strokeStyle = sun;
      g.lineJoin = "round";
      g.lineWidth = 12;
      g.fill();
      g.shadowBlur = 0;
      g.stroke();
      g.restore();
    }
    (dial ? [] : L).forEach((q, i) => {
      const a = i * w - TAU / 4,
        at = i === s,
        // (dark as the light gets there, and not before)
        c1 = at && Math.abs(turned(look.a - i * w)) < w * 0.4 ? INK : "#fff",
        x = c + Math.cos(a) * 172,
        y = c + Math.sin(a) * 172,
        on = q.on && q.on();
      draw(g, q.sign, x, y - 10, at ? 56 : 48, (!at && q.hue) || c1);
      let f = 15;
      g.fillStyle = c1;
      do g.font = font(f, 700);
      while (g.measureText(q.name).width > Math.min(118, w * 150) && --f > 11);
      g.fillText(q.name, x, y + 30);
      // (what is so already: a green light at the rim; another wheel behind it: three dots there)
      const rx = c + Math.cos(a) * (OUT - 2),
        ry = c + Math.sin(a) * (OUT - 2);
      if (on) {
        g.beginPath();
        g.arc(rx, ry, 9, 0, TAU);
        g.fillStyle = "#5fe3b4";
        g.fill();
        g.strokeStyle = INK;
        g.lineWidth = 3;
        g.stroke();
      } else if (q.more)
        for (const d of [-1, 0, 1]) {
          const b = a + d * 0.036;
          g.beginPath();
          g.arc(c + Math.cos(b) * (OUT - 11), c + Math.sin(b) * (OUT - 11), 2.6, 0, TAU);
          g.fillStyle = at ? INK : "#ffffffb0";
          g.fill();
        }
    });
    // the middle, with a point to what is chosen
    g.save();
    g.shadowColor = "#0b223470";
    g.shadowBlur = 14 * Q;
    g.shadowOffsetY = 3 * Q;
    g.beginPath();
    g.arc(c, c, IN - 9, 0, TAU);
    g.fillStyle = "#fffdf7";
    g.fill();
    g.restore();
    if (look.on > 0.02 && !dial) {
      g.save();
      g.globalAlpha *= look.on;
      g.translate(c, c);
      g.rotate(look.a);
      g.beginPath();
      g.moveTo(0, -IN - 3);
      g.lineTo(11, -IN + 12);
      g.lineTo(-11, -IN + 12);
      g.closePath();
      g.fillStyle = "#fffdf7";
      g.fill();
      g.restore();
    }
    g.fillStyle = INK;
    if (dial) {
      const k = dial.get();
      g.lineCap = "round";
      g.lineWidth = 11;
      for (const [k1, c1] of [
        [1, "#dcebf2"],
        [Math.max(0.001, k), "#f2a53a"],
      ]) {
        // prettier-ignore
        g.beginPath();
        g.arc(c, c, IN - 21, -TAU / 4, -TAU / 4 + TAU * k1);
        g.strokeStyle = c1;
        g.stroke();
      }
      g.font = font(32);
      g.fillText(Math.round(k * 100) + "%", c, c - 6);
      g.fillStyle = "#55707f";
      let f = 14;
      do g.font = font(f, 700);
      while (g.measureText(dial.name).width > 92 && --f > 9);
      g.fillText(dial.name, c, c + 21);
    } else {
      const q = L[s],
        t = q ? q.name : (top() && top().name) || "Choose",
        W = t.length > 11 && t.includes(" ") ? t.split(/ (?=\S+$)/) : [t];
      let f = 24;
      do g.font = font(f);
      while (Math.max(...W.map(v => g.measureText(v).width)) > (IN - 18) * 1.75 && --f > 13);
      const y = c + (q && q.on && q.on() ? -7 : 0);
      W.forEach((v, i) => g.fillText(v, c, y + (i - (W.length - 1) / 2) * f * 1.08));
      if (q && q.on && q.on()) ((g.font = font(14, 700)), (g.fillStyle = "#0b7a66"), g.fillText("On", c, c + 28 + (W.length > 1 ? 8 : 0))); // prettier-ignore
    }
    // which button does what, as the game shows it everywhere: the button in a dark disc, and the word
    if (how.length) {
      g.font = font(17, 800);
      const wide = how.map(([b, t]) => [Math.max(30, g.measureText(b).width + 18), g.measureText(t).width]);
      let x = c - (wide.reduce((n, [b, t]) => n + b + t + 8, 0) + 24 * (how.length - 1)) / 2;
      const y = TALL - 28;
      g.beginPath();
      g.roundRect(x - 16, y - 22, 2 * (c - x) + 32, 44, 22);
      g.fillStyle = "#fffdf7f2";
      g.fill();
      how.forEach(([b, t], i) => {
        const [bw, tw] = wide[i];
        g.beginPath();
        g.roundRect(x, y - 15, bw, 30, 15);
        g.fillStyle = INK;
        g.fill();
        g.fillStyle = "#fff";
        g.fillText(b, x + bw / 2, y + 1);
        g.fillStyle = INK;
        g.fillText(t, x + bw + 8 + tw / 2, y + 1);
        x += bw + tw + 32;
      });
    }
    v++;
  };
  // on a screen: the same picture, over everything
  const show = (dt = 0) => {
    const on = path.length > 0 && !HEADSET.on;
    document.body.classList.toggle("wheeling", on);
    if (!on) return void (box && (box.hidden = true));
    paint(dt);
    if (!box) {
      box = document.createElement("div");
      box.id = "wheel";
      box.setAttribute("role", "menu");
      box.append(cv);
      const at = e => {
        const r = cv.getBoundingClientRect();
        return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height];
      };
      // (what a stick or a wheel turns, a finger or the mouse turns by going round, and it doesn't leap over the top)
      let turns = false;
      const round = (x, y, first) => {
        const k = ((Math.atan2(x * N - N / 2, N / 2 - y * TALL) + TAU) % TAU) / TAU,
          d = k - dial.get();
        dial.set(first || Math.abs(d) < 0.5 ? k : d > 0 ? 0 : 1);
      };
      box.addEventListener("pointermove", e => {
        if (!dial) point(...at(e));
        else if (turns) round(...at(e), false);
        paint();
      });
      for (const n of ["pointerup", "pointercancel"]) box.addEventListener(n, () => (turns = false));
      box.addEventListener("pointerdown", e => {
        e.preventDefault();
        e.stopPropagation();
        if (e.button === 2) return back();
        const [x, y] = at(e),
          out = Math.hypot(x * N - N / 2, y * TALL - N / 2);
        if (dial && out > IN - 40 && out < OUT + 14) return ((turns = true), round(x, y, true), paint());
        if (dial) return (take(), show());
        if (!point(x, y)) return shut();
        if (out > IN) take();
        else back();
        show();
      });
      box.addEventListener("contextmenu", e => e.preventDefault());
      box.addEventListener("wheel", e => dial && dial.set(clamp(dial.get() + Math.sign(e.deltaY) * 0.05, 0, 1)), { passive: true }); // prettier-ignore
      document.body.append(box);
    }
    box.hidden = false;
    // (what is chosen, for whoever has it read out)
    const q = items()[sel()];
    box.setAttribute("aria-label", dial ? dial.name + " " + Math.round(dial.get() * 100) + "%" : q ? q.name : "Choose");
  };
  return {
    start: h => (H = h),
    // for what else is painted in this way: (on, sign, x, y, how large, colour), and the letters (headset.js)
    draw,
    font,
    INK,
    SUN,
    open,
    shut,
    take,
    back,
    stick,
    point,
    // every moment: a controller on the table is read here, for the game has its sticks for walking
    tick: dt => {
      if (!path.length) return;
      if (HEADSET.on) return paint(dt);
      const g = navigator.getGamepads && [...navigator.getGamepads()].find(g => g && g.connected && g.axes.length >= 2);
      if (g) {
        const a = [g.axes[0], g.axes[1]],
          b = g.axes.length > 3 ? [g.axes[2], g.axes[3]] : [0, 0],
          // (either stick: one of them may be past it)
          s = Math.hypot(...a) >= Math.hypot(...b) ? a : b;
        stick(s[0], s[1], dt);
      }
      show(dt);
    },
    // -> was it for the wheel
    key: e => {
      if (!path.length) return false;
      const k = e.code,
        n = items().length,
        s = sel(),
        go = d => pick((s < 0 ? (d > 0 ? 0 : n - 1) : s + d + n) % n);
      if (dial && /^(Arrow(Up|Down)|Key[WS])$/.test(k))
        dial.set(clamp(dial.get() + (/Down|S$/.test(k) ? 0.05 : -0.05), 0, 1)); // prettier-ignore
      else if (/^(ArrowRight|KeyD|ArrowDown|KeyS)$/.test(k)) go(1);
      else if (/^(ArrowLeft|KeyA|ArrowUp|KeyW)$/.test(k)) go(-1);
      else if (/^Digit[1-8]$/.test(k)) (pick(+k[5] - 1), +k[5] <= n && take());
      else if (/^(Enter|KeyE|Space)$/.test(k)) take();
      else if (/^(Escape|Backspace|KeyF|KeyQ)$/.test(k)) back();
      else if (k === "KeyR") once() && shut();
      else if (k === "Tab") return false;
      show();
      return true;
    },
    // a button of a controller on the table -> was it for the wheel
    pad: k => {
      if (!path.length) return false;
      if (k === "b" || k === "minus") back();
      // (any of the others: whichever still works)
      else if (!/^(up|down|left|right)$/.test(k)) take();
      else {
        const n = items().length;
        pick(({ up: 0, right: Math.round(n / 4), down: Math.round(n / 2), left: Math.round((3 * n) / 4) }[k] || 0) % n);
      }
      show();
      return true;
    },
    get on() {
      return path.length > 0;
    },
    get pane() {
      paint();
      return { cv, v };
    },
    get state() {
      return { path, sel: sel(), dial };
    },
  };
})();
