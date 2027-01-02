// Scenes: what the people of the isles do together because a script says so, in front of whoever plays. Each is data (content/scripts.js, or one day a pack), played on the stage that films are made on (people/stage.js), so any of them can be filmed as well: node tools/isles-film.js scene:ID.
// There are two kinds.
//   a cutscene   has the camera and two black bars, and whoever plays looks on, or acts in it. E or a tap is on to the next line, Escape or B twice skips it
//   live: true   happens about the player, who goes on walking: no shots, no questions. In a headset every scene is played like that, for nobody takes the camera out of one's head
// A scene: {
//   id, title
//   isle: "loose", at: [98, -98]     where its middle is, from the middle of that island. room: true: in the house one is in
//   cast: ["rook", "me"]             who acts. "me" is whoever plays; and if they are Rook just then, they are Rook
//   live: true
//   when: {                          it begins by itself as soon as all of this is so. Without `when` it is begun by SCENES.play(id)
//     near: 40,                      so near to its middle
//     hour: ["dusk", "night"],       day, eve, dusk, night
//     after: ["id"], not: ["id"],    scenes that have been seen, or haven't
//     said: {id: "answer"},          what was answered in one of them
//     stand: 1.5,                    and for so many seconds
//     look: "high-and-dry" }         whoever plays has to be looking at it: a name of SIGHTS below, an island's id, or [x, height, z] on the chart.
//                                    More of it: {at: "high-and-dry", secs: 3, through: "spyglass" or "eyes", within: degrees}. A hill in between hides it
//   isle: "here"                     wherever whoever plays is, aboard too. Only for live scenes with nobody in them but "me"
//   offer: "Ask about the drawers"   it is among what one can do there, and doesn't begin by itself
//   again: true                      more than once (with `when`: once for each time one comes by)
//   sound: {sea: 0.3}                how loud everything else is (tools/stage/stage.js, mix)
//   play: [steps]
// }
// A step is a list: who, what, and what of it, with the names tools/stage/stage.js has for it. It is waited for unless {go: true}.
//   ["rook", "at", [0, 0]]  "face" "wear" "hold" "give" "drop" "mood" "rest"            at once
//   ["rook", "walkTo", "me"]  "runTo" "off" "turnTo" "look" "act" "sit" "lie" "use"       takes time
//   ["rook", "say", "Hello.", {how: "softly", unseen, silent}]
//   ["shot", "two", "rook", "me", {move: "in"}]    ["wait", 1]    ["sound", "knock", {with: [1], times: 3}]    ["mix", {sea: 0}]    ["prop", name, thing, place]
//   ["glint", "high-and-dry", {secs: 4, times: 2, colour: "#fff2c0"}]   something flashes over there, as far off as it may be: where, as for look
//   ["all"]                          till all that was begun with {go: true} is done
//   ["ask", "rook", "Where do I file you?", [["Friends", steps...], ["Under L", steps...]]]     what was answered is kept, for `said`
//   ["do", "log", "words"]  ["do", "toast", "words"]  ["do", "give", "a thing's id"]           it stays done, also if the scene is skipped
// In words, {me} is the name of whoever plays.
// SCENES.add(scene)   SCENES.play(id or scene)   SCENES.skip()   SCENES.check(scene): what is wrong with it, as a list   SCENES.on   SCENES.seen(id)
// Nothing in a scene can hold somebody up for good: what takes too long is left where it is, and if anything breaks, everybody has their own mind back and the player their hands. Kept in S.scenes: {id: how often}, and answers in S.scenes["id?"]. Author: wingnut.
"use strict";
const SCENES = (() => {
  const all = new Map(),
    NOWS = ["at", "face", "wear", "hold", "give", "drop", "mood", "rest"],
    TASKS = { walkTo: 20, runTo: 15, off: 12, turnTo: 4, look: 4, act: 14, sit: 20, lie: 20, use: 20, say: 20 },
    FIRST = ["shot", "wait", "sound", "mix", "prop", "glint", "all", "ask", "do"],
    KINDS = ["close", "two", "wide", "behind", "over", "follow"],
    HOURS1 = ["day", "eve", "dusk", "night"],
    DOES = ["log", "toast", "give"],
    // what one can look at from afar, by name: [x, height, z, how wide it is]. A new one is a line here
    SIGHTS = {
      // (the lantern that somebody keeps lit aboard her: world/sea/marks.js)
      "high-and-dry": () => MARKS.lantern && [...MARKS.lantern, 60],
      dragon: () => WYRM.b && !WYRM.up && [WYRM.b.x, WYRM.b.y + 6, WYRM.b.z, 14],
    },
    thing = q => !!q && typeof q === "object" && !Array.isArray(q),
    still = matchMedia("(prefers-reduced-motion:reduce)");
  let H = null,
    A = null,
    now = null, // {q, stage, stack: [[steps, i]], wait: an id, ask, t, n, live, cut}
    T = 0,
    look = 0,
    stood = new Map(), // id: for how long one has been standing there
    pic = null, // the camera of the last picture
    glints = [], // {at, from, secs, times, c}
    left = new Set(), // those that may begin again, for one has been away from there
    bars = null,
    asked = 0; // when Escape was pressed for the first time
  const gaze = new Map(); // id: for how long it has been looked at
  const S = () => (thing(H.S.scenes) ? H.S.scenes : (H.S.scenes = {})),
    seen = id => S()[id] || 0;

  // ---- what one looks at
  const sightly = t => (Array.isArray(t) ? t.length === 3 && t.every(Number.isFinite) : typeof t === "string" && (Object.hasOwn(SIGHTS, t) || /^[a-z0-9_]{2,40}$/.test(t))); // prettier-ignore
  const sight = t => {
    if (Array.isArray(t)) return [...t, 12];
    if (Object.hasOwn(SIGHTS, t)) return SIGHTS[t]();
    const i = H.isles.L.find(i => i.id === t);
    return i ? [i.x, 30, i.z, i.r * 0.6] : null;
  };
  // is it in the middle of what whoever plays sees just now, with nothing before it?
  const looks = l => {
    const { at = l, through, within = 4 } = thing(l) ? l : {},
      p = sight(at),
      glass = GLASS.sight;
    if (!p || (GLASS.on && !glass) || (through === "spyglass" && !glass) || (through === "eyes" && glass)) return false;
    const eye = glass ? glass.eye : pic && pic.eye;
    if (!eye) return false;
    const d = b3.sub(p, eye),
      far = Math.hypot(...d),
      // (drawn out, the glass has to be held on it, and not near it)
      room = (glass ? Math.max(0.006, glass.fov * 0.16) : (within * Math.PI) / 180) + Math.atan2(p[3], far) * 0.7;
    let off;
    if (glass) off = Math.acos(Math.max(-1, Math.min(1, b3.dot(d, glass.dir) / far)));
    else {
      // (where it is in the picture, and not which way the camera says it points: it looks up by shifting its lens)
      const f = b3.norm(b3.sub(pic.to, pic.eye)),
        side = b3.norm(b3.cross(f, [0, 1, 0])),
        z = b3.dot(d, f),
        t = Math.tan((pic.fov || 0.8) / 2);
      if (z <= 0) return false;
      off = Math.atan(Math.hypot(b3.dot(d, side) / z - (pic.side || 0) * t, b3.dot(d, b3.cross(side, f)) / z + (pic.up || 0) * t)); // prettier-ignore
    }
    if (off > room) return false;
    for (let k = 1; k < 24; k++) {
      // (closer together near the eye: it is the next hill that hides it)
      const u = (k / 24) ** 2;
      if (far * u > 12 && far * (1 - u) > p[3] + 20 && H.isles.h(eye[0] + d[0] * u, eye[2] + d[2] * u) > eye[1] + d[1] * u) return false; // prettier-ignore
    }
    return true;
  };

  // ---- is it a scene? Everything in it is looked at, for it may have been written by anybody
  const check = q => {
    const no = [],
      say = (at, t) => no.length < 12 && no.push(at + ": " + t);
    if (!thing(q)) return ["it has to be an object"];
    if (typeof q.id !== "string" || !/^[a-z0-9][a-z0-9:-]{0,60}$/.test(q.id)) say("id", "small letters, digits and -");
    const cast = Array.isArray(q.cast) && q.cast.length && q.cast.every(n => typeof n === "string") ? q.cast.map(n => n.split(":")[0]) : (say("cast", "who acts, as a list of names"), []); // prettier-ignore
    if (typeof q.isle !== "string") say("isle", "the id of an island");
    const here = q.isle === "here";
    if (here && (!q.live || cast.some(n => n !== "me"))) say("isle", "here is for live scenes with nobody but me");
    if (!here && !q.room && !(Array.isArray(q.at) && q.at.length === 2 && q.at.every(Number.isFinite)))
      say("at", "[x, z] from the middle of the island");
    if (q.when !== undefined) {
      if (!thing(q.when)) say("when", "has to be an object");
      else
        for (const k of Object.keys(q.when))
          if (!["near", "hour", "after", "not", "said", "stand", "look"].includes(k)) say("when", "there is no " + k);
      const l = thing(q.when) && q.when.look;
      if (l && !sightly(thing(l) ? l.at : l)) say("when.look", "one looks at [x, height, z], an island or " + Object.keys(SIGHTS).join(", ")); // prettier-ignore
      if (thing(l) && l.through && !["spyglass", "eyes"].includes(l.through))
        say("when.look.through", "spyglass or eyes");
      if (thing(q.when) && q.when.hour && ![].concat(q.when.hour).every(h => HOURS1.includes(h)))
        say("when.hour", HOURS1.join(", "));
    }
    const props = new Set();
    let shots = 0,
      n = 0;
    const steps = (L, at) => {
      if (!Array.isArray(L)) return say(at, "has to be a list of steps");
      L.forEach((s, i) => {
        const w = at + "[" + i + "]";
        if (++n > 600) return;
        if (!Array.isArray(s) || typeof s[0] !== "string") return say(w, "a step is a list that begins with a word");
        const [a, b] = s;
        if (FIRST.includes(a)) {
          if (a === "shot") {
            shots++;
            if (q.live) say(w, "a live scene has no shots");
            if (!KINDS.includes(b)) say(w, "no shot called " + b + ": " + KINDS.join(", "));
            for (const x of s.slice(2)) if (typeof x === "string" && !cast.includes(x.split(".")[0]) && !props.has(x)) say(w, x + " isn't in the cast"); // prettier-ignore
          } else if (a === "wait" && !(b >= 0 && b <= 30)) say(w, "so many seconds, 30 at most");
          else if (a === "prop") props.add(b);
          else if (a === "glint" && !sightly(b))
            say(w, "it glints at [x, height, z], an island or " + Object.keys(SIGHTS).join(", ")); // prettier-ignore
          else if (a === "do" && (!DOES.includes(b) || typeof s[2] !== "string"))
            say(w, "do is " + DOES.join(", ") + ", and words"); // prettier-ignore
          else if (a === "ask") {
            if (q.live) say(w, "a live scene asks nothing");
            if (!cast.includes(b)) say(w, b + " isn't in the cast");
            if (!Array.isArray(s[3]) || s[3].length < 2 || s[3].length > 4) return say(w, "two to four answers");
            s[3].forEach((o, j) => (Array.isArray(o) && typeof o[0] === "string" ? steps(o.slice(1), w + "[" + j + "]") : say(w, "an answer is [words, steps...]"))); // prettier-ignore
          }
          return;
        }
        if (!cast.includes(a)) return say(w, a + " isn't in the cast");
        if (!NOWS.includes(b) && !TASKS[b]) return say(w, "nobody can " + b + ": " + [...NOWS, ...Object.keys(TASKS)].join(", ")); // prettier-ignore
        if (b === "say" && (typeof s[2] !== "string" || !s[2] || s[2].length > 240))
          say(w, "words, 240 letters at most");
        // (before the first shot they are only put where they belong)
        if (!q.live && !shots && TASKS[b]) say(w, "nothing can take time before the first shot");
      });
    };
    steps(q.play, "play");
    if (!q.live && !shots) say("play", "there is no shot in it");
    return no;
  };
  const add = q => {
    const no = check(q);
    if (no.length)
      return (LOG.write("scenes", "left out " + ((q && q.id) || "one without an id") + ": " + no.join("; ")), no);
    all.set(q.id, q);
    return [];
  };

  // ---- begins and ends
  // is whoever plays free to look on?
  const free = q =>
    !now &&
    !UI.titled &&
    !document.getElementById("book").open &&
    !DOING.is("table game counter photo arrival studio") &&
    // (with the glass to one's eye only what is waited for there begins, and aboard only what may happen anywhere)
    (!GLASS.on || !!(q && q.live && q.when && q.when.look)) &&
    (!DOING.off() || !!(q && q.isle === "here" && !DOING.is("away under indoors"))) &&
    !H.g.line &&
    (!A.st.me.act || GLASS.on) &&
    !TOGETHER.on() &&
    !BOT.acting &&
    !(EVENING.on && !EVENING.done);
  // (somebody for whom an agent thinks, or who is in the middle of a word with the player, is asked another time)
  const there = q =>
    q.cast.every(n => {
      const m = n.split(":").pop(),
        b = m !== "me" && m !== A.st.me.name && A.st.herd.find(b => b.name === m && !b.guest);
      return !b || (!b.held && b.act !== "sleep");
    });
  const words = t => t.replaceAll("{me}", H.name(A.st.me.name));
  const play = q => {
    if (typeof q === "string") q = all.get(q);
    if (!q || now) return false;
    const no = check(q);
    if (no.length) throw new Error("scene " + q.id + ": " + no.join("; "));
    const live = !!q.live || HEADSET.on,
      flat = JSON.stringify(q.play);
    // (a question wants a picture to stand on)
    if (live && !q.live && /\["ask"/.test(flat)) return false;
    const stage = STAGING();
    now = { q, stage, live, stack: [[q.play, 0]], wait: null, ask: null, t: 0, n: 0, went: [], shot: false, made: T };
    try {
      const me = A.st.me,
        here = q.isle === "here",
        i = here && H.isles.L.reduce((a, b) => (Math.hypot(b.x - me.x, b.z - me.z) < Math.hypot(a.x - me.x, a.z - me.z) ? b : a)); // prettier-ignore
      stage.enter({
        cast: q.cast,
        isle: here ? i.id : q.isle,
        at: here ? [me.x - i.x, me.z - i.z] : q.at,
        room: q.room,
        live,
        moods: /"mood"/.test(flat),
      });
      const { dips, ...level } = q.sound || {};
      SOUND.desk(live ? {} : { sea: 0.5, effects: 0.85, music: 0.6, ...level }, { sea: 0.5, effects: 0.7, music: 0.5, ...dips }, 0.8); // prettier-ignore
      if (!live) curtain(true);
      run();
    } catch (e) {
      broke(e);
      return false;
    }
    LOG.write("scenes", "began " + q.id);
    return true;
  };
  const broke = e => {
    LOG.write("scenes", (now ? now.q.id : "") + " broke off: " + (e && e.message));
    console.warn("scene", e);
    over(true);
  };
  // it is over, however that came about
  const over = broken => {
    if (!now) return;
    const { q, stage } = now;
    now = null;
    try {
      stage.end();
    } catch (e) {
      console.warn("scene", e);
    }
    window.STAGE = undefined;
    SOUND.desk();
    curtain(false);
    asked = 0;
    left.delete(q.id);
    if (!broken || !q.again) S()[q.id] = seen(q.id) + 1;
    H.keep();
  };
  // what stays done is done, and the rest left out. A question nobody was asked has no answer
  const skip = () => {
    if (!now) return;
    const todo = L => {
      for (const s of L) if (s[0] === "do") does(s);
    };
    for (const [L, i] of now.stack.splice(0).reverse()) todo(L.slice(i));
    over();
  };
  const does = ([, k, t]) => {
    if (k === "log") H.log(words(t));
    else if (k === "toast") H.toast(words(t));
    else if (k === "give" && WORDS.things.some(q => q.id === t)) SAVE.give(t);
  };

  // ---- one step after another, until there is something to wait for
  const step = s => {
    const { stage, live } = now,
      o = thing(s.at(-1)) && !(s[1] !== "say" && s.length < 3) ? s.at(-1) : {},
      task = q => {
        const id = ++now.n;
        // (by name, for whoever only reads)
        stage.start([{ ...q, id }]);
        now.went.push([id, T + (TASKS[q.verb] || (q.secs || 0) + 3)]);
        if (!o.go) now.wait = id;
      };
    const [a, b, c] = s;
    if (a === "shot") {
      if (live) return;
      const who = s.slice(2).filter(x => typeof x === "string"),
        q = { ...(s.length > 3 || thing(s.at(-1)) ? o : {}), kind: b, who };
      if (still.matches) delete q.move;
      stage.shot(q);
      now.hard = 2;
      now.shot = true;
      return;
    }
    if (a === "wait") return task({ what: "wait", secs: b });
    if (a === "sound") return stage.start([{ what: "sound", name: b, ...o }]);
    if (a === "mix") return stage.start([{ what: "mix", level: b, secs: o.secs }]);
    if (a === "prop") return stage.start([{ what: "prop", name: b, thing: c, to: s[3], ...o }]);
    if (a === "glint") {
      const at = sight(b);
      if (at) glints.push({ at, from: T, secs: o.secs || 2.2, times: o.times || 1, c: b3.hex(parseInt((o.colour || "#fff2c0").slice(1), 16)) }); // prettier-ignore
      return;
    }
    if (a === "all") return void (now.all = true);
    if (a === "do") return does(s);
    if (a === "ask") return question(s);
    const who = a;
    if (NOWS.includes(b)) {
      if (b === "at" && live && !stage.gone(who)) return task({ what: "walk", verb: "walkTo", who, to: c });
      const to = ["at", "face", "give"].includes(b) ? { to: c } : b === "wear" ? { model: c } : b === "hold" ? { thing: c } : b === "drop" ? { how: c } : b === "mood" ? { mood: c } : {}; // prettier-ignore
      return stage.start([{ what: b, who, ...o, ...to }]);
    }
    const verb = b;
    if (b === "say") {
      const text = words(c);
      return task({ verb, what: "say", who, text, secs: o.secs || Math.min(7, 1 + text.length * 0.065), how: o.how, voice: o.voice, silent: o.silent, unseen: o.unseen }); // prettier-ignore
    }
    if (b === "walkTo" || b === "runTo") return task({ verb, what: "walk", who, to: c, run: b === "runTo" });
    if (b === "off") return task({ verb, what: "walk", who, off: c, run: !o.walk });
    if (b === "turnTo") return task({ verb, what: "turn", who, to: c });
    if (b === "look") return task({ verb, what: "turn", who, camera: true });
    if (b === "act") return task({ verb, what: "act", who, act: c, secs: o.secs || 2, keep: o.keep });
    const on = typeof c === "string" ? c : undefined;
    return task({ verb, what: "use", who, on, act: b === "sit" ? "sit" : b === "lie" ? "sleep" : undefined });
  };
  const run = () => {
    for (let n = 0; now && n < 200; n++) {
      if (now.ask) return;
      if (now.wait !== null) {
        const w = now.went.find(q => q[0] === now.wait);
        // (too long is too long: it is left where it is)
        if (!now.stage.done(now.wait) && w && T < w[1]) return;
        now.wait = null;
      }
      if (now.all) {
        if (now.went.some(([id, t]) => !now.stage.done(id) && T < t)) return;
        now.all = false;
      }
      const top = now.stack.at(-1);
      if (!top) return over();
      if (top[1] >= top[0].length) {
        now.stack.pop();
        continue;
      }
      step(top[0][top[1]++]);
    }
  };

  // ---- the picture: two bars, how to get on, and what one can answer
  const curtain = on => {
    if (!bars) {
      const el = H.el;
      bars = el("div", "");
      bars.id = "scene";
      bars.append(el("i", ""), el("i", ""), el("div", "answers"), el("button", "skip", ""));
      bars.lastChild.type = "button";
      bars.lastChild.onclick = e => (e.stopPropagation(), leave());
      bars.addEventListener("pointerdown", e => e.target.closest("button") || next());
      document.body.append(bars);
    }
    document.body.classList.toggle("scening", on);
    if (on) bars.firstChild.before(Object.assign(H.el("u", ""), { onanimationend: e => e.target.remove() }));
    bars.lastChild.textContent = "Skip";
    bars.querySelector(".answers").replaceChildren();
  };
  const question = ([, who, text, L]) => {
    const box = bars.querySelector(".answers"),
      say = words(text);
    now.stage.start([{ what: "say", id: ++now.n, who, text: say, secs: 999 }]);
    now.ask = { L, at: 0, from: T };
    box.replaceChildren(
      ...L.map(([t], i) => {
        const b = H.el("button", "", words(t));
        b.type = "button";
        b.onclick = () => answer(i);
        b.onpointerenter = () => light(i);
        return b;
      }),
    );
    light(0);
  };
  const light = i => {
    if (!now || !now.ask) return;
    now.ask.at = i;
    [...bars.querySelectorAll(".answers button")].forEach((b, k) => b.classList.toggle("now", k === i));
  };
  const answer = i => {
    // (the press that brought one here is no answer)
    if (!now || !now.ask || T - now.ask.from < 0.35) return;
    const [t, ...L] = now.ask.L[i];
    S()[now.q.id + "?"] = t;
    now.ask = null;
    bars.querySelector(".answers").replaceChildren();
    SOUND.tap();
    for (const q of H.g.says) q.t = 0;
    now.stack.push([L, 0]);
  };
  // on to the next line: what is being said is said
  const next = () => {
    if (!now || now.live || now.ask || T - now.made < 0.5) return;
    const top = now.stack.at(-1),
      s = top && top[0][top[1] - 1];
    if (now.wait === null || !s || !(s[1] === "say" || s[0] === "wait")) return;
    now.stage.hurry(now.wait);
  };
  const leave = () => {
    if (!now || now.live) return;
    if (asked && T - asked < 2.5) return skip();
    asked = T || 0.001;
    bars.lastChild.textContent = "Again to skip";
  };
  const key = e => {
    if (!now || now.live) return false;
    const k = e.code,
      n = now.ask && now.ask.L.length;
    if (e.repeat) return true;
    if (/^(Escape|Backspace)$/.test(k)) leave();
    else if (n && /^(ArrowUp|ArrowLeft|KeyW|KeyA)$/.test(k)) light((now.ask.at + n - 1) % n);
    else if (n && /^(ArrowDown|ArrowRight|KeyS|KeyD)$/.test(k)) light((now.ask.at + 1) % n);
    else if (n && /^Digit[1-4]$/.test(k) && +k.slice(5) <= n) answer(+k.slice(5) - 1);
    else if (/^(KeyE|Space|Enter)$/.test(k)) n ? answer(now.ask.at) : next();
    e.preventDefault();
    return true;
  };

  // ---- which of them begins
  const middle = q => {
    const i = H.isles.L.find(i => i.id === q.isle);
    return i && q.at ? [i.x + q.at[0], i.z + q.at[1]] : null;
  };
  const may = q => {
    const w = q.when || {};
    if (!q.again && seen(q.id)) return false;
    if (w.hour && ![].concat(w.hour).includes(A.st.tod)) return false;
    if (w.after && ![].concat(w.after).every(seen)) return false;
    if (w.not && [].concat(w.not).some(seen)) return false;
    if (w.said && Object.keys(w.said).some(id => S()[id + "?"] !== w.said[id])) return false;
    return true;
  };
  const about = () => {
    const m = A.st.me;
    for (const q of all.values()) {
      if (!q.when || q.offer) continue;
      const p = middle(q),
        l = q.when.look,
        // (what is seen from afar may be seen from anywhere, unless the scene says from where)
        r = q.when.near || (l ? 1e9 : 40),
        d = p ? Math.hypot(m.x - p[0], m.z - p[1]) : q.isle === "here" ? 0 : 1e9;
      // (again means: when one comes by again)
      if (d > r * 1.6) left.add(q.id);
      if (!free(q) || d > r || !may(q) || (q.again && seen(q.id) && !left.has(q.id)) || !there(q)) {
        stood.delete(q.id);
        continue;
      }
      const secs = l ? (thing(l) && l.secs) || 3 : (q.when.stand ?? 1),
        // (a glance away costs a little of it, and not all)
        t = l && !looks(l) ? Math.max(0, (stood.get(q.id) || 0) - 0.5) : (stood.get(q.id) || 0) + 0.5;
      stood.set(q.id, t);
      if (t < secs) continue;
      stood.clear();
      if (play(q)) return;
    }
  };
  const tick = dt => {
    T += dt;
    if (!now) {
      if ((look -= dt) > 0) return;
      look = 0.5;
      return about();
    }
    now.t += dt;
    try {
      // (whatever is stronger than a scene ends it: the page of the book, a friend who comes, a place away)
      if (AWAY.on || (!now.live && TOGETHER.on()) || now.t > 400) return skip();
      if (
        now.live &&
        now.q.isle !== "here" &&
        Math.hypot(A.st.me.x - middle(now.q)[0], A.st.me.z - middle(now.q)[1]) > 260
      )
        return skip();
      if (asked && T - asked > 2.5) ((asked = 0), (bars.lastChild.textContent = "Skip"));
      now.stage.tick(Math.min(dt, 0.1));
      run();
      if (now) for (const w of now.stage.warned()) LOG.write("scenes", now.q.id + ": " + w);
    } catch (e) {
      broke(e);
    }
  };
  // as a play (core/plays.js) it has the camera and the hands of whoever plays
  const PLAY = {
    get on() {
      return !!now && !now.live;
    },
    start: h => {
      H = h;
      A = h.api;
      for (const q of SCRIPTS) add(q);
    },
    tick,
    // what glints: a star that opens and shuts, as large to the eye however far off it is
    scene: (s, out) => {
      pic = s.cam;
      for (const g of glints) {
        const t = T - g.from,
          u = ((t / g.secs) * g.times) % 1,
          k = Math.sin(Math.PI * Math.min(1, u * 1.6)) ** 3;
        if (t > g.secs || u > 0.625 || k < 0.02) continue;
        const e = pic ? pic.eye : [A.st.me.x, 12, A.st.me.z],
          p = g.at.slice(0, 3),
          far = Math.hypot(p[0] - e[0], p[1] - e[1], p[2] - e[2]),
          w = far * ((s.cam && s.cam.fov) || 0.8) * 0.03 * k,
          side = b3.norm([p[2] - e[2], 0, e[0] - p[0]]);
        out.dot(p, w * 1.5, g.c, 0.75 * k, { s: 0, add: 1 });
        for (const [a, b] of [[1, 0.1], [0.1, 1]]) out.line([p[0] - side[0] * w * 2.6 * a, p[1] - w * 2.6 * b, p[2] - side[2] * w * 2.6 * a], [p[0] + side[0] * w * 2.6 * a, p[1] + w * 2.6 * b, p[2] + side[2] * w * 2.6 * a], w * 0.16, g.c, k); // prettier-ignore
      }
      while (glints.length && T - glints[0].from > glints[0].secs) glints.shift();
    },
    drive: (dx, dz, dt) => {
      if (!PLAY.on) return false;
      if (!A.st.me.onStage) A.go(A.st.me, 0, 0, false, dt);
      return true;
    },
    eye: () => {
      if (!PLAY.on || !now.stage.lens) return null;
      const { eye, to } = now.stage.lens,
        hard = now.hard > 0;
      if (hard) now.hard--;
      return { eye: eye.slice(), to: to.slice(), fov: 0.8, focus: Math.hypot(...[0, 1, 2].map(i => to[i] - eye[i])), at: [eye[0], 0, eye[2]], hard }; // prettier-ignore
    },
    // (for a script)
    get state() {
      return now ? { id: now.q.id, live: now.live, ask: now.ask && now.ask.L.map(o => o[0]), t: now.t } : null;
    },
    offer: () => {},
    stop: () => skip(),
  };
  return Object.assign(PLAY, {
    add,
    check,
    play,
    skip,
    key,
    seen,
    forget: id => {
      for (const k of [id, id + "?"]) delete S()[k];
      H.keep();
    },
    all,
    // what one can begin where one stands: for ui/offers.js
    offers: o => {
      if (!free()) return;
      const m = A.st.me;
      for (const q of all.values()) {
        const p = q.offer && middle(q);
        if (!p || Math.hypot(m.x - p[0], m.z - p[1]) > ((q.when && q.when.near) || 24) || !may(q) || !there(q))
          continue;
        const b = A.st.herd.find(b => b.name === q.cast.find(n => n !== "me") && Math.hypot(b.x - m.x, b.z - m.z) < 30);
        o.act = Object.assign([q.offer, () => play(q)], b ? { on: b } : {});
        return;
      }
    },
  });
})();
PLAYS.add("scene", SCENES);
