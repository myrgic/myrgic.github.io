// Choosing a voice: for somebody one makes (the studio's page, with their sayings), and for oneself whoever one is (Settings, Sound). Whatever is touched is heard at once.
//   VOICEBOX.panel({v: the voice there is or null, usual: what they have without one, b: who says it, say: a line of theirs or "", change: (v or null) =>, who: () => [the name somebody goes by, whom they play]})   -> an element
//   "Make it sound like me" listens to whoever sits there talking about anything (likeness.js). What was heard is measured and let go of: it isn't kept, and goes nowhere. "Save as a file" gives {isles: "voice/1", name, as, voice}: the numbers, for somebody else to put in (a who.js has the same)
// What a voice is made of is in mouth.js (`clean`), and who has which in tongue.js. Author: rivet.
"use strict";
const VOICEBOX = (() => {
  // (how high somebody speaks says less about them than how large their head sounds, how the tune of it goes, and how much breath is in it: sixty people were measured for likeness.js, and these lie among them)
  const ROWS = [
      [
        "Feminine",
        [
          ["Warm", { f0: 188, size: 1.13, range: 1.15, speed: 0.97, breath: 0.07, rough: 0.01, flat: 0, chest: 0.3, tin: 0 }], // prettier-ignore
          ["Clear", { f0: 208, size: 1.17, range: 1.25, speed: 1.04, breath: 0.035, rough: 0, flat: 0, chest: 0.12, tin: 0 }], // prettier-ignore
          ["Smoky", { f0: 158, size: 1.1, range: 0.95, speed: 0.92, breath: 0.15, rough: 0.05, flat: 0, chest: 0.5, tin: 0 }], // prettier-ignore
          ["Airy", { f0: 214, size: 1.19, range: 1.1, speed: 0.94, breath: 0.24, rough: 0, flat: 0, chest: 0.05, tin: 0 }], // prettier-ignore
          ["Sweet", { f0: 238, size: 1.24, range: 1.45, speed: 1.03, breath: 0.07, rough: 0, flat: 0, chest: 0, tin: 0 }], // prettier-ignore
          ["Cheeky", { f0: 222, size: 1.2, range: 1.9, speed: 1.16, breath: 0.05, rough: 0.02, flat: 0, chest: 0, tin: 0.1 }], // prettier-ignore
          ["Captain", { f0: 172, size: 1.09, range: 1.05, speed: 1, breath: 0.03, rough: 0.02, flat: 0, chest: 0.65, tin: 0 }], // prettier-ignore
          ["Grandma", { f0: 192, size: 1.12, range: 1.35, speed: 0.84, breath: 0.12, rough: 0.085, flat: 0, chest: 0.1, tin: 0.1 }], // prettier-ignore
        ],
      ],
      [
        "Masculine",
        [
          ["Plain", { f0: 128, size: 1, range: 1, speed: 1, breath: 0.03, rough: 0.01, flat: 0, chest: 0.2, tin: 0 }],
          [
            "Deep",
            { f0: 78, size: 0.87, range: 0.7, speed: 0.9, breath: 0.03, rough: 0.02, flat: 0, chest: 1, tin: 0 },
          ],
          ["Mellow", { f0: 104, size: 0.96, range: 0.9, speed: 0.93, breath: 0.1, rough: 0.01, flat: 0, chest: 0.6, tin: 0 }], // prettier-ignore
          ["Lad", { f0: 142, size: 1.03, range: 1.4, speed: 1.12, breath: 0.04, rough: 0.02, flat: 0, chest: 0.1, tin: 0 }], // prettier-ignore
          ["Gravel", { f0: 88, size: 0.94, range: 0.8, speed: 0.92, breath: 0.1, rough: 0.1, flat: 0, chest: 0.7, tin: 0 }], // prettier-ignore
        ],
      ],
      [
        "Something else",
        [
          ["Bright", { f0: 205, size: 1.14, range: 1.3, speed: 1.05, breath: 0.05, rough: 0.01, flat: 0, chest: 0, tin: 0 }], // prettier-ignore
          ["Soft", { f0: 170, size: 1.06, range: 0.7, speed: 0.9, breath: 0.32, rough: 0.01, flat: 0, chest: 0.3, tin: 0 }], // prettier-ignore
          ["Tiny", { f0: 300, size: 1.4, range: 1.4, speed: 1.15, breath: 0.04, rough: 0.01, flat: 0, chest: 0, tin: 0.2 }], // prettier-ignore
          ["Giant", { f0: 58, size: 0.74, range: 0.5, speed: 0.74, breath: 0.05, rough: 0.03, flat: 0, chest: 1, tin: 0 }], // prettier-ignore
          ["Robot", { f0: 120, size: 1.02, range: 1.2, speed: 1, breath: 0.01, rough: 0, flat: 2, chest: 0.3, tin: 0.5 }], // prettier-ignore
          ["Radio", { f0: 138, size: 1.02, range: 1.1, speed: 1.12, breath: 0.03, rough: 0.02, flat: 0, chest: 0, tin: 1 }], // prettier-ignore
          ["Excited", { f0: 180, size: 1.1, range: 2, speed: 1.28, breath: 0.05, rough: 0.02, flat: 0, chest: 0, tin: 0.1 }], // prettier-ignore
        ],
      ],
    ],
    SORTS = ROWS.flatMap(r => r[1]),
    FROM = [["uk", "British"], ["us", "American"], ["au", "Australian"], ["sc", "Scottish"]], // prettier-ignore
    LINES = [
      "Good morning! I had a very strange dream about a boat.",
      "Right then. Who wants to go and look at the sea?",
      "I found a shell today. It's the best one yet.",
      "Have you eaten? You should eat something.",
      "That was the wind. Probably.",
    ];
  const el = (t, c, ...k) => {
    const e = document.createElement(t);
    if (c) e.className = c;
    e.append(...k);
    return e;
  };
  const btn = (word, f) => {
    const b = el("button", "", word);
    b.type = "button";
    b.onclick = f;
    return b;
  };
  const rnd = (a, b) => a + Math.random() * (b - a),
    surprise = () => {
      const size = rnd(0.8, 1.35),
        odd = Math.random();
      return MOUTH.clean({
        from: FROM[Math.floor(Math.random() * FROM.length)][0],
        size,
        // (a small head is a high voice, more often than not)
        f0: 128 * size ** 2.6 * rnd(0.72, 1.35),
        range: rnd(0.5, 1.8),
        speed: rnd(0.82, 1.2),
        breath: odd > 0.8 ? rnd(0.1, 0.3) : rnd(0.01, 0.07),
        rough: odd < 0.2 ? rnd(0.04, 0.1) : rnd(0, 0.03),
        flat: odd > 0.45 && odd < 0.55 ? 2 : 0,
        chest: size < 1 ? rnd(0.3, 1) : rnd(0, 0.3),
        tin: Math.random() > 0.7 ? rnd(0.3, 1) : 0,
      });
    };
  const panel = ({ v, usual, b, say = "", change, who = () => ["", ""] }) => {
    let now = v ? MOUTH.clean(v) : null,
      open = false,
      line = say,
      n = Math.floor(Math.random() * LINES.length);
    const box = el("div", "voicebox");
    const voice = () => now || MOUTH.clean(usual) || MOUTH.clean({});
    const speak = () => TONGUE.try(b, line.trim() || LINES[n % LINES.length], voice());
    const tune = () => TONGUE.try(b, null, voice());
    const put = (q, quiet) => {
      now = q;
      change(now);
      if (!quiet) speak();
    };
    const like = q => now && Object.entries(q).every(([k, x]) => Math.abs(now[k] - x) < 0.006);
    const slide = (label, k, min, max, step, says) =>
      KNOBS.slide(label, {
        min,
        max,
        step,
        v: Math.round(voice()[k] / step) * step,
        says,
        f: x => put({ ...voice(), [k]: x }, true),
        done: () => (speak(), marks()),
      });
    let marks = () => {};
    // ---- a voice like one's own
    const ENOUGH = 18, // seconds of talk, without the pauses
      LEAST = 6,
      TOPICS = ["What did you have for breakfast?", "What's the best thing you ever found on a beach?", "Tell me about your day.", "Who's the funniest person you know, and why?", "How would you get a piano onto a boat?"]; // prettier-ignore
    const yap = el("div", "yap");
    let ear = null, // while it listens: {stream, C, L, timer}
      before = null;
    const deaf = () => {
      if (!ear) return;
      clearInterval(ear.timer);
      for (const t of ear.stream.getTracks()) t.stop();
      ear.C.close().catch(() => {});
      ear = null;
      SOUND.hush(false);
    };
    const idle = (word = "") => {
      deaf();
      const go = btn("Make it sound like me", attend),
        L = [go];
      if (before !== null)
        L.push(btn("Put the old one back", () => (put(before || null), (before = null), draw(), idle())));
      L.push(
        btn("Save as a file", () => {
          const [name, as] = who();
          PRESS.save(JSON.stringify({ isles: "voice/1", name, as, voice: voice() }, null, 1), "voice-" + ((name || as || "somebody").toLowerCase().replace(/[^a-z0-9]+/g, "-") || "somebody") + ".json"); // prettier-ignore
        }),
      );
      yap.replaceChildren(
        el("div", "row", ...L),
        el("p", "dim", word || "Talk for half a minute, about anything, and this voice turns into something like yours. Nothing you say is kept or sent: it's measured here, and only the numbers stay."), // prettier-ignore
      );
    };
    const finish = async () => {
      const q = ear.L.now();
      deaf();
      if (!q) return idle("That was too quiet, or too short. Come a little nearer and try again.");
      yap.replaceChildren(el("p", "said", "Trying to sound like you…"));
      const old = now;
      try {
        const v = await LIKENESS.match(q, voice().from, (text, who) => new Promise(ok => TONGUE.song({ kind: "words", text, who }, r => ok(r.pcm))), MOUTH.RATE); // prettier-ignore
        if (!box.isConnected) return;
        before = old || 0;
        put(MOUTH.clean(v));
        draw();
        idle("There you are, as a cartoon. Is the accent right? Choose it above, and move what isn't you yet.");
      } catch (e) {
        idle("That didn't work. Try again?");
      }
    };
    const attend = async () => {
      if (!navigator.mediaDevices) return idle("There's no microphone to be had in here.");
      let stream;
      try {
        // (as it is: what makes a voice good for a call takes away what makes it somebody's)
        stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }); // prettier-ignore
      } catch (e) {
        return idle("The browser didn't let me listen. It asks once: look for the microphone beside the address.");
      }
      if (!box.isConnected) return void stream.getTracks().forEach(t => t.stop());
      deaf();
      const C = new (window.AudioContext || window.webkitAudioContext)(),
        L = LIKENESS.listen(C.sampleRate),
        src = C.createMediaStreamSource(stream),
        tap = C.createScriptProcessor(4096, 1, 1),
        mute = C.createGain();
      mute.gain.value = 0;
      tap.onaudioprocess = e => L.hear(e.inputBuffer.getChannelData(0).slice());
      src.connect(tap);
      tap.connect(mute);
      mute.connect(C.destination);
      C.resume();
      // (or it would hear the sea and the neighbours)
      SOUND.hush(true);
      ear = { stream, C, L };
      const level = el("i"),
        done = el("i"),
        far = el("p", "said", "I'm listening."),
        stop = btn("That's enough", finish);
      stop.disabled = true;
      yap.replaceChildren(
        el("p", "topic", TOPICS[Math.floor(Math.random() * TOPICS.length)]),
        el("div", "level", level),
        el("div", "level far", done),
        far,
        el(
          "div",
          "row",
          stop,
          btn("Never mind", () => idle()),
        ),
      );
      let quiet = 0;
      ear.timer = setInterval(() => {
        // (the page was shut while somebody talked)
        if (!box.isConnected || !document.getElementById("book").open && !document.getElementById("studio")) return deaf(); // prettier-ignore
        const s = L.secs;
        level.style.width = Math.min(100, L.loud * 900) + "%";
        done.style.width = Math.min(100, (100 * s) / ENOUGH) + "%";
        stop.disabled = s < LEAST;
        quiet = L.loud > 0.004 ? 0 : quiet + 0.12;
        far.textContent = quiet > 4 ? "I can't hear you." : s < LEAST ? "Go on…" : s < ENOUGH * 0.7 ? "Good. A little more." : "Nearly there."; // prettier-ignore
        if (s >= ENOUGH) finish();
      }, 120);
    };
    const draw = () => {
      const sorts = el("div", "allsorts"),
        from = el("div", "seg"),
        one = (word, q) =>
          Object.assign(
            btn(word, () => (put(q && { ...q, from: voice().from }), draw())),
            { of: q },
          ),
        first = el("div", "row sorts", one("As it was", null));
      sorts.append(first, ...ROWS.flatMap(([t, L]) => [el("h4", "", t), el("div", "row sorts", ...L.map(q => one(...q)))])); // prettier-ignore
      first.append(btn("Surprise me", () => (put(surprise()), draw())));
      for (const [id, word] of FROM)
        from.append(
          Object.assign(
            btn(word, () => (put({ ...voice(), from: id }), marks())),
            { is: id },
          ),
        );
      from.setAttribute("role", "group");
      from.setAttribute("aria-label", "Accent");
      marks = () => {
        for (const o of sorts.querySelectorAll("button"))
          if (o.of !== undefined) o.setAttribute("aria-pressed", o.of ? !!like(o.of) : !now);
        for (const o of from.children) o.setAttribute("aria-pressed", voice().from === o.is);
      };
      const text = el("input", "find");
      text.type = "text";
      text.maxLength = 120;
      text.placeholder = LINES[n % LINES.length];
      text.value = line;
      text.setAttribute("aria-label", "What to say");
      text.oninput = () => (line = text.value);
      text.onkeydown = e => {
        e.stopPropagation();
        if (e.key === "Enter") speak();
      };
      const fine = el("details", "", el("summary", "", "Shape it yourself")),
        set = el("div", "set");
      fine.open = open;
      fine.ontoggle = () => (open = fine.open);
      const pc = x => Math.round(x * 100) + "%";
      set.append(
        ...slide("High or low", "f0", 50, 340, 2, x => Math.round(x) + " Hz"),
        ...slide("Small or large", "size", 0.7, 1.5, 0.01, x => (x < 0.9 ? "Large" : x < 1.1 ? "Middling" : x < 1.28 ? "Small" : "Tiny")), // prettier-ignore
        ...slide("Up and down", "range", 0, 2.4, 0.1, pc),
        ...slide("How fast", "speed", 0.6, 1.5, 0.02, pc),
        ...slide("Breath", "breath", 0, 0.5, 0.01, x => pc(x * 2)),
        ...slide("Gravel", "rough", 0, 0.14, 0.01, x => pc(x / 0.14)),
        ...slide("Chest", "chest", 0, 1, 0.05, pc),
        ...slide("Tin can", "tin", 0, 1, 0.05, pc),
        ...slide("Robot", "flat", 0, 4, 1, x => (x ? "Steps of " + x : "Off")),
      );
      fine.append(set);
      box.replaceChildren(sorts, from, el("div", "row", text, btn("Say it", speak), btn("Sing", tune)), yap, fine);
      marks();
    };
    draw();
    idle();
    return box;
  };
  return { panel, surprise, SORTS };
})();
