// Tunes as people write them down for one another: ABC, a text with a letter for a note (abcnotation.com, version 2.1). ABC.read(text) gives every song that is in it, each with its parts and all of it in seconds, and never throws: what it can't make out is left out. It knows voices, repeats and endings, ties, triplets, chords, chord symbols, changes of key, metre and tempo, and loudness.
// A file from The Lord of the Rings Online or Starbound writes each instrument as a tune of its own, all of them as long as one another: those are the parts of one song here.
// Where a song has few parts, more are made out of it, so that there is always something left to play for whoever comes along: a second voice, chords, a bass and drums. They go by the chord symbols, and by what the tune sounds like if there are none.
// A song: {title, by, secs, key: [the note it comes home to 0-11, is it minor], beats: [when, is it the first of a bar], parts: [{name, on: an instrument, made: not in the file, notes: [when, how long, which (60 is middle C), how loud 0-1]}]}. Author: wingnut.
"use strict";
const ABC = (() => {
  const MOST = { notes: 24000, secs: 1500, letters: 400000, songs: 60, parts: 16 },
    STEP = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 },
    FIFTHS = { F: -1, C: 0, G: 1, D: 2, A: 3, E: 4, B: 5 },
    MODES = { maj: 0, ion: 0, mix: -1, dor: -2, min: -3, m: -3, aeo: -3, phr: -4, loc: -5, lyd: 1 },
    LOUD = { pppp: 0.2, ppp: 0.25, pp: 0.35, p: 0.48, mp: 0.6, mf: 0.72, f: 0.84, ff: 0.94, fff: 1, ffff: 1 },
    // (Italian for how fast, for whoever writes only that)
    PACE = [[/prestissimo/i, 200], [/presto/i, 180], [/vivace/i, 160], [/allegretto/i, 112], [/allegro/i, 130], [/moderato/i, 104], [/andantino/i, 88], [/andante/i, 78], [/adagio/i, 68], [/lento|largo|grave/i, 52]], // prettier-ignore
    mod = v => ((v % 12) + 12) % 12,
    clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
    clean = t =>
      String(t)
        .replace(/%.*$/, "")
        .replace(/[\p{Cc}\p{Cf}]/gu, " ")
        .replace(/\s+/g, " ")
        .trim();

  // ---- the lines at the head: key, metre, tempo
  const keyOf = t => {
    const none = { acc: {}, home: 0, minor: false };
    if (/^\s*H[pP]/.test(t)) return { acc: { F: 1, C: 1 }, home: 9, minor: false };
    const m = /^\s*([A-G])([#b]?)\s*(maj|ion|mix|dor|min|aeo|phr|loc|lyd|m(?![a-z]))?[a-z]*/i.exec(t);
    if (!m || /^\s*(none|clef|treble|bass)/i.test(t)) return none;
    const L = m[1].toUpperCase(),
      mode = (m[3] || "maj").toLowerCase(),
      up = m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0,
      n = clamp(FIFTHS[L] + 7 * up + MODES[mode], -7, 7),
      acc = {};
    for (let i = 0; i < Math.abs(n); i++) acc[n > 0 ? "FCGDAEB"[i] : "BEADGCF"[i]] = Math.sign(n);
    // (and what is said besides: K:D ^g)
    for (const [, a, l] of t.slice(m[0].length).matchAll(/(?:^|\s)(\^|_|=)([A-Ga-g])(?=\s|$)/g))
      acc[l.toUpperCase()] = a === "^" ? 1 : a === "_" ? -1 : 0;
    return { acc, home: mod(STEP[L] + up), minor: /^(min|m|aeo|dor|phr|loc)$/.test(mode) };
  };
  // how long a bar is, and what one counts in it, in quarters
  const metreOf = t => {
    if (/^\s*C\|/.test(t)) return { bar: 4, beat: 1, n: 4 };
    const m = /([\d+\s()]{1,40})\/\s{0,9}(\d{1,4})/.exec(t.slice(0, 200));
    if (!m) return { bar: 4, beat: 1, n: 4 };
    const n = clamp(
        (m[1].match(/\d+/g) || [4]).reduce((a, b) => a + +b, 0),
        1,
        64,
      ),
      q = 4 / clamp(+m[2] || 4, 1, 64),
      three = n % 3 === 0 && n > 3 && q <= 0.5;
    return { bar: n * q, beat: three ? 3 * q : n * q >= 2 && q < 1 && n % 2 === 0 ? 1 : q, n, three };
  };
  // quarters a minute
  const paceOf = (t, unit, metre) => {
    t = t.slice(0, 200); // (a line without end would hold the page up)
    let v = 0,
      m = /(\d{1,4})\s{0,9}\/\s{0,9}(\d{1,4})[^=]*=\s*(\d{1,4})/.exec(t);
    if (m) v = ((4 * m[1]) / m[2]) * m[3];
    else if ((m = /(\d+)/.exec(t.replace(/"[^"]*"/g, "")))) {
      v = m[1] * unit;
      if (v < 50) v = m[1] * metre.beat;
    } else v = (PACE.find(q => q[0].test(t)) || [0, 0])[1];
    return v > 0 ? clamp(v, 24, 480) : 0;
  };
  const fraction = (a, s, b) => (a ? +a : 1) / (s ? (b ? +b : 2) * 2 ** (s.length - 1) : 1) || 1;

  // a chord symbol: "Am7/G" is [root, its notes above the root, bass]
  const chordOf = t => {
    const m = /^\s*([A-G])([#b♯♭]?)([^/\s]*)(?:\/([A-G])([#b]?))?/.exec(t);
    if (!m) return null;
    const up = s => (/[#♯]/.test(s || "") ? 1 : /[b♭]/.test(s || "") ? -1 : 0),
      root = mod(STEP[m[1]] + up(m[2])),
      k = m[3],
      minor = /^(m(?!aj)|min|-)/.test(k),
      L = [0, /sus2/.test(k) ? 2 : /sus/.test(k) ? 5 : minor || /dim|°/.test(k) ? 3 : 4, /dim|°|b5/.test(k) ? 6 : /aug|\+/.test(k) ? 8 : 7]; // prettier-ignore
    if (/maj7|M7/.test(k)) L.push(11);
    else if (/7|9|11|13/.test(k)) L.push(10);
    else if (/6/.test(k)) L.push(9);
    return { root, L, bass: m[4] ? mod(STEP[m[4]] + up(m[5])) : root };
  };

  // ---- one tune: its lines, voice by voice, as a row of things that follow one another. {k: "n" notes (p: which; none is a rest), "|" a bar, "c" a chord symbol, "q" a tempo, "m" a metre}, with lengths in quarters
  const voices = lines => {
    const V = new Map(),
      head = { title: "", by: "", key: keyOf("C"), metre: metreOf("4/4"), unit: 0, pace: 0 },
      base = { shift: 0 };
    let on = null,
      body = false,
      count = 0;
    const voice = id => {
      let v = V.get(id);
      if (!v)
        V.set(id, (v = { id, name: "", program: -1, bass: false, shift: base.shift, items: [], key: head.key, metre: head.metre, unit: head.unit, loud: 0.72, acc: {}, more: 1, tup: null, last: null })); // prettier-ignore
      return v;
    };
    const how = (v, t) => {
      const name = /(?:^|\s)(?:name|nm)\s*=\s*(?:"([^"]*)"|(\S+))/i.exec(t),
        o = /octave\s*=\s*(-?\d)/i.exec(t),
        s = /transpose\s*=\s*(-?\d+)/i.exec(t);
      if (name) v.name = clean(name[1] || name[2] || "").slice(0, 28);
      if (/bass/i.test(t.replace(/name\s*=\s*"[^"]*"/i, "")) || /name\s*=\s*"[^"]*bass/i.test(t)) v.bass = true;
      if (o) v.shift += 12 * clamp(+o[1], -3, 3);
      if (s) v.shift += clamp(+s[1], -36, 36);
      if (/(treble|clef=\S*)-8/i.test(t)) v.shift -= 12;
      if (/(treble|clef=\S*)\+8/i.test(t)) v.shift += 12;
    };
    const field = (k, t) => {
      t = t.slice(0, 400); // (longer than any that means something; one without end would hold the page up)
      const v = on;
      if (k === "V") {
        const m = /^\s*(\S+)\s*(.*)$/.exec(t);
        if (m) {
          on = voice(m[1]);
          how(on, m[2]);
        }
      } else if (k === "K") {
        const q = keyOf(t);
        if (/^\s*(clef|treble|bass|alto|octave|transpose)/i.test(t)) {
          if (v) how(v, t);
          return;
        }
        if (!body) {
          head.key = q;
          const w = { shift: 0, name: "" };
          how(w, t);
          base.shift = w.shift;
          if (!head.unit) head.unit = head.metre.bar / 4 < 0.75 ? 0.25 : 0.5;
          for (const o of V.values()) Object.assign(o, { key: q, metre: head.metre, unit: head.unit, shift: o.shift + w.shift }); // prettier-ignore
          body = true;
        } else if (v) {
          v.key = q;
          v.acc = {};
        }
      } else if (k === "M") {
        const q = metreOf(t);
        if (!body) head.metre = q;
        else if (v) v.items.push({ k: "m", q: (v.metre = q) });
      } else if (k === "L") {
        const m = /(\d+)\s*\/\s*(\d+)/.exec(t),
          u = m ? clamp((4 * m[1]) / m[2], 1 / 64, 4) : /^\s*1\s*$/.test(t) ? 4 : 0;
        if (!u) return;
        if (!body) head.unit = u;
        else if (v) v.unit = u;
      } else if (k === "Q") {
        const m = v || head,
          p = paceOf(t, m.unit || (m.metre.bar < 3 ? 0.25 : 0.5), m.metre);
        if (!p) return;
        if (!body) head.pace = p;
        else if (v) v.items.push({ k: "q", v: p });
      } else if (k === "T" && !body) head.title = head.title || clean(t).slice(0, 80);
      else if (k === "C" && !body) head.by = head.by || clean(t).slice(0, 60);
      else if (k === "w" && body && v) words(v, t);
    };
    // words under the line of music before them, a piece for each note: "drunk-en" is two, _ is more of the one before, * a note without any, ~ a space, | on to the next bar. A second line under the same music is for the second time through it
    const words = (v, t) => {
      const N = [];
      let bar = 0;
      for (const q of v.items.slice(v.from || 0))
        if (q.k === "|") bar++;
        else if (q.k === "n" && q.p.length) N.push([q, bar]);
      let i = 0;
      const verse = (v.verse = (v.sung ? v.verse : -1) + 1);
      v.sung = true;
      for (const m of t.replace(/\\-/g, "\u2011").matchAll(/\|(?![^|]*$)|\*|_|[^\s|*_-]+-*|-/g)) {
        if (i >= N.length) break;
        let w = m[0];
        if (w === "|") {
          const b = N[i][1];
          while (i < N.length && i > 0 && N[i][1] === b && N[i - 1][1] === b) i++;
          continue;
        }
        if (w === "-") w = "_";
        const q = N[i++][0];
        if (w !== "*") (q.w = q.w || [])[verse] = w === "_" ? "_" : clean(w.replace(/-+$/, "-").replace(/~/g, " ").replace(/\u2011/g, "-")).slice(0, 24); // prettier-ignore
        // ("time--" is held for one more)
        for (let n = (/-+$/.exec(w) || [""])[0].length - 1; n > 0 && i < N.length; n--) ((N[i][0].w = N[i][0].w || [])[verse] = "_"), i++; // prettier-ignore
      }
    };
    const NOTE = /(\^\^|\^|__|_|=)?([A-Ga-g])([,']*)(\d*)(\/*)(\d*)/y;
    const note = (s, i, v) => {
      NOTE.lastIndex = i;
      const m = NOTE.exec(s);
      if (!m) return null;
      const L = m[2].toUpperCase(),
        oct = (m[2] === L ? 0 : 12) + [...m[3]].reduce((a, c) => a + (c === "'" ? 12 : -12), 0);
      if (m[1]) v.acc[L] = { "^^": 2, "^": 1, __: -2, _: -1, "=": 0 }[m[1]];
      const a = v.acc[L] !== undefined ? v.acc[L] : v.key.acc[L] || 0;
      return {
        p: clamp(60 + STEP[L] + oct + a + v.shift, 12, 115),
        d: fraction(m[4], m[5], m[6]),
        end: NOTE.lastIndex,
      };
    };
    // (how long it is, with the dots and the triplet it stands in)
    const put = (v, p, d, o) => {
      if (count++ > MOST.notes * 2) return;
      let k = v.more;
      v.more = 1;
      if (v.tup) {
        k *= v.tup.k;
        if (--v.tup.n <= 0) v.tup = null;
      }
      v.items.push((v.last = Object.assign({ k: "n", p, d: d * v.unit * k, v: v.loud }, o)));
    };
    const music = (v0, s) => {
      let i = 0,
        v = v0,
        grace = null;
      if (v.sung) Object.assign(v, { from: v.items.length, sung: false });
      const at = re => {
        re.lastIndex = i;
        const m = re.exec(s);
        if (m) i = re.lastIndex;
        return m;
      };
      while (i < s.length) {
        const c = s[i];
        let m;
        if (c === "%") break;
        if (c === '"') {
          const e = s.indexOf('"', i + 1);
          if (e < 0) break;
          const q = /[\^_<>@]/.test(s[i + 1]) ? null : chordOf(s.slice(i + 1, e));
          if (q) v.items.push({ k: "c", q });
          i = e + 1;
        } else if ((m = at(/[!+]([^!+\s|]{1,24})[!+]/y))) {
          if (LOUD[m[1]]) v.loud = LOUD[m[1]];
        } else if (c === "{") {
          const e = s.indexOf("}", i),
            q = note(s, s[i + 1] === "/" ? i + 2 : i + 1, v);
          grace = q && q.p;
          i = e < 0 ? s.length : e + 1;
        } else if ((m = at(/\[([A-Za-z]):([^\]]*)\]/y))) {
          on = v;
          field(m[1], m[2]);
          v = on;
        } else if ((m = at(/(?:\[\||:+[|\]]*:*|\|+\]?:*)/y))) {
          const b = m[0],
            q = {
              k: "|",
              e: b[0] === ":" && b.length > 1,
              s: b.length > 1 && b.endsWith(":"),
              two: /\|\||\|\]/.test(b),
            };
          if (b === ":") continue;
          v.acc = {};
          v.items.push(q);
          if ((m = at(/\s*\[?(\d[\d,-]*)(?![\d/]*\])/y))) v.items.push({ k: "v", L: endings(m[1]) });
        } else if ((m = at(/\[(\d[\d,-]*)/y))) v.items.push({ k: "v", L: endings(m[1]) });
        else if (c === "[") {
          // notes that sound together: as long as the first of them
          // (a tie behind one of them, [C-E], is for that one; behind them all it is for all)
          const P = [],
            tie = new Set();
          let d = 0;
          i++;
          while (i < s.length && s[i] !== "]") {
            const q = note(s, i, v);
            if (q) {
              if (P.length < 10 && !P.includes(q.p)) P.push(q.p);
              d = d || q.d;
              i = q.end;
            } else {
              if (s[i] === "-" && P.length) tie.add(P.at(-1));
              i++;
            }
          }
          i++;
          m = at(/(\d*)(\/*)(\d*)/y);
          if (P.length) put(v, P, d * fraction(m[1], m[2], m[3]), { tie, g: grace });
          grace = null;
        } else if ((m = at(/\((\d)(?::(\d*))?(?::(\d*))?/y))) {
          const p = +m[1] || 1,
            q = +m[2] || { 2: 3, 3: 2, 4: 3, 6: 2, 8: 3 }[p] || (v.metre.three ? 3 : 2);
          v.tup = { k: q / p, n: +m[3] || p };
        } else if ((m = at(/>+|<+/y))) {
          const n = m[0].length,
            long = 2 - 0.5 ** n,
            short = 0.5 ** n,
            o = v.last;
          if (o) o.d *= m[0][0] === ">" ? long : short;
          v.more = m[0][0] === ">" ? short : long;
        } else if (c === "-") {
          const o = v.items.at(-1);
          if (o && o.k === "n") o.tie = true;
          i++;
        } else if ((m = at(/[zx](\d*)(\/*)(\d*)/y))) put(v, [], fraction(m[1], m[2], m[3]));
        else if ((m = at(/[ZX](\d*)/y)))
          v.items.push((v.last = { k: "n", p: [], d: v.metre.bar * clamp(+m[1] || 1, 1, 200), v: 0 })); // prettier-ignore
        else if (c === "&") {
          // (a second line within the bar: only the first of them is played)
          const e = s.indexOf("|", i);
          i = e < 0 ? s.length : e;
        } else if (/[\^_=A-Ga-g]/.test(c)) {
          const q = note(s, i, v);
          if (q) {
            put(v, [q.p], q.d, { g: grace });
            grace = null;
            i = q.end;
          } else i++;
        } else i++;
      }
      on = v;
    };
    for (const l of lines) {
      const mid = /^(?:%%|I:\s*)MIDI\s+program\s+(?:\d+\s+)?(\d+)/i.exec(l),
        part = /^%%part-name\s+(.+)$/i.exec(l),
        song = /^%%song-title\s+(.+)$/i.exec(l),
        ours = /^%%isles\s+(band|on)\s*([a-z]*)$/.exec(l); // (takes.js: the band goes with it however many parts there are; and what a part is played on)
      if (ours && ours[1] === "band") head.band = true;
      else if (ours && on && PLAYED.includes(ours[2])) on.on = ours[2];
      if (mid) (on || voice("1")).program = +mid[1];
      else if (part) head.part = clean(part[1]).slice(0, 28);
      else if (song) head.song = clean(song[1]).slice(0, 80);
      if (/^\s*%/.test(l) || !l.trim()) continue;
      const f = /^([A-Za-z]):(.*)$/.exec(l);
      // ("w:" are words to sing; and a line of music can't begin with a letter and a colon)
      if (f) field(f[1], f[2].replace(/%.*$/, ""));
      else if (body) music(on || (on = V.values().next().value || voice("1")), l);
    }
    return { head, V: [...V.values()].filter(v => v.items.some(q => q.k === "n" && q.p.length)) };
  };
  const endings = t =>
    t
      .slice(0, 60)
      .split(",")
      .flatMap(q => {
        const [a, b] = q.split("-").map(Number);
        return b > a && b < 12 ? Array.from({ length: b - a + 1 }, (_, i) => a + i) : a ? [a] : [];
      });
  // what is repeated, written out
  const unroll = L => {
    const out = [];
    let i = 0,
      from = 0,
      pass = 1,
      first = -1;
    // every ending's times, one after another, and how many of them come before each thing: asked at every bar line, and a tune can have thousands
    const ends = [],
      upTo = L.map(q => {
        const n = ends.length;
        if (q.k === "v") ends.push(...q.L);
        return n;
      });
    for (let guard = 0; i < L.length && guard < MOST.notes * 4; guard++) {
      const q = L[i];
      if (q.k === "v") {
        if (!q.L.includes(pass)) {
          let j = i + 1;
          while (j < L.length && !(L[j].k === "v" && L[j].L.includes(pass)) && !(L[j].k === "|" && L[j].e)) j++;
          i = j < L.length && L[j].k === "|" ? j + 1 : j;
          continue;
        }
        first = i;
      } else if (q.k === "|") {
        out.push(q);
        // (how often: as many times as there are endings, and twice without any)
        const times = Math.max(2, ...ends.slice(Math.max(upTo[from], upTo[i] - 6), upTo[i]));
        if (q.e && pass < times && !q.done) {
          pass++;
          q.done = pass >= times;
          i = from;
          continue;
        }
        if (q.e || q.s || q.two) {
          if (q.e || q.two || i > from) {
            from = i + 1;
            pass = 1;
            first = -1;
          }
        }
      } else out.push(q.w ? Object.assign({}, q, { pass }) : q);
      i++;
    }
    return out;
  };

  // ---- from a row of things to notes in time
  const lay = v => {
    const L = unroll(v.items),
      notes = [],
      chords = [],
      bars = [0],
      paces = [],
      metres = [],
      held = new Map();
    let t = 0;
    for (const q of L) {
      if (q.k === "|") {
        if (t > bars.at(-1) + 1e-6) bars.push(t);
      } else if (q.k === "q") paces.push([t, q.v]);
      else if (q.k === "m") metres.push([t, q.q]);
      else if (q.k === "c") chords.push([t, q.q]);
      else {
        const on = new Map();
        for (const p of q.p) {
          const was = held.get(p);
          let n = was;
          if (was) was[1] += q.d;
          else {
            n = [t, q.d, p, q.v];
            if (q.g && q.g !== p) n.g = q.g;
            if (q.w) ((n.w = q.w), (n.pass = q.pass || 1));
            if (notes.length < MOST.notes) notes.push(n);
          }
          if (q.tie === true || (q.tie && q.tie.has(p))) on.set(p, n);
        }
        held.clear();
        for (const [p, n] of on) held.set(p, n);
        t += q.d;
      }
    }
    if (t > bars.at(-1) + 1e-6) bars.push(t);
    return { v, notes, chords, bars, paces, metres, end: t };
  };

  // ---- which instrument goes with it
  const ON = [
    [/drum|perc|cowbell|snare|\bkit\b/i, "drums"],
    [/(electric|finger|slap|pick|fretless|synth|e)[\s-]*bass|bass\s*guitar/i, "ebass"],
    [/(contra|double|upright|string)?\s*bass(?!oon)|theorbo|cello/i, "bass"],
    [/(electric|dist|overdriv|lead|rock|power)\w*[\s-]*(guitar|gtr)/i, "guitar"],
    [/sax/i, "sax"],
    [/steel\s*(pan|drum)/i, "steel"],
    [/synth|\bsaw|square|\blead\b|\bpad\b|arp/i, "keytar"],
    [/piano|keys|rhodes|clavi/i, "piano"],
    [/fiddle|violin|viola|string/i, "fiddle"],
    [/flute|whistle|recorder|clarinet|oboe|pibgorn|pipe(?!s)|voice|vocal|sopran|alto|melod/i, "whistle"],
    [/horn|trumpet|brass|trombone|cornet|tuba|bassoon/i, "horn"],
    [/accord|concert|organ|squeeze|harmoni(um|ca)|bandoneon/i, "squeezebox"],
    [/bagpipe|pipes|hurdy|gurdy|drone/i, "gurdy"],
    [/banjo/i, "banjo"],
    [/chime|bell|glock|xylo|marimba|vibra|celesta|music.?box/i, "chimes"],
    [/lute|guitar|harp|mandolin|uke|chord/i, "lute"],
  ];
  // the 128 a file can ask for, each up to the one named
  const PLAYED = ["lute", "banjo", "bass", "fiddle", "squeezebox", "guitar", "ebass", "keytar", "piano", "steel", "sax", "gurdy", "whistle", "horn", "chimes", "drums"]; // prettier-ignore
  const PROGRAM = [[8, "piano"], [15, "chimes"], [16, "lute"], [24, "squeezebox"], [26, "lute"], [32, "guitar"], [33, "bass"], [38, "ebass"], [40, "keytar"], [46, "fiddle"], [47, "lute"], [48, "bass"], [56, "fiddle"], [64, "horn"], [68, "sax"], [70, "whistle"], [71, "sax"], [80, "whistle"], [104, "keytar"], [105, "lute"], [107, "banjo"], [108, "lute"], [109, "chimes"], [110, "gurdy"], [111, "fiddle"], [112, "sax"], [114, "chimes"], [115, "steel"], [116, "chimes"], [120, "drums"], [128, "keytar"]]; // prettier-ignore
  const suits = (name, program, notes, bass) => {
    const n = ON.find(q => q[0].test(name));
    // (what a file says it is counts for more than what somebody called it; 0 is a piano, or nobody said)
    if (n && (n[1] === "drums" || program <= 0)) return n[1];
    if (program >= 0) return PROGRAM.find(q => program < q[0])[1];
    const mid = notes.reduce((a, q) => a + q[2], 0) / notes.length;
    return bass || mid < 50 ? "bass" : "";
  };

  // ---- what is made out of what there is. All of it still in quarters
  const guess = (tracks, key, bars) => {
    // the chord of a bar, or of half a long one: whichever of the key's own has most of what is played in it
    const scale = Object.keys(STEP).map(l => mod(STEP[l] + (key.acc[l] || 0))),
      has = p => scale.includes(mod(p)),
      C = [];
    for (const r of scale) {
      const three = has(r + 4) ? 4 : has(r + 3) ? 3 : 0;
      if (three && has(r + 7)) C.push({ root: r, L: [0, three, 7], bass: r, like: r === key.home ? 0.5 : mod(r - key.home) === 7 || mod(r - key.home) === 5 ? 0.2 : 0 }); // prettier-ignore
    }
    if (!C.length) return [];
    const out = [];
    let was = null,
      k = 0;
    const all = tracks.flatMap(t => t.notes).sort((a, b) => a[0] - b[0]);
    for (let b = 0; b + 1 < bars.length; b++) {
      const l = bars[b + 1] - bars[b],
        n = l >= 4 ? 2 : 1;
      for (let h = 0; h < n; h++) {
        const a = bars[b] + (h * l) / n,
          e = a + l / n,
          W = new Array(12).fill(0);
        while (k < all.length && all[k][0] + 8 < a) k++;
        for (let i = k; i < all.length && all[i][0] < e; i++) {
          const q = all[i],
            d = Math.min(e, q[0] + q[1]) - Math.max(a, q[0]);
          if (d > 0) W[mod(q[2])] += d * (Math.abs(q[0] - a) < 0.01 ? 1.7 : 1);
        }
        if (!W.some(Boolean)) continue;
        const best = C.map(c => {
          const mine = c.L.reduce((s, i) => s + W[mod(c.root + i)], 0) + 0.3 * W[c.root];
          return [mine + (l / n) * 0.25 * (c.like + (c === was ? 0.2 : 0)), c];
        }).sort((x, y) => y[0] - x[0])[0][1];
        if (best !== was) out.push([a, (was = best)]);
      }
    }
    return out;
  };
  const near = (pc, low) => low + mod(pc - low);
  const make = (song, chords) => {
    const { beats, end, metre } = song,
      three = metre.three,
      waltz = metre.n === 3,
      tune = song.tracks[0].notes,
      out = [];
    // (which chord holds at a time)
    let ci = 0;
    const at = t => {
      while (ci > 0 && chords[ci][0] > t + 1e-6) ci--;
      while (ci + 1 < chords.length && chords[ci + 1][0] <= t + 1e-6) ci++;
      return chords.length && chords[ci][0] <= t + 1e-6 ? chords[ci][1] : null;
    };
    // a second voice: under each note of the tune the nearest of the chord's that isn't too close
    const second = [];
    let high = -1;
    for (const q of tune) {
      if (Math.abs(q[0] - high) < 1e-6) continue;
      high = q[0];
      const c = at(q[0]);
      if (!c) continue;
      let p = q[2] - 3;
      while (p > q[2] - 10 && !c.L.some(i => mod(c.root + i) === mod(p))) p--;
      // (whoever sings it has the same words)
      second.push(Object.assign([q[0], q[1], p, 0.6], q.w && { w: q.w, pass: q.pass }));
    }
    if (second.length) out.push({ name: "Second voice", on: "fiddle", notes: second });
    // chords, struck as a hand goes: down on the beat, and up between
    const strum = [],
      low = [],
      drums = [];
    beats.forEach(([t, one], i) => {
      const next = i + 1 < beats.length ? beats[i + 1][0] : end,
        l = next - t,
        k = song.count[i];
      if (l <= 0.01) return;
      const hit = (from, d, v) => {
        const c = at(from);
        if (!c) return;
        const r = near(c.root, 48);
        [r, r + c.L[2], r + 12, r + 12 + c.L[1], ...(c.L[3] ? [r + 12 + c.L[3]] : [r + 12 + c.L[2]])].forEach(p => strum.push([from, d, p, v])); // prettier-ignore
      };
      if (three) {
        hit(t, l * 0.62, one ? 0.72 : 0.6);
        hit(t + (l * 2) / 3, l / 3, 0.42);
      } else if (waltz) hit(t, l * 0.9, one ? 0.4 : 0.6);
      else {
        hit(t, l / 2, one ? 0.74 : k % 2 ? 0.66 : 0.52);
        hit(t + l / 2, l / 2, k % 2 ? 0.46 : 0.34);
      }
      const c = at(t);
      if (c) {
        // the bass: home, then the fifth; and a step toward the next one just before it comes
        const r = near(c.bass, 33),
          five = r + 7 > 47 ? r - 5 : r + 7,
          then = at(next + 1e-4),
          big = three || !waltz;
        if (waltz ? one : three || k % 2 === 0) low.push([t, l * (three ? 0.95 : waltz ? 2.6 : 1.6), one || !big ? r : five, one ? 0.85 : 0.68]); // prettier-ignore
        if (then && then.bass !== c.bass && next < end - 0.01) {
          const to = near(then.bass, 33);
          low.push([next - l / (three ? 3 : 2), l / (three ? 3 : 2), to > (one ? r : five) ? to - 2 : to + 2, 0.5]);
        }
      }
      // drums: 36 the deep one, 38 the bright one, 42 the brass
      const bar = song.barOf[i],
        fill = bar % 8 === 7 && k >= song.perBar - 1;
      const d = (f, p, v) => drums.push([t + l * f, 0.1, p, v]);
      if (fill)
        [0, 1, 2, 3].slice(0, three ? 3 : 4).forEach((f, _, L) => d(f / L.length, f % 2 ? 38 : f ? 36 : 38, 0.5 + f * 0.12)); // prettier-ignore
      else if (three) {
        d(0, k % 2 ? 38 : 36, one ? 0.9 : 0.62);
        d(1 / 3, 42, 0.26);
        d(2 / 3, 42, 0.46);
      } else if (waltz) d(0, one ? 36 : 42, one ? 0.8 : 0.46);
      else {
        d(0, k % 2 ? 38 : 36, one ? 0.9 : 0.66);
        d(0.5, 42, 0.42);
        if (k % 4 === 2 && bar % 2) d(0.5, 36, 0.5);
      }
      if (one && bar % 8 === 0) d(0, 49, 0.6);
    });
    // (two that fall on one another are one)
    const once = L => {
      const seen = new Set();
      return L.filter(q => {
        const k = Math.round(q[0] * 96) + ":" + q[2];
        return !seen.has(k) && seen.add(k);
      }).sort((a, b) => a[0] - b[0]);
    };
    if (strum.length) out.push({ name: "Chords", on: "lute", notes: strum });
    if (low.length) out.push({ name: "Bass line", on: "bass", notes: once(low) });
    out.push({ name: "Drums", on: "drums", notes: once(drums) });
    return out;
  };

  // ---- a style: the same tune, with another band around it. Each is a phrase of two bars, eight beats, that goes on for as long as the tune does
  //   bpm: how fast it wants to go; drums: [beat, which, how hard]; bass: [beat, how long, which of the chord (r home, f fifth, o an octave up, t third, n towards the next one), how hard]; chords: [beat, how long, how hard]
  //   lay: how a chord is laid out: "close", "power" (home, fifth, octave) or "arp" (one note after another)
  const every = (step, p, v, w = v, from = 0) => Array.from({ length: Math.round(8 / step) }, (_, i) => [from + i * step, p, i % 2 ? w : v]); // prettier-ignore
  const STYLES = {
    dnb: {
      name: "Drum and bass",
      bpm: 174,
      on: ["piano", "keytar"],
      lay: "close",
      drums: [...[0, 2.5, 4, 5.75, 6.5].map(b => [b, 36, 0.95]), ...[1, 3, 5, 7].map(b => [b, 38, 0.95]), ...[1.75, 2.25, 6.25, 7.5, 7.75].map(b => [b, 38, 0.3]), ...every(0.5, 42, 0.8, 0.55), [7.5, 46, 0.75]], // prettier-ignore
      bass: [[0, 1.5, "r", 0.85], [1.75, 0.75, "r", 0.7], [2.5, 1, "r", 0.72], [3.5, 0.5, "f", 0.6], [4, 0.75, "r", 0.85], [4.75, 0.75, "r", 0.7], [5.5, 1.5, "r", 0.74], [7.25, 0.75, "n", 0.66]], // prettier-ignore
      chords: [[0, 0.75, 0.7], [0.75, 0.75, 0.55], [1.5, 1, 0.7], [3.25, 0.5, 0.55], [4.75, 0.75, 0.66], [5.5, 0.5, 0.55], [6.5, 1, 0.7]], // prettier-ignore
    },
    house: {
      name: "House",
      bpm: 124,
      on: ["piano", "keytar"],
      lay: "close",
      drums: [...every(1, 36, 0.95), ...[1, 3, 5, 7].map(b => [b, 39, 0.8]), ...every(1, 46, 0.6, 0.6, 0.5), ...every(0.25, 42, 0.45, 0.3), [7.75, 38, 0.4]], // prettier-ignore
      bass: [0.5, 1.5, 2.5, 3.5, 4.5, 5.5, 6.5].map(b => [b, 0.42, "r", 0.8]).concat([[3.75, 0.25, "o", 0.6], [7.25, 0.25, "o", 0.66], [7.5, 0.45, "n", 0.8]]), // prettier-ignore
      chords: [0, 0.75, 1.5, 2.5, 3.25, 4, 4.75, 5.5, 6.5].map((b, i) => [b, 0.4, i % 2 ? 0.58 : 0.74]),
    },
    rock: {
      name: "Rock",
      bpm: 142,
      on: ["guitar", "ebass"],
      lay: "power",
      drums: [...[0, 2, 2.5, 4, 5.5, 6, 6.5].map(b => [b, 36, 0.95]), ...[1, 3, 5, 7].map(b => [b, 38, 0.98]), ...every(0.5, 42, 0.8, 0.5), [7.5, 46, 0.7]], // prettier-ignore
      bass: every(0.5, "r", 0.85, 0.68).map(([b, d, v]) => [b, 0.45, b === 7.5 ? "n" : d, v]),
      chords: [[0, 1.4, 0.85], [1.5, 0.4, 0.66], [2, 0.9, 0.8], [3, 0.4, 0.66], [3.5, 0.4, 0.66], [4, 1.4, 0.85], [5.5, 0.4, 0.66], [6, 0.9, 0.8], [7, 0.9, 0.74]], // prettier-ignore
    },
    reggae: {
      name: "Reggae",
      bpm: 146,
      on: ["piano", "ebass"],
      lay: "close",
      drums: [...[2, 6].flatMap(b => [[b, 36, 0.95], [b, 37, 0.85]]), ...every(1, 42, 0.6, 0.72), ...[0.66, 2.66, 4.66, 6.66].map(b => [b, 42, 0.36]), [7.66, 46, 0.5]], // prettier-ignore
      bass: [[0, 0.9, "r", 0.9], [1.66, 0.4, "r", 0.7], [2, 1.2, "f", 0.85], [3.66, 0.4, "o", 0.62], [5, 0.9, "r", 0.85], [6, 0.6, "t", 0.78], [6.66, 0.4, "f", 0.7], [7, 0.8, "n", 0.72]], // prettier-ignore
      chords: [1, 3, 5, 7]
        .map(b => [b, 0.28, 0.82])
        .concat([
          [3.66, 0.2, 0.5],
          [7.66, 0.2, 0.5],
        ]),
    },
    swing: {
      name: "Swing",
      bpm: 176,
      on: ["piano", "bass"],
      lay: "close",
      drums: [...every(1, 51, 0.62, 0.8), ...[1.66, 3.66, 5.66, 7.66].map(b => [b, 51, 0.45]), ...[1, 3, 5, 7].map(b => [b, 44, 0.6]), ...every(2, 36, 0.4), [6.66, 38, 0.42]], // prettier-ignore
      bass: ["r", "t", "f", "n", "r", "f", "t", "n"].map((d, b) => [b, 0.92, d, b % 2 ? 0.74 : 0.82]),
      chords: [
        [0, 0.5, 0.66],
        [1.66, 0.35, 0.72],
        [4.66, 0.35, 0.6],
        [6, 0.8, 0.66],
      ],
    },
    calypso: {
      name: "Calypso",
      bpm: 116,
      on: ["steel", "ebass"],
      lay: "arp",
      drums: [...every(1, 36, 0.8, 0.66), ...[0.75, 1.5, 2.75, 3.5, 4.75, 5.5, 6.75, 7.5].map(b => [b, 37, 0.66]), ...every(0.25, 70, 0.5, 0.3), [7, 47, 0.6], [7.5, 45, 0.66]], // prettier-ignore
      bass: [0, 2, 4, 6].flatMap(b => [[b, 0.7, "r", 0.85], [b + 0.75, 0.6, "f", 0.7], [b + 1.5, 0.45, b === 6 ? "n" : "o", 0.72]]), // prettier-ignore
      chords: Array.from({ length: 32 }, (_, i) => i).filter(i => i % 8 !== 7 && i % 8 !== 2).map(i => [i / 4, 0.3, [0, 3, 6].includes(i % 8) ? 0.8 : 0.5]), // prettier-ignore
    },
  };
  // the tempo of the tune goes over into that of the style: how many beats of the style fall on one of the tune's, and by how much it has to be faster
  const paceTo = (Z, pace) => {
    const k = [1, 2].map(m => [m, Z.bpm / (pace * m)]).sort((a, b) => Math.abs(Math.log(a[1])) - Math.abs(Math.log(b[1])))[0]; // prettier-ignore
    return { per: k[0], faster: clamp(k[1], 0.72, 1.45) };
  };
  const dress = (song, chords, Z, per) => {
    const { beats, end, metre } = song,
      C = [],
      B = [],
      D = [];
    let ci = 0,
      turn = 0;
    const at = t => {
      while (ci > 0 && chords[ci][0] > t + 1e-6) ci--;
      while (ci + 1 < chords.length && chords[ci + 1][0] <= t + 1e-6) ci++;
      return chords.length && chords[ci][0] <= t + 1e-6 ? chords[ci][1] : null;
    };
    // (where three go into a beat, what lies between falls on the thirds)
    const place = f => (metre.three && per === 1 ? (f < 0.2 ? 0 : f < 0.6 ? 1 / 3 : 2 / 3) : f);
    const bars = song.perBar < 3 ? 4 : 2;
    beats.forEach(([t, one], i) => {
      const next = i + 1 < beats.length ? beats[i + 1][0] : end,
        l = (next - t) / per,
        bar = song.barOf[i],
        k = song.count[i];
      if (l <= 0.01) return;
      const big = bar % 8 === 7 && k >= song.perBar - 1; // (the last beat of eight bars: a fill)
      for (let j = 0; j < per; j++) {
        const from = t + j * l,
          cell = per === 1 ? ((bar % bars) * (song.perBar < 3 ? song.perBar : 4) + Math.min(k, 3)) % 8 : ((bar % 2) * 4 * (song.perBar > 2 ? 2 : 1) + k * 2 + j) % 8, // prettier-ignore
          mine = L => L.filter(q => Math.floor(q[0] + 1e-6) === cell);
        if (big && j === per - 1)
          [38, 47, 45, 41].forEach((p, n) => D.push([from + (l * n) / 4, 0.1, p, 0.62 + n * 0.1]));
        else for (const [b, p, v] of mine(Z.drums)) D.push([from + l * place(b % 1), 0.1, p, v]);
        if (one && !j && bar % 8 === 0) D.push([from, 0.1, 49, 0.7]);
        const c = at(from + 1e-4);
        if (!c) continue;
        for (const [b, d, what, v] of mine(Z.bass)) {
          const a = from + l * place(b % 1),
            h = at(a + 1e-4) || c,
            r = near(h.bass, Z.on[1] === "keytar" ? 33 : 31),
            then = at(Math.min(end - 1e-3, from + l + 1e-4)) || h,
            to = near(then.bass, 31);
          const p = what === "r" ? r : what === "o" ? r + 12 : what === "t" ? r + h.L[1] : what === "n" ? (then === h ? r + 7 : to > r ? to - 2 : to + 2) : r + 7; // prettier-ignore
          B.push([a, Math.min(d * l, end - a), Z.on[1] === "keytar" && p > 48 ? p - 12 : p, v]);
        }
        for (const [b, d, v] of mine(Z.chords)) {
          const a = from + l * place(b % 1),
            h = at(a + 1e-4) || c,
            r = near(h.root, Z.lay === "power" ? 40 : 53),
            // (a seventh on what is minor, a ninth on what is major: warmer, and it never is against the tune)
            L = Z.lay === "power" ? [0, 7, 12] : Z.lay === "arp" ? [0, h.L[1], h.L[2], 12] : h.L.length > 3 ? h.L : [...h.L, h.L[1] === 3 ? 10 : 14]; // prettier-ignore
          const N = Z.lay === "arp" ? [L[[0, 2, 1, 3, 2, 1][turn++ % 6]] + 12] : L;
          for (const n of N)
            C.push([a, Math.min(d * l, end - a), r + n > 74 && Z.lay === "close" ? r + n - 12 : r + n, v]);
        }
      }
    });
    const once = L => {
      const seen = new Set();
      return L.filter(q => q[1] > 0.005).sort((a, b) => a[0] - b[0] || b[3] - a[3]).filter(q => {
        const k = Math.round(q[0] * 96) + ":" + q[2];
        return !seen.has(k) && seen.add(k);
      }); // prettier-ignore
    };
    return [["Chords", Z.on[0], once(C)], ["Bass line", Z.on[1], once(B)], ["Drums", "drums", once(D)]].filter(q => q[2].length).map(([name, on, notes]) => ({ name, on, notes, made: true })); // prettier-ignore
  };

  // ---- a whole song out of tracks that go together
  const song = (head, tracks, names, style) => {
    const lead = tracks.reduce((a, t) => (t.bars.length > a.bars.length ? t : a), tracks[0]),
      end = Math.max(...tracks.map(t => t.end)),
      metre = head.metre;
    // what one counts by: from bar line to bar line, and in a first bar that is short from its end
    const beats = [],
      count = [],
      barOf = [];
    let mi = 0,
      m = metre;
    lead.bars.forEach((a, b) => {
      while (mi < lead.metres.length && lead.metres[mi][0] <= a + 1e-6) m = lead.metres[mi++][1];
      const e = b + 1 < lead.bars.length ? lead.bars[b + 1] : end,
        n = Math.min(64, Math.max(1, Math.round((e - a) / m.beat))),
        full = Math.max(1, Math.round(m.bar / m.beat)),
        skip = b === 0 && n < full ? full - n : 0;
      if (e - a < 1e-6) return;
      // (nobody wrote a bar line: then every so many)
      const run = e - a > m.bar * 1.5 + 1e-6 ? Math.min(20000, Math.round((e - a) / m.beat)) : n;
      for (let i = 0; i < run && beats.length < 30000; i++) {
        const t = skip ? e - (run - i) * m.beat : a + i * m.beat,
          k = (i + skip) % full;
        if (t < -1e-6 || t > e - 0.02) continue;
        beats.push([Math.max(0, t), k === 0]);
        count.push(k);
        barOf.push(run > n ? Math.floor(i / full) : b);
      }
    });
    if (!beats.length) return null;
    const S = { beats, count, barOf, perBar: Math.max(1, Math.round(metre.bar / metre.beat)), end, metre, tracks };
    let chords = tracks.map(t => t.chords).sort((a, b) => b.length - a.length)[0];
    if (!chords.length) chords = guess(tracks, head.key, lead.bars);
    const parts = tracks.map((t, i) => ({
      name: names[i],
      layer: /^r\d+$/.test(t.v.id) ? t.v.id : "",
      on: t.v.on || (t.notes.some(n => n.w) && tracks.filter(q => !/^r\d+$/.test(q.v.id)).length > 1 && "voice") || suits(names[i], t.v.program, t.notes, t.v.bass) || (i === 0 ? "whistle" : ["fiddle", "squeezebox", "lute", "chimes"][(i - 1) % 4]), // prettier-ignore
      notes: t.notes,
    }));
    if (parts.length < 4 || head.band) {
      const kinds = new Set(parts.map(p => p.on));
      for (const q of make(S, chords)) {
        if (q.name === "Second voice" && tracks.length > 1 && !(head.band && names[0] === "Tune")) continue;
        if (/bass|drums/.test(q.on) && kinds.has(q.on)) continue;
        parts.push(Object.assign(q, { made: true }));
      }
    }
    const Z = Object.hasOwn(STYLES, style || "") ? STYLES[style] : null;
    let faster = 1;
    if (Z) {
      const first = tracks.flatMap(t => t.paces).sort((a, b) => a[0] - b[0])[0],
        how = paceTo(Z, (first && first[0] < 1e-6 ? first[1] : head.pace || (metre.three ? 165 : 120)) / metre.beat);
      faster = how.faster;
      // (each takes the place of the one that did the same before; of two drummers one goes home)
      for (const q of dress(S, chords, Z, how.per)) {
        const same = p => !p.layer && (p.name === q.name || (q.on === "drums" ? p.on === "drums" : q.name === "Bass line" && /^e?bass$/.test(p.on))), // prettier-ignore
          i = parts.findIndex(same);
        // (what somebody played for it themselves stays, and nobody does the same beside them)
        if (
          parts.some(
            p => p.layer && (q.on === "drums" ? p.on === "drums" : q.name === "Bass line" && /^e?bass$/.test(p.on)),
          )
        ) {
          if (i >= 0) parts.splice(i, 1);
          continue;
        }
        if (i < 0) parts.length < MOST.parts && parts.push(q);
        else {
          parts[i] = Object.assign(q, { name: parts[i].name });
          for (let j = parts.length - 1; j > i; j--) if (same(parts[j])) parts.splice(j, 1);
        }
      }
    }
    // from quarters to seconds, by whatever tempo holds
    const P = tracks
      .flatMap(t => t.paces)
      .sort((a, b) => a[0] - b[0])
      .filter((q, i, L) => !i || Math.abs(q[0] - L[i - 1][0]) > 1e-6);
    if (!P.length || P[0][0] > 1e-6) P.unshift([0, head.pace || (metre.three ? 165 : 120)]);
    let s = 0;
    const T = P.map(([t, v], i) => {
      if (i) s += ((t - P[i - 1][0]) * 60) / (P[i - 1][1] * faster);
      return [t, s, 60 / (v * faster)];
    });
    const secs = t => {
      let a = 0,
        b = T.length - 1;
      while (a < b) {
        const c = (a + b + 1) >> 1;
        if (T[c][0] <= t + 1e-9) a = c;
        else b = c - 1;
      }
      return T[a][1] + (t - T[a][0]) * T[a][2];
    };
    const long = secs(end);
    if (!(long > 0.5) || long > MOST.secs) return null;
    for (const p of parts)
      p.notes = p.notes
        .map(q => {
          const a = secs(q[0]),
            o = [a, Math.max(0.05, secs(q[0] + q[1]) - a), q[2], q[3]];
          if (q.g) o.g = q.g;
          if (q.w) ((o.w = q.w), (o.pass = q.pass));
          return o;
        })
        .sort((a, b) => a[0] - b[0] || a[2] - b[2]);
    return {
      title: head.song || head.title || "A tune with no name",
      by: head.by,
      secs: long,
      key: [head.key.home, head.key.minor],
      beats: beats.map(([t, one]) => [secs(t), one]),
      // (the same in quarters, and where it ends)
      qs: [...beats.map(b => b[0]), end],
      three: metre.three || /^(swing|reggae)$/.test(style || ""),
      parts: parts.slice(0, MOST.parts),
    };
  };
  const read = (text, style = "") => {
    text = String(text).slice(0, MOST.letters).replace(/\r\n?/g, "\n").replace(/\\\n/g, "");
    const lines = text.split("\n"),
      L = [];
    let cur = null;
    for (const l of lines) {
      if (/^X:/.test(l)) L.push((cur = [l]));
      else if (cur) cur.push(l);
      else if (/^[A-WYZ]:/.test(l) && !L.length) L.push((cur = [l]));
    }
    const tunes = [];
    for (const q of L.slice(0, MOST.songs)) {
      try {
        const { head, V } = voices(q),
          tracks = V.slice(0, MOST.parts)
            .map(lay)
            .filter(t => t.notes.length && t.end > 0);
        if (tracks.length) tunes.push({ head, tracks });
      } catch (e) {} // (one that is broken doesn't take the others with it)
    }
    if (!tunes.length) return [];
    // the parts of one song, each written as a tune: as long as one another, and called much the same
    const longest = Math.max(...tunes.map(t => t.tracks[0].end)),
      stem = (a, b) => {
        let i = 0;
        while (i < a.length && a[i] === b[i]) i++;
        return i;
      },
      first = tunes[0].head,
      band =
        tunes.length > 1 &&
        tunes.every(
          t =>
            t.tracks.length === 1 &&
            t.head.pace === first.pace &&
            (t.head.part ||
              (t.tracks[0].end > longest * 0.8 && stem(t.head.title, first.title) >= Math.min(5, first.title.length))),
        );
    const out = [];
    const tell = f => {
      try {
        const s = f();
        if (s) out.push(s);
      } catch (e) {}
    };
    if (band) {
      const n = Math.min(...tunes.map(t => stem(t.head.title, first.title))),
        names = tunes.map((t, i) => t.head.part || t.head.title.slice(n).replace(/\(?\d+:\d+\)?/, "").replace(/^[\s\-–:([]+|[\s\])]+$/g, "") || "Part " + (i + 1)), // prettier-ignore
        title = first.song || first.title.slice(0, n).replace(/[\s\-–:([]+$/, "") || first.title;
      tell(() => song(Object.assign({}, first, { title }), tunes.map(t => t.tracks[0]).slice(0, MOST.parts), names, style)); // prettier-ignore
    } else
      for (const t of tunes)
        tell(() =>
          song(
            t.head,
            t.tracks,
            t.tracks.map((q, i) => q.v.name || (t.tracks.length === 1 ? "Tune" : "Voice " + (i + 1))),
            style,
          ),
        );
    return out;
  };
  return { read, MOST, STYLES };
})();
