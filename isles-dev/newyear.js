// The last minutes of 2026 on a television, ?newyear: large digits of light over the sea, and at midnight on the east coast of America "Happy 2027" and fireworks. A page by itself, with nothing of the game in it: pictures, two flat canvases and few sparks, for the browser in a television is from 2021 and has little memory.
//   ?newyear            on a phone or a computer: the same, with buttons that send it to a TV
//   ?newyear=tv         on the TV, with nothing over it
//   (what is no TV is laid out by the shape of its screen: a phone upright, a fold open, a window)
//   On those the game itself is behind the digits as soon as it runs, in a frame that keeps nothing (?wallpaper): who lives on the isles, together on the beach by the landing stage (live, below). Till then, and where it can't, it is the picture
//   &from=20            a rehearsal: as if there were 20 seconds to go. After a minute and a half the real clock is back
// It goes by the moment and not by where a device says it is, so that whatever opens it later shows what is true then. The little script in ui/page.html puts it in the page's place.
"use strict";
(function () {
  var END = Date.UTC(2027, 0, 1, 5, 0, 0),
    Q = new URLSearchParams(location.search),
    TV = Q.get("newyear") === "tv",
    AT = location.href.split(/[?#]/)[0],
    FROM = Q.has("from") ? Math.max(0, Math.min(3600, +Q.get("from") || 0)) : null,
    PICTURES = (TV ? ["happy-2027-before.webp", "happy-2027.webp"] : ["happy-2027-shore.webp"]).map(function (f) {
      return "pack/news/2027-01-01-happy-2027/" + f;
    }),
    began = Date.now(),
    off = 0;
  // how long it still is, in ms. Less than nothing: it is over
  var rehearsal = null;
  function left() {
    var n = Date.now(),
      real = END - (n + off);
    // (a rehearsal never stands in the way of the real one)
    if (rehearsal && (n > rehearsal + 90e3 || (real < 100e3 && real > -6e5))) rehearsal = null;
    return rehearsal ? rehearsal - n : real;
  }
  if (FROM !== null) {
    rehearsal = began + FROM * 1000;
    // (loaded again, it is no rehearsal)
    history.replaceState(null, "", AT + "?newyear" + (TV ? "=tv" : ""));
  }

  // ---- what is in the page
  document.title = "Happy 2027 · Myrgic Isles";
  var css = document.createElement("style");
  css.textContent =
    "html,body{margin:0;height:100%;background:#0a102c;color:#fff;overflow:hidden;font:600 18px/1.4 system-ui,Roboto,sans-serif}" +
    "#stage{position:absolute;left:50%;top:50%;width:100vw;height:56.25vw;max-width:177.78vh;max-height:100vh;transform:translate(-50%,-50%);overflow:hidden}" +
    "#stage>*{position:absolute;left:0;top:0;width:100%;height:100%}" +
    "#then{opacity:0;transition:opacity 1.2s}.over #then{opacity:1}#big{transition:opacity .5s}.over #big{opacity:0}" +
    "#stage iframe{border:0;opacity:0;transition:opacity 1.5s;pointer-events:none}#stage iframe.on{opacity:1}#stage.any{left:0;top:0;width:100%;height:100%;max-width:none;max-height:none;transform:none}.over #stage.any #big{opacity:1;animation:pop .7s cubic-bezier(.2,1.5,.4,1)}@keyframes pop{from{transform:scale(.5);opacity:0}}" +
    "#ask{position:absolute;right:calc(8px + env(safe-area-inset-right));bottom:calc(8px + env(safe-area-inset-bottom));max-width:calc(100% - 16px);display:flex;flex-direction:column;align-items:flex-end;gap:8px;transition:opacity .5s;pointer-events:none}#ask.away{opacity:0}" +
    "#ask button{font:inherit;font-size:15px;min-height:44px;padding:6px 18px;border:0;border-radius:99px;background:#fff7e8;color:#43302b;pointer-events:auto}#ask.away button,#ask.soon button{pointer-events:none}#ask button:disabled{opacity:.5}#ask button.round{width:44px;padding:0;display:grid;place-items:center;background:#0a102cb0;color:#fff}#ask svg{width:24px;height:24px;fill:currentColor}" +
    "#more{display:flex;flex-direction:column;align-items:flex-end;gap:8px}[hidden]{display:none!important}#ask p{margin:0;padding:6px 14px;border-radius:16px;background:#0a102cd0;font-size:15px}#ask p:empty{display:none}";
  document.head.appendChild(css);
  function el(tag, id, into) {
    var e = document.createElement(tag);
    if (id) e.id = id;
    into.appendChild(e);
    return e;
  }
  var stage = el("div", "stage", document.body),
    now = el("img", "now", stage),
    sky = null,
    then = el("img", "then", stage);
  sky = el("canvas", "sky", stage);
  var big = el("canvas", "big", stage);
  now.alt = "Wingnut and Cog in party hats on the shore at night";
  then.alt = "HAPPY 2027, written in lights over Wingnut and Cog";
  now.src = PICTURES[0];
  if (TV) then.src = PICTURES[1];
  // (a picture that didn't come is asked for again)
  [now, then].forEach(function (p, i) {
    p.onerror = function () {
      setTimeout(function () {
        p.src = PICTURES[i] + "?" + Date.now();
      }, 5000);
    };
  });
  // (the fireworks' own size, which a screen of another shape changes: place, below)
  var SW = 960,
    SH = 540,
    shore = null;
  sky.width = SW;
  sky.height = SH;
  big.width = 1920;
  big.height = 500;
  if (TV) big.style.height = (500 / 1080) * 100 + "%";
  else {
    stage.className = "any";
    now.style.display = then.style.display = "none";
    shore = document.createElement("canvas");
    stage.insertBefore(shore, sky);
  }

  // ---- sparks: one small picture for each colour, drawn many times
  var COLOURS = ["#ffd98a", "#ff9a6b", "#9fd0ff", "#c9a4ff", "#7df0c8", "#ff8fb8", "#ffffff"];
  function dot(colour, size) {
    var c = document.createElement("canvas"),
      g = c.getContext("2d"),
      r = size / 2,
      s = g.createRadialGradient(r, r, 0, r, r, r);
    c.width = c.height = size;
    s.addColorStop(0, "#fff");
    s.addColorStop(0.3, colour);
    s.addColorStop(0.5, colour + "66");
    s.addColorStop(1, colour + "00");
    g.fillStyle = s;
    g.fillRect(0, 0, size, size);
    return c;
  }
  var SPARK = COLOURS.map(function (c) {
    return dot(c, 20);
  });

  // ---- the digits, in the lights of the picture. Each is made once
  var LIT = {};
  function glyph(ch, h, cool) {
    var key = ch + h + (cool ? "c" : "");
    if (LIT[key]) return LIT[key];
    var m = document.createElement("canvas"),
      g = m.getContext("2d"),
      font = "900 " + Math.round(h * 1.28) + "px Roboto,system-ui,Arial,sans-serif";
    g.font = font;
    var w = Math.ceil(ch === ":" ? h * 0.36 : g.measureText(/\d/.test(ch) ? "0" : ch).width * 1.05),
      c = document.createElement("canvas"),
      o = c.getContext("2d"),
      step = h / 24,
      lights = (cool ? [2, 3, 2, 6, 3] : [0, 1, 0, 6, 1]).map(function (i) {
        return dot(COLOURS[i], Math.max(1, Math.round(step * 1.5)));
      }),
      d,
      x,
      y,
      row = 0;
    m.width = c.width = w;
    m.height = c.height = h;
    g.font = font;
    g.textAlign = "center";
    g.textBaseline = "alphabetic";
    g.fillText(ch, w / 2, h * 0.96);
    d = g.getImageData(0, 0, w, h).data;
    for (y = step; y < h - step / 2; y += step * 0.87, row++)
      for (x = row % 2 ? step : step / 2; x < w; x += step)
        if (d[((y | 0) * w + (x | 0)) * 4 + 3] > 120) {
          var l = lights[(Math.random() * lights.length) | 0];
          o.drawImage(l, x - l.width / 2, y - l.height / 2);
        }
    return (LIT[key] = c);
  }
  var G = big.getContext("2d"),
    shown = null;
  function two(n) {
    return (n < 10 ? "0" : "") + n;
  }
  function write(s) {
    var h = Math.floor(s / 3600),
      m = Math.floor(s / 60) % 60,
      t = s <= 10 ? String(s) : (h ? h + ":" + two(m) : m) + ":" + two(s % 60);
    if (t === shown) return;
    shown = t;
    var tall = s <= 10 ? 410 : h ? 280 : 340,
      L = t.split("").map(function (c) {
        return glyph(c, tall);
      }),
      w = L.reduce(function (n, c) {
        return n + c.width;
      }, 0),
      x = (1920 - w) / 2;
    G.clearRect(0, 0, 1920, 500);
    if (s > 10) {
      G.font = "800 46px Roboto,system-ui,Arial,sans-serif";
      G.textAlign = "center";
      G.fillStyle = "#cfe0ff";
      G.fillText("2027 begins in", 960, 88);
    }
    L.forEach(function (c) {
      G.drawImage(c, x, s > 10 ? 125 : 50);
      x += c.width;
    });
  }

  // ---- any other screen: the shore at the bottom with both of them whole, the sky over it as high as there is room, and the words as large as they fit between the top and their hats
  var PW = 3375,
    PH = 702,
    WHO = 930, // (how wide the two stand in the picture, and where their hats begin)
    HATS = 90,
    room = null,
    live = null; // what the game behind it tells, once it is seen: {top: how far down their heads are, n: how many pictures so far}
  function place() {
    var k = Math.min(2, window.devicePixelRatio || 1),
      w = Math.max(1, Math.round(innerWidth * k)),
      h = Math.max(1, Math.round(innerHeight * k)),
      s = Math.min(w / WHO, (h * 0.52) / (PH - HATS)),
      x = (w - PW * s) / 2,
      y = h - PH * s,
      o = shore.getContext("2d"),
      g,
      f = Math.sqrt((960 * 540) / (w * h));
    shore.width = big.width = w;
    shore.height = big.height = h;
    SW = sky.width = Math.round(w * f);
    SH = sky.height = Math.round(h * f);
    F = [];
    LIT = {};
    shown = null;
    room = {
      w: w,
      top: h * 0.035,
      bottom: live ? h * (live.top - 0.05) : y + HATS * s - h * 0.015,
      for: live && live.top,
    };
    o.fillStyle = "#151d48";
    o.fillRect(0, 0, w, h);
    if (now.complete && now.naturalWidth) {
      // (past the picture's edges its outermost dots go on)
      if (x > 0) {
        o.drawImage(now, 0, 0, 1, PH, 0, y, x + 1, PH * s);
        o.drawImage(now, PW - 1, 0, 1, PH, w - x - 1, y, x + 1, PH * s);
      }
      o.drawImage(now, x, y, PW * s, PH * s);
      if (y > 0) {
        // (and over it the sky goes on, darker as it goes up)
        o.drawImage(now, 0, 0, PW, 1, x, 0, PW * s, y + 1);
        if (x > 0) {
          o.drawImage(now, 0, 0, 1, 1, 0, 0, x + 1, y + 1);
          o.drawImage(now, PW - 1, 0, 1, 1, w - x - 1, 0, x + 1, y + 1);
        }
        g = o.createLinearGradient(0, 0, 0, y);
        g.addColorStop(0, "rgba(6,10,32,.75)");
        g.addColorStop(1, "rgba(6,10,32,0)");
        o.fillStyle = g;
        o.fillRect(0, 0, w, y);
      }
    }
  }
  // L: lines of {t, cool, under}. How high they can be: all the same, but words without a clock in them are each as wide as there is room
  function fit(L, high) {
    var g = G,
      tall = (high / L.length) * 0.9;
    L.forEach(function (l) {
      g.font = "900 128px Roboto,system-ui,Arial,sans-serif";
      var n = l.t.split("").reduce(function (n, c) {
        return n + (c === " " ? 30 : c === ":" ? 36 : g.measureText(/\d/.test(c) ? "0" : c).width * 1.05);
      }, 0);
      tall = Math.min(tall, (room.w * 0.92 * 100) / n);
    });
    return Math.floor(tall);
  }
  function lay(ways, head) {
    var high = room.bottom - room.top,
      small = Math.max(16, Math.min(high * 0.09, room.w * 0.06)),
      from = room.top + (head ? small * 1.5 : 0),
      best = null;
    high -= head ? small * 1.5 : 0;
    ways.forEach(function (L) {
      var under = L[0].under ? small * 1.2 : 0,
        tall = fit(L, high - under * L.length),
        each = L.map(function (l) {
          return under ? tall : fit([l], high / L.length);
        });
      if (!best || tall > best.tall * 1.25) best = { L: L, tall: tall, each: each, under: under };
    });
    var all = best.each.reduce(function (n, t) {
        return n + t * 1.08 + best.under;
      }, 0),
      y = from + Math.max(0, (high - all) / 2);
    G.clearRect(0, 0, big.width, big.height);
    G.textAlign = "center";
    G.fillStyle = "#cfe0ff";
    G.font = "800 " + Math.round(small) + "px Roboto,system-ui,Arial,sans-serif";
    if (head) G.fillText(head, room.w / 2, y - small * 0.4);
    best.L.forEach(function (l, i) {
      var tall = best.each[i],
        C = l.t.split("").map(function (c) {
          return c === " " ? { width: tall * 0.3 } : glyph(c, tall, l.cool && /[A-Z]/.test(c));
        }),
        x =
          (room.w -
            C.reduce(function (n, c) {
              return n + c.width;
            }, 0)) /
          2;
      C.forEach(function (c) {
        if (c.getContext) G.drawImage(c, x, y);
        x += c.width;
      });
      if (l.under) {
        G.font = "800 " + Math.round(small * 0.8) + "px Roboto,system-ui,Arial,sans-serif";
        G.fillText(l.under, room.w / 2, y + tall + small * 0.75);
      }
      y += tall * 1.08 + best.under;
    });
  }
  function put(s) {
    if (s === shown) return;
    shown = s;
    if (s <= 0) return lay([[{ t: "HAPPY 2027", cool: true }], [{ t: "HAPPY", cool: true }, { t: "2027" }]]);
    if (s <= 10) return lay([[{ t: String(s) }]]);
    var h = Math.floor(s / 3600),
      m = Math.floor(s / 60) % 60,
      ways = [[{ t: (h ? h + ":" + two(m) : m) + ":" + two(s % 60) }]];
    // (upright there is room for one over the other)
    if (!h && m)
      ways.push([
        { t: String(m), under: m === 1 ? "minute" : "minutes" },
        { t: two(s % 60), under: "seconds" },
      ]);
    lay(ways, "2027 begins in");
  }

  // ---- fireworks. F: what flies. At most MOST at once
  var S = sky.getContext("2d"),
    F = [],
    MOST = 220,
    next = 0;
  function rocket(x) {
    F.push({
      x: x,
      y: SH + 20,
      vx: (Math.random() - 0.5) * 30,
      vy: ((-430 - Math.random() * 130) * SH) / 540,
      t: 0,
      life: 0.95,
      up: true,
      c: 0,
    });
  }
  function burst(x, y, n, v) {
    var a = (Math.random() * COLOURS.length) | 0,
      b = (Math.random() * COLOURS.length) | 0;
    for (var i = 0; i < n && F.length < MOST; i++) {
      var q = (i / n) * 6.283 + Math.random() * 0.1,
        k = v * (Math.min(SW, SH) / 540) * (i % 2 ? 1 : 0.6) * (0.9 + Math.random() * 0.2);
      F.push({
        x: x,
        y: y,
        vx: Math.cos(q) * k,
        vy: Math.sin(q) * k,
        t: 0,
        life: 1.5 + Math.random() * 0.7,
        c: i % 2 ? a : b,
      });
    }
  }
  function side() {
    // (beside the two and the words, mostly)
    if (!TV) return SW * (0.06 + Math.random() * 0.88);
    return Math.random() < 0.5 ? 60 + Math.random() * 200 : 700 + Math.random() * 200;
  }
  function fly(dt) {
    if (F.length || flew) S.clearRect(0, 0, SW, SH);
    flew = F.length > 0;
    if (!flew) return;
    S.globalCompositeOperation = "lighter";
    var keep = [],
      bang = [],
      drag = Math.exp(-1.5 * dt);
    F.forEach(function (p) {
      p.t += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += (p.up ? (330 * SH) / 540 : 55) * dt;
      if (!p.up) {
        p.vx *= drag;
        p.vy *= drag;
      }
      if (p.t >= p.life) {
        if (p.up) bang.push(p);
        return;
      }
      var z = p.up ? 9 : 12 * (1 - (p.t / p.life) * 0.5),
        lit = p.up ? 0.8 : Math.min(1, (1 - p.t / p.life) * 1.6);
      // (its tail: where it was a moment ago, fainter)
      for (var i = 0; i < 4; i++) {
        var s = z * (1 - i * 0.18),
          ago = i * 0.035;
        S.globalAlpha = lit * (1 - i * 0.24);
        S.drawImage(SPARK[p.c], p.x - p.vx * ago - s / 2, p.y - p.vy * ago - s / 2, s, s);
      }
      keep.push(p);
    });
    S.globalAlpha = 1;
    F = keep;
    bang.forEach(function (p) {
      burst(p.x, p.y, 44, 150 + Math.random() * 70);
    });
  }
  var flew = false,
    last = 0,
    was = null;
  function frame(t) {
    requestAnimationFrame(frame);
    // (thirty a second are enough, and half the work)
    if (t - last < 30) return;
    var dt = Math.min(0.1, (t - last) / 1000 || 0.033),
      ms = left(),
      over = ms <= 0;
    last = t;
    if (over !== was) {
      document.documentElement.className = over ? "over" : "";
      if (over && was === false && !live) {
        // (only for whoever saw it turn)
        [
          [180, 130],
          [780, 130],
          [480, 90],
          [110, 270],
          [850, 270],
        ].forEach(function (p) {
          burst((p[0] * SW) / 960, (p[1] * SH) / 540, 50, 230);
        });
      }
      was = over;
      shown = null;
      next = 0;
    }
    if (!TV) put(Math.max(0, Math.ceil(ms / 1000)));
    else if (!over) write(Math.ceil(ms / 1000));
    if (live && Math.abs(live.top - room.for) > 0.01) place();
    // (the game has its own)
    next = live ? 1 : next - dt;
    if (next <= 0) {
      rocket(side());
      // lively for ten minutes, and now and then after that; few before, so that the digits are what one sees
      next = over ? (ms > -6e5 ? 0.45 + Math.random() * 0.7 : 4 + Math.random() * 6) : 9 + Math.random() * 8;
    }
    fly(dt);
  }
  if (!TV) {
    place();
    addEventListener("resize", place);
    now.addEventListener("load", place);
    setTimeout(play, 600);
  }
  requestAnimationFrame(frame);

  // ---- the game itself behind it. It is only looked into and told who stands where, and nothing of it is changed for anybody else
  function party(left) {
    var a = -0.2,
      r = 90,
      volley = false,
      A = ISLES.api,
      I = B3_ISLES,
      st = A.st,
      T = 0,
      over = false,
      L = [];
    var U = [Math.sin(a), Math.cos(a)],
      S = [U[1], -U[0]],
      O = [U[0] * r, U[1] * r];
    // u: toward the lens, s: to the side
    function at(s, u) {
      return [O[0] + S[0] * s + U[0] * u, O[1] + S[1] * s + U[1] * u];
    }
    var FIRST = [
      "wingnut",
      "cog",
      "rook",
      "slowbrow",
      "vroku",
      "rince",
      "bobobson",
      "rivet",
      "kullt",
      "duke",
      "storm",
      "ornith",
    ];
    Date.prototype.getHours = function () {
      return 22;
    };
    Date.prototype.getMinutes = function () {
      return 20;
    };
    function cast() {
      L = FIRST.filter(function (n) {
        return WORDS.names[n];
      })
        .map(function (n) {
          var b =
            st.me.name === n
              ? st.me
              : st.herd.find(function (b) {
                  return b.name === n;
                });
          if (!b) {
            b = A.being(n, 0, 0);
            if (b) {
              b.isle = I.L[0];
              st.herd.push(b);
            }
          }
          return b;
        })
        .filter(Boolean);
      if (L.indexOf(st.me) < 0) L.splice(2, 0, st.me);
      L.forEach(function (b) {
        b.party = b.party || { next: Math.random() * 3 };
      });
    }
    var go = A.go,
      strike = A.strike;
    A.go = function (b) {
      return b && b.party ? undefined : go.apply(A, arguments);
    };
    A.strike = function (b) {
      return b && b.party ? false : strike.apply(A, arguments);
    };
    // (at once: left alone, the light goes round by way of the day)
    HOURS.set(22 + 20 / 60);
    WEATHER.force(0);
    TOUR.tick = function () {};
    cast();
    document.getElementById("veil").classList.remove("on");
    var cam = { top: 0.5, n: 0 };
    function tick(dt) {
      T += dt;
      var q = innerWidth / innerHeight,
        n = q < 0.95 ? 4 : q < 1.5 ? 5 : 6,
        gap = 13.5,
        ms = left(),
        now = ms <= 0;
      L.forEach(function (b, i) {
        // (who is on a boat just now stays there, and comes as well)
        if (b.deck && !b.party.anew) {
          b.party = null;
          b = L[i] = A.being(b.name, 0, 0);
          b.party = { next: i * 0.2, anew: true };
          b.isle = I.L[0];
          st.herd.push(b);
        }
        var row = (i / n) | 0,
          m = Math.min(n, L.length - row * n),
          k = i % n,
          // the first in the middle
          c = (k % 2 ? 1 : -1) * Math.ceil(k / 2) + (m % 2 ? 0 : 0.5),
          p = at(c * gap + (row % 2 && m === n ? gap / 2 : 0), -row * 12 - Math.abs(c) * -1.2);
        b.x = p[0];
        b.z = p[1];
        b.y = I.h(p[0], p[1]);
        b.up = 0;
        b.uv = 0;
        b.amp = 0;
        b.run = 0;
        b.deck = null;
        b.inn = null;
        b.fishing = null;
        b.look = undefined;
        b.head = undefined;
        b.yaw = b.want = a - c * 0.06;
        var P = b.party;
        P.next -= dt;
        if (now && !over) {
          P.act = "cheer";
          P.next = 3 + Math.random() * 2;
        } else if (P.next < 0) {
          P.act =
            P.act && Math.random() < 0.55
              ? ""
              : (now ? ["cheer", "dance", "dance", "wave"] : ["wave", "dance", "dance", "laugh", "cheer"])[
                  (Math.random() * (now ? 4 : 5)) | 0
                ];
          P.next = P.act ? 3 + Math.random() * 4 : 0.5 + Math.random() * (now ? 0.5 : 2);
        }
        if (b.act !== P.act && b.actK > 0) b.actK = Math.max(0, b.actK - dt * 4.5);
        else if (P.act) {
          b.act = P.act;
          b.stop = false;
          b.actK = Math.min(1, (b.actK || 0) + dt * 2.6);
        }
        if (!P.act && !b.actK) b.act = "";
      });
      over = now;
      // the lens: as near as all of them fit, they low in the picture and the sky free over them
      var F = Math.tan(0.4),
        W = (n + 0.6) * gap,
        d = Math.max(56, W / (2 * F * q)),
        y = I.SEA + 13 + d * 0.06,
        g = I.h(O[0], O[1]),
        s = Math.sin(T * 0.13) * 0.09,
        e = at(Math.sin(s) * d, Math.cos(s) * d),
        f = Math.atan((y - g) / d),
        p = f - Math.atan(0.84 * F);
      st.free = { eye: [e[0], y, e[1]] };
      st.yaw = a + s;
      st.pitch = p;
      var far = d + 24,
        hi = Math.tan(Math.atan((y - g - 1 - 19) / far) - p) / F;
      cam.top = (1 + hi) / 2;
      cam.d = d;
      cam.q = q;
      // rockets
      // (five of them go up in time to burst at midnight)
      if (ms > 3000) volley = false;
      if (ms < 1500 && !volley) {
        volley = true;
        for (var j = -2; j < 3; j++) send(j / 2.6);
      }
      rock -= dt;
      if (rock < 0 && (now || ms > 4000)) {
        rock = now ? 0.25 + Math.random() * 0.6 : 3 + Math.random() * 4;
        send(Math.random() * 2 - 1);
      }
    }
    function send(w) {
      var v = 70 + Math.random() * 90,
        D = cam.d + v,
        o = at(w * D * Math.tan(0.4) * cam.q * 0.8, -v);
      WILD.rockets.push({
        x: o[0],
        z: o[1],
        y0: 4,
        y: Math.max(48, D * (0.3 + Math.random() * 0.34)),
        t: 0,
        h: (Math.random() * 6) | 0,
        n: 34 + ((Math.random() * 26) | 0),
        k: 0.3 + Math.random() * 0.5,
        dx: 0,
        dz: 0,
        s: Math.random() * 99,
      });
    }
    var rock = 1,
      wt = WALLPAPER.tick,
      sc = WILD.scene;
    WALLPAPER.tick = function (dt) {
      wt(dt);
      try {
        tick(dt);
      } catch (e) {
        cam.bad = e;
      }
    };
    WALLPAPER.may = function () {
      return false;
    };
    // fountains of sparks in the sand before them
    WILD.scene = function (s, out) {
      sc(s, out);
      for (var i = 0; i < 4; i++) {
        var p = at((i - 1.5) * 16, 11 + (i % 3 ? 2 : 0)),
          y = I.h(p[0], p[1]);
        for (var k = 0; k < 16; k++) {
          var t = (T * 1.5 + k * 0.618 + i * 0.37) % 1,
            c = k * 2.4 + Math.floor(T * 1.5 + k * 0.618 + i * 0.37) * 1.7,
            v = 3 * t;
          out.dot(
            [p[0] + Math.cos(c) * v, y + 1.5 + 17 * t - 15 * t * t, p[1] + Math.sin(c) * v],
            1 * (1 - t * 0.6),
            k % 3 ? [1, 0.82, 0.4] : [1, 0.97, 0.85],
            0.95 * (1 - t * t),
            { s: 0, add: 0.85 },
          );
        }
        out.lamp([p[0], y + 5, p[1]], 42, [1, 0.75, 0.4], 0.8 + 0.15 * Math.sin(T * 23 + i * 2));
      }
      // (here, for this is asked when it is drawn)
      cam.n++;
    };
    return cam;
  }

  function play() {
    var f = null,
      cam = null,
      seen = 0,
      still = 0,
      since = 0, // (from when on pictures are counted, and how many there were)
      had = 0,
      poor = 0,
      MARK = "newyear-live",
      mark = function (v) {
        try {
          if (v) sessionStorage.setItem(MARK, v);
          else sessionStorage.removeItem(MARK);
        } catch (e) {}
      },
      began = 0;
    // (if it took the whole page down with it the last time, not again at once)
    try {
      if (sessionStorage.getItem(MARK)) return mark("");
    } catch (e) {}
    function stop() {
      clearInterval(ear);
      mark("");
      if (f) f.remove();
      f = live = null;
      place();
    }
    addEventListener("pagehide", function () {
      mark("");
    });
    var ear = setInterval(function () {
      var to = END - Date.now() - off,
        W;
      if (document.hidden) return void (since = 0);
      // (what it needs to start would hold up the last seconds: then it comes after them)
      if (!live && to > -5e3 && to < (f ? 25e3 : 90e3)) {
        stop();
        return void setTimeout(play, to + 6e3);
      }
      if (!f) {
        mark("1");
        f = document.createElement("iframe");
        f.tabIndex = -1;
        f.setAttribute("aria-hidden", "true");
        f.src = AT + "?wallpaper";
        stage.insertBefore(f, sky);
        return;
      }
      began++;
      try {
        W = f.contentWindow;
        if (!cam) {
          if (began > 400) return stop();
          if (W.eval("typeof WALLPAPER === 'object' && typeof ISLES === 'object' && !!ISLES.api && WALLPAPER.may()"))
            cam = W.eval("(" + party + ")")(left);
          return;
        }
        if (cam.bad) return stop();
        // (a few pictures first: the first ones take long)
        if (!live && cam.n > 8) {
          live = cam;
          f.className = "on";
          place();
        }
        still = cam.n === seen ? still + 1 : 0;
        seen = cam.n;
        if (began > 400) mark("");
        // (where it only stumbles, the picture is nicer. &slow: even then, to look at it without a graphics card)
        var at = performance.now();
        if (!live || !since) ((since = at), (had = cam.n));
        else if (at - since > 8000) {
          poor = (cam.n - had) * 1000 < 4 * (at - since) ? poor + 1 : 0;
          since = at;
          had = cam.n;
          if (poor > 1 && !Q.has("slow")) return stop();
        }
        if (still > (live ? 50 : 150)) stop();
      } catch (e) {
        stop();
      }
    }, 200);
  }

  // ---- is the clock here right? What sent this page says what time it has, to the second. A device that is off by more than that goes by it
  function ask() {
    var a = Date.now();
    fetch(AT + "?clock=" + a, { method: "HEAD", cache: "no-store" })
      .then(function (r) {
        var b = Date.now(),
          d = Date.parse(r.headers.get("date") || "");
        if (!d || b - a > 4000) return;
        var o = d + 500 - (a + b) / 2;
        off = Math.abs(o) > 1500 ? o : 0;
      })
      .catch(function () {});
  }
  ask();
  setInterval(ask, 600e3);

  // ---- on a TV it stays after whoever sent it has gone: Google's part for that (as ?tv has it)
  if (TV) {
    if (/CrKey/.test(navigator.userAgent)) {
      var g = el("script", "", document.head);
      g.onload = function () {
        var o = new cast.framework.CastReceiverOptions();
        o.disableIdleTimeout = true;
        o.skipPlayersLoad = true;
        o.statusText = "Happy 2027";
        cast.framework.CastReceiverContext.getInstance().start(o);
      };
      g.src = "https://www.gstatic.com/cast/sdk/libs/caf_receiver/v3/cast_receiver_framework.js";
    }
    return;
  }

  // ---- and on a phone: sending it there (as ui/television.js does, by DashCast, somebody else's receiver)
  var box = el("div", "ask", document.body),
    DASH = "84912283",
    ready = false,
    why = "Still looking for Google Cast. It needs Chrome.", // (said only when somebody presses)
    B = [];
  function button(words, f, into) {
    var b = el("button", "", into || more);
    b.type = "button";
    b.textContent = words;
    b.onclick = f;
    return b;
  }
  function send(more) {
    return function () {
      if (!ready) return void (said.textContent = why);
      var C = cast.framework.CastContext.getInstance(),
        url = AT + "?newyear=tv" + more + "&t=" + Date.now();
      B.forEach(function (b) {
        b.disabled = true;
      });
      said.textContent = "Choose your TV…";
      C.requestSession()
        .then(function () {
          var s = C.getCurrentSession();
          said.textContent = "Sending…";
          return s
            .sendMessage("urn:x-cast:com.madmod.dashcast", { url: url, force: true, reload: false, reload_time: 0 })
            .then(function () {
              // (a moment, or the word is lost on the way)
              return new Promise(function (ok) {
                setTimeout(ok, 2500);
              });
            })
            .then(function () {
              s.endSession(false);
              said.textContent = "It's on " + s.getCastDevice().friendlyName + ". You can put this device away.";
            });
        })
        .catch(function (e) {
          var s = C.getCurrentSession();
          if (s) s.endSession(true);
          said.textContent = e === "cancel" ? "" : "It didn't work (" + ((e && (e.code || e.message)) || e) + ").";
        })
        .then(function () {
          B.forEach(function (b) {
            b.disabled = false;
          });
          show(8000);
        });
    };
  }
  // (two small ones in the corner, over the sand: to the TV, and the rest)
  var said = el("p", "", box),
    more = el("div", "more", box);
  function round(name, path, f) {
    var b = button("", f, box);
    b.className = "round";
    b.title = name;
    b.setAttribute("aria-label", name);
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + path + '"/></svg>';
    return b;
  }
  more.hidden = true;
  B.push(
    round(
      "Cast to a TV",
      "M1 18v3h3c0-1.7-1.3-3-3-3zm0-4v2c2.8 0 5 2.2 5 5h2c0-3.9-3.1-7-7-7zm0-4v2c5 0 9 4 9 9h2c0-6.100-4.900-11-11-11zM21 3H3c-1.100 0-2 .9-2 2v3h2V5h18v14h-7v2h7c1.100 0 2-.9 2-2V5c0-1.100-.9-2-2-2z",
      send(""),
    ),
  );
  round(
    "More",
    "M12 8a2 2 0 1 0 0-4 2 2 0 0 0 0 4zm0 2a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm0 6a2 2 0 1 0 0 4 2 2 0 0 0 0-4z",
    function () {
      more.hidden = !more.hidden;
    },
  );
  B.push(button("Rehearse on the TV", send("&from=20")));
  button("Rehearse here", function () {
    rehearsal = Date.now() + 12e3;
    show(1500);
  });
  var root = document.documentElement;
  if (root.requestFullscreen)
    button("Full screen", function () {
      if (document.fullscreenElement) document.exitFullscreen().catch(function () {});
      else
        root.requestFullscreen({ navigationUI: "hide" }).then(
          function () {
            show(1500);
          },
          function () {},
        );
    });
  // (the buttons go away by themselves, and a touch brings them back)
  var hide = 0;
  function show(ms) {
    if (box.classList.contains("away")) {
      // (the touch that brings them back presses none of them)
      box.classList.remove("away");
      box.classList.add("soon");
      setTimeout(function () {
        box.classList.remove("soon");
      }, 450);
    }
    clearTimeout(hide);
    hide = setTimeout(function () {
      if (said.textContent && B[0].disabled) return show(4000);
      box.classList.add("away");
      more.hidden = true;
      said.textContent = "";
    }, ms);
  }
  ["pointerdown", "pointermove", "keydown"].forEach(function (e) {
    addEventListener(e, function () {
      show(5000);
    });
  });
  // the screen stays on as long as this is looked at
  function awake() {
    if (navigator.wakeLock && document.visibilityState === "visible")
      navigator.wakeLock.request("screen").catch(function () {});
  }
  document.addEventListener("visibilitychange", awake);
  awake();
  said.setAttribute("role", "status");
  show(8000);
  window.__onGCastApiAvailable = function (there) {
    if (!there) return void (why = "This browser can't send to a TV. Chrome can.");
    cast.framework.CastContext.getInstance().setOptions({
      receiverApplicationId: DASH,
      autoJoinPolicy: chrome.cast.AutoJoinPolicy.PAGE_SCOPED,
    });
    ready = true;
  };
  var sdk = el("script", "", document.head);
  sdk.onerror = function () {
    why = "Google Cast couldn't be fetched. Load this page again.";
  };
  sdk.src = "https://www.gstatic.com/cv/js/sender/v1/cast_sender.js?loadCastFramework=1";
})();
