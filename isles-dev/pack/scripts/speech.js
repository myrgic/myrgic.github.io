// What is said over somebody's head or in the box at the foot of the picture, which of their lines it is, and the notes at the top. What there is to say stands in words.js.
//   SPEECH.say(b, text, secs, bang, who)   b says it, for so many seconds. bang: a cry and no sentence
//   SPEECH.aside(b, text)    the same for somebody who is only there for a while, at the table or by the fire: nobody else over hears it, and it is there at once
//   SPEECH.lineOf(b, ctx)     something b would say, by who they are, the hour and the weather. ctx: a list of W.lines that fits just now
//   SPEECH.fresh1(L)          one of L, and not one of the last seventy while there is another. told: those
//   SPEECH.float(t, x, y, z, c)   a word that goes up from there and is gone. c: a class of its own ("ouch")
//   SPEECH.toast(t, img, b)   a note: b is its heading. SPEECH.tick(dt) takes it away again, and whatever has been said for long enough; clear() all that is being said
// For isles.js: SPEECH.start({g, ...}) before the first of them. g.says is what is being said, and is kept there.
"use strict";
const SPEECH = (() => {
  const W = WORDS;
  let g, rnd, one, cap, name, dark;
  const told = [];
  const fresh1 = L => {
    const F = L.filter(t => !told.includes(t)),
      t = one(F.length ? F : L);
    told.push(t);
    if (told.length > 70) told.shift();
    return t;
  };
  // ... and it is heard (tongue.js). The words stay at least until the voice is through with them, and a voice stops with its words
  const aloud = (q, text) =>
    TONGUE.say(q.b, text, {
      lasts: secs => {
        q.t = Math.max(q.t, secs + 0.5);
        if (q.box) MOMENTS.hold(secs + 0.5);
      },
      goes: () => q.t > 0 && g.says.includes(q),
    });
  // who: the friend who typed it. That is for me wherever they are (lay), and stays long enough to be read by whoever is steering
  const say = (b, text, secs, bang, who) => {
    if (secs === undefined) secs = who ? Math.min(11, 5 + text.length * 0.06) : Math.min(7, 2.2 + text.length * 0.055);
    // prettier-ignore
    g.says = g.says.filter(s => {
      if (s.b !== b) return true;
      s.el.remove();
      return false;
    });
    // (whoever you have stopped to talk to has a box at the foot of the picture; the rest say it over their heads)
    const near = !bang && MOMENTS.with(b),
      el = near ? UI.box(b.name, cap(name(b.name)), text) : document.createElement("div");
    if (near) {
      for (const s of g.says) if (s.box) s.t = 0;
      secs = Math.max(secs, 3.4);
      MOMENTS.hold(secs);
    } else {
      el.className = "say" + (bang ? " bang" : "");
      if (bang) el.textContent = text;
      else UI.type(el, text);
    }
    document.getElementById("says").append(el);
    if (who) el.dataset.from = who;
    const q = { b, el, t: secs, box: near, text, who };
    g.says.push(q);
    TOGETHER.said(b, text, bang);
    aloud(q, text);
  };
  const aside = (b, t) => {
    g.says = g.says.filter(s => s.b !== b || (s.el.remove(), false));
    const e = document.createElement("div");
    e.className = "say";
    e.textContent = t;
    document.getElementById("says").append(e);
    const q = { b, el: e, t: 2.2 + t.length * 0.035 };
    g.says.push(q);
    aloud(q, t);
  };
  const lineOf = (b, ctx) => {
    const q = W.quirk[b.name],
      L = [
        [W.lines.any, 3],
        [W.lines[q] || W.lines.any, 4],
      ];
    const own = [...MADE.says(b.name), ...RESIDENTS.says(b.name), ...LOCALS.lines(b.name)];
    if (own.length) L.push([own, 1 + own.length * 1.5]);
    if (ctx && W.lines[ctx]) L.push([W.lines[ctx], 5]);
    if (dark() && ctx !== "boat") L.push([W.lines.night, 1.5]);
    if (WEATHER.wet > 0.4) L.push([WINTER.on() ? W.lines.snow : W.lines.rain, 9]);
    else if (WINTER.on()) L.push([W.lines.snow, 2.5]);
    let r = rnd(L.reduce((s, l) => s + l[1], 0));
    for (const [l, w] of L) if ((r -= w) <= 0) return fresh1(l);
    return fresh1(W.lines.any);
  };
  // a word that goes up and is gone
  const float = (t, x, y, z, c = "") => {
    const e = document.createElement("div");
    e.className = ("tag up " + c).trim();
    e.textContent = t;
    document.getElementById("says").append(e);
    g.says.push({ b: { x, y, z, up: 0 }, el: e, t: 1.1 });
  };
  let toastT = 0;
  const toast = (t, img, b) => {
    LOG.write("notice", b ? b + ": " + t : t);
    const e = document.getElementById("toast");
    e.replaceChildren();
    if (img) {
      const i = new Image();
      i.src = img;
      i.alt = "";
      e.append(i);
    }
    const d = document.createElement("div");
    if (b) {
      const h = document.createElement("b");
      h.textContent = b;
      d.append(h);
    }
    d.append(t);
    e.append(d);
    e.hidden = false;
    UI.pop(e);
    toastT = img ? 6 : 4.5;
  };
  // (nobody says anything any more: whoever plays is somewhere else)
  const clear = () => {
    g.says = g.says.filter(s => (s.el.remove(), false));
  };
  const tick = dt => {
    g.says = g.says.filter(s => (s.t -= dt) > 0 || (s.el.remove(), false));
    TONGUE.tick(dt);
    if (toastT > 0 && (toastT -= dt) <= 0) document.getElementById("toast").hidden = true;
  };
  return {
    start: q => void ({ g, rnd, one, cap, name, dark } = q),
    tick,
    clear,
    told,
    fresh1,
    say,
    aside,
    lineOf,
    float,
    toast,
  };
})();
