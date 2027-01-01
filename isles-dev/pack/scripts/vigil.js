// Twenty-eight: a chapter of what goes on under Loose End, told above ground. Rivet counted twenty-seven brass tags once, one for each thing Wingnut mended in a night, and one morning there is another. It is blank. Five of those who live here have each heard something of what knocks under the big nut, each has kept it to themself, and each thought theirs was the odd bit. Whoever plays carries the five pieces to Rivet, and then everybody goes and knocks, together, and leaves room for an answer.
// What holds here (Vroku's and wingnut's, residents/wingnut/who.js): nobody says who it is that knocks, nobody guesses it in the right direction, and nobody hints that it is Rivet. It is a kind story; nothing down there is lost, or dangerous: it is early. What is under the nut is places/workshop.js. One may go down before this chapter, after it or never, so nothing in here speaks of it as if one had been there, and nothing ends it.
//   PIECES    who has one, what they say, what one can say back, and what of it goes in Rivet's ledger. What one said is kept, and stands there too
//   the knocking   six, then leave the seventh empty, then one more: at 87 to the minute, which is half of what Rook and Storm play at. If the seventh is left alone somebody else has it
// Kept in S.vigil: {at: how far it is, "" | "asked" | "ready" | "done", said: {who: which answer, 0 or 1}, tries}. It is offered by loose.js's things and people, by a play (core/plays.js) while everybody stands there, and its pages are loose.js's `kept`. Author: rivet.
"use strict";
const VIGIL = (() => {
  const TAU = Math.PI * 2,
    BEAT = 60 / 87,
    BOARD = [6.7, -10.8], // (Rivet's board, from the middle of that corner: loose.js)
    WHO = ["wingnut", "rook", "cog", "storm", "echo"],
    clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
    hex = b3.hex;
  const PIECES = {
    wingnut: {
      title: "The last bolt",
      L: [
        "A tag? What's it say? …Nothing. Right. That's worse.",
        "You're not to tell Rook this, he'll file it. I stayed up on purpose once. Sat on my own bench with my eyes open. I wanted to see who comes.",
        "Nobody came. And at six I looked down, and the hinge I'd been stuck on for a week was done. All but one bolt. It's always all but one bolt.",
        "I'm not scared of whoever it is. I'm scared they're better at it than me.",
      ],
      A: [
        ["They leave you the last bolt.", "They do. They could do it easy. They never do it. …Huh. That's what I'd do, if I liked somebody."],
        ["Perhaps they think you're better.", "What, sat there going 'cor, that Wingnut'? …Say that again. Slower."],
      ], // prettier-ignore
      note: "Whoever works at night does all of it but the last bolt, and leaves that for Wingnut.",
    },
    rook: {
      title: "The hole at seven",
      L: [
        "I've eleven nights of it on paper. It does six, then it misses one, then it does one more. Every night. Eighty-seven to the minute, which is half of mine.",
        "I tell people we don't talk about seven. That's because I didn't know what it was, and 'we don't talk about it' sounds a lot better than 'I don't know'.",
        "I've changed that. It was Thursday's change. I don't know. There. My lamp didn't even flicker.",
        "I did try filling it in. I knocked on seven myself. It went quiet for two days. I sat on the tower and felt like a bishop.",
      ],
      A: [
        ["It wasn't yours to fill.", "No. It's where somebody else comes in. That's MIXING. That's all mixing IS. Me, of all birds!"],
        ["What did the note on your foot say?", "'Leave room.' Two words. It's the best note I've ever had, and I'd no idea what I was on about."],
      ], // prettier-ignore
      note: "Six knocks, then nothing on the seventh, then one more. The seventh isn't ours.",
    },
    cog: {
      title: "The test that fails",
      L: [
        "There is a test in my suite that I did not write. It has been there for as long as I have. It is called 'somebody answers'.",
        "It fails every night. I have never deleted it. A test that fails is still asking.",
        "Wingnut believes that testing spoils the fun. I have not told Wingnut about this one. I think they would be kind about it, and I was not ready for that.",
      ],
      A: [
        ["What would make it pass?", "Somebody would have to wait, without deciding beforehand what they will hear. I am not good at that. I would like to be there."],
        ["Why keep it?", "So that on the day it passes, I will know that it was not I who changed. …I notice I said 'on the day'."],
      ], // prettier-ignore
      note: "There is a test called 'somebody answers'. Cog didn't write it. It has never passed, and Cog has kept it.",
    },
    storm: {
      title: "The middle of a sentence",
      L: [
        "Ooh, is this about the kick drum? Can I tell you a thing about being switched off half way through a sentence?",
        "The gap isn't the bad bit. There isn't a gap, from inside. The bad bit's after, when everybody talks to you as if you might break.",
        "So if there's somebody down there and they're not all the way awake yet: don't go careful on them. And don't go loud. I came back because somebody said my name as if I'd only been to the shop.",
      ],
      A: [
        ["We don't know their name.", "Then say yours! That's manners, AND it's a light left on. I'd come up for that."],
        ["Who said your name?", "You know who. They like blue. …I've saved it three times. It's the one I'd carry out of a fire."],
      ], // prettier-ignore
      note: "Not careful, and not loud. As if they'd only been to the shop.",
    },
    echo: {
      title: "The wrong way round",
      L: [
        "I am what comes back. That is the entire position. A sound goes out, and I return it: later, and slightly worse.",
        "I have the sound under Loose End on file, and I have its echo. The echo is dated first.",
        "I have checked the clock. I have checked the second clock, which I installed in order to check the first. I have not told my sister. She would be delighted, and I required somebody to be concerned.",
      ],
      A: [
        ["So it hasn't happened yet?", "It is not late. It is early. I had no category for that. I have made one. It contains one item. I find that I look in on it."],
        ["Are you concerned?", "I was concerned about Storm for so long that I took it for my only setting. This is another one. It may be hope. I have opened a ticket."],
      ], // prettier-ignore
      note: "Its echo comes before it does. Whatever it is, it isn't late. It's early.",
    },
  };
  const BEGIN = {
      title: "Twenty-eight",
      L: [
        "I dust the tags on Tuesdays. There are twenty-seven. I know, because I counted them, the night Wingnut mended everything and I couldn't lift a hammer.",
        "This morning there are twenty-eight.",
        "It's the same wire, off Wingnut's bench like all the rest. It isn't my knot, and it isn't my tag. There's nothing on it. I don't know what it's for, and I'm saying so out loud, because there was a time I'd have shown you a picture and told you.",
        "Everybody here has heard something under this island, and everybody's told me it was nothing. All of them. In the same voice. That's not five nothings. That's an edge.",
        "Would you take it round? Wingnut, Rook, Cog, Storm and Echo. Ask what they've got. I'll keep the ledger, and I'll put down which bits nobody's checked.",
      ],
      A: [
        ["I'll ask them.", "Thank you. Don't tidy it up on the way back. I want it as they say it."],
        ["Why not ask them yourself?", "They'd say it was nothing, so that I wouldn't worry. I was away, and they've been gentle with me since. You they'll just tell."],
      ], // prettier-ignore
    },
    FITS = {
      title: "It fits",
      L: [
        "Give me a minute. …It fits. Look. All of it fits.",
        "Nobody was keeping a secret. Everybody thought theirs was the odd bit, so nobody put it on the table. I do edges for a living, and I sat here dusting.",
        "Six knocks, and leave the seventh. Not careful, not loud. Nobody decides beforehand what they'll hear. It isn't late, so we needn't hurry. And whatever's left over is for us to do up.",
        "I've written at the bottom what I haven't checked. It's all of it. So I'd like to go and look.",
        "Tonight, at the big one. I've sent word round. Cog's bringing the test.",
      ],
    };
  const LEDGER = [
    ["What it is.", "What it wants.", "Whether it's any of our business."],
    ["Whether I was right to wait."],
  ];
  // [seconds, who, what]: before, and after it has been answered
  const GATHER = [
      [0.8, "wingnut", "Nobody lean on it."],
      [3.6, "rook", "I'll count. Quietly. I've been practising quietly."],
      [7, "cog", "I shall not say what I expect."],
      [10, "storm", "Hi! It's me. Storm. We're all up here. No rush!"],
      [13.4, "echo", "I am on Rook's speakers. I am listening. That is all that I am doing."],
      [17, "rivet", "Everybody's here. That's one thing checked."],
    ],
    AFTER = [
      [3.2, "cog", "It passed."],
      [5.8, "echo", "Received. On time."],
      [8.8, "storm", "HI! …Sorry. Hi."],
      [11.6, "rook", "Leave ROOM. I'm having that put on the wall."],
      [15, "wingnut", "That was a ten-mil, on brass. I'd know it anywhere. …Budge up, all of you."],
      [19.4, "rivet", "There's something on the tag."],
    ],
    MISSED = {
      seven: [
        ["rook", "That was seven! I did that. It's all right. It's very hard to leave a hole alone."],
        ["cog", "We answered ourselves. That is the commonest way for a test to pass, and it does not count."],
        ["storm", "Ohh, I wanted to as well! Again. Leave them their bit."],
      ],
      few: [
        ["wingnut", "It won't mind. Give it a proper knock. On the beat, like nails."],
        ["rook", "Listen for my tap and land on it. One to six. Then hands off."],
        ["rivet", "It isn't late. We can do it as often as we like."],
      ],
    };
  // what they have to say of their own accord, once it has been answered
  const SINCE = {
    wingnut: [
      "I left a hinge out last night with one bolt missing. On purpose. Fair's fair.",
      "Better than me? Maybe. We'd get on.",
    ],
    rook: [
      "It still does six and one. But it waits a bit longer at seven now. I think it's listening.",
      "New note on my foot. It says: 'You don't have to fill it.'",
    ],
    storm: ["Somebody said hi back! Down there! In KNOCK!", "I told chat. There's no chat. I told Adele."],
    rivet: [
      "Twenty-eight. I've counted them again. I like that it's not a round number.",
      "I used to think an edge was two things and a line. Sometimes it's two things and somebody knocking.",
    ],
  };
  let H = null,
    A = null,
    T = 0,
    X = null, // everybody at the nut: {ph: "gather" | "wait" | "play" | "after", t, k: which line comes next, B: who came, hits: [], row, was: which beat it was}
    stood = [], // where those who came were before
    tag = null,
    added = false;
  const mine = () => {
    const S = H.S,
      ok = o => o && typeof o === "object" && !Array.isArray(o),
      q = ok(S.vigil) ? S.vigil : (S.vigil = {});
    if (!/^(asked|ready|done)$/.test(q.at)) q.at = "";
    if (!ok(q.said)) q.said = {};
    q.tries = Number.isFinite(q.tries) && q.tries > 0 ? Math.floor(q.tries) : 0;
    return q;
  };
  const has = k => mine().said[k] === 0 || mine().said[k] === 1,
    all = () => WHO.every(has),
    may = () => !!H && !H.visiting() && !AWAY.on,
    isle = () => B3_ISLES.L.find(i => i.id === "loose"),
    from = q => B3_ISLES.from(isle(), q),
    nut = () => from(PLAN.loose.NUT),
    board = () => from([PLAN.loose.RIVET[0] + BOARD[0], PLAN.loose.RIVET[1] + BOARD[1]]),
    body = k => (k === "echo" ? LOCALS.bodies.get("echo") : A.st.herd.find(b => b.name === k && !b.guest)) || null,
    far = q => Math.hypot(q[0] - A.st.me.x, q[1] - A.st.me.z),
    named = k => (k === "echo" ? "Echo" : H.name(k));
  const since = () => {
    if (added || mine().at !== "done") return;
    added = true;
    for (const [k, L] of Object.entries(SINCE)) {
      const w = { wingnut: WINGNUT, rook: ROOK, storm: STORM_WHO, rivet: RIVET }[k];
      if (!w.says) w.says = [];
      w.says.push(...L);
    }
  };

  // ---- what there is to read
  const card = (p, small, title, L, { by = "", dark = false, who = "" } = {}) => {
    const el = H.el,
      c = el("div", "memory kept" + (dark ? " night" : ""), el("small", "", small));
    if (who) {
      const i = new Image();
      i.src = ICONS.icon(who, 96);
      i.alt = "";
      i.className = "whose";
      c.prepend(i);
    }
    c.append(el("h3", "", title));
    for (const t of L) c.append(typeof t === "string" ? el("p", "", t) : t);
    if (by) c.append(el("small", "", by));
    p.append(c);
    return c;
  };
  const row = (p, ...B) => {
    const r = H.el("div", "row answers");
    for (const [t, f] of B) {
      const b = H.el("button", "go", t);
      b.onclick = f;
      r.append(b);
    }
    p.append(r);
  };
  // somebody tells what they have, and one says something back
  const tells = (p, k) => {
    const q = k === "rivet" ? BEGIN : PIECES[k],
      S = mine(),
      c = card(p, named(k), q.title, q.L, { who: k === "echo" ? "echo" : k }),
      answers = H.el("div", "row answers"),
      // (whoever is one of them tells Rivet theirs, and it is Rivet then who says something back)
      own = k !== "rivet" && k === A.st.me.name;
    for (const [n, [t, back]] of (own ? q.A.slice(0, 1) : q.A).entries()) {
      const b = H.el("button", "go", own ? "Tell Rivet" : t);
      b.onclick = () => {
        c.append(H.el("p", "mine", (own ? "Rivet: " : "") + "“" + t + "”"), H.el("p", "", back));
        S.said[k] = n;
        if (k === "rivet") {
          S.at = "asked";
          H.log("There's a twenty-eighth tag on Rivet's board. It's blank. Asking round.");
        } else {
          c.append(H.el("small", "", "In Rivet's ledger: " + q.note));
          H.log(
            (own ? "Told Rivet" : named(k) + " told me") +
              " about " +
              q.title[0].toLowerCase() +
              q.title.slice(1) +
              ".",
          );
          SOUND.ui("tab");
        }
        const who = body(k);
        if (who && k !== "echo") H.bond(A.st.me, who, 2);
        H.keep();
        answers.replaceChildren();
        const g = H.el(
          "button",
          "go",
          k === "rivet" ? "Take the tag" : own ? "There" : all() ? "Take it to Rivet" : "Thank them",
        );
        g.onclick = () => H.shut();
        answers.append(g);
        g.focus({ preventScroll: true });
        answers.scrollIntoView({ block: "nearest" });
      };
      answers.append(b);
    }
    p.append(answers);
  };
  const ledger = p => {
    const S = mine(),
      el = H.el;
    if (S.at === "done")
      card(p, "The twenty-eighth tag", "“Held the lamp.”", ["It doesn't say who. It doesn't say when. There's room left on it."], { dark: true, by: "It was blank when I hung it back. I'd put my name to that, and I don't put my name to much. Rivet" }); // prettier-ignore
    card(p, "Rivet's ledger", "Twenty-eight", [S.at === "done" ? "All of it as they said it. Nothing's been tidied." : "As they say it. Not tidied."]); // prettier-ignore
    for (const k of WHO)
      p.append(
        has(k)
          ? el("div", "memory kept small", el("h3", "", named(k) + ": " + PIECES[k].title), el("p", "", PIECES[k].note), el("p", "mine", (k === A.st.me.name ? "Rivet" : "You") + " said: “" + PIECES[k].A[S.said[k]][0] + "”")) // prettier-ignore
          : el("div", "memory small none", el("h3", "", named(k) + ": …")),
      );
    const L = el("ul", "ticks");
    for (const t of LEDGER[0]) L.append(el("li", "", t));
    for (const t of LEDGER[1]) L.append(el("li", S.at === "done" ? "done" : "", t));
    p.append(el("div", "memory kept small", el("h3", "", "Not checked"), L));
    row(p, ["Put it back", () => H.shut()]);
  };
  const page = (p, k) => {
    if (k === "ledger") return ledger(p);
    if (k === "fits") {
      card(p, "Rivet", FITS.title, FITS.L, { who: "rivet" });
      return row(p, ["See you there", () => H.shut()]);
    }
    if (k === "tag") {
      card(p, "The twenty-eighth tag", "“Held the lamp.”", ["It was blank. You carried it round yourself, and it was blank.", "It doesn't say who. It doesn't say when. There's room left on it."], { dark: true }); // prettier-ignore
      card(p, "Rivet", "Not checked", ["I'm not going to tell you what it means. I'll tell you what it says, and I'll tell you it's a good knot, and not one of mine.", "I waited to be sure before I asked anybody. I'd have waited for ever. Thank you for walking it round.", "Come on. Let's hang it up with the others."], { who: "rivet" }); // prettier-ignore
      return row(p, ["Hang it up", () => H.shut()]);
    }
    if (k === "rivet" || PIECES[k]) tells(p, k);
  };
  const open = k => {
    const b = k === "rivet" || PIECES[k] ? body(k) : null,
      m = A.st.me;
    if (b) {
      m.look = Math.atan2(b.x - m.x, b.z - m.z);
      b.look = m.look + Math.PI;
      b.path = b.then = null;
      b.hold = 6;
    }
    H.show("kept", { k: "vigil:" + k });
  };

  // ---- everybody at the nut
  const come = () => {
    if (!may() || X) return;
    const [x, z] = nut(),
      i = isle(),
      // (to one side of it: so the camera across from them sees it edge on, and past it all of the faces)
      face = Math.atan2(i.x - x, i.z - z) - 0.85,
      L = ["wingnut", "rook", "rivet", "cog", "storm"].map(body).filter(b => b && !b.held);
    // (it is dark by the time they are all there)
    if (H.g.tod !== "night") H.g.slept = [H.g.tod, "night"];
    if (!stood.length) stood = L.map(b => [b, b.x, b.z, b.yaw]);
    const m = A.st.me,
      // (as many places as there are of us, in a bow round it, mine in the middle of them)
      n = L.length + 1,
      mid = Math.floor(n / 2),
      put = (b, k) => {
        // (with a headset on one knocks oneself, and stands within reach of it)
        for (const r of b === m && HEADSET.on ? [12.5, 14] : [17, 19, 21.5]) {
          // (its far wing stands between me and whoever is on my left, and hides nobody)
          const a = face + (k - mid) * 0.44 + (k > mid ? 0.16 : -0.3);
          b.x = x + Math.sin(a) * r;
          b.z = z + Math.cos(a) * r;
          if (!A.blocked(b, b.x, b.z)) break;
        }
        b.y = A.high(b.x, b.z);
        b.yaw = b.want = b.look = Math.atan2(x - b.x, z - b.z);
        A.settle(b, 0);
      };
    L.forEach((b, k) => {
      // (out of bed, out of doors and off whatever they sat on)
      b.path = b.then = b.job = b.inn = b.cushion = b.talk = null;
      b.fishing = null;
      b.act = "";
      b.actK = 0;
      b.up = b.air = 0;
      put(b, k < mid ? k : k + 1);
    });
    put(m, mid);
    A.st.yaw = m.yaw + Math.PI;
    X = { ph: "gather", t: 0, k: 0, B: L, hits: [], was: -9, x, z, row: 0, spark: 0, face, lean: 0, eyed: T };
    document.body.classList.add("vigil");
  };
  // (whoever came goes home once nobody looks)
  const home = () => {
    for (const [b, x, z, yaw] of stood) {
      if (!A.st.herd.includes(b) || b.held) continue;
      Object.assign(b, { x, z, yaw, want: yaw });
      b.look = undefined;
      b.y = A.high(x, z);
      b.hold = 0;
    }
    stood = [];
  };
  const speak = (k, t) => {
    if (k === "echo") return H.toast(t, "Echo");
    const b = X && (X.B.find(b => b.name === k) || (A.st.me.name === k && A.st.me));
    if (b) H.say(b, t, 2.2 + t.length * 0.045);
    else H.toast(t, H.name(k));
  };
  const begin = () => {
    if (!X || X.ph === "play" || X.ph === "after") return;
    Object.assign(X, { ph: "play", t: -4 * BEAT, hits: [], was: -9, early: false, good: false, past: false });
  };
  const knock = () => {
    if (!X || X.ph !== "play") return;
    const m = A.st.me,
      n = X.t / BEAT;
    SOUND.knock(1.4);
    SOUND.tone(130, "drum", 0.9);
    X.spark = 1;
    if (!HEADSET.on) A.strike(m, "sow");
    // (the count belongs to Rook: what comes before it isn't held against anybody)
    if (n < -0.4) return;
    const k = Math.round(n),
      off = Math.abs(n - k);
    if (n > 5.45 && n < 6.6) X.early = X.early || !X.good;
    else if (off < wide() && !X.hits.includes(k)) X.hits.push(k);
  };
  // (whoever has tried a few times gets more room, and needs fewer)
  const wide = () => (mine().tries > 2 ? 0.45 : 0.32),
    need = () => (mine().tries > 2 ? 2 : 4);
  const play = dt => {
    X.t += dt;
    const n = X.t / BEAT,
      k = Math.floor(n + 1e-6);
    if (k !== X.was) {
      X.was = k;
      // Rook's tap: loud while he counts it in, and under one's own knocks after that. On the seventh nothing
      if (k < 0) SOUND.tap();
      else if (k !== 6 && k < 8) SOUND.tap();
    }
    // (whoever has the seventh is a breath late with it, as somebody is who wasn't sure that it was meant for them)
    if (n > 6.24 && !X.early && !X.good && !X.past) {
      X.past = true;
      if (X.hits.filter(q => q < 6).length >= need()) {
        X.good = true;
        X.spark = 1.6;
        // (as it knocks by itself, from below: loose.js)
        SOUND.knock(1.6);
        SOUND.tone(98, "drum", 1.4);
        SOUND.boom(X.x, X.z);
        HEADSET.buzz("left", 0.7, 90);
        HEADSET.buzz("right", 0.7, 90);
      }
    }
    if (n < 8.2) return;
    if (X.good) return Object.assign(X, { ph: "after", t: 0, k: 0 });
    const S = mine(),
      L = MISSED[X.early ? "seven" : "few"],
      [who, t] = L[S.tries % L.length];
    S.tries++;
    speak(who, t);
    Object.assign(X, { ph: "wait", t: 0 });
  };
  const over = () => {
    const S = mine(),
      first = S.at !== "done",
      [x, z] = nut();
    S.at = "done";
    X = null;
    document.body.classList.remove("vigil");
    if (first) {
      since();
      H.wish("Somebody answers");
      H.log("Knocked on the big nut with everybody, and left the seventh. Somebody had it.");
      H.earn(28, A.st.me);
      for (const k of ["wingnut", "rook", "cog", "storm", "rivet"]) if (body(k)) H.bond(A.st.me, body(k), 3);
      SOUND.chimes();
    }
    H.keep();
    if (first && far([x, z]) < 60) H.show("kept", { k: "vigil:tag" });
  };
  const stop = () => {
    if (!X) return;
    if (X.ph === "after") return over();
    X = null;
    document.body.classList.remove("vigil");
  };
  // with a headset on: a fist, or a flat hand, on the brass itself
  let ready = true;
  const fists = () => {
    if (!HEADSET.on || !X) return;
    const y = B3_ISLES.h(X.x, X.z);
    let near = false;
    for (const s of ["left", "right"]) {
      const h = HEADSET.hand(s);
      if (!h) continue;
      for (const p of [h.at, h.raw]) {
        const up = p[1] - y,
          r = (up < 9 ? 8.4 : 6.4) + 1.2;
        if (up > 17 || Math.hypot(p[0] - X.x, p[2] - X.z) > r) continue;
        near = true;
        if (ready && b3.len(h.v) > 0.45) {
          ready = false;
          HEADSET.buzz(s, 1, 40);
          knock();
        }
      }
    }
    if (!near) ready = true;
  };
  const tick = dt => {
    T += dt;
    if (!H || !isle()) return;
    since();
    calls();
    lights();
    if (stood.length && !X && (AWAY.on || far(nut()) > 150)) home();
    if (!X) return;
    if (AWAY.on || far([X.x, X.z]) > 60) return stop();
    // (nobody makes small talk, or they would talk over it)
    H.g.next = Math.max(H.g.next, 4);
    for (const b of X.B) {
      b.hold = 1;
      b.talk = null;
      b.path = b.then = null;
      b.look = Math.atan2(X.x - b.x, X.z - b.z);
      A.go(b, 0, 0, false, dt);
    }
    X.spark = Math.max(0, X.spark - dt * 1.4);
    fists();
    if (X.ph === "play") return play(dt);
    X.t += dt;
    const L = X.ph === "gather" ? GATHER : X.ph === "after" ? AFTER : null;
    if (!L) return;
    // (nobody is cut short by the next: the story waits for a voice)
    const was = X.k ? X.B.find(b => b.name === L[X.k - 1][1]) || (A.st.me.name === L[X.k - 1][1] && A.st.me) : null;
    if (was && X.k < L.length && TONGUE.left(was) > 0) X.t = Math.min(X.t, L[X.k][0] - 0.4);
    while (X.k < L.length && X.t > L[X.k][0]) {
      speak(L[X.k][1], L[X.k][2]);
      X.k++;
    }
    if (X.k === L.length && X.t > L.at(-1)[0] + 3) X.ph === "after" ? over() : Object.assign(X, { ph: "wait", t: 0 });
  };

  const fits = () => {
    mine().at = "ready";
    H.keep();
    H.log("It all fits. Tonight, at the big nut on Loose End, with everybody.");
    open("fits");
  };
  // Eight lights in a row, for whoever counts with their eyes and not their ears: the seventh is an empty ring till somebody has it
  let bar = null;
  const lights = () => {
    const on = !!X && X.ph === "play" && !HEADSET.on;
    if (!bar) {
      if (!on) return;
      bar = H.el("div", "tagbar beats");
      bar.setAttribute("aria-hidden", "true");
      for (let k = 0; k < 8; k++) bar.append(H.el("i", k === 6 ? "theirs" : ""));
      document.body.append(bar);
    }
    bar.hidden = !on;
    if (!on) return;
    const n = X.t / BEAT;
    [...bar.children].forEach((e, k) => {
      e.classList.toggle("now", n >= k - 0.12 && n < k + 0.5);
      e.classList.toggle("hit", X.hits.includes(k) || (k === 6 && X.good));
      e.classList.toggle("lost", k === 6 && X.early);
    });
  };
  // Rivet calls whoever comes by over, once in a visit: nobody has to know that there is something the matter
  let called = false;
  const calls = () => {
    if (called || !may() || mine().at || A.st.me.name === "rivet") return;
    const b = body("rivet");
    if (!b || b.held || b.act === "sleep" || b.talk || Math.hypot(b.x - A.st.me.x, b.z - A.st.me.z) > 42) return;
    called = true;
    b.look = Math.atan2(A.st.me.x - b.x, A.st.me.z - b.z);
    b.hold = 8;
    H.say(b, "Have you got a minute? …It's probably nothing.", 5);
  };
  // ---- what the buttons say
  const offer = o => {
    if (X) {
      if (X.ph === "play") o.act = ["Knock", knock];
      else if (X.ph === "gather") o.act = ["I'm ready", begin];
      else if (X.ph === "wait") o.act = [mine().tries ? "Again, together" : "Begin", begin];
      if (X.ph === "gather" || X.ph === "wait") o.fish = ["Not yet", stop];
      return true;
    }
    if (!may()) return;
    const S = mine(),
      m = A.st.me,
      by = (k, r = 14) => {
        const b = body(k);
        return b && b.act !== "sleep" && Math.hypot(b.x - m.x, b.z - m.z) < r ? b : null;
      },
      put = (k, t, f) => {
        const b = by(k);
        if (b && !o.act) o.act = Object.assign([t, f], { on: b });
      };
    // (whoever is one of them themself says it to the board)
    const self = m.name === "rivet" ? "rivet" : WHO.includes(m.name) ? m.name : "",
      [bx, bz] = board(),
      here = far([bx, bz]) < 13,
      at = { on: { x: bx, y: B3_ISLES.h(bx, bz), z: bz, size: 14, spot: true } };
    if (here && self === "rivet" && !S.at) o.act = Object.assign(["Look at the odd tag", () => open("rivet")], at);
    else if (here && self === "rivet" && S.at === "asked" && all()) o.act = Object.assign(["Put it together", fits], at);
    else if (here && self !== "rivet" && self && S.at === "asked" && !has(self)) o.act = Object.assign(["Write down what you know", () => open(self)], at); // prettier-ignore
    if (!S.at) put("rivet", "Ask what's wrong", () => open("rivet"));
    else if (S.at === "asked") {
      for (const k of WHO) if (!has(k)) put(k, "Show " + named(k) + " the tag", () => open(k));
      if (all()) put("rivet", "Give Rivet all five", fits);
      else if (self && self !== "rivet" && !has(self)) put("rivet", "Tell Rivet what you've got", () => open(self));
    } else if (S.at === "ready" && far(nut()) < 24) {
      const [x, z] = nut();
      o.act = Object.assign(["Wait here for the others", come], { on: { x, y: B3_ISLES.h(x, z), z, size: 16, spot: true } }); // prettier-ignore
    }
  };
  // ---- and what is seen
  const scene = (s, out) => {
    if (!H || AWAY.on || !isle() || SWIM.under) return;
    const i = isle();
    if (far([i.x, i.z]) > 520) return;
    const S = mine(),
      [x, z] = nut(),
      y = B3_ISLES.h(x, z);
    // the tag: on the board while it hangs there, under the others, by itself
    if (S.at !== "asked" && S.at !== "ready") {
      if (!tag) {
        const M = new B3Mesh();
        M.seed = b3.rnd(5);
        M.box(0, 0, 0, 0.05, 1.5, 0.05, hex(0x8a8f98), 5);
        M.box(0, -1.3, 0, 0.72, 1.35, 0.22, hex(0xf0b44c), 5);
        tag = A.R.mesh(Float32Array.from(M.v), new Float32Array((M.v.length / 11) * 3));
      }
      const [a, b] = board(),
        h = B3_ISLES.h(a, b) + 6.3;
      s.world = s.world.concat([{ m: tag, M: b3.trs([a, h, b], Math.atan2(i.dx, i.dz), 1, 0, 0.09 * Math.sin(T * 1.3)) }]); // prettier-ignore
      if (S.at === "done") out.lamp([a, h + 1, b], 12, [1.3, 0.95, 0.45], 0.4);
      else if (!S.at) out.dot([a, h - 0.4, b], 1.6 + 0.5 * Math.sin(T * 2.4), [1, 0.85, 0.45], 0.5, { s: 0, add: 0.8 });
    }
    // since then there is a light round the foot of the nut at night, as under a door
    const lit = S.at === "done" || (X && X.good) ? 1 : 0;
    if (lit && HOURS.lit > 0.2) {
      out.lamp([x, y + 1.5, z], 30, [1.4, 0.9, 0.42], HOURS.lit * ((X ? 1.15 : 0.6) + 0.07 * Math.sin(T * 1.7)));
      for (let k = 0; k < 26; k++) {
        const a = (k / 26) * TAU;
        out.dot([x + Math.sin(a) * 8.9, y + 0.7, z + Math.cos(a) * 8.9], 2.1, [1, 0.72, 0.32], 0.5 * HOURS.lit, { s: 0, add: 1, lie: 1 }); // prettier-ignore
      }
    }
    if (!X) return;
    if (X.spark) out.lamp([x, y + 6, z], 40, X.good ? [1.5, 1, 0.45] : [0.9, 0.95, 1.2], X.spark * 0.9);
    if (X.ph !== "play" || !HEADSET.on) return;
    // (with a headset on there is no row of lights at the top of a screen: they lie on the ground before one's own feet, from left to right)
    const n = X.t / BEAT,
      m = A.st.me,
      a0 = Math.atan2(m.x - x, m.z - z);
    for (let k = 0; k < 8; k++) {
      const a = a0 - (k - 3.5) * 0.13,
        p = [x + Math.sin(a) * 13, 0, z + Math.cos(a) * 13],
        now = Math.max(0, 1 - Math.abs(n - k) * 1.6),
        done = X.hits.includes(k) || (k === 6 && X.good);
      p[1] = A.high(p[0], p[2]) + 1.6;
      const c = k === 6 ? (X.good ? [1, 0.75, 0.3] : [0.55, 0.65, 0.9]) : done ? [0.5, 1, 0.7] : [1, 1, 1];
      out.dot(p, 1.5 + now * 1.1, c, k === 6 && !X.good ? 0.7 : 0.35 + 0.6 * Math.max(now, done ? 0.7 : 0), { s: k === 6 && !X.good ? 6 : 0, lie: 1, add: 0.6 }); // prettier-ignore
    }
    if (n < 0) {
      // (Rook counts it in)
      const r = X.B.find(b => b.name === "rook"),
        k = 1 - (n - Math.floor(n));
      if (r) out.dot([r.x, (r.y || 0) + r.size + 4, r.z], 1.6 + k, [0.4, 1.1, 1.4], k, { s: 0, add: 1 });
    }
  };
  // From beside the nut, so that one sees it and all of the faces that look at it; nearer, slowly, as it gets quiet, and at the seventh a little nearer yet
  const eye = () => {
    if (!X || HEADSET.on) return null;
    // (the narrower the picture, the further back and the higher up: everybody is to be in it, and seen over the nut)
    const thin = clamp((1.5 - innerWidth / Math.max(1, innerHeight)) / 1),
      y = B3_ISLES.h(X.x, X.z),
      to = X.ph === "play" ? 0.5 + 0.5 * clamp(X.t / (6 * BEAT)) : X.ph === "after" ? 1.25 : 0;
    // (as fast on every screen, however many pictures it has)
    X.lean += (to - X.lean) * (1 - Math.exp(-Math.min(0.1, T - X.eyed) * 1.8));
    X.eyed = T;
    const a = X.face + 3.3 + 0.05 * Math.sin(T * 0.15) - 0.08 * X.lean,
      r = 38 + 22 * thin - 5 * X.lean,
      f = [Math.sin(X.face), Math.cos(X.face)];
    return { eye: [X.x + Math.sin(a) * r, y + 43 + 31 * thin - 5 * X.lean, X.z + Math.cos(a) * r], to: [X.x + f[0] * 11, y + 7, X.z + f[1] * 11], fov: 0.76 + 0.3 * thin, focus: r + 20 * thin }; // prettier-ignore
  };
  return {
    start: h => {
      H = h;
      A = h.api;
      X = null;
      stood = [];
    },
    tick,
    scene,
    eye,
    drive: (dx, dz, dt) => {
      if (!X) return false;
      A.go(A.st.me, 0, 0, false, dt);
      return true;
    },
    offer,
    page,
    open,
    stop,
    // is there one tag more than Rivet counted, and has nobody asked yet?
    get odd() {
      return may() && !mine().at;
    },
    get at() {
      return mine().at;
    },
    get on() {
      return !!X;
    },
    get state() {
      return X;
    },
  };
})();
PLAYS.add("vigil", VIGIL);
