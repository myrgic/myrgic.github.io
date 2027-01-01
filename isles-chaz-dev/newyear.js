// The last minutes of 2026 on a television, ?newyear: large digits of light over the sea, and at midnight on the east coast of America "Happy 2027" and fireworks. A page by itself, with nothing of the game in it: pictures, two flat canvases and few sparks, for the browser in a television is from 2021 and has little memory.
//   ?newyear            on a phone or a computer: the same, with buttons that send it to a TV
//   ?newyear=tv         on the TV, with nothing over it
//   &from=20            a rehearsal: as if there were 20 seconds to go. After a minute and a half the real clock is back
// It goes by the moment and not by where a device says it is, so that whatever opens it later shows what is true then. The little script in ui/page.html puts it in the page's place.
"use strict";
(function () {
  var END = Date.UTC(2027, 0, 1, 5, 0, 0),
    Q = new URLSearchParams(location.search),
    TV = Q.get("newyear") === "tv",
    AT = location.href.split(/[?#]/)[0],
    FROM = Q.has("from") ? Math.max(0, Math.min(3600, +Q.get("from") || 0)) : null,
    PICTURES = ["happy-2027-before.webp", "happy-2027.webp"].map(function (f) {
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
    "#ask{position:absolute;left:0;right:0;bottom:0;padding:16px 16px 24px;display:flex;flex-wrap:wrap;gap:10px;justify-content:center;text-align:center}" +
    "#ask button{font:inherit;min-height:52px;padding:10px 24px;border:0;border-radius:99px;background:#fff7e8;color:#43302b}#ask button:first-child{background:#ffd166}#ask button:disabled{opacity:.5}#ask p{flex-basis:100%;margin:0;min-height:1.4em;text-shadow:0 1px 4px #000}";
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
  then.src = PICTURES[1];
  // (a picture that didn't come is asked for again)
  [now, then].forEach(function (p, i) {
    p.onerror = function () {
      setTimeout(function () {
        p.src = PICTURES[i] + "?" + Date.now();
      }, 5000);
    };
  });
  sky.width = 960;
  sky.height = 540;
  big.width = 1920;
  big.height = 500;
  big.style.height = (500 / 1080) * 100 + "%";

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
  function glyph(ch, h) {
    var key = ch + h;
    if (LIT[key]) return LIT[key];
    var m = document.createElement("canvas"),
      g = m.getContext("2d"),
      font = "900 " + Math.round(h * 1.28) + "px Roboto,system-ui,Arial,sans-serif";
    g.font = font;
    var w = Math.ceil(ch === ":" ? h * 0.36 : g.measureText("0").width * 1.05),
      c = document.createElement("canvas"),
      o = c.getContext("2d"),
      step = h / 24,
      lights = [0, 1, 0, 6, 1].map(function (i) {
        return dot(COLOURS[i], Math.round(step * 1.5));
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

  // ---- fireworks. F: what flies. At most MOST at once
  var S = sky.getContext("2d"),
    F = [],
    MOST = 220,
    next = 0;
  function rocket(x) {
    F.push({
      x: x,
      y: 560,
      vx: (Math.random() - 0.5) * 30,
      vy: -430 - Math.random() * 130,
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
        k = v * (i % 2 ? 1 : 0.6) * (0.9 + Math.random() * 0.2);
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
    return Math.random() < 0.5 ? 60 + Math.random() * 200 : 700 + Math.random() * 200;
  }
  function fly(dt) {
    if (F.length || flew) S.clearRect(0, 0, 960, 540);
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
      p.vy += (p.up ? 330 : 55) * dt;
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
      if (over && was === false) {
        // (only for whoever saw it turn)
        [
          [180, 130],
          [780, 130],
          [480, 90],
          [110, 270],
          [850, 270],
        ].forEach(function (p) {
          burst(p[0], p[1], 50, 230);
        });
      }
      was = over;
      shown = null;
      next = 0;
    }
    if (!over) write(Math.ceil(ms / 1000));
    next -= dt;
    if (next <= 0) {
      rocket(side());
      // lively for ten minutes, and now and then after that; few before, so that the digits are what one sees
      next = over ? (ms > -6e5 ? 0.45 + Math.random() * 0.7 : 4 + Math.random() * 6) : 9 + Math.random() * 8;
    }
    fly(dt);
  }
  requestAnimationFrame(frame);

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
    B = [];
  function button(words, f) {
    var b = el("button", "", box);
    b.type = "button";
    b.textContent = words;
    b.onclick = f;
    return b;
  }
  function send(more) {
    return function () {
      if (!ready) return void (said.textContent = "Still looking for Google Cast. It needs Chrome.");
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
        });
    };
  }
  B.push(button("Cast to a TV", send("")));
  B.push(button("Rehearse midnight on the TV", send("&from=20")));
  button("Rehearse it here", function () {
    rehearsal = Date.now() + 12e3;
  });
  var said = el("p", "", box);
  said.setAttribute("role", "status");
  window.__onGCastApiAvailable = function (there) {
    if (!there) return void (said.textContent = "This browser can't send to a TV. Chrome can.");
    cast.framework.CastContext.getInstance().setOptions({
      receiverApplicationId: DASH,
      autoJoinPolicy: chrome.cast.AutoJoinPolicy.PAGE_SCOPED,
    });
    ready = true;
  };
  var sdk = el("script", "", document.head);
  sdk.onerror = function () {
    said.textContent = "Google Cast couldn't be fetched. Load this page again.";
  };
  sdk.src = "https://www.gstatic.com/cv/js/sender/v1/cast_sender.js?loadCastFramework=1";
})();
