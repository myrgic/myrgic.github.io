// How fast the isles are drawn, measured the same way each time: ?benchmark in the address, before any #. The same places, at the same hour, with the same camera, in several sizes of screen and settings of the picture, one after another by itself; then a table, and the numbers to copy or to save. Nothing is sent anywhere, and the player's own saves are neither read nor written (area/benchmark.js, which also makes chance and the clock the same each time).
//   ?benchmark          all of it, some four minutes          ?benchmark=quick   two places in three settings, half a minute
//   &scenes=shore,sea   only those      &settings=phone,full   only those      &secs=6   so long for each, 40 at most (after 50 with nobody at the keys the game dozes off)
//   BENCHMARK.start(h), .tick(dt), .steer()     isles.js
//   BENCHMARK.result    the numbers, once it is through; .compare(old, now) what differs, also for Node (tools/isles-benchmark.js)
// What is measured in each:
//   gap     from one picture to the next, in ms: the middle one, the one that 5 in 100 are longer than, the longest. Never shorter than the screen allows (16.7 at 60 a second), so a fast machine is told apart by the others
//   late    how many of the pictures came late, by the measure the game itself has (area.js)
//   work    what the page does for a picture; sim and draw are parts of it (area/runtime-trace.js: frameWork, simulation, drawCpu)
//   card    what the graphics card does for one, where the browser tells
//   whole   one picture made as fast as it goes and waited for until it is there, page and card together. It knows no limit of the screen and works in every browser: the first number to compare
// No number here fails anything. A new place is a line in SCENES, a new size or setting one in SETTINGS; give it a new id, and leave the old ones as they are, or yesterday's numbers mean something else.
"use strict";
const BENCHMARK = (() => {
  const FORMAT = 1,
    LAST = "isles.benchmark",
    TAU = Math.PI * 2,
    query = () => new URLSearchParams(typeof location === "undefined" ? "" : location.search);
  // a camera that goes round a place, r off and h over it, once in `long` seconds
  const round =
    (x, y, z, r, h, long, from = 0) =>
    t => {
      const a = from + (t / long) * TAU;
      return { eye: [x + Math.sin(a) * r, y + h, z + Math.cos(a) * r], yaw: a, pitch: Math.atan2(h, r) };
    };
  const HERE = [4, 24]; // (on Hearth, where whoever is new begins)
  // hour, weather, storm: what is there. cam(t): a camera of its own; walk(t, me): or the usual one, and which way the player goes (after a point that goes round, so that nobody ends up in the sea). wait: how many seconds of the game until it is as it should be
  const SCENES = [
    { id: "shore", name: "Hearth by day", hour: 12, cam: round(0, 4, 0, 150, 75, 20) },
    {
      id: "run",
      name: "Running about",
      hour: 12,
      walk: (t, me) => [HERE[0] + Math.sin(t) * 24 - me.x, HERE[1] + Math.cos(t) * 24 - me.z, true],
    },
    { id: "sea", name: "The islands from the air", hour: 16, cam: round(0, 0, 0, 620, 330, 30, 1) },
    { id: "night", name: "Hearth at night", hour: 23, cam: round(0, 4, 0, 120, 60, 20, 2) },
    { id: "storm", name: "A storm at sea", hour: 15, wet: true, wait: 20, cam: round(0, 0, 330, 60, 14, 20, 3) },
  ];
  // w, h: of the window; q: dots of the screen to one of the page's; detail, light, dots: as under Settings (Overall, All of it, and how fine the picture is)
  const SETTINGS = [
    { id: "low", name: "1920 × 1080, least", w: 1920, h: 1080, q: 1, detail: 0, light: "plain", dots: 540 },
    { id: "full", name: "1920 × 1080, most", w: 1920, h: 1080, q: 1, detail: 2, light: "full", dots: 540 },
    { id: "retro", name: "1920 × 1080, retro", w: 1920, h: 1080, q: 1, detail: 1, light: "full", dots: 540, retro: 1 },
    { id: "phone", name: "Phone, 360 × 780", w: 360, h: 780, q: 3, detail: 0, light: "soft", dots: 540 },
    { id: "deck", name: "Steam Deck, 1280 × 800", w: 1280, h: 800, q: 1, detail: 1, light: "full", dots: 540 },
    { id: "wide", name: "2560 × 1440, everything", w: 2560, h: 1440, q: 1, detail: 3, light: "full", dots: 540 },
    {
      id: "fine",
      name: "3840 × 2160, everything, smooth",
      w: 3840,
      h: 2160,
      q: 1,
      detail: 3,
      light: "full",
      dots: 1080,
    },
    // (as it comes: this window, and the game finds out by itself what the machine can do)
    { id: "own", name: "This screen, by itself", own: true, dots: 540 },
  ];
  const QUICK = { scenes: ["shore", "storm"], settings: ["full", "phone", "own"], secs: 2 };

  // ---- numbers
  const r2 = n => (Number.isFinite(n) ? Math.round(n * 100) / 100 : null),
    // the one that p of a hundred are not longer than
    at = (L, p) => {
      if (!L.length) return null;
      const S = [...L].sort((a, b) => a - b);
      return r2(S[Math.min(S.length - 1, Math.max(0, Math.ceil((p / 100) * S.length) - 1))]);
    },
    mean = L => (L.length ? r2(L.reduce((a, b) => a + b, 0) / L.length) : null);
  const NUMBERS = [
    { id: "whole", name: "Whole picture", of: r => r.whole },
    { id: "work", name: "Page's work", of: r => r.work && r.work.mid },
    { id: "card", name: "Graphics card", of: r => r.card },
    { id: "gap", name: "Slowest 5 in 100", of: r => r.gap && r.gap.p95 },
  ];
  // two results of the same machine: what differs by more than a tenth and half a millisecond. ratio: 2 is twice as long
  const compare = (old, now) => {
    if (!old || !now || old.benchmark !== now.benchmark) return null;
    const was = new Map(old.rows.map(r => [r.scene + " " + r.setting, r])),
      out = [];
    for (const r of now.rows) {
      const o = was.get(r.scene + " " + r.setting);
      if (!o) continue;
      for (const { id, of } of NUMBERS) {
        const a = of(o),
          b = of(r);
        if (!Number.isFinite(a) || !Number.isFinite(b)) continue;
        // (where each was measured several times: only if all of the one are longer than all of the other, or chance is taken for a change)
        const [x, y] = [o, r].map(q => q.ends && q.ends[id]),
          apart = !x || !y || (b > a ? y[0] > x[1] : y[1] < x[0]);
        out.push({
          scene: r.scene,
          setting: r.setting,
          what: id,
          was: a,
          now: b,
          ratio: r2(b / Math.max(a, 0.01)),
          differs: apart && Math.abs(b - a) > 0.5 && Math.abs(b / Math.max(a, 0.01) - 1) > 0.1,
        });
      }
    }
    return out;
  };
  // (numbers of two machines, or of two ways to draw, say nothing about the game)
  const alike = (a, b) => !!a && !!b && a.device.card === b.device.card && a.device.touch === b.device.touch;

  // ---- in the page
  let H = null,
    A = null,
    scene = null,
    t0 = 0,
    walking = null,
    into = null, // where numbers go while something is measured
    away = false, // was the page out of sight meanwhile?
    stopped = false,
    result = null,
    ui = null;
  const now = () => performance.now(),
    pause = ms => new Promise(ok => setTimeout(ok, ms)),
    picture = () => new Promise(ok => requestAnimationFrame(ok)),
    until = async (f, ms, what) => {
      for (const end = now() + ms; !f(); await pause(50)) if (now() > end) throw new Error(what);
    },
    check = () => {
      if (stopped) throw new Error("Stopped.");
    };

  const tap = (phase, ms) => {
    if (into && into[phase]) into[phase].push(ms);
  };
  // each picture, before it is worked out
  const tick = () => {
    if (!scene) return;
    const t = (now() - t0) / 1000,
      st = A.st;
    if (scene.cam) {
      const c = scene.cam(t);
      st.free = { eye: c.eye };
      st.yaw = c.yaw;
      st.pitch = c.pitch;
    } else {
      const [x, z, fast] = scene.walk(t, st.me),
        far = Math.hypot(x, z);
      walking = far > 3 ? [x / far, z / far, fast] : null;
    }
  };
  const steer = () => walking;
  // (with nobody at the keys the game dozes off, and draws every other picture)
  const awake = () => {
    for (const k of ["keydown", "keyup"]) dispatchEvent(new KeyboardEvent(k, { code: "ShiftLeft" }));
  };
  const say = async line => {
    const r = await DEV.run(line);
    if (!r.ok) throw new Error(line + ": " + r.text);
  };

  // ---- the screen that is played: what the page is told of its window, and the picture made to fit the real one
  const REAL = {};
  const screenOf = s => {
    for (const [k, v] of [
      ["innerWidth", s.w],
      ["innerHeight", s.h],
      ["devicePixelRatio", s.q],
    ]) {
      // prettier-ignore
      if (!REAL[k]) REAL[k] = Object.getOwnPropertyDescriptor(window, k);
      if (v === undefined) Object.defineProperty(window, k, REAL[k]);
      else Object.defineProperty(window, k, { configurable: true, get: () => v, set() {} });
    }
    dispatchEvent(new Event("resize"));
    const e = document.documentElement,
      k = s.w ? Math.min(e.clientWidth / s.w, e.clientHeight / s.h) : 1;
    A.cv.style.transformOrigin = "0 0";
    A.cv.style.transform = k === 1 ? "" : "scale(" + k + ")";
  };
  const setting = s => {
    screenOf(s);
    RETRO.set(!!s.retro);
    H.dots(s.retro ? H.S.dots : s.dots);
    LIGHT.all(s.light || (HANDS.phone ? "soft" : "full"));
    A.detail(s.own ? "" : s.detail);
    // (nothing gives way while a setting is measured, or it would be another one)
    A.st.steady = !s.own;
  };
  const enter = async q => {
    scene = walking = A.st.free = null;
    await say("go " + HERE.join(" "));
    Object.assign(A.st, { yaw: -0.3, pitch: 0.3, zoom: 1.15 });
    await say("clock " + q.hour);
    await say("weather " + (q.wet ? "wet" : "fair"));
    await say("storm " + (q.wet ? "here" : "away"));
    t0 = now();
    scene = q;
    // (gone through without drawing, in even steps, so that it is the same on a machine that draws one picture a second)
    for (let i = 0; i < (q.wait || 2) * 20; i++) {
      A.step(1 / 20);
      if (i % 40 === 39) await pause(0);
    }
    t0 = now();
    await picture();
  };
  // so many pictures one after another, each waited for: reading one dot makes the page wait until the card has drawn it
  const whole = () => {
    const gl = A.R.gl;
    if (!gl) return null;
    const L = [],
      dot = new Uint8Array(4);
    for (let i = 0, from = now(); i < 11 && (i < 3 || now() - from < 1500); i++) {
      const t = now();
      A.again();
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, dot);
      if (i) L.push(now() - t); // (the first one still waits for whatever was under way)
    }
    return at(L, 50);
  };
  const measure = async (q, s, secs) => {
    for (let tries = 0; ; tries++) {
      check();
      await until(() => !document.hidden, 6e5, "The page was out of sight for ten minutes.");
      awake();
      away = false;
      // (all settings of a scene see the same of it)
      if (s.own) await pause(5000);
      t0 = now();
      await pause(500);
      // (what the card is asked now it answers some pictures later, and that would count for the next setting)
      for (let i = 0, from = now(); i < 8 && now() - from < 3000; i++) await picture();
      t0 = now(); // (and every machine sees the same stretch of the way)
      A.clocked(false); // (forgets what the card took for the last one)
      A.clocked(true);
      into = { frameGap: [], frameBudget: [], frameWork: [], simulation: [], drawCpu: [] };
      const from = now(),
        end = from + secs * 1000;
      // (a very slow machine is waited for until there is something to speak of, but not for ever)
      while (now() < end || (into.frameWork.length < 4 && now() < end + 20000)) await picture();
      const N = into,
        took = (now() - from) / 1000;
      into = null;
      if (away && tries < 3) continue;
      const beat = AREA.beat(),
        late = N.frameGap.filter((g, i) => g > N.frameBudget[i] * 1.45).length;
      return {
        scene: q.id,
        setting: s.id,
        canvas: [A.cv.width, A.cv.height],
        pictures: N.frameWork.length,
        rate: r2(N.frameWork.length / took),
        gap: { mid: at(N.frameGap, 50), p95: at(N.frameGap, 95), most: at(N.frameGap, 100) },
        late: N.frameGap.length ? r2(late / N.frameGap.length) : null,
        work: { mid: at(N.frameWork, 50), p95: at(N.frameWork, 95) },
        sim: mean(N.simulation),
        draw: mean(N.drawCpu),
        card: beat.card ? r2(beat.card * 1000) : null,
        whole: whole(),
        about: A.st.herd.length,
        ...(s.own ? { came: { detail: beat.rich, eased: beat.ease, dot: beat.dot, half: beat.half } } : {}),
      };
    }
  };
  const device = () => ({
    card: A.R.chip || "",
    touch: !!HANDS.phone,
    screen: [screen.width, screen.height, devicePixelRatio],
    window: [innerWidth, innerHeight],
    cores: navigator.hardwareConcurrency || null,
    memory: navigator.deviceMemory || null,
    browser: navigator.userAgent,
    beat: r2(1 / AREA.beat().seen), // (how many pictures a second the screen asks for)
  });
  const chosen = () => {
    const Q = query(),
      quick = Q.get("benchmark") === "quick",
      pick = (L, k) => {
        const want = Q.get(k) ? Q.get(k).split(",") : quick ? QUICK[k] : null,
          odd = want && want.find(id => !L.some(o => o.id === id));
        if (odd !== undefined && odd !== null)
          throw new Error("No " + k + " called " + odd + ". There are: " + L.map(o => o.id).join(", "));
        return want ? L.filter(o => want.includes(o.id)) : L;
      },
      secs = Number(Q.get("secs"));
    return {
      scenes: pick(SCENES, "scenes"),
      settings: pick(SETTINGS, "settings"),
      secs: secs > 0 ? Math.min(40, secs) : quick ? QUICK.secs : 3,
    };
  };
  const run = async () => {
    const { scenes, settings, secs } = chosen(),
      dev = globalThis.__ISLES_BENCHMARK__,
      rows = [],
      fixed = settings.filter(s => !s.own),
      own = settings.filter(s => s.own),
      all = scenes.length * settings.length;
    ui.say("Getting ready…");
    globalThis.__ISLES_RUNTIME_TRACE__.tap(tap);
    awake(); // (past the title)
    DEV.set(true);
    // (not before all of the land is there: until then the page has other things to do)
    await until(() => stopped || LAYING.whole, 120000, "The islands didn't get ready.");
    check();
    const about = device();
    // (the first seconds of a page are slower than all that follow: bodies are made, and the browser gets to know the code. They are nobody's numbers)
    ui.say("Warming up…");
    await enter(scenes[0]);
    for (const s of fixed.length ? [fixed.at(-1), fixed[0]] : []) {
      check();
      setting(s);
      await pause(2000);
    }
    // (the settings one after another in the same place, for a place takes longer to get ready. What the game chose by itself comes last, for it may have made things simpler, and that would stay)
    for (const L of [fixed, own])
      for (const q of L.length ? scenes : []) {
        await enter(q);
        for (const s of L) {
          check();
          ui.say(rows.length + 1 + " of " + all + ": " + q.name + ", " + s.name);
          setting(s);
          rows.push(await measure(q, s, secs));
        }
      }
    scene = walking = null;
    result = {
      benchmark: FORMAT,
      version: H.version,
      when: new dev.date(dev.date.now()).toISOString(),
      secs,
      device: about,
      rows,
    };
    return result;
  };

  // ---- what is seen of it
  const el = (tag, css, ...kids) => {
    const e = document.createElement(tag);
    e.style.cssText = css;
    e.append(...kids);
    return e;
  };
  const show = () => {
    const root = el("div", "position:fixed;left:50%;top:12px;transform:translateX(-50%);z-index:2147483000;max-width:min(94vw,860px);max-height:92vh;overflow:auto;background:#0b1020;color:#fff7e8;border-radius:12px;padding:10px 16px;font:15px/1.45 system-ui,sans-serif"), // prettier-ignore
      line = el("div", "text-align:center"),
      more = el("div", "");
    root.id = "benchmark";
    line.setAttribute("role", "status");
    root.append(line, more);
    document.body.append(root);
    return { root, more, say: t => (line.textContent = t) };
  };
  const button = (t, f) => {
    const b = el("button", "font:inherit;color:#0b1020;background:#ffd166;border:0;border-radius:8px;padding:8px 14px;min-height:44px;cursor:pointer", t); // prettier-ignore
    b.type = "button";
    b.onclick = f;
    return b;
  };
  const table = (R, old) => {
    const cell = "padding:4px 10px;text-align:right;white-space:nowrap",
      T = el("table", "border-collapse:collapse;margin:8px 0;font-variant-numeric:tabular-nums"),
      row = (tag, L) =>
        el("tr", "border-bottom:1px solid #ffffff22", ...L.map((t, i) => el(tag, cell + (i ? "" : ";text-align:left;padding-left:0"), t))); // prettier-ignore
    T.append(row("th", ["In milliseconds", ...NUMBERS.map(n => n.name), "A second"]));
    for (const s of SETTINGS) {
      const L = R.rows.filter(r => r.setting === s.id);
      if (!L.length) continue;
      const of = (rows, f) => mean(rows.map(f).filter(Number.isFinite)),
        // (only the places that both have)
        was = old
          ? old.rows.filter(r => r.setting === s.id && L.some(q => q.scene === r.scene)).length === L.length
          : false;
      T.append(
        row("td", [
          s.name,
          ...NUMBERS.map(({ of: f }) => {
            const v = of(L, f),
              w = was ? of(old.rows.filter(r => r.setting === s.id && L.some(q => q.scene === r.scene)), f) : null; // prettier-ignore
            if (v === null) return "–";
            return v.toFixed(1) + (w && Math.abs(v - w) > 0.5 && Math.abs(v / w - 1) > 0.1 ? " (was " + w.toFixed(1) + ")" : ""); // prettier-ignore
          }),
          of(L, r => r.rate).toFixed(1),
        ]),
      );
    }
    return T;
  };
  const home = () => {
    const u = new URL(location.href);
    for (const k of ["benchmark", "scenes", "settings", "secs"]) u.searchParams.delete(k);
    u.hash = globalThis.__ISLES_BENCHMARK__.hash;
    return u.href;
  };
  const report = (R, old) => {
    const text = JSON.stringify(R),
      said = el("span", "align-self:center");
    ui.say("Measured. Shorter is better.");
    ui.more.replaceChildren(
      el("div", "overflow-x:auto", table(R, old)),
      el("p", "margin:6px 0;opacity:.8", (R.device.card || "An unnamed card") + ". " + R.version + ". The sizes are drawn on this machine: a phone's size here says nothing of a phone's speed." + (old ? " In brackets: the last time on this device, where it differs by more than a tenth." : "")), // prettier-ignore
      el("p", "margin:6px 0;opacity:.8", "Nothing was sent anywhere, and your saves were left alone. In the numbers are the version, the graphics card, the browser and the size of the screen."), // prettier-ignore
      el(
        "div",
        "display:flex;flex-wrap:wrap;gap:8px;margin:8px 0 4px",
        button("Copy the numbers", async () => {
          try {
            await navigator.clipboard.writeText(text);
            said.textContent = "Copied.";
          } catch (e) {
            said.textContent = "The browser wouldn't. Save them instead.";
          }
        }),
        button("Save them", () => {
          const a = document.createElement("a");
          a.href = URL.createObjectURL(new Blob([text + "\n"], { type: "application/json" }));
          a.download = "isles-benchmark-" + R.when.slice(0, 16).replace(/\D/g, "-") + ".json";
          a.click();
          setTimeout(() => URL.revokeObjectURL(a.href), 4000);
        }),
        button("Once more", () => location.reload()),
        button("To the game", () => (location.href = home())),
        said,
      ),
    );
  };
  const last = () => {
    try {
      return JSON.parse(globalThis.__ISLES_BENCHMARK__.kept.getItem(LAST));
    } catch (e) {
      return null;
    }
  };
  // the page as it was: the usual camera, this window, and the game at ease again
  const over = () => {
    scene = walking = into = A.st.free = null;
    setting(SETTINGS.find(s => s.own));
  };
  const stop = () => {
    stopped = true;
    ui.say("Stopping…");
  };
  const start = h => {
    if (!globalThis.__ISLES_BENCHMARK__) return;
    H = h;
    A = h.api;
    A.st.steady = true;
    ui = show();
    ui.say("Getting ready…");
    // (a phone has no Escape)
    ui.more.append(el("div", "text-align:center;margin-top:6px", button("Stop", stop)));
    document.addEventListener("visibilitychange", () => (away = true));
    addEventListener("keydown", e => {
      if (e.code === "Escape" && e.isTrusted && BENCHMARK.on) stop();
    });
    run().then(
      R => {
        over();
        let old = last();
        // (of a window of another size only the settings that bring their own can be compared)
        if (old && String(old.device.window) !== String(R.device.window))
          old = { ...old, rows: old.rows.filter(r => r.setting !== "own") };
        report(R, alike(old, R) ? old : null);
        try {
          globalThis.__ISLES_BENCHMARK__.kept.setItem(LAST, JSON.stringify(R));
        } catch (e) {} // (nothing can be kept here: then there is nothing to compare with the next time)
      },
      e => {
        BENCHMARK.failed = String((e && e.message) || e);
        over();
        ui.say("Not measured. " + BENCHMARK.failed);
        ui.more.replaceChildren(
          el("div", "display:flex;justify-content:center;gap:8px;margin:8px 0 4px", button("Once more", () => location.reload()), button("To the game", () => (location.href = home()))), // prettier-ignore
        );
      },
    );
  };
  return {
    SCENES,
    SETTINGS,
    NUMBERS,
    start,
    tick,
    steer,
    compare,
    alike,
    failed: "",
    get on() {
      return !!H && !result && !BENCHMARK.failed;
    },
    get result() {
      return result;
    },
  };
})();
