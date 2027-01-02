// Who sounds like whom. Whatever is said over a head or in the box is said aloud as well: by everybody who lives here, by friends who typed it, and by whoever an agent thinks for. How a sentence becomes a sound is mouth.js's; here is the voice each of them has, and where it is heard from.
//   TONGUE.say(b, text, {lasts, goes})   b says it. lasts(secs): how long that takes, once it is known; goes(): is it still being said? A voice stops with its words
//   TONGUE.of(b)                         the voice of b, for mouth.js (`who`)
//   TONGUE.mine(v)                       my own, whoever I am (null: theirs). TONGUE.try(b, text, v): how v sounds
//   TONGUE.tick(dt)                      every moment: where they stand now
//   TONGUE.KINDS                         what Settings, Sound offers: in words, in babble, or as small notes (SOUND.talk), as it was before
// A resident has a voice in their who.js, a few islanders in VOICES. Whoever has none gets one out of their name, always the same: those a player made are British, and the others come from all over (Vroku, 2027-01-01: those one can be are British, Slow and Cog American, the rest a mixture). Which of the kinds: S.mix.how in the save. Author: rivet.
"use strict";
const TONGUE = (() => {
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
    KINDS = [
      ["words", "In words"],
      ["babble", "In babble"],
      ["notes", "Small notes"],
    ],
    // Islanders whose voice isn't left to their name. Residents have theirs in their own who.js (`voice`)
    VOICES = {
      echo: { from: "sc", f0: 190, size: 1.12, range: 0.8, speed: 0.94, breath: 0.09 },
      chips: { from: "uk", f0: 124, size: 1.02, range: 1, speed: 1.02, rough: 0.05, chest: 0.5 },
      basalt: { from: "sc", f0: 74, size: 0.86, range: 0.45, speed: 0.82, rough: 0.05, chest: 1 },
      cinder: { from: "au", f0: 168, size: 1.08, range: 1.2, speed: 1 },
      bjorn: { from: "sc", f0: 84, size: 0.88, range: 0.8, speed: 0.92, chest: 0.9 },
    },
    OWN = RESIDENTS.each("voice"),
    ALL = ["uk", "us", "au", "sc"],
    MOST = 4; // (so many at once: a whole beach in full voice is a noise)
  let A = null,
    H = null,
    S = null,
    W = null, // the worker, null before anybody said anything, false where there is none
    n = 0;
  const asked = new Map(), // number: what was asked for
    heard = [], // what sounds now: {b, play, goes}
    made = new Map();
  const of = b => {
    // (somebody's own: of whoever was made, and of a player for themselves, with friends as well)
    const theirs = MADE.voice(b.name),
      me = b === A.st.me ? H.S.mouth : TOGETHER.voiceOf(b);
    if (theirs || me) return theirs || me;
    const own = b.guest ? null : OWN[b.name] || (Object.hasOwn(VOICES, b.name) ? VOICES[b.name] : null);
    if (own) return own;
    const key = b.name + (b.guest ? "*" : "");
    let v = made.get(key);
    if (v) return v;
    let h = 2166136261;
    for (const c of b.name) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
    const at = k => ((h >>> k) & 255) / 255,
      big = clamp((b.size || 16) / 16, 0.55, 2.2);
    v = {
      // (somebody that a player made is a player's)
      from: /^c_/.test(b.name) ? "uk" : ALL[h % 4],
      f0: clamp((105 + 125 * at(4)) / Math.sqrt(big), 62, 290),
      size: clamp((0.96 + 0.2 * at(4)) / big ** 0.3, 0.8, 1.35),
      range: 0.6 + 0.9 * at(9),
      speed: 0.88 + 0.22 * at(14),
      rough: at(20) > 0.7 ? 0.04 : 0.01,
      chest: clamp(0.25 + (big - 1) * 0.6, 0, 1),
      tin: 0,
      breath: at(17) > 0.7 ? 0.08 : 0.03,
    };
    made.set(key, v);
    return v;
  };
  const how = () => (S && S.mix && S.mix.how) || "words";
  const came = (id, pcm) => {
    const q = asked.get(id);
    asked.delete(id);
    if (!q || !pcm.length || !q.goes()) return;
    for (const o of heard) if (o.b === q.b) o.play.stop();
    const play = SOUND.utter(pcm, MOUTH.RATE, where(q.b));
    if (!play) return;
    heard.push({ b: q.b, play, goes: q.goes, lips: pcm.lips, from: performance.now() / 1000, till: performance.now() / 1000 + play.secs }); // prettier-ignore
    q.lasts(play.secs);
  };
  const make = (id, kind, text, who) =>
    kind === "serenade" ? MOUTH.serenade(text, who).pcm : (kind === "babble" ? MOUTH.babble : MOUTH.words)(text, who);
  // something to sing (choir.js): {kind: "sing" or "beatbox", notes, who}. done({pcm, lead}) once it is made
  const made1 = q => (q.notes ? MOUTH[q.kind](q.notes, q.who) : { pcm: make(0, q.kind, q.text, q.who), lead: 0 });
  const sung = new Map(),
    song = (q, done) => {
      const id = ++n,
        w = worker();
      if (!w) return done(made1(q));
      sung.set(id, { q, done });
      w.postMessage(Object.assign({ id }, q));
    };
  const worker = () => {
    if (W !== null) return W;
    try {
      const src = `"use strict";const M=(${MOUTH.make.toString()})();onmessage=e=>{const q=e.data;if(q.list)return M.teach(q.list);let o,lead;try{o=q.notes?M[q.kind](q.notes,q.who):M[q.kind](q.text,q.who);if(o.pcm){lead=o.lead;o=o.pcm}}catch(x){o=new Float32Array(0)}postMessage({id:q.id,o,lead,lips:o.lips},[o.buffer])}`,
        at = URL.createObjectURL(new Blob([src], { type: "text/javascript" }));
      W = new Worker(at);
      URL.revokeObjectURL(at);
      W.onmessage = e => {
        if (e.data.lips) e.data.o.lips = e.data.lips;
        const s = sung.get(e.data.id);
        if (!s) return came(e.data.id, e.data.o);
        sung.delete(e.data.id);
        s.done({ pcm: e.data.o, lead: e.data.lead || 0 });
      };
      // (where a page may have no worker: what was asked for is made here, and nobody is left without a voice)
      W.onerror = () => {
        W = false;
        MOUTH.teach(SAYINGS);
        for (const [id, q] of [...asked]) came(id, make(id, q.kind, q.text, q.who));
        for (const { q, done } of sung.values()) done(made1(q));
        sung.clear();
      };
      W.postMessage({ list: SAYINGS });
    } catch (e) {
      W = false;
      MOUTH.teach(SAYINGS);
    }
    return W;
  };
  // how loud, and from which side: by where they stand and how the picture is turned
  const from = b => {
    // (on a stage it is the camera that listens: people/stage.js)
    if (b.heard) return { vol: b.heard.vol * Math.min(1.25, b.loud || 1), pan: b.heard.pan };
    const m = A.st.me;
    if (b === m) return { vol: 0.75 * Math.min(1.25, b.loud || 1), pan: 0 };
    const x = b.x - m.x,
      z = b.z - m.z,
      l = Math.hypot(x, z),
      a = A.st.yaw;
    return {
      // (a shout is heard from further off, and a whisper only close by)
      vol: clamp(1 - l / (110 * (b.loud || 1)), 0, 1) ** 1.7 * Math.min(1.25, b.loud || 1),
      pan: l < 2 ? 0 : clamp(((x * Math.cos(a) - z * Math.sin(a)) / l) * Math.min(1, l / 14) * 0.75, -0.75, 0.75),
    };
  };
  const where = b => {
    const q = from(b);
    // (and whoever is speaking already steps back)
    return VOICE.room > 0.01 ? { vol: q.vol * (1 - 0.72 * VOICE.room), pan: q.pan } : q;
  };
  const say = (b, text, { lasts = secs => {}, goes = () => true } = {}) => {
    const kind = how();
    if (!SOUND.live) return;
    // (during a cutscene those who aren't in it are quiet: people/stage.js)
    if (window.STAGE && STAGE.hushes(b)) return;
    if (kind === "notes") return SOUND.talk(b, text);
    const t = String(text).trim(),
      whole = t.replace(/[^\p{L}]/gu, ""),
      // (in brackets it is whispered, and IN CAPITALS it is shouted)
      hush = /^\(.*\)[.!?]?$/s.test(t),
      // (Bobobson writes like that and means nothing by it: whoever lives here shouts with a ! and not without)
      loud = b === A.st.me || b.held || TOGETHER.isPerson(b) || /!/.test(t),
      shout = !hush && loud && whole.length > 3 && /\p{Lu}/u.test(whole) && whole === whole.toUpperCase();
    // (tone: how this one is to be said, if somebody directs it)
    const w0 = b.tone ? { ...of(b), ...b.tone } : of(b),
      who = hush ? { ...w0, air: 1, speed: (w0.speed || 1) * 0.94 } : shout ? { ...w0, f0: (w0.f0 || 128) * 1.26, range: (w0.range || 1) * 1.4, breath: 0.02, rough: (w0.rough || 0) + 0.02 } : w0; // prettier-ignore
    b.loud = b.tone && b.tone.loud ? b.tone.loud : hush ? 0.55 : shout ? 1.5 : 1;
    const { vol } = where(b);
    if (vol < 0.03) return;
    // (real people are talking: nobody who lives here begins to chatter over them, unless it is to me. It can still be read)
    if (VOICE.busy && b !== A.st.me && !b.held && !TOGETHER.isPerson(b) && !MOMENTS.with(b)) return;
    // (the furthest off of too many is not heard: they can be read)
    const now = heard.filter(o => !o.play.over);
    if (now.length + asked.size >= MOST) {
      const far = now.filter(o => o.b !== A.st.me).sort((p, q) => where(p.b).vol - where(q.b).vol)[0];
      if (!far || where(far.b).vol > vol) return;
      far.play.stop();
    }
    // (what begins with a note, or with ~, is sung)
    const q = {
        b,
        at: performance.now(),
        text: shout ? t.toLowerCase() : t,
        kind: /^[♪♫~]/.test(t) ? "serenade" : kind,
        who,
        lasts,
        goes,
      },
      id = ++n;
    // (said again before it was even ready: only the last counts)
    for (const [k, o] of asked) if (o.b === b) asked.delete(k);
    asked.set(id, q);
    const w = worker();
    if (w) w.postMessage({ id, kind: q.kind, text: q.text, who: q.who });
    else came(id, make(id, q.kind, q.text, q.who));
  };
  // a voice that is being chosen (voicebox.js), said right here whoever's it is, or with no text sung
  const TRY = [[0, 0.5, 0, "Hoo-"], [0.5, 0.9, 7, "ray,"], [1.6, 0.4, 7, "up"], [2, 0.4, 5, "she"], [2.4, 0.4, 4, "ris-"], [2.8, 1.3, 0, "es!"]]; // prettier-ignore
  let trying = null;
  const attempt = (b, text, who) => {
    if (!SOUND.live) return;
    for (const o of heard) o.play.stop();
    if (trying) trying.stop();
    const id = (attempt.n = (attempt.n || 0) + 1),
      on = pcm => {
        if (attempt.n === id && pcm.length) trying = SOUND.utter(pcm, MOUTH.RATE, { vol: 0.75, pan: 0 });
      };
    if (text !== null) return song({ kind: how() === "babble" ? "babble" : "words", text, who }, r => on(r.pcm));
    const p = Math.round(69 + 12 * Math.log2(who.f0 / 440)) + 3;
    song({ kind: "sing", who, notes: TRY.map(([t, d, n, w]) => ({ t, d, p: p + n, v: 0.8, w: w.replace(/[,!]/g, "") })) }, r => on(r.pcm)); // prettier-ignore
  };
  const tick = () => {
    // (what hasn't come after some seconds isn't coming: nobody waits for it, and it takes up nobody's place)
    for (const [k, q] of asked) if (performance.now() - q.at > 6000) asked.delete(k);
    for (let i = heard.length - 1; i >= 0; i--) {
      const o = heard[i];
      if (o.play.over) heard.splice(i, 1);
      else if (!o.goes()) o.play.stop();
      else o.play.at(where(o.b));
    }
  };
  // mouths open as what is said has it, and a head goes with it a little
  const LOOK = ["", "mumble", "talk", "wow"];
  const scene = s => {
    const now = performance.now() / 1000;
    for (const o of heard) {
      if (!o.lips || o.play.over || !HD_MONS[o.b.name]) continue;
      const m = s.mons.find(q => q.who === o.b.id && q.name === o.b.name),
        l = o.lips[Math.floor((now - o.from) * 20)] || 0;
      if (!m || !m.pose || m.pose.look === "sleep") continue;
      if (l) m.pose = Object.assign({}, m.pose, { look: LOOK[l] });
      const I = b3Limbs(o.b.name);
      o.up = (o.up || 0) + ((l > 1 ? 0.22 : 0) - (o.up || 0)) * 0.35;
      if (I.head < 0 || !m.pose.L || o.up < 0.01) continue;
      m.pose = Object.assign({}, m.pose, { L: m.pose.L.slice() });
      for (const j of [I.head, ...I.kids[I.head]]) m.pose.L[j] = Object.assign({}, m.pose.L[j], { o: [m.pose.L[j].o[0], m.pose.L[j].o[1] + o.up, m.pose.L[j].o[2]] }); // prettier-ignore
    }
  };
  return {
    KINDS,
    VOICES,
    // does anybody of them sound just now?
    get sounds() {
      return heard.some(o => !o.play.over);
    },
    start: h => {
      H = h;
      A = h.api;
      S = h.S;
      if (H.S.mouth) H.S.mouth = MOUTH.clean(H.S.mouth);
    },
    // for how many seconds b will speak yet, or 0. Whoever answers waits for that
    left: b => {
      for (const q of asked.values()) if (q.b === b) return 0.6;
      const o = heard.find(o => o.b === b && !o.play.over);
      return o ? Math.max(0, o.till - performance.now() / 1000) : 0;
    },
    // mine, whoever I am; null for theirs
    mine: v => {
      if (v === undefined) return H.S.mouth || null;
      H.S.mouth = v ? MOUTH.clean(v) : undefined;
      TOGETHER.again();
    },
    try: attempt,
    of,
    say,
    song,
    tick,
    scene,
    get state() {
      return { heard, asked, how: how(), worker: W };
    },
  };
})();
