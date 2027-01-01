// MIDI files as tunes for a jam: MIDI.read(bytes, name) -> the same tune as a text in ABC (abc.js), or "" when it isn't one. From there on it is a tune like any other: it goes in the song book, over to friends and into everybody's hands, and nobody else has to know about MIDI.
// Each channel of a track becomes a part, with the name it has or that of its instrument, and channel 10 the drums. The words of a karaoke file (.kar, and .mid with words in it) go under the notes they belong to, and are sung (choir.js).
// Times are kept to a 24th of a beat: a player who drags a little still does. Bends, pedals and effects are left out. Author: rivet.
"use strict";
const MIDI = (() => {
  const GRID = 24, // (steps to a quarter)
    MOST = { bytes: 3e6, events: 400000, parts: 16, bars: 1200 },
    GM = ["Piano", "Bells", "Organ", "Guitar", "Bass", "Strings", "Choir strings", "Brass", "Sax", "Flute", "Synth melody", "Pad strings", "Synth", "Banjo and pipes", "Chimes", "Effects"], // prettier-ignore
    // (the last but one of them are each something else)
    FOLK = { 105: "Banjo", 109: "Bagpipes", 110: "Fiddle", 21: "Accordion", 22: "Harmonica", 23: "Accordion", 46: "Harp", 52: "Voices", 53: "Voices", 54: "Voices", 56: "Trumpet", 57: "Trombone", 58: "Tuba", 60: "Horn", 71: "Clarinet", 74: "Recorder", 78: "Whistle" }, // prettier-ignore
    LOUD = [["pp", 0.35], ["p", 0.48], ["mp", 0.6], ["mf", 0.72], ["f", 0.84], ["ff", 0.94]], // prettier-ignore
    LETTER = ["=C", "^C", "=D", "^D", "=E", "=F", "^F", "=G", "^G", "=A", "^A", "=B"],
    MAJOR = ["Cb", "Gb", "Db", "Ab", "Eb", "Bb", "F", "C", "G", "D", "A", "E", "B", "F#", "C#"],
    MINOR = ["Ab", "Eb", "Bb", "F", "C", "G", "D", "A", "E", "B", "F#", "C#", "G#", "D#", "A#"];
  const clean = (t, n) => t.replace(/[\p{Cc}\p{Cf}"%\\[\]]/gu, " ").replace(/\s+/g, " ").trim().slice(0, n); // prettier-ignore
  const says = b => {
    try {
      return new TextDecoder("utf-8", { fatal: true }).decode(b);
    } catch (e) {
      return new TextDecoder("windows-1252").decode(b);
    }
  };
  // ---- what is in the file, in its own ticks
  const open = B => {
    let i = 0;
    const u32 = k => B[k] * 16777216 + (B[k + 1] << 16) + (B[k + 2] << 8) + B[k + 3],
      is = (k, t) => [...t].every((c, j) => B[k + j] === c.charCodeAt(0));
    // (some have a few bytes of somebody's before it)
    while (i < Math.min(B.length, 4096) && !is(i, "MThd")) i++;
    if (!is(i, "MThd") || i + 14 > B.length) return null;
    const div = (B[i + 12] << 8) | B[i + 13],
      // (film time: so many pictures a second, and so many ticks to each. As if it were two quarters a second)
      tick = div & 0x8000 ? ((256 - (div >> 8)) * (div & 255)) / 2 : div;
    if (!tick) return null;
    i += 8 + u32(i + 4);
    const F = {
      tick,
      tempo: [],
      metre: [],
      key: null,
      names: [],
      words: [],
      texts: [],
      notes: [],
      programs: new Map(),
    };
    let events = 0;
    for (let n = 0; n < 256 && i + 8 <= B.length; n++) {
      const end = Math.min(B.length, i + 8 + u32(i + 4));
      if (!is(i, "MTrk")) {
        i = end;
        continue;
      }
      let k = i + 8,
        t = 0,
        st = 0;
      const on = new Map(),
        vol = new Array(16).fill(1),
        num = () => {
          let v = 0;
          for (let j = 0; j < 4 && k < end; j++) {
            const b = B[k++];
            v = v * 128 + (b & 127);
            if (b < 128) break;
          }
          return v;
        },
        off = (c, p) => {
          const q = on.get(c * 128 + p);
          if (q) ((q.e = t), on.delete(c * 128 + p));
        };
      while (k < end && events++ < MOST.events) {
        t += num();
        if (k >= end) break;
        if (B[k] >= 128) st = B[k++];
        if (st === 0xff) {
          const m = B[k++],
            l = num(),
            d = B.subarray(k, Math.min(end, k + l));
          k += l;
          if (m === 0x2f) break;
          if (m === 0x51 && l === 3) F.tempo.push([t, 6e7 / ((d[0] << 16) | (d[1] << 8) | d[2] || 5e5)]);
          else if (m === 0x58 && l >= 2) F.metre.push([t, d[0] || 4, 2 ** Math.min(6, d[1])]);
          else if (m === 0x59 && l >= 2 && !F.key) F.key = [(d[0] << 24) >> 24, d[1]];
          else if (m === 3)
            F.names[n] =
              F.names[n] ||
              clean(says(d), 28)
                .replace(/^([^:]+):\1?:?$/, "$1")
                .replace(/:+$/, "");
          else if (m === 5) F.words.push([t, says(d), n]);
          else if (m === 1) F.texts.push([t, says(d), n]);
          st = 0;
        } else if (st === 0xf0 || st === 0xf7) {
          k += num();
          st = 0;
        } else if (st >= 128) {
          const c = st & 15,
            h = st >> 4,
            a = B[k++] & 127,
            b = h === 12 || h === 13 ? 0 : B[k++] & 127;
          if (h === 9 && b) {
            off(c, a);
            const q = { t, e: -1, p: a, v: (b / 127) * vol[c], c, n };
            on.set(c * 128 + a, q);
            F.notes.push(q);
          } else if (h === 8 || h === 9) off(c, a);
          else if (h === 12 && !F.programs.has(n + ":" + c)) F.programs.set(n + ":" + c, a);
          else if (h === 11 && a === 7) vol[c] = 0.35 + (0.65 * b) / 100;
        } else k++;
      }
      for (const q of on.values()) q.e = t;
      i = end;
    }
    return F.notes.length ? F : null;
  };
  // ---- words: which part has them, and a piece of a word for each of its notes
  const sung = (F, parts) => {
    // (a karaoke file keeps them among its texts; what begins with @ is about the file)
    const T = F.texts.filter(q => !/^@/.test(q[1])),
      by = new Map();
    for (const q of T) by.set(q[2], (by.get(q[2]) || []).concat([q]));
    const kar = [...by.values()].reduce((a, L) => (L.length > a.length ? L : a), []),
      W = (F.words.length >= 8 ? F.words : kar.length >= 16 ? kar : []).filter(q => q[1].trim()).sort((a, b) => a[0] - b[0]); // prettier-ignore
    if (!W.length) return;
    const near = F.tick / 6;
    let best = null;
    for (const P of parts) {
      if (P.drums) continue;
      const on = [...new Set(P.notes.map(q => q.t))].sort((a, b) => a - b);
      let hit = 0,
        k = 0;
      for (const [t] of W) {
        while (k + 1 < on.length && Math.abs(on[k + 1] - t) <= Math.abs(on[k] - t)) k++;
        if (Math.abs(on[k] - t) < near) hit++;
      }
      // (one note for each piece, and no more of them than that: the tune, and not the piano that goes along with it)
      const k2 = hit / W.length - 0.25 * Math.max(0, on.length / W.length - 1);
      if (!best || k2 > best.k) best = { P, k: k2, on, hit };
    }
    if (!best || best.hit < W.length * 0.6) return;
    // (a word goes on unless there is a space or a new line, and some write - for that)
    const at = new Map();
    let k = 0;
    W.forEach(([t, w], i) => {
      const then = W[i + 1],
        bare = w.replace(/^[\\/]/, "").trim(),
        more =
          then && !/[\s-]$/.test(w) && !/^[\s\\/]/.test(then[1]) && !/[.,!?;:]$/.test(bare) ? true : /-$/.test(bare);
      while (k + 1 < best.on.length && Math.abs(best.on[k + 1] - t) <= Math.abs(best.on[k] - t)) k++;
      const s = clean(bare.replace(/[-_*|~]/g, ""), 20).replace(/ /g, "~");
      if (s && !at.has(best.on[k])) at.set(best.on[k], s + (more ? "-" : ""));
    });
    best.P.words = at;
    // (a choir: the others who sing have the same words, where they sing at the same time)
    const L = [...at];
    for (const P of parts) {
      if (P === best.P || P.drums || !/sopran|alto|tenor|bass(es|o)\b|bariton|choir|chorus|voice|vocal/i.test(F.names[P.n] || "")) continue; // prettier-ignore
      P.words = new Map();
      for (const o of P.notes) {
        const w = L.find(([t]) => Math.abs(t - o.t) < near);
        if (w) P.words.set(o.t, w[1]);
      }
      if (!P.words.size) P.words = null;
    }
  };
  const length = n => (n === 1 ? "" : String(n));
  const pitch = p => {
    const o = Math.floor(p / 12) - 5,
      l = LETTER[((p % 12) + 12) % 12];
    return o >= 1 ? l.toLowerCase() + "'".repeat(o - 1) : l + ",".repeat(-o);
  };
  const read = (bytes, name = "") => {
    const B = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
    if (B.length > MOST.bytes) return "";
    const F = open(B);
    if (!F) return "";
    const g = t => Math.round((t / F.tick) * GRID),
      P = new Map();
    for (const q of F.notes) {
      const k = q.n + ":" + q.c;
      if (!P.has(k)) P.set(k, { n: q.n, c: q.c, drums: q.c === 9, program: F.programs.get(k) ?? [...F.programs].find(([w]) => w.endsWith(":" + q.c))?.[1] ?? 0, notes: [] }); // prettier-ignore
      P.get(k).notes.push(q);
    }
    let parts = [...P.values()];
    sung(F, parts);
    // (more than there is room for: those with the fewest notes are left out)
    if (parts.length > MOST.parts) {
      const keep = new Set([...parts].sort((a, b) => !!b.words - !!a.words || b.notes.length - a.notes.length).slice(0, MOST.parts)); // prettier-ignore
      parts = parts.filter(q => keep.has(q));
    }
    // whoever sings comes first, then whoever plays what lies highest, and the drums at the end
    const mean = q => q.notes.reduce((a, o) => a + o.p, 0) / q.notes.length;
    parts.sort((a, b) => !!b.words - !!a.words || a.drums - b.drums || mean(b) - mean(a));
    // ---- bars: where each begins, as far as the last note
    const end = Math.max(...parts.flatMap(q => [q.notes.reduce((a, o) => Math.max(a, g(o.e), g(o.t) + 1), 0)])),
      M = F.metre.sort((a, b) => a[0] - b[0]),
      bars = [];
    for (let t = 0, m = 0, now = [0, 4, 4]; t < end && bars.length < MOST.bars;) {
      while (m < M.length && g(M[m][0]) <= t + 1) now = M[m++];
      bars.push({ t, n: now[1], d: now[2] });
      t += Math.max(1, Math.round((now[1] * 4 * GRID) / now[2]));
    }
    // (nobody waits for bars without a note at the beginning)
    const first = Math.min(...parts.map(q => q.notes.reduce((a, o) => Math.min(a, g(o.t)), 1e9)));
    while (bars.length > 1 && bars[1].t <= first) bars.shift();
    const stop = bars.length >= MOST.bars ? bars.at(-1).t : end;
    // tempo: what changes, no finer than a beat
    const Q = [];
    for (const [t, v] of F.tempo.sort((a, b) => a[0] - b[0])) {
      const q = Q.at(-1),
        at = Math.max(bars[0].t, g(t)),
        bpm = Math.max(10, Math.min(600, Math.round(v)));
      if (q && at - q[0] < GRID) q[1] = bpm;
      else if (!q || Math.abs(q[1] / bpm - 1) > 0.015) Q.push([at, bpm]);
    }
    if (!Q.length || Q[0][0] > bars[0].t) Q.unshift([bars[0].t, 120]);
    const title = F.texts.filter(q => /^@T/.test(q[1])).map(q => clean(q[1].slice(2), 60))[0] || clean(name, 60) || F.names.find(Boolean) || "A tune"; // prettier-ignore
    const key = F.key ? (F.key[1] ? MINOR[F.key[0] + 7] : MAJOR[F.key[0] + 7]) : null,
      out = ["X:1", "T:" + title, "M:" + bars[0].n + "/" + bars[0].d, "L:1/" + 4 * GRID, "Q:1/4=" + Q[0][1], "K:" + (key || "C") + (key && F.key[1] ? "m" : "")]; // prettier-ignore
    const names = new Map(),
      // (a name that several tracks have says whose program wrote the file, and not what plays)
      often = t => t && parts.filter(q => F.names[q.n] === t).length > 1;
    parts.forEach((q, i) => {
      const own = F.names[q.n] && /sopran|alto|tenor|bass|bariton/i.test(F.names[q.n]);
      let s = q.drums ? "Drums" : q.words && !own ? "Voice" : F.names[q.n] && !often(F.names[q.n]) && !/^(track|untitled|midi|channel|staff)?[\s\d#:-]*$/i.test(F.names[q.n]) ? F.names[q.n] : FOLK[q.program] || GM[q.program >> 3]; // prettier-ignore
      const n = (names.get(s) || 0) + 1;
      names.set(s, n);
      if (n > 1) s += " " + n;
      out.push("V:" + (i + 1) + ' name="' + s + '"', "%%MIDI program " + q.program);
      // ---- each of its notes from when to when, and then everything cut at every moment something begins or ends: what goes on over a cut is tied
      const N = q.notes.map(o => ({ a: g(o.t), b: Math.max(g(o.t) + 1, g(o.e)), p: o.p, v: o.v, raw: o.t })).filter(o => o.a < stop).sort((a, b) => a.a - b.a || a.p - b.p), // prettier-ignore
        on = [...new Set(N.map(o => o.a))];
      let k = 0;
      const last = new Map();
      for (const o of N) {
        while (k < on.length && on[k] <= o.a) k++;
        // (let go of a hair before or after the next one: that is the same moment, and a drum is as long as it likes)
        let j = k;
        while (j < on.length && on[j] < o.b - 2) j++;
        if (q.drums) o.b = Math.min(on[k] ?? stop, o.a + GRID / 2);
        else if (j < on.length && Math.abs(on[j] - o.b) <= 2 && on[j] > o.a) o.b = on[j];
        o.b = Math.min(o.b, stop);
        const was = last.get(o.p);
        if (was && was.b > o.a) was.b = o.a;
        last.set(o.p, o);
      }
      const cuts = [...new Set([...N.flatMap(o => [o.a, o.b]), ...bars.map(b => b.t), ...Q.map(x => x[0]), stop])].filter(t => t >= bars[0].t && t <= stop).sort((a, b) => a - b); // prettier-ignore
      let line = "",
        words = [],
        bar = 0,
        qi = 1,
        ni = 0,
        loud = "",
        now = [];
      const flush = () => {
        if (line.trim()) out.push(line.trim());
        if (words.some(w => w !== "*" && w !== "_")) out.push("w:" + words.join(" ").replace(/- /g, "-").replace(/-_/g, "- _")); // prettier-ignore
        line = "";
        words = [];
      };
      for (let c = 0; c + 1 < cuts.length; c++) {
        const a = cuts[c],
          b = cuts[c + 1];
        while (bar + 1 < bars.length && bars[bar + 1].t <= a) {
          bar++;
          line += "|";
          if (line.length > 70) flush();
          if (bars[bar].n !== bars[bar - 1].n || bars[bar].d !== bars[bar - 1].d) line += "[M:" + bars[bar].n + "/" + bars[bar].d + "]"; // prettier-ignore
        }
        while (qi < Q.length && Q[qi][0] <= a) line += "[Q:1/4=" + Q[qi++][1] + "]";
        now = now.filter(o => o.b > a && o.b > o.a);
        let fresh = null;
        while (ni < N.length && N[ni].a <= a) {
          if (N[ni].b > a) (now.push(N[ni]), (fresh = fresh || N[ni]));
          ni++;
        }
        if (!now.length) {
          line += "z" + length(b - a) + " ";
          continue;
        }
        if (fresh) {
          const v = Math.max(...now.filter(o => o.a === a).map(o => o.v)),
            l = LOUD.reduce((x, y) => (Math.abs(y[1] - v) < Math.abs(x[1] - v) ? y : x))[0];
          if (l !== loud) line += "!" + (loud = l) + "!";
        }
        // (ten at once is what a chord holds)
        const S = now.length > 10 ? now.slice(-10) : now,
          one = S.length === 1;
        line += (one ? "" : "[") + S.map(o => pitch(o.p) + (one ? length(b - a) : "") + (o.b > b ? "-" : "")).join("") + (one ? "" : "]" + length(b - a)) + " "; // prettier-ignore
        if (q.words) words.push((fresh && N.filter(o => o.a === a).map(o => q.words.get(o.raw)).find(Boolean)) || "_"); // prettier-ignore
      }
      line += "|";
      flush();
    });
    return out.join("\n");
  };
  // (by how it begins, for whoever was handed a file: RIFF is what some players wrap one in)
  const is = bytes => {
    const B = new Uint8Array(bytes.slice ? bytes.slice(0, 64) : bytes),
      t = String.fromCharCode(...B);
    return t.startsWith("MThd") || (t.startsWith("RIFF") && t.includes("RMID"));
  };
  return { read, is, MOST };
})();
