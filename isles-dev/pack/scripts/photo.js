// The camera you carry: Photo opens it. Friends who are about come over, stand beside you and hold still in one pose or another, the small ones in front; what turns the camera anywhere goes round, what brings it nearer does so, the stick moves what is in the middle.
// It is a thing: friends see it in one's hands. Three ways to have it (Z.mode): in both hands before one's eyes, walking about, for whatever grows and lives out there (guide.js says what is in the picture); at arm's length, for oneself and whoever squeezes in; and on a stand, with everybody lined up before it.
// Everything there is to set lies in TABS: its name, its sign, and what there is to choose, each to be had with one press. What is seen is what one gets: the colours are one matrix, for the page's filter and for the picture that is kept (develop), and the frame is cut where it is drawn. isles.js calls start, open, shut, tick, gaze, eye, scene, offer, key, pad, pan. Author: wingnut.
"use strict";
const PHOTO = (() => {
  const { sub, mix, len } = b3,
    clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
    // colours: what of red, green and blue each of the three is made of, and what is added; how dark the corners are
    PLAIN = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0],
    COLOURS = [
      ["As it is", PLAIN, 0],
      ["Golden", [1.12, 0.08, 0, 0.02, 0.03, 1.02, 0, 0.01, 0, 0.04, 0.8, -0.01], 0.15],
      ["Pop", [1.34, -0.24, -0.06, -0.02, -0.12, 1.22, -0.06, -0.02, -0.1, -0.24, 1.38, -0.02], 0],
      ["Dream", [0.92, 0.06, 0.06, 0.09, 0.06, 0.84, 0.06, 0.06, 0.08, 0.06, 0.92, 0.11], 0],
      ["Cold", [0.84, 0.05, 0.02, 0, 0.02, 0.98, 0.04, 0.01, 0, 0.1, 1.1, 0.05], 0.12],
      ["Faded", [0.72, 0.12, 0.04, 0.12, 0.06, 0.74, 0.06, 0.1, 0.06, 0.12, 0.62, 0.13], 0.1],
      ["Old", [0.42, 0.68, 0.17, 0.01, 0.35, 0.6, 0.15, 0, 0.26, 0.46, 0.12, 0], 0.45],
      ["Noir", [0.4, 0.78, 0.14, -0.13, 0.4, 0.78, 0.14, -0.13, 0.4, 0.78, 0.14, -0.13], 0.5],
    ],
    // frames: how wide for how high, and what is left white round it (as a part of its width: at the sides, below)
    FRAMES = [
      ["Whole", 0, 0, 0],
      ["Across", 16 / 9, 0, 0],
      ["Upright", 9 / 16, 0, 0],
      ["Square", 1, 0, 0],
      ["Tall", 0.8, 0, 0],
      ["Wide", 2.2, 0, 0],
      ["Instant", 1, 0.06, 0.24],
      ["Postcard", 1.5, 0.045, 0.115],
    ],
    // each: [what it is called, its sign, [what to choose, ...]]
    TABS = {
      pose: ["Pose", "M12 4.500a2 2 0 1 1 0 4 2 2 0 0 1 0-4zM5 5l4 5h6l4-5M10 10v5l-2 5M14 10v5l2 5", ["Mixed", "Cheer", "Wave", "Dance", "Laugh", "Flex", "Sit", "Think", "Nap", "Stand"]], // prettier-ignore
      who: ["Who", "M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3.500 19c.4-3.600 2.500-5 5.500-5s5.100 1.400 5.500 5M16 5.500a3 3 0 0 1 0 5.500M17 14c2.200.4 3.300 2 3.500 5", ["Everybody", "Just me", "Without me", "Nobody"]], // prettier-ignore
      eyes: ["Eyes", "M2.500 12c3-4.500 6-6.500 9.500-6.500s6.500 2 9.500 6.500c-3 4.500-6 6.500-9.500 6.500S5.500 16.500 2.500 12zM12 9.500a2.500 2.500 0 1 1 0 5 2.500 2.500 0 0 1 0-5z", ["At the camera", "At each other", "Far away"]], // prettier-ignore
      zoom: ["Zoom", "M12 4a8 8 0 1 1 0 16 8 8 0 0 1 0-16zM12 8.500a3.500 3.500 0 1 1 0 7 3.500 3.500 0 0 1 0-7z", []],
      tilt: ["Tilt", "M5 8.500l12-3.500 3 10.500-12 3.500zM3 21h18", []],
      focus: [
        "Focus",
        "M12 3.500c4 4.500 6 7.500 6 10.500a6 6 0 0 1-12 0c0-3 2-6 6-10.500z",
        ["Off", "By itself", "Aperture", "By hand"],
      ],
      light: [
        "Exposure",
        "M12 8a4 4 0 1 1 0 8 4 4 0 0 1 0-8zM12 2.500v2.500M12 19v2.500M2.500 12H5M19 12h2.500M5.300 5.300l1.800 1.800M16.900 16.900l1.800 1.800M5.300 18.700l1.800-1.800M16.900 7.100l1.800-1.800",
        [],
      ],
      colour: ["Colour", "M12 3.500a8.500 8.500 0 1 0 0 17c1.500 0 2-1 1.500-2.200-.6-1.600.4-2.800 2-2.800h2c2 0 3-1.500 3-3.500 0-5-3.800-8.500-8.500-8.500zM7.500 12h.1M9.500 8h.1M14.500 8h.1", COLOURS.map(c => c[0])], // prettier-ignore
      frame: ["Frame", "M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4", FRAMES.map(f => f[0])],
      timer: ["Timer", "M12 6a7.500 7.500 0 1 1 0 15 7.500 7.500 0 0 1 0-15zM12 9.500v4l2.500 1.500M9.500 3h5", ["Off", "3 seconds", "5 seconds", "10 seconds"]], // prettier-ignore
      behind: ["Behind", "M3 19l6-8 4 5 3-4 5 7zM16 5.500a2 2 0 1 1 0 4 2 2 0 0 1 0-4z", ["The isles", "Green", "Blue", "White", "Black"]], // prettier-ignore
      follow: ["Follow", "M12 7.500a4.500 4.500 0 1 1 0 9 4.500 4.500 0 0 1 0-9zM12 2.500v3M12 18.500v3M2.500 12h3M18.500 12h3", ["Look freely", "Look at me"]], // prettier-ignore
      grid: ["Grid", "M4 4h16v16H4zM9.300 4v16M14.700 4v16M4 9.300h16M4 14.700h16", ["Off", "Thirds"]],
      size: ["Size", "M4 9V4h5M20 15v5h-5M4 4l6 6M20 20l-6-6", ["As seen", "HD", ...(HANDS.phone ? [] : ["4K"])]],
    },
    KEYS = Object.keys(TABS),
    // what is set by a slider: [from, to, as it comes, a step, what it says]. Angles in degrees; the aperture as on any lens, the smaller the less is sharp; how far off it is sharp, in metres (somebody is 17 of ours and 1.7 of those)
    SLIDES = {
      fov: [20, 120, 45, 1, v => Math.round(v) + "\u00b0"],
      ev: [-4, 4, 0, 0.25, v => (v > 0 ? "+" : "") + v.toFixed(2).replace(/\.?0+$/, "")],
      roll: [-45, 45, 0, 1, v => Math.round(v) + "\u00b0"],
      f: [1.4, 32, 15, 0.1, v => "f/" + (v < 10 ? v.toFixed(1) : Math.round(v))],
      at: [0.3, 40, 4, 0.1, v => v.toFixed(1) + " m"],
    },
    slides = k =>
      ({ zoom: ["fov"], light: ["ev"], tilt: ["roll"], focus: [[], [], ["f"], ["f", "at"]][Z.focus] })[k] || [],
    // the four ways to have it, and what there is to set in each: nothing that does nothing
    MODES = ["In my hands", "Selfie", "On a stand", "Drone"],
    HAS = [
      ["zoom", "focus", "light", "colour", "frame", "tilt", "timer", "behind", "grid", "size"],
      ["zoom", "focus", "light", "colour", "frame", "who", "eyes", "tilt", "timer", "behind", "grid", "size"],
      KEYS.filter(k => k !== "follow"),
      ["zoom", "focus", "light", "colour", "frame", "tilt", "follow", "timer", "who", "behind", "grid", "size"],
    ],
    ACTS = [["cheer", "wave", "flex", "laugh", "dance", "sit", "think", ""], ["cheer"], ["wave"], ["dance"], ["laugh"], ["flex"], ["sit"], ["think"], ["sleep"], [""]], // prettier-ignore
    // (what is laid behind everybody, to cut them out by)
    WALLS = [null, [0, 0.72, 0.1], [0.02, 0.1, 0.85], [1, 1, 1], [0, 0, 0]],
    HIGH = [0, 1080, 2160],
    FLY = 42, // how fast the drone goes, and how far off it may
    LEASH = 320,
    // (how far down one looks when the camera on foot is level: that one can't look up)
    LEVEL = 0.42,
    MOST = 6;
  let H = null,
    A = null,
    T = 0,
    X = null,
    roll = 0,
    tab = "",
    open = false, // (are the settings out? They lie over the picture)
    last = "";
  // what is set: a number for each of TABS. It stays so until the page is loaded again
  const Z = Object.assign(
    { mode: 0 },
    Object.fromEntries(KEYS.map(k => [k, 0])),
    Object.fromEntries(Object.entries(SLIDES).map(([k, v]) => [k, v[2]])),
  );
  const rad = v => (v * Math.PI) / 180,
    crowd = () => Z.mode === 1 || Z.mode === 2; // (the two that people line up for)
  const $ = id => document.getElementById(id),
    el = (t, c, ...k) => {
      const e = document.createElement(t);
      if (c) e.className = c;
      e.append(...k);
      return e;
    },
    line = d => {
      const t = document.createElement("template");
      t.innerHTML = '<svg class="line" viewBox="0 0 24 24" aria-hidden="true"><path d="' + d + '"/></svg>';
      return t.content.firstChild;
    };

  // ---- what it looks like: its lens is toward z, and it is held at its middle
  let kit = null;
  const thing = () => {
    if (kit) return kit;
    const M = new B3Mesh(),
      c = b3.hex,
      [red, dark, steel, gold, glass] = [0xd8574a, 0x33282e, 0xe6e9ee, 0xffc445, 0x7fd0f0].map(c),
      ring = (r, z0, z1, col, kind = 0) => {
        // (a tube along z)
        const n = 14;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2,
            b = ((i + 1) / n) * Math.PI * 2,
            P = (t, z) => [Math.cos(t) * r, Math.sin(t) * r, z];
          M.quad(P(a, z0), P(b, z0), P(b, z1), P(a, z1), col, kind, -1);
          M.tri([0, 0, z1], P(a, z1), P(b, z1), col, kind, -1, [0, 0, 1]);
        }
      };
    M.seed = b3.rnd(5);
    // (box: its foot is given, not its middle)
    M.box(0, -1.25, 0, 4.2, 2.5, 1.7, red, 0, -1);
    M.box(0, 0.75, 0, 4.24, 0.6, 1.74, steel, 5, -1);
    M.box(0, -1.35, 0, 4.24, 0.35, 1.74, dark, 0, -1);
    M.box(0.1, 1.3, -0.05, 1.5, 0.6, 1.3, steel, 5, -1);
    M.box(-1.5, 1.3, 0.1, 0.7, 0.3, 0.7, gold, 5, -1);
    M.box(1.5, 1.3, 0, 0.8, 0.25, 0.8, dark, 0, -1);
    M.box(1.45, 0.1, 0.8, 0.7, 0.45, 0.2, glass, 1, -1);
    ring(1.15, 0.8, 1.35, steel, 5);
    ring(0.98, 1.3, 1.95, dark);
    ring(0.7, 1.9, 2.02, glass, 5);
    return (kit = A.R.mesh(Float32Array.from(M.v), new Float32Array((M.v.length / 11) * 3)));
  };

  // ---- who is in it
  // beside me, seen from the camera: right, left, further right, further left, and two behind
  const spot = i => {
    if (Z.mode === 1) {
      // (for a selfie they squeeze in behind)
      const [u, v] = [[0.62, 0.42], [-0.62, 0.5], [0.2, 0.85], [-1.05, 0.85], [1.05, 0.9], [-0.35, 1.1]][i], // prettier-ignore
        q = A.st.me,
        c = Math.cos(X.yaw),
        s = Math.sin(X.yaw),
        l = q.size * 0.95;
      return [q.x + (c * u - s * v) * l, q.z - (s * u + c * v) * l];
    }
    const m = A.st.me,
      side = [1, -1, 2, -2, 0.55, -0.55][i] * 8.6,
      back = [1.5, 1.5, 4, 4, 10, 10][i],
      c = Math.cos(X.yaw),
      s = Math.sin(X.yaw);
    return [m.x + c * side - s * back, m.z - s * side - c * back];
  };
  const comes = () => {
    X.yaw = A.st.yaw;
    X.L.forEach((b, i) => {
      const p = spot(i);
      b.photo = H.fits(p[0], p[1]) ? p : null;
      if (b.photo) H.send(b, p);
    });
  };
  const goes = () => {
    for (const b of X.L) {
      if (b.photo && b.act) GETABOUT.rest(b);
      b.photo = null;
      b.hold = 0.5;
    }
  };
  const all = () => crowd() && (Z.who === 0 || Z.who === 2);
  const gather = () => {
    // (whoever is small stands in front)
    X.L = H.near()
      .slice(0, MOST)
      .sort((a, b) => a.size - b.size);
    comes();
  };
  const stands = (b, i) => {
    const L = ACTS[Z.pose],
      a = L[(i + 1) % L.length];
    if (b.act !== a) {
      if (a) H.pose(b, a);
      else if (b.act) GETABOUT.rest(b);
    }
  };

  // ---- the frame, and the picture as it is kept
  // the part of a picture so wide and so high that is in the frame
  const cut = (w, h) => {
    const [, r, side, low] = FRAMES[Z.frame];
    if (!r) return [0, 0, w, h];
    // (a card with its white edge as well, or one would only guess at that)
    const W = Math.min(w / (1 + 2 * side), h / (1 / r + side + low)),
      Hh = W / r;
    return [(w - W) / 2, (h - Hh - W * (side + low)) / 2 + W * side, W, Hh];
  };
  // the colours with the exposure in them
  const tones = () => {
    const M = COLOURS[Z.colour][1],
      k = 2 ** Z.ev;
    return k === 1 ? M : M.map((v, i) => (i % 4 < 3 ? v * k : v));
  };
  const develop = (cv, words) => {
    const [x, y, w, h] = cut(cv.width, cv.height).map(Math.round),
      [, , side, low] = FRAMES[Z.frame],
      [, , dark] = COLOURS[Z.colour],
      M = tones(),
      a = Math.round(w * side),
      c = document.createElement("canvas"),
      g = c.getContext("2d");
    c.width = w + a * 2;
    c.height = h + (side ? a + Math.round(w * low) : 0);
    g.fillStyle = "#fffdf5";
    g.fillRect(0, 0, c.width, c.height);
    g.drawImage(cv, x, y, w, h, a, a, w, h);
    if (M !== PLAIN) {
      const im = g.getImageData(a, a, w, h),
        d = im.data;
      for (let i = 0; i < d.length; i += 4) {
        const r = d[i],
          q = d[i + 1],
          b = d[i + 2];
        d[i] = M[0] * r + M[1] * q + M[2] * b + M[3] * 255;
        d[i + 1] = M[4] * r + M[5] * q + M[6] * b + M[7] * 255;
        d[i + 2] = M[8] * r + M[9] * q + M[10] * b + M[11] * 255;
      }
      g.putImageData(im, a, a);
    }
    if (dark) {
      const G = g.createRadialGradient(0, 0, 0.55, 0, 0, 1.42);
      G.addColorStop(0, "rgba(20,12,24,0)");
      G.addColorStop(1, "rgba(20,12,24," + dark + ")");
      g.save();
      g.translate(a + w / 2, a + h / 2);
      g.scale(w / 2, h / 2);
      g.fillStyle = G;
      g.fillRect(-1, -1, 2, 2);
      g.restore();
    }
    if (side) {
      const s = Math.round(w * low * 0.42);
      g.fillStyle = "#3a4a5c";
      g.font = "800 " + s + "px " + getComputedStyle(document.body).fontFamily;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(words, c.width / 2, a + h + (w * low) / 2, w);
    }
    if (!HIGH[Z.size]) return c.toDataURL("image/png");
    // (a large one goes to whoever took it, as a file. The album has room for a smaller one)
    const raw = Uint8Array.from(atob(c.toDataURL("image/png").split(",")[1]), v => v.charCodeAt(0)),
      name = "isles-" + new Date().toISOString().slice(0, 19).replace(/[T:]/g, "-") + ".png";
    PRESS.save(new Blob([raw], { type: "image/png" }), name);
    const k = Math.min(1, 1280 / Math.max(c.width, c.height)),
      q = document.createElement("canvas");
    q.width = Math.round(c.width * k);
    q.height = Math.round(c.height * k);
    q.getContext("2d").drawImage(c, 0, 0, q.width, q.height);
    return q.toDataURL("image/png");
  };
  // what the camera sees just now, and what came of the last picture
  const say = (name, s, tag, won) => {
    const e = X.spy,
      k = [name, s, tag, won].join();
    if (e.dataset.k === k) return;
    e.dataset.k = k;
    e.hidden = !name;
    e.classList.toggle("won", !!won);
    e.replaceChildren(el("span", "", name), ...(s === null ? [] : [el("i", "", GUIDE.stars(s))]), ...(tag ? [el("em", "", tag)] : [])); // prettier-ignore
  };
  const won = L => {
    if (!L.length) return;
    say(L.map(q => q.name).slice(0, 2).join(" and "), L[0].s, L.some(q => q.isNew) ? "New in your guide" : "Better than before", true); // prettier-ignore
    X.told = 3.2;
    H.good();
  };
  const looks = dt => {
    if ((X.told = Math.max(0, X.told - dt)) > 0) return;
    if ((X.spyT -= dt) > 0) return;
    X.spyT = 0.2;
    if (Z.mode === 1) return say("", null, "");
    const L = GUIDE.judge(X.cam, A.cv.width, A.cv.height, cut(A.cv.width, A.cv.height)),
      q = L[0],
      w = q && GUIDE.what(q.id);
    X.far = L.sharp;
    // (nobody is told what it is before there is a picture of it)
    if (!w) return say("", null, "");
    say(GUIDE.known(q.id) ? w.name : "New " + w.kind, q.s, ""); // prettier-ignore
  };
  const take = () => {
    X.count = 0;
    // (what is in it goes in the guide, before the frame is cut and the colours are laid on)
    const dev = (cv, words) => {
      if (Z.mode !== 1 && X && X.cam)
        won(GUIDE.keep(GUIDE.judge(X.cam, cv.width, cv.height, cut(cv.width, cv.height)), cv));
      return develop(cv, words);
    };
    H.snap(dev, u => {
      last = u;
      // (it is to be seen for a while, and then out of the way)
      if (X) ((X.fresh = 4), shows());
    }, (w, h) => HIGH[Z.size] && [w, h].map(v => 2 * Math.round((v * HIGH[Z.size]) / Math.min(w, h) / 2))); // prettier-ignore
    const f = X.box;
    f.classList.remove("flash");
    void f.offsetWidth;
    f.classList.add("flash");
  };
  const press = () => {
    if (!X) return;
    if (X.count > 0) {
      X.count = 0;
      return shows();
    }
    if (!Z.timer) return take();
    X.count = [0, 3, 5, 10][Z.timer];
    shows();
  };

  // ---- what lies over the picture
  const build = () => {
    const box = X.box,
      b = (c, label, f, ...k) => {
        const e = el("button", c, ...k);
        e.type = "button";
        if (label) e.setAttribute("aria-label", label);
        e.onclick = () => (f(), document.body.classList.contains("padded") || A.cv.focus());
        return e;
      };
    X.frame = el("div", "frame", el("i", "thirds"));
    X.tray = el("div", "tray");
    X.tray.setAttribute("role", "group");
    X.tabs = el("div", "tabs");
    X.tabs.setAttribute("role", "group");
    X.tabs.setAttribute("aria-label", "What to set");
    for (const k of KEYS) {
      const e = b("", "", () => ((tab = tab === k ? "" : k), shows()), line(TABS[k][1]), el("span", "", TABS[k][0]));
      e.dataset.k = k;
      X.tabs.append(e);
    }
    X.fire = b("fire", "Take the picture", press, el("b"));
    X.shot = b("last", "Open the album", H.album);
    // round to oneself and back, as on any camera one holds; and the rest of it behind one button
    X.flip = b("side", "Turn it round, or put it on a stand", () => turns(Z.mode + 1), line("M4.500 11a7.500 7.500 0 0 1 13-4.500L20 9M20 4.500V9h-4.500M19.500 13a7.500 7.500 0 0 1-13 4.500L4 15M4 19.500V15h4.500")); // prettier-ignore
    X.more = b("side", "Settings", () => ((open = !open || !!tab), (tab = ""), shows()), line("M4 7h9M17 7h3M4 17h3M11 17h9M15 4.500v5M9 14.500v5")); // prettier-ignore
    // (which button of a controller that is: page.html writes it there)
    for (const [e, k] of [[X.fire, "a"], [X.flip, "n"], [X.more, "w"]]) e.dataset.pad = k; // prettier-ignore
    X.spy = el("div", "spy");
    X.spy.hidden = true;
    X.spy.setAttribute("role", "status");
    X.num = el("div", "count");
    X.num.setAttribute("role", "status");
    box.replaceChildren(
      X.frame,
      X.spy,
      X.num,
      el("div", "kit", X.tray, X.tabs, el("div", "ends", X.shot, X.more, X.flip, X.fire)),
    );
    box.hidden = false;
  };
  const shows = () => {
    X.lay = "";
    for (const e of X.tabs.children) {
      const k = e.dataset.k;
      e.hidden = !HAS[Z.mode].includes(k);
      e.setAttribute("aria-expanded", k === tab);
      // (whatever isn't as it comes has a mark)
      e.classList.toggle("has", Z[k] > 0 || slides(k).some(v => Z[v] !== SLIDES[v][2]));
      e.title =
        TABS[k][2][Z[k]] ||
        slides(k)
          .map(v => SLIDES[v][4](Z[v]))
          .join();
    }
    // (one row and never two: what there is to set, or what there is to choose)
    X.tabs.hidden = !open || !!tab;
    X.tray.hidden = !open || !tab;
    X.more.setAttribute("aria-expanded", open);
    X.flip.title = MODES[Z.mode];
    if (tab) {
      X.tray.setAttribute("aria-label", TABS[tab][0]);
      const was = X.tray.dataset.k === tab ? X.tray.scrollLeft : 0;
      X.tray.dataset.k = tab;
      X.tray.replaceChildren(
        ...TABS[tab][2].map((t, i) => {
          const e = el("button", "", t);
          e.type = "button";
          e.setAttribute("aria-pressed", i === Z[tab]);
          if (tab === "colour") {
            const M = COLOURS[i][1],
              c = (r, g, b) => "rgb(" + [0, 4, 8].map(k => clamp(M[k] * r + M[k + 1] * g + M[k + 2] * b + M[k + 3] * 255, 0, 255) | 0).join() + ")"; // prettier-ignore
            const s = el("i", "dab");
            s.style.background = `linear-gradient(115deg,${c(250, 150, 70)} 33%,${c(110, 190, 90)} 33% 66%,${c(60, 150, 220)} 66%)`; // prettier-ignore
            e.prepend(s);
          }
          e.onclick = () => (sets(tab, i), document.body.classList.contains("padded") || A.cv.focus());
          return e;
        }),
        ...slides(tab).map(slider),
      );
      X.tray.scrollLeft = was;
      // (what is chosen is to be seen)
      if (TABS[tab][2].length) X.tray.children[Z[tab]].scrollIntoView({ inline: "nearest", block: "nearest" });
    }
    X.shot.hidden = !last || !(X.fresh > 0);
    if (last) X.shot.style.backgroundImage = "url(" + last + ")";
    X.fire.classList.toggle("waits", X.count > 0);
  };
  // one slider, and what it says: a press on that puts it back
  const slider = v => {
    const [lo, hi, , step, f] = SLIDES[v],
      name = { fov: "Zoom", ev: "Exposure", roll: "Tilt", f: "Aperture", at: "Sharp at" }[v],
      // (the aperture and how far off: each step a part of what there is, and not so much)
      log = v === "f" || v === "at",
      to = x => (log ? Math.log(x) : x),
      of = x => clamp(log ? Math.round(Math.exp(x) / step) * step : +x, lo, hi),
      r = el("input", ""),
      b = el("button", "val", f(Z[v]));
    Object.assign(r, { type: "range", min: to(lo), max: to(hi), step: log ? 0.01 : step, value: to(Z[v]) });
    r.setAttribute("aria-label", name);
    b.type = "button";
    b.title = "As it was";
    r.dataset.v = v;
    r.oninput = () => slid(v, of(r.value));
    r.onchange = () => document.body.classList.contains("padded") || A.cv.focus();
    b.onclick = () => (slid(v, SLIDES[v][2]), H.click());
    return el("label", "slip", el("span", "", name), r, b);
  };
  const slid = (v, x) => {
    Z[v] = clamp(x, SLIDES[v][0], SLIDES[v][1]);
    const r = X.tray.querySelector('[data-v="' + v + '"]');
    if (!r) return;
    const log = v === "f" || v === "at";
    r.value = log ? Math.log(Z[v]) : Z[v];
    r.nextSibling.textContent = SLIDES[v][4](Z[v]);
  };
  // from one way of having it to another
  const begins = () => {
    const st = A.st,
      m = st.me;
    X.u = 0;
    X.off = [0, 0];
    X.seek = Z.mode === 2;
    st.zoom = 1;
    st.pitch = crowd() ? 0.16 : LEVEL;
    // (the drone goes up from where the camera is, and a little back)
    X.fly = [X.cam.eye[0], Math.max(X.cam.eye[1], m.y + m.size * 1.2), X.cam.eye[2]];
    X.go = [0, 0, 0];
    if (Z.mode === 3) return void (m.act && GETABOUT.rest(m));
    // (whoever sits or lies stays as they are, and the camera stands before them)
    if (LOCO.on) return void (st.yaw = m.yaw);
    if (m.act) GETABOUT.rest(m);
    if (Z.mode) m.look = st.yaw;
  };
  const sets = (k, i) => {
    const n = TABS[k][2].length;
    if (!n) return;
    Z[k] = ((i % n) + n) % n;
    if (k === "who") {
      goes();
      X.L = [];
      if (all()) gather();
    }
    H.click();
    shows();
  };
  const turns = i => {
    Z.mode = i % MODES.length;
    // (neither holds one up who sits or lies there: loco.js)
    if (Z.mode < 2) LOCO.done();
    tab = "";
    begins();
    goes();
    X.L = [];
    if (all()) gather();
    H.click();
    shows();
    say(MODES[Z.mode], null, "");
    X.told = 1.6;
  };
  const lays = () => {
    // (as large as the picture is on the screen)
    const w = innerWidth,
      h = innerHeight,
      k = [w, h, Z.frame, Z.colour, Z.ev, Z.grid].join();
    if (X.lay === k) return;
    X.lay = k;
    const [x, y, W, Hh] = cut(w, h),
      s = X.frame.style,
      [, , side, low] = FRAMES[Z.frame],
      [, , dark] = COLOURS[Z.colour],
      M = tones();
    s.left = x + "px";
    s.top = y + "px";
    s.width = W + "px";
    s.height = Hh + "px";
    X.frame.classList.toggle("cut", Z.frame > 0);
    // (the white of a card as wide as it will be)
    s.setProperty("--a", W * side + "px");
    s.setProperty("--b", W * low + "px");
    X.frame.classList.toggle("white", side > 0);
    X.frame.firstChild.hidden = !Z.grid;
    s.background = dark ? `radial-gradient(closest-side,#140c1800 78%,rgba(20,12,24,${dark * 0.5}) 130%)` : "";
    let f = $("photocolour");
    if (!f) {
      const t = document.createElement("template");
      t.innerHTML = '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="photocolour" x="0" y="0" width="1" height="1" color-interpolation-filters="sRGB"><feColorMatrix type="matrix"/></filter></svg>'; // prettier-ignore
      document.body.append(t.content);
      f = $("photocolour");
    }
    const v = [0, 4, 8].map(i => [M[i], M[i + 1], M[i + 2], 0, M[i + 3]].join(" ")).join(" ") + " 0 0 0 1 0";
    f.firstChild.setAttribute("values", v);
    A.cv.style.filter = M === PLAIN ? "" : "url(#photocolour)";
  };

  // the drone: where one looks is forward, up and down as well. It has some weight, keeps off the ground, and stays within sight of whoever flies it
  const flies = dt => {
    const st = A.st,
      m = st.me,
      [dx, dz] = X.push || [0, 0],
      [s, c] = [Math.sin(st.yaw), Math.cos(st.yaw)],
      p = Z.follow ? 0 : tipped(),
      on = -(dx * s + dz * c),
      side = dx * c - dz * s,
      K = A.keys,
      up = (K.has("KeyQ") ? 1 : 0) - (K.has("KeyZ") ? 1 : 0),
      to = [-s * Math.cos(p) * on + c * side, -Math.sin(p) * on + up, -c * Math.cos(p) * on - s * side],
      k = 1 - Math.exp(-dt * 3.5),
      v = FLY * (K.has("ShiftLeft") || K.has("ShiftRight") ? 2.2 : 1);
    X.push = null;
    for (let i = 0; i < 3; i++) {
      X.go[i] += (to[i] * v - X.go[i]) * k;
      X.fly[i] += X.go[i] * dt;
    }
    const d = sub(X.fly, [m.x, m.y, m.z]),
      l = len(d);
    if (l > LEASH) X.fly = [0, 1, 2].map(i => [m.x, m.y, m.z][i] + (d[i] / l) * LEASH);
    X.fly[1] = Math.max(X.fly[1], A.high(X.fly[0], X.fly[2]) + 2, 1);
  };
  const tipped = () => clamp((A.st.pitch - LEVEL) * 1.35, -1.35, 1.35);

  return {
    start: h => {
      H = h;
      A = h.api;
    },
    open: () => {
      if (X) return;
      const st = A.st,
        c = A.camera();
      X = {
        yaw: st.yaw,
        off: [0, 0],
        cam: { eye: c.eye, to: c.to, fov: c.fov },
        u: 0,
        was: [st.pitch, st.zoom],
        L: [],
        turned: 0,
        count: 0,
        lay: "",
        told: 0,
        fresh: 0,
        spyT: 0,
        far: 0,
        box: $("shoot"),
        mode: Z.mode,
      };
      if (LOCO.on) Z.mode = 2;
      begins();
      X.yaw = st.yaw;
      if (all()) gather();
      document.body.classList.add("shooting");
      build();
      shows();
      lays();
      H.done("Done");
    },
    shut: () => {
      if (!X) return;
      goes();
      if (A.st.me.act) GETABOUT.rest(A.st.me);
      [A.st.pitch, A.st.zoom] = X.was;
      // (the way one had it last, and not the one that somebody who sat needed)
      if (LOCO.on) Z.mode = X.mode;
      X.box.hidden = true;
      X = null;
      A.cv.style.filter = "";
      document.body.classList.remove("shooting");
      A.cv.focus();
    },
    get on() {
      return !!X;
    },
    // does it stand there by itself, and has one one's hands and one's seat to oneself?
    get still() {
      return !!X && Z.mode > 1;
    },
    // does one walk about with it?
    get walks() {
      return !!X && Z.mode === 0 && H.canWalk();
    },
    // the stick, across and nearer, in the picture's own directions
    pan: (dx, dz, dt) => {
      if (Z.mode === 3) return void (X.push = [dx, dz]);
      const l = Math.hypot(X.off[0] + dx * dt * 14, X.off[1] + dz * dt * 14);
      if (l < 22) X.off = [X.off[0] + dx * dt * 14, X.off[1] + dz * dt * 14];
    },
    tick: dt => {
      T += dt;
      if (!X) return;
      if (H.busy()) return PHOTO.shut();
      X.u = Math.min(1, X.u + dt * 1.6);
      roll += (rad(Z.roll) - roll) * (1 - Math.exp(-dt * 9));
      // (nearer, with a wheel or two fingers, is what the lens does wherever one's feet stay where they are)
      if ((Z.mode === 0 || Z.mode === 3) && A.st.zoom !== 1) {
        slid("fov", Z.fov * A.st.zoom);
        A.st.zoom = 1;
      }
      if (Z.mode === 3) flies(dt);
      lays();
      if (X.count > 0) {
        const was = Math.ceil(X.count);
        X.count -= dt;
        if (X.count <= 0) take();
        else if (Math.ceil(X.count) !== was) H.tock();
      }
      const n = X.count > 0 ? String(Math.ceil(X.count)) : "";
      if (X.num.textContent !== n) X.num.textContent = n;
      looks(dt);
      if (X.fresh > 0 && (X.fresh -= dt) <= 0) shows();
      const m = A.st.me,
        e = X.cam.eye;
      // (whoever flies it stands there and looks after it)
      if (Z.mode === 3) return void (m.amp *= Math.exp(-dt * 9));
      if (Z.mode === 0) {
        // (up before his eyes whenever he stands)
        const w = A.st.yaw + Math.PI;
        if (m.amp < 0.12 && !m.deck) {
          m.yaw += A.turn(w - m.yaw) * Math.min(1, dt * 10);
          m.want = m.yaw;
          if (!m.act) H.pose(m, "shoot");
        }
        return;
      }
      if (!A.st.me.deck && !LOCO.on) {
        // (nobody walks while it is open, so what walking looks after is looked after here)
        m.yaw += A.turn(Math.atan2(e[0] - m.x, e[2] - m.z) - m.yaw) * Math.min(1, dt * 8);
        m.want = m.yaw;
        m.amp *= Math.exp(-dt * 9);
        m.actK = Math.max(0, Math.min(1, m.actK + (m.act && !m.stop ? dt * 2.6 : -dt * 4.5)));
        if (m.actK === 0 && m.stop) {
          m.act = "";
          m.stop = false;
        }
        if (Z.mode === 1) m.act === "selfie" || H.pose(m, "selfie");
        else if (X.u >= 1) stands(m, 0);
      }
      // (gone round them, and looking from there for a while: they line up anew, or they would stand before one another)
      const off = Math.abs(A.turn(A.st.yaw - X.yaw)) > 0.8;
      X.turned = off && Math.abs(A.st.yaw - X.saw) < 0.004 ? X.turned + dt : 0;
      X.saw = A.st.yaw;
      if (X.turned > 0.7 && X.L.length) ((X.turned = 0), comes());
      X.L.forEach((b, i) => {
        if (!b.photo) return;
        b.hold = 1;
        const d = Math.hypot(b.x - b.photo[0], b.z - b.photo[1]);
        if (d > 2 && b.path && b.path.length) {
          b.hold = 0;
          return;
        }
        b.path = b.then = null;
        b.want = b.yaw + A.turn(Math.atan2(e[0] - b.x, e[2] - b.z) - b.yaw);
        b.yaw += A.turn(b.want - b.yaw) * Math.min(1, dt * 8);
        stands(b, i + 1);
      });
    },
    // where they look. After grip.js, which would have them look at me
    gaze: () => {
      if (!X || !crowd()) return;
      const L = [A.st.me, ...X.L.filter(b => b.photo)],
        head = b => [b.x, b.y + b.size * 0.8, b.z],
        e = X.cam.eye;
      L.forEach((b, i) => {
        if (b.act === "sleep") return;
        const o = L.length > 1 ? L[i === 0 ? 1 : 0] : null,
          a = X.yaw + 0.8;
        (b.touch || (b.touch = {})).look =
          Z.eyes === 1 && o
            ? { at: head(o), k: 1 }
            : Z.eyes === 2
              ? { at: [b.x + Math.sin(a) * 200, b.y + b.size * 0.8 + 30, b.z + Math.cos(a) * 200], k: 1 }
              : { at: e, k: 1 };
      });
    },
    eye: () => {
      if (!X) return null;
      const st = A.st,
        m = st.me,
        [, , cw, ch] = cut(A.cv.width, A.cv.height),
        a = cw / ch || 1,
        q = m.deck ? [m.deck[12], m.deck[13], m.deck[14]] : [m.x, m.y + (m.up || 0), m.z],
        h = Math.min(m.size, 30),
        own = (eye, to, fov) => {
          const k = X.u < 1 ? X.u * X.u * (3 - 2 * X.u) : 1;
          X.cam.eye = mix(X.cam.eye, eye, k);
          X.cam.to = mix(X.cam.to, to, k);
          X.cam.fov += (fov - X.cam.fov) * (X.u < 1 ? k : 0.3);
          return { eye: X.cam.eye, to: X.cam.to, fov: X.cam.fov, focus: X.far || 40 };
        };
      if (Z.mode === 0) {
        const p = clamp((st.pitch - LEVEL) * 1.35, -0.62, 1.2),
          eye = [q[0], q[1] + m.size * 0.84, q[2]];
        // (nearer is what the lens does, not one's feet)
        return own(eye, sub(eye, [Math.sin(st.yaw) * Math.cos(p) * 40, Math.sin(p) * 40, Math.cos(st.yaw) * Math.cos(p) * 40]), rad(Z.fov)); // prettier-ignore
      }
      if (Z.mode === 3) {
        const e = X.fly.slice(),
          o = [q[0], q[1] + h * 0.7, q[2]];
        if (Z.follow) {
          // (forward stays toward whoever is looked at)
          st.yaw = Math.atan2(e[0] - o[0], e[2] - o[2]);
          return own(e, o, rad(Z.fov));
        }
        const p = tipped();
        return own(e, sub(e, [Math.sin(st.yaw) * Math.cos(p) * 40, Math.sin(p) * 40, Math.cos(st.yaw) * Math.cos(p) * 40]), rad(Z.fov)); // prettier-ignore
      }
      if (Z.mode === 1) {
        // (as far off as an arm is long, and a little above)
        const l = h * (0.7 + 0.26 * st.zoom),
          y = q[1] + h * (0.84 + 0.6 * (st.pitch - 0.1));
        return own([q[0] + Math.sin(st.yaw) * l + Math.cos(st.yaw) * h * 0.12 + X.off[0], Math.max(y, A.high(q[0], q[2]) + 2), q[2] + Math.cos(st.yaw) * l - Math.sin(st.yaw) * h * 0.12 + X.off[1]], [q[0] + X.off[0] * 0.5, q[1] + h * 0.62, q[2] + X.off[1] * 0.5], rad(Z.fov + 13)); // prettier-ignore
      }
      const fov = rad(Z.fov),
        // (as many as came, that wide. A longer lens stands further off, and a frame that is lower than the picture is filled too)
        wide = Math.min(4, X.L.filter(b => b.photo).length),
        d =
          ((h * 1.5 + 13 + wide * 5) *
            st.zoom *
            clamp(1.25 / a, 1, 2.4) *
            Math.min(1.6, A.cv.height / ch || 1) *
            Math.tan(0.3)) /
          Math.tan(fov / 2),
        to = [q[0] + X.off[0], q[1] + h * 0.56, q[2] + X.off[1]],
        from = (yaw, k = 1) => {
          const e = [
            to[0] + Math.sin(yaw) * Math.cos(st.pitch) * d * k,
            to[1] + Math.sin(st.pitch) * d * k,
            to[2] + Math.cos(yaw) * Math.cos(st.pitch) * d * k,
          ];
          e[1] = Math.max(e[1], A.high(e[0], e[2]) + 1.6);
          return e;
        };
      // (it was put down behind a bush, on a phone above all, where it stands a long way off: so it goes round as far as it has to for one to be seen, in a wood nearer as well, and where there is no such place it stays)
      if (X.seek) {
        X.seek = false;
        const but = [m, ...X.L],
          S = [0, 0.3, -0.3, 0.6, -0.6, 0.9, -0.9, 1.2, -1.2],
          [s, n] = [...S.map(s => [s, 1]), ...S.map(s => [s, 0.65])].find(([s, n]) => MOMENTS.clear(from(st.yaw + s, n), to, but)) || [0, 1]; // prettier-ignore
        st.zoom *= n;
        st.yaw += s;
        if (s && !LOCO.on) m.look = st.yaw;
      }
      const eye = from(st.yaw);
      const k = X.u * X.u * (3 - 2 * X.u);
      X.cam.eye = mix(X.cam.eye, eye, X.u < 1 ? k : 0.3);
      X.cam.to = mix(X.cam.to, to, X.u < 1 ? k : 0.3);
      X.cam.fov += (fov - X.cam.fov) * (X.u < 1 ? 0.2 : 0.3);
      // (see: what stands before the lens opens up, as it does when he walks)
      return { eye: X.cam.eye, to: X.cam.to, fov: X.cam.fov, focus: len(sub(q, X.cam.eye)), see: true };
    },
    scene: s => {
      if (!X) return;
      const m = A.st.me,
        mine = [m.deck ? m.deck[12] : m.x, X.cam.to[1], m.deck ? m.deck[14] : m.z],
        // (by itself it is sharp where what is in the picture stands, or whoever it is turned to)
        at =
          Z.focus === 3 ? Z.at * 10 : crowd() || (Z.mode === 3 && Z.follow) ? len(sub(mine, X.cam.eye)) : X.far || 40,
        f = Z.focus === 1 ? 8 : Z.f;
      s.lens = Z.focus ? { at, wide: 0.3 / f, most: Math.min(0.07, 0.016 * (15 / f) ** 0.75), deep: (Z.mode ? 7 : 7 + at * 0.2) * Math.min(1, f / 8) } : null; // prettier-ignore
      // (one doesn't see oneself through it)
      if (s.cam && Math.abs(roll) > 0.001) s.cam = Object.assign({}, s.cam, { roll });
      // (one doesn't see oneself through it)
      if (Z.mode === 0 || Z.who > 1) {
        // (in my hands there is no such choice: what was chosen for the stand waits till it is back there)
        const no = Z.who === 2 || !Z.mode ? [m] : [m, ...H.bodies()],
          is = new Set(no.map(b => b.id + b.name));
        s.mons = s.mons.filter(q => !is.has(q.who + q.name));
      }
    },
    // Everybody, and what they hold, with one colour behind them: nothing of the land, no haze, no clouds. Last of all that is done to a picture (`pour` in picture.js)
    wall: s => {
      if (!X || !WALLS[Z.behind]) return;
      // (whoever lives, and not a well or a house, which are in the picture in the same way)
      const on = new Set([A.st.me, ...H.bodies()].map(b => b.id + b.name)),
        is = q => on.has(q.who + q.name),
        P = s.mons.filter(is);
      s.mons = s.mons.filter(q => is(q) || P.some(b => Math.hypot(b.M[12] - q.M[12], b.M[14] - q.M[14]) < 9 && q.M[13] > b.M[13] + 3.5)); // prettier-ignore
      s.world = s.world.filter(q => q.own);
      s.props = [];
      s.bare = true;
      s.clouds = s.sprites = s.screens = s.swell = s.wake = s.rip = null;
      s.env = Object.assign({}, s.env, { fogC: WALLS[Z.behind], fog: [9e3, 9.9e3, 0, 0], isles: null });
      s.fx = s.look = null;
      s.post = { bloom: 0, vig: 0, dof: 0, sat: 1, fade: [0, 0, 0, 0] };
    },
    // the camera itself, in the hands of whoever has one up: me, and friends who are over
    held: s => {
      const L = [A.st.me, ...H.friends()].filter(b => b && (b.act === "shoot" || b.act === "selfie") && b.actK > 0.4);
      if (!L.length) return;
      s.world = s.world.slice();
      for (const b of L) {
        const m = s.mons.find(q => q.who === b.id && q.name === b.name);
        if (!m || !m.pose || (b === A.st.me && X && Z.mode < 2)) continue;
        const self = b.act === "selfie",
          p = DRAWN.hands(m, self ? 1 : undefined),
          k = (b.size / 16) * 1.05;
        s.world.push({ m: thing(), M: b3.trs([p[0], p[1] + 0.5 * k, p[2]], b.yaw + (self ? Math.PI : 0), k, 0) });
      }
    },
    // (E, F and R, as everywhere: the picture, the next pose, the next colour)
    offer: () =>
      X
        ? {
            act: ["Take it", press],
            fish: Z.mode === 2 ? ["Pose: " + TABS.pose[2][Z.pose].toLowerCase(), () => sets("pose", Z.pose + 1)] : ["Focus: " + TABS.focus[2][Z.focus].toLowerCase(), () => sets("focus", Z.focus + 1)], // prettier-ignore
            deck: ["Colour: " + COLOURS[Z.colour][0].toLowerCase(), () => sets("colour", Z.colour + 1)],
          }
        : null,
    // the keys besides: Space takes it, 1 to 9 open what there is to set, and once more goes on to the next; C turns it round
    key: e => {
      if (!X) return false;
      const k = e.code,
        n = /^Digit([1-9])$/.exec(k);
      if (n && HAS[Z.mode][n[1] - 1]) {
        const t = HAS[Z.mode][n[1] - 1];
        if (tab === t) sets(t, Z[t] + 1);
        else ((tab = t), (open = true), shows());
        return true;
      }
      if (k === "KeyC") return (e.repeat || turns(Z.mode + 1), true);
      if (k === "Space") return (e.repeat || press(), true);
      // (the drone, straight up and down)
      if (Z.mode === 3 && (k === "KeyQ" || k === "KeyZ")) return true;
      return false;
    },
    // a controller: up and down for what to set, left and right for which
    pad: k => {
      const L = HAS[Z.mode],
        i = Math.max(0, L.indexOf(tab));
      if (k === "up" || k === "down") {
        open = true;
        tab = tab ? L[(i + (k === "up" ? L.length - 1 : 1)) % L.length] : L[0];
        H.click();
        shows();
      } else if ((k === "left" || k === "right") && tab) {
        const v = TABS[tab][2].length ? null : slides(tab)[0];
        if (v) {
          slid(v, Z[v] + (k === "left" ? -1 : 1) * SLIDES[v][3] * (v === "ev" ? 1 : 3));
          return true;
        }
        sets(tab, Z[tab] + (k === "left" ? -1 : 1));
        X.tray.children[Z[tab]].scrollIntoView({ inline: "center", block: "nearest" });
        // (the two other buttons: round to oneself and onto the stand, and what can be set. Neither could be got at with a controller)
      } else if (k === "n") turns(Z.mode + 1);
      else if (k === "w") X.more.click();
      else return false;
      return true;
    },
  };
})();
