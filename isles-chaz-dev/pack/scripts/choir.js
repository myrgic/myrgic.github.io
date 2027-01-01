// Singing in a jam: whoever has taken a part with nothing but their voice. The notes are the part's own, the words those under it (abc.js), and the voice is theirs (tongue.js). Every page works it out for itself, as it does with all that is played, so nothing of it goes over the line.
//   CHOIR.sing(J, c, b, t)    once in every picture, for c who plays J with the body b: what is soon to be heard is worked out in a worker, and played when its time has come. t: {p0: where the tune is, when(p): the sound card's time for a place in it, ends: where it is over}
//   CHOIR.now(J, c, pos)      {open: 0 to 1, round: 0 to 1} how far their mouth is open just now, and how round
//   CHOIR.line(J, part, pos, round)   the words of the line that is being sung, and how far it has got
//   CHOIR.stop(c)             they have left off
// A part is cut into breaths. Without words it is sung to la, the bass goes dum, chords are a doo-wop, and the drums are a mouth too. Author: rivet.
"use strict";
const CHOIR = (() => {
  const AHEAD = 3.4, // seconds before it is heard that a breath is asked for
    SOON = 0.3, // and is handed to the sound card
    WORN = new Map(), // parts, cut into breaths: by song, part and who for
    clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
    midi = hz => 69 + 12 * Math.log2(hz / 440),
    // (a chord rings when its notes stand in whole ratios to the lowest of them, and a piano's don't quite. Barbershop is sung like that: so much is each of the twelve moved, in half tones)
    RINGS = [0, 0.12, 0.04, 0.16, -0.14, -0.02, -0.17, 0.02, 0.14, -0.16, -0.31, -0.12],
    LA = [["L", "AA1"], ["D", "AH1"], ["D", "IY1"], ["D", "AH1"]], // prettier-ignore
    WOP = [["D", "UW1"], ["W", "AA1", "P"]]; // prettier-ignore
  // four who sing words to one tune: then they go by the lowest of them
  const close = S => {
    const L = S.parts.filter(p => p.on === "voice");
    return L.length > 2 ? L : null;
  };
  const cut = (S, part, who, speed) => {
    const P = S.parts[part],
      four = close(S),
      low = four && four.reduce((a, p) => (mean(p.notes) < mean(a.notes) ? p : a), four[0]),
      G = [];
    for (const q of P.notes) {
      const g = G.at(-1);
      if (g && q[0] - g.t < 0.03) g.ps.push(q[2]);
      else G.push({ t: q[0], d: q[1], ps: [q[2]], v: q[3], w: q.w, pass: q.pass || 1 });
    }
    if (P.on === "drums") return breaths(S, G, true);
    // (which octave: as near as it gets to where they talk, and a little above. Those who sing together stay where they are written, unless that is nowhere near)
    const at = midi(who.f0) + 7,
      m = mean(P.notes),
      by = four && four.includes(P) ? (Math.abs(m - at) > 15 ? 12 * Math.round((at - m) / 12) : 0) : 12 * Math.round((at - m) / 12); // prettier-ignore
    let was = null,
      n = 0;
    for (const g of G) {
      const ps = g.ps.sort((a, b) => a - b),
        p = ps[ps.length >> 1];
      let just = 0;
      if (low && P !== low && four.includes(P)) {
        const b = low.notes.find(q => q[0] <= g.t + 0.02 && q[0] + q[1] > g.t + 0.02);
        if (b) just = RINGS[(((p - b[2]) % 12) + 12) % 12];
      }
      g.p = p + by + just;
      if (!g.w) {
        // (what is no words: by what the part is)
        g.say = ps.length > 2 ? WOP[n % 2] : P.on === "bass" ? ["D", "AH1", "M"] : LA[was !== null && p === was ? 1 : g.d < 0.16 / speed ? 1 + (n % 3) : n % 2 ? 3 : 0]; // prettier-ignore
        n++;
      }
      was = p;
    }
    return breaths(S, G, false);
  };
  const mean = L => L.reduce((s, q) => s + q[2], 0) / (L.length || 1);
  // where one breathes: where there is a rest or a comma, else at a bar line after some seconds, and never in the middle of a word
  const breaths = (S, G, drums) => {
    const L = [];
    let now = null,
      bi = 0;
    G.forEach((g, i) => {
      const o = G[i - 1];
      while (bi + 1 < S.beats.length && S.beats[bi + 1][0] <= g.t + 0.01) bi++;
      const bar = S.beats[bi] && S.beats[bi][1] && Math.abs(S.beats[bi][0] - g.t) < 0.02,
        mid = o && ((o.w && o.w.some(w => /-$/.test(w || ""))) || (g.w && g.w.some(w => w === "_")));
      // (with words: after a comma or a full stop. Without: at a bar line)
      const held = o ? g.t - now.from : 0,
        comma = o && o.w && o.w.some(w => /[.,!?;:]$/.test(w || "")),
        worded = o && !!o.w;
      if (
        !now ||
        (!mid &&
          (g.t - (o.t + o.d) > (drums ? 1.5 : 0.2) ||
            (comma && held > 1.2) ||
            (bar && held > (drums ? 3 : worded ? 5 : 2.6)) ||
            held > 7.5))
      )
        L.push((now = { from: g.t, notes: [] }));
      now.notes.push(g);
      now.to = g.t + g.d;
    });
    return L;
  };
  const breathsOf = (J, c, b) => {
    const who = TONGUE.of(b),
      k = [J.h, J.w, J.style || "", J.key || 0, c.part, b.name, J.speed].join(":");
    let q = WORN.get(k);
    if (!q || q.who !== who) {
      // (four megabytes to a minute of singing: what was sung last is kept, and more of them than can ever sing at once, or they would push one another out for ever)
      while (WORN.size > 11) WORN.delete(WORN.keys().next().value);
      WORN.set(k, (q = { who, k, L: cut(J.song, c.part, who, J.speed), made: new Map(), drums: J.song.parts[c.part].on === "drums" })); // prettier-ignore
    } else if (WORN.size > 8) (WORN.delete(k), WORN.set(k, q));
    return q;
  };
  // (which of the words: the second time through a repeat, and the next time through all of it)
  const verse = (g, round) => (g.w ? g.w[(round * 2 + g.pass - 1) % g.w.length] || g.w.find(Boolean) || "" : "");
  const ask = (Q, i, round, speed) => {
    const B = Q.L[i],
      // (which of its words: the same ones are the same breath, whatever round it is)
      g1 = B.notes.find(g => g.w && g.w.length > 1),
      v = g1 ? (round * 2 + g1.pass - 1) % g1.w.length : 0,
      k = i + ":" + v;
    let o = Q.made.get(k);
    if (o) return o;
    Q.made.set(k, (o = { pcm: null }));
    TONGUE.song(
      {
        kind: Q.drums ? "beatbox" : "sing",
        who: Q.who,
        notes: Q.drums
          ? B.notes.flatMap(g => g.ps.map(p => ({ t: (g.t - B.from) / speed, d: 0.1, p, v: g.v })))
          : B.notes.map((g, j) => ({
              t: (g.t - B.from) / speed,
              // (up to the next, unless there is a rest)
              d: Math.min(g.d, (B.notes[j + 1] || { t: 1e9 }).t - g.t) / speed,
              p: g.p,
              v: g.v,
              w: g.w ? verse(g, round).replace(/[.,!?;:"]/g, "") : g.say,
            })),
      },
      r => Object.assign(o, r),
    );
    return o;
  };
  const sing = (J, c, b, { p0, when, ends }) => {
    const S = J.song,
      Q = breathsOf(J, c, b),
      N = Q.L.length;
    if (!N) return;
    if (!c.sung || c.sung.Q !== Q) c.sung = { Q, n: null };
    const s = c.sung,
      from = n => Q.L[n % N].from + Math.floor(n / N) * S.secs;
    if (s.n === null) {
      // (from here on: a breath that has begun already is somebody else's)
      const p = Math.max(p0 + 0.05, c.from - 0.02),
        r = Math.max(0, Math.floor(p / S.secs)),
        i = Q.L.findIndex(B => B.from + r * S.secs >= p);
      s.n = i < 0 ? (r + 1) * N : r * N + i;
    }
    for (let n = s.n; n < s.n + 4; n++) {
      const p = from(n);
      if (p >= ends || (p - p0) / J.speed > AHEAD) break;
      const o = ask(Q, n % N, Math.floor(n / N), J.speed);
      if (n !== s.n || (p - p0) / J.speed > SOON + (o.lead || 0.2)) continue;
      // (it is time. If it isn't there yet it comes in late, in the right place, and if it is over before that it is left out)
      if (o.pcm) {
        if (o.pcm.length) BAND.say(c.seat, o.pcm, MOUTH.RATE, when(p) - o.lead);
        s.n++;
      } else if (p0 > p + (Q.L[n % N].to - Q.L[n % N].from) * 0.6) s.n++;
    }
  };
  const OPEN = { AA: 1, AE: 1, AH: 0.8, AO: 0.9, AW: 1, AY: 0.9, EH: 0.7, EY: 0.5, IH: 0.4, IY: 0.35, OW: 0.7, OY: 0.8, UH: 0.5, UW: 0.35, ER: 0.5, AX: 0.5 }, // prettier-ignore
    ROUND = new Set(["OW", "UW", "AO", "OY", "UH"]);
  const now = (J, c, pos) => {
    const Q = c.sung && c.sung.Q;
    if (!Q || pos < 0) return null;
    let B = Q.L[c.sung.b || 0];
    if (!B || pos < B.from || pos > B.to) {
      const i = Q.L.findIndex(q => pos >= q.from && pos <= q.to);
      if (i < 0) return null;
      B = Q.L[(c.sung.b = i)];
    }
    const g = B.notes.findLast(g => g.t <= pos);
    if (!g || pos > g.t + g.d * 0.92) return null;
    if (Q.drums) return pos - g.t < 0.08 ? { open: 0.4, round: 1 } : null;
    const w = g.w ? verse(g, 0) : "",
      v = g.say ? g.say.find(x => /\d/.test(x)).replace(/\d/, "") : /oo|ou|ow|o(?![nmlrst])|u$/i.test(w) ? "OW" : /ee|ea|i|y/i.test(w) ? "IH" : "AH"; // prettier-ignore
    return { open: OPEN[v] || 0.6, round: ROUND.has(v) ? 1 : 0 };
  };
  // the words to sing along to, of a part of a tune by what is written: {k: which line it is, L: [word or piece, its own space before it], i: how many of them have begun}. Null where there are none just now
  const LINES = new Map();
  const line = (J, part, pos, round = 0) => {
    const k = J.h + ":" + J.w + (J.style || "") + ":" + part;
    if (!LINES.has(k)) {
      if (LINES.size > 12) LINES.clear();
      LINES.set(k, J.song.parts[part].notes.some(n => n.w) && J.song.parts[part].on !== "drums" ? cut(J.song, part, { f0: 120 }, 1) : []); // prettier-ignore
    }
    const B = LINES.get(k),
      // (the next one is there a moment before it begins)
      i = B.findLastIndex(b => b.from <= pos + 0.7);
    if (i < 0 || pos > B[i].to + 1.2) return null;
    const L = [];
    let n = 0,
      more = false;
    for (const g of B[i].notes) {
      const w = verse(g, round);
      if (!w || w === "_") continue;
      L.push([w.replace(/-$/, ""), !more]);
      if (g.t <= pos + 0.03) n = L.length;
      more = /-$/.test(w);
    }
    return L.length ? { k: k + i + ":" + round, L, i: n } : null;
  };
  const stop = c => void (c.sung = null);
  return { sing, now, line, stop };
})();
