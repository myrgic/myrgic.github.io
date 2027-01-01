// What somebody plays is kept: a part of its own in the tune, written down in ABC behind what is there already, so that it goes wherever a tune goes (to a friend, into the song book, into another style) without anything else knowing of it. And a tune as a MIDI file, for other programs; and tunes that are made up on the spot over a few rounds of chords. Author: rivet.
//   TAKES.MOODS                          [[id, name, key, chords of eight bars, tempo]]
//   TAKES.mood(id, seed)              -> the ABC of a tune over such a round, made up on the spot; the same again for the same seed
//   TAKES.layer(text, S, {id, name, on, notes, title})  -> the ABC of `text` with that part behind it. S: the song that it was played to (ABC.read), notes: [second, how long, pitch, how hard]
//   TAKES.without(text, id)           -> the same without that part
//   TAKES.midi(S)                     -> Uint8Array, a MIDI file
"use strict";
const TAKES = (() => {
  const LOUD = [[0.3, "ppp"], [0.42, "pp"], [0.54, "p"], [0.66, "mp"], [0.78, "mf"], [0.89, "f"], [0.97, "ff"], [9, "fff"]], // prettier-ignore
    NAMES = ["=c", "^c", "=d", "^d", "=e", "=f", "^f", "=g", "^g", "=a", "^a", "=b"],
    // what General MIDI calls them
    GM = { lute: 24, banjo: 105, bass: 32, fiddle: 40, squeezebox: 21, guitar: 29, ebass: 33, keytar: 81, piano: 0, steel: 114, sax: 66, gurdy: 109, whistle: 78, horn: 60, chimes: 11, voice: 52, drums: 0 }, // prettier-ignore
    GRID = 12; // (to a quarter: sixteenths and triplets)
  const pitch = p => {
    const o = Math.floor(p / 12) - 6,
      n = NAMES[p % 12];
    return o >= 0 ? n + "'".repeat(o) : n[0] + n[1].toUpperCase() + ",".repeat(-o - 1);
  };
  // from seconds to quarters and back, by the beats of the song (qs: where each of them is, in quarters)
  const line = (X, Y, v) => {
    const n = X.length;
    if (n < 2) return v;
    let a = 0,
      b = n - 2;
    while (a < b) {
      const c = (a + b + 1) >> 1;
      if (X[c] <= v) a = c;
      else b = c - 1;
    }
    return Y[a] + ((v - X[a]) * (Y[a + 1] - Y[a])) / (X[a + 1] - X[a] || 1);
  };
  const beatsOf = S => [[...S.beats.map(b => b[0]), S.secs], S.qs];

  // where a hand meant it to be: on a sixteenth, or on a third where the tune goes in threes
  const snap = (q, three) => {
    const near = [0, 0.25, 0.5, 0.75, 1].concat(three ? [1 / 3, 2 / 3] : []),
      f = q - Math.floor(q);
    return Math.round((Math.floor(q) + near.reduce((a, b) => (Math.abs(b - f) < Math.abs(a - f) ? b : a))) * GRID);
  };
  const write = (S, notes, three) => {
    const [X, Y] = beatsOf(S),
      end = Math.round(Y.at(-1) * GRID),
      bars = [...new Set([...S.beats.map((b, i) => [b[1], S.qs[i]]).filter(b => b[0]).map(b => Math.round(b[1] * GRID)), end])].filter(b => b > 0); // prettier-ignore
    const N = notes
      .map(n => {
        // (the last sixteenth of a round may belong to its beginning)
        const a = snap(line(X, Y, n[0]), three) % end,
          b = Math.max(a + 2, Math.round(line(X, Y, Math.min(S.secs, n[0] + n[1])) * (GRID / 3)) * 3);
        return { a, b: Math.min(b, end), p: n[2], v: n[3] };
      })
      .sort((x, y) => x.a - y.a || x.p - y.p);
    // one string can only sound once at a time
    const last = new Map();
    const L = N.filter(n => {
      const was = last.get(n.p);
      if (was && was.a === n.a) return ((was.b = Math.max(was.b, n.b)), (was.v = Math.max(was.v, n.v)), false);
      if (was && was.b > n.a) was.b = n.a;
      last.set(n.p, n);
      return true;
    });
    const cuts = [...new Set([0, ...L.flatMap(n => [n.a, n.b]), ...bars])].sort((a, b) => a - b),
      out = [];
    let text = "",
      loud = "";
    for (let i = 0; i + 1 < cuts.length; i++) {
      const a = cuts[i],
        b = cuts[i + 1],
        on = L.filter(n => n.a < b && n.b > a).slice(0, 10),
        begin = on.filter(n => n.a === a);
      if (begin.length) {
        const v = Math.max(...begin.map(n => n.v)),
          k = LOUD.find(q => v <= q[0])[1];
        if (k !== loud) text += "!" + (loud = k) + "!";
      }
      const one = on.map(n => pitch(n.p) + (n.b > b ? "-" : ""));
      text += (on.length ? "[" + one.join("") + "]" : "z") + (b - a);
      if (bars.includes(b)) {
        text += "|";
        if (text.length > 90) (out.push(text), (text = ""));
      } else text += " ";
    }
    if (text) out.push(text);
    return out.join("\n");
  };
  const without = (text, id) => {
    const L = text.split("\n"),
      out = [];
    let in1 = false;
    for (const l of L) {
      const m = /^V:(\S+)/.exec(l);
      if (m) in1 = m[1] === id;
      if (!in1) out.push(l);
    }
    return out.join("\n");
  };
  const layer = (text, S, { id, name, on, notes, title, three = false }) => {
    let L = text.replace(/\r\n?/g, "\n").replace(/\n+$/, "").split("\n");
    const k = L.findIndex(l => /^K:/.test(l));
    if (k < 0 || !notes.length) return null;
    // (a tune with one voice never said that it has: now it has to. And the band that is worked out for it stays)
    if (!L.some(l => /^V:/.test(l))) L.splice(k + 1, 0, 'V:1 name="Tune"');
    if (!L.some(l => l === "%%isles band")) L.splice(k, 0, "%%isles band");
    if (title) {
      const i = L.findIndex(l => /^T:/.test(l));
      i < 0 ? L.splice(1, 0, "T:" + title) : (L[i] = "T:" + title);
    }
    L = without(L.join("\n"), id).split("\n");
    return [...L, "V:" + id + ' name="' + name.replace(/["\n\\]/g, "") + '"', "%%MIDI " + (on === "drums" ? "channel 10" : "program " + GM[on]), "%%isles on " + on, "L:1/48", write(S, notes, three), ""].join("\n"); // prettier-ignore
  };

  // ---- rounds of chords
  const MOODS = [
    ["sunny", "Sunny", "C", "C|G|Am|F|C|G|F|G", 108],
    ["wistful", "Wistful", "Am", "Am|F|C|G|Am|F|Dm|E7", 92],
    ["dreamy", "Dreamy", "D", "Dmaj7|Dmaj7|Gmaj7|Gmaj7|Bm7|A|Gmaj7|Gmaj7", 88],
    ["deep", "Deep", "Fm", "Fm7|Fm7|Dbmaj7|Dbmaj7|Abmaj7|Abmaj7|Eb|Eb", 87],
    ["dark", "Dark", "Em", "Em|Em|C|C|Am|Am|B7|B7", 100],
    ["blues", "Blues", "A", "A7|D7|A7|A7|D7|D7|A7|A7|E7|D7|A7|E7", 112],
  ];
  // A melody over them, another one each time. It is made as people make them: a figure of two bars, the same again over the next chords, something else, and the figure once more, which comes home. On the strong beats it sings what the chord has, and between them it goes along the five notes that go with all of it
  const FIGURES = [
    [[0, 3], [3, 1], [4, 2], [6, 2], [8, 6]], [[0, 2], [2, 1], [3, 3], [6, 2], [8, 3], [11, 4]], [[1, 1], [2, 2], [4, 3], [7, 1], [8, 2], [10, 5]], [[0, 1], [1, 1], [2, 2], [4, 4], [8, 1], [9, 1], [10, 2], [12, 4]],
    [[2, 2], [4, 1], [5, 1], [6, 4], [10, 2], [12, 3]], [[0, 4], [4, 1], [5, 1], [6, 2], [8, 8]], [[0, 3], [3, 3], [6, 2], [8, 3], [11, 3], [14, 1]], [[0, 1], [2, 1], [3, 2], [5, 3], [8, 1], [10, 1], [11, 5]],
  ]; // prettier-ignore
  const melody = (key, chords, dice) => {
    const one = L => L[Math.floor(dice() * L.length)],
      note = t => [0, 2, 4, 5, 7, 9, 11]["CDEFGAB".indexOf(t[0])] + (t[1] === "b" ? -1 : t[1] === "#" ? 1 : 0),
      minor = /m$/.test(key) || /7$/.test(chords[0]),
      home = note(key),
      five = (minor ? [0, 3, 5, 7, 10] : [0, 2, 4, 7, 9]).map(k => (home + k) % 12),
      ladder = Array.from({ length: 21 }, (_, i) => 64 + i).filter(p => five.includes(p % 12)),
      tones = c => {
        const r = note(c),
          m = /m(?!aj)/.test(c);
        return [r, r + (m ? 3 : 4), r + 7].map(p => ((p % 12) + 12) % 12);
      };
    const figure = () => {
      const f = one(FIGURES);
      let at = 3 + Math.floor(dice() * 3);
      return f.map(([t, l]) => {
        const q = [t, l, at];
        at += one([-2, -1, -1, -1, 0, 1, 1, 1, 2]);
        if (at < 1) at = 2;
        if (at > ladder.length - 2) at = ladder.length - 3;
        return q;
      });
    };
    const A = figure(),
      B = figure(),
      N = [],
      pairs = Math.ceil(chords.length / 2);
    for (let k = 0; k < pairs; k++) {
      const end = k === pairs - 1,
        F = k % 4 === 2 ? B : A,
        // (the second time it may lie a step higher)
        up = k % 4 === 1 && dice() < 0.5 ? 1 : 0;
      for (const [t, l, at] of F) {
        if (end && t >= 8) continue;
        const c = chords[Math.min(chords.length - 1, k * 2 + (t >= 8 ? 1 : 0))],
          p = ladder[Math.max(0, Math.min(ladder.length - 1, at + up))],
          // (what is held or stands on the beat belongs to the chord)
          to = l >= 3 || t % 4 === 0 ? [0, 1, -1, 2, -2, 3, -3].map(d => p + d).find(q => tones(c).includes(((q % 12) + 12) % 12)) : p; // prettier-ignore
        N.push({ a: k * 16 + t, b: k * 16 + t + l, p: to ?? p, v: t % 8 === 0 ? 0.84 : 0.72 });
      }
      if (end) {
        const c = tones(chords.at(-1)),
          p = ladder.filter(q => c.includes(q % 12)).sort((x, y) => Math.abs(x - 72) - Math.abs(y - 72))[0] ?? 72;
        N.push({ a: k * 16 + 8, b: k * 16 + 14, p, v: 0.8 });
      }
    }
    return N;
  };
  const mood = (id, seed = Math.floor(Math.random() * 1000)) => {
    const m = MOODS.find(q => q[0] === id);
    if (!m) return null;
    let a = (seed + 1) * 7919;
    const dice = () => {
      a = (a * 1664525 + 1013904223) >>> 0;
      return (a >>> 4) / 2 ** 28;
    };
    for (let i = 0; i < 5; i++) dice();
    const C = m[3].split("|"),
      N = melody(m[2], C, dice),
      rows = [];
    C.forEach((c, k) => {
      let text = '"' + c + '"',
        at = k * 8;
      const end = at + 8;
      for (const n of N) {
        if (n.b <= k * 8 || n.a >= end) continue;
        const from = Math.max(n.a, k * 8),
          to = Math.min(n.b, end);
        if (from > at) text += "z" + (from - at);
        text += (n.v > 0.8 ? "!f!" : "!mf!") + pitch(n.p) + (to - from) + (n.b > end ? "-" : "");
        at = to;
      }
      if (at < end) text += "z" + (end - at);
      rows.push(text + "|");
    });
    return ["X:1", "T:" + m[1] + " jam " + (seed + 1), "M:4/4", "L:1/8", "Q:1/4=" + m[4], "%%isles band", "K:" + m[2], 'V:1 name="Tune"', rows.join("\n"), ""].join("\n"); // prettier-ignore
  };

  // ---- as a MIDI file: one track for the tempo, and one for each part
  const midi = S => {
    const PPQ = 480,
      [X, Y] = beatsOf(S),
      tick = s => Math.max(0, Math.round(line(X, Y, s) * PPQ));
    const vlq = n => {
      const o = [n & 127];
      while ((n >>= 7)) o.unshift((n & 127) | 128);
      return o;
    };
    const say = t => [...new TextEncoder().encode(t.slice(0, 60))],
      track = E => {
        // (what ends comes before what begins at the same moment)
        E.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
        const o = [];
        let t = 0;
        for (const [at, , d] of E) {
          o.push(...vlq(at - t), ...d);
          t = at;
        }
        o.push(0, 255, 47, 0);
        const n = o.length;
        return [77, 84, 114, 107, n >>> 24, (n >> 16) & 255, (n >> 8) & 255, n & 255].concat(o);
      };
    const T = [[0, 0, [255, 3, ...vlq(say(S.title).length), ...say(S.title)]]];
    let was = 0;
    for (let i = 0; i + 1 < X.length; i++) {
      const per = ((X[i + 1] - X[i]) / (Y[i + 1] - Y[i] || 1)) * 1e6;
      if (!(per > 0) || Math.abs(per / was - 1) < 0.004) continue;
      was = per;
      const u = clamp24(per);
      T.push([Math.round((i ? Y[i] : 0) * PPQ), 1, [255, 81, 3, u >> 16, (u >> 8) & 255, u & 255]]);
    }
    const out = [track(T)];
    let ch = 0;
    for (const p of S.parts) {
      const drums = p.on === "drums",
        c = drums ? 9 : ch % 16;
      if (!drums) do ch++; while (ch % 16 === 9); // prettier-ignore
      const E = [[0, 0, [255, 3, ...vlq(say(p.name).length), ...say(p.name)]]];
      if (!drums) E.push([0, 1, [192 | c, GM[p.on] || 0]]);
      for (const [s, d, n, v] of p.notes) {
        const a = tick(s);
        E.push([a, 3, [144 | c, n & 127, Math.max(1, Math.min(127, Math.round(v * 127)))]]);
        E.push([Math.max(a + 1, tick(s + d)), 2, [128 | c, n & 127, 0]]);
      }
      out.push(track(E));
    }
    const H = [77, 84, 104, 100, 0, 0, 0, 6, 0, 1, 0, out.length, PPQ >> 8, PPQ & 255],
      all = new Uint8Array(H.length + out.reduce((a, t) => a + t.length, 0));
    all.set(H);
    let i = H.length;
    for (const t of out) (all.set(t, i), (i += t.length));
    return all;
  };
  const clamp24 = v => Math.max(1, Math.min(0xffffff, Math.round(v)));
  return { MOODS, mood, layer, without, midi };
})();
