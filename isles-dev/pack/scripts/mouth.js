// A mouth: text goes in, and out comes somebody saying it. Every sound is worked out here, and nobody was recorded. The cords are a buzz or a breath, the mouth is five resonances over it, and a sentence is how those move (the way Dennis Klatt's machines spoke).
//   MOUTH.words(text, who)    -> Float32Array at MOUTH.RATE: the text, said
//   MOUTH.babble(text, who)   -> the same as a run of small syllables that mean nothing, one for every few letters
//   MOUTH.phones(text)        -> what is said, as sounds: for whoever mends a word
//   MOUTH.teach(list)         how words are said that the rules get wrong: content/sayings.js
// who: {from: "uk", "us", "au" or "sc", f0: how high (hertz), size: of the head, 1 a grown one and more for smaller, range: how lively, speed, breath, rough, flat: in steps of so many half tones, chest: 0 to 1, tin: 0 to 1}
// It knows nothing of the page and uses nothing of it: tongue.js runs `make` in a worker, as it is written here. Author: rivet.
"use strict";
const MOUTH = (function make() {
  const RATE = 24000,
    STEP = RATE / 200, // (everything that moves is said anew two hundred times a second)
    clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  // ---- sounds. A vowel: where its three lowest resonances are, where they go to, and how many thousandths of a second it takes
  const VOWELS = {
    IY: [[300, 2150, 2960], 0, 110],
    IH: [[410, 1850, 2570], 0, 80],
    EY: [[480, 1780, 2520], [340, 2080, 2650], 130],
    EH: [[550, 1720, 2500], 0, 95],
    AE: [[680, 1680, 2450], [650, 1560, 2430], 140], // prettier-ignore
    AA: [[720, 1180, 2600], 0, 135],
    LOT: [[570, 880, 2450], 0, 95],
    AO: [[600, 950, 2570], 0, 135],
    OW: [[540, 1080, 2350], [420, 850, 2300], 135],
    UH: [[450, 1100, 2350], 0, 85],
    UW: [[340, 1150, 2250], [310, 880, 2200], 115], // prettier-ignore
    AH: [[630, 1220, 2550], 0, 85],
    ER: [[470, 1270, 1580], 0, 125],
    AY: [[710, 1180, 2550], [400, 1950, 2550], 155],
    AW: [[700, 1250, 2550], [420, 900, 2350], 155],
    OY: [[550, 900, 2400], [370, 1850, 2500], 160],
    AX: [[500, 1400, 2500], 0, 55], // prettier-ignore
  };
  // all others. f: where the mouth is; v: how much voice; a: breath through it; hiss: from, to, how loud. stop: shut for so long, and then a burst
  const REST = {
    DX: { f: [330, 1700, 2600], v: 0.3, ms: 28 },
    W: { f: [290, 640, 2200], v: 0.55, ms: 65 },
    Y: { f: [270, 2150, 3000], v: 0.55, ms: 60 },
    R: { f: [330, 1180, 1560], v: 0.6, ms: 70 },
    RR: { f: [380, 1350, 1900], v: 0.6, ms: 75, trill: 1 },
    L: { f: [340, 1050, 2850], v: 0.55, ms: 65 }, // prettier-ignore
    M: { f: [260, 950, 2200], v: 0.42, ms: 70, nose: 1 },
    N: { f: [260, 1650, 2600], v: 0.42, ms: 65, nose: 1 },
    NG: { f: [260, 2050, 2800], v: 0.42, ms: 75, nose: 1 }, // prettier-ignore
    S: { f: [320, 1700, 2600], v: 0, hiss: [4600, 8800, 0.34], ms: 105 },
    Z: { f: [300, 1700, 2600], v: 0.3, hiss: [4600, 8800, 0.2], ms: 80 },
    SH: { f: [320, 1900, 2700], v: 0, hiss: [2300, 6000, 0.36], ms: 110 },
    ZH: { f: [300, 1900, 2700], v: 0.3, hiss: [2300, 6000, 0.2], ms: 75 }, // prettier-ignore
    F: { f: [340, 1100, 2200], v: 0, hiss: [1200, 9000, 0.13], ms: 95 },
    V: { f: [300, 1100, 2200], v: 0.38, hiss: [1200, 9000, 0.05], ms: 60 },
    TH: { f: [340, 1350, 2600], v: 0, hiss: [1600, 9500, 0.1], ms: 90 },
    DH: { f: [300, 1350, 2600], v: 0.42, hiss: [1600, 9500, 0.03], ms: 50 },
    HH: { f: null, v: 0, a: 0.5, ms: 60 }, // prettier-ignore
    P: { f: [300, 850, 2200], stop: 65, burst: [400, 1700, 0.55], ah: 48 },
    B: { f: [220, 780, 2150], stop: 60, burst: [300, 1300, 0.55], bar: 0.16 },
    T: { f: [320, 1750, 2650], stop: 55, burst: [3200, 8000, 0.45], ah: 45 },
    D: { f: [260, 1750, 2650], stop: 45, burst: [2600, 6500, 0.45], bar: 0.18 }, // prettier-ignore
    K: { f: [320, 1900, 2450], stop: 60, burst: [1500, 3600, 0.7], ah: 50, back: 1 },
    G: { f: [260, 1900, 2450], stop: 50, burst: [1400, 3200, 0.6], bar: 0.18, back: 1 },
    CH: { f: [320, 1850, 2700], stop: 50, burst: [2300, 6000, 0.4], open: 65 },
    JH: { f: [260, 1850, 2700], stop: 45, burst: [2300, 6000, 0.28], open: 45, bar: 0.14 }, // prettier-ignore
  };
  // ---- where somebody is from: other vowels; r: an R is said though no vowel follows; flap: a T between two vowels is a soft D; bath: "can't" and "last" have the long a
  const FROM = {
    us: { r: 1, flap: 1, V: { AE: [[610, 1880, 2500], [650, 1650, 2430], 150], AO: [[680, 1050, 2550], 0, 140], OW: [[540, 1000, 2350], [410, 780, 2300], 140], AA: [[740, 1160, 2550], 0, 145] } }, // prettier-ignore
    uk: { bath: 1, V: { AE: [[760, 1580, 2450], 0, 115], AA: [[680, 1060, 2550], 0, 165], AO: [[420, 720, 2550], 0, 155], OW: [[520, 1480, 2450], [390, 1020, 2350], 145], AH: [[690, 1260, 2550], 0, 80], ER: [[500, 1480, 2550], 0, 150], EY: [[540, 1850, 2550], [390, 2120, 2650], 135], UW: [[320, 1500, 2250], [300, 1250, 2200], 120], UH: [[400, 980, 2350], 0, 80], AY: [[740, 1260, 2550], [410, 1950, 2550], 160] } }, // prettier-ignore
    au: { bath: 1, V: { AE: [[640, 1800, 2500], 0, 125], LOT: [[600, 920, 2450], 0, 95], AA: [[760, 1420, 2550], 0, 165], AO: [[400, 700, 2550], 0, 155], OW: [[620, 1380, 2450], [400, 1400, 2350], 150], AH: [[740, 1380, 2550], 0, 80], ER: [[440, 1600, 2550], 0, 150], EY: [[650, 1560, 2500], [400, 2150, 2650], 150], IY: [[420, 1900, 2700], [300, 2300, 2950], 130], AY: [[680, 1000, 2500], [420, 1950, 2550], 170], UW: [[330, 1650, 2250], [310, 1750, 2200], 120], EH: [[460, 1900, 2600], 0, 95] } }, // prettier-ignore
    sc: { r: 1, roll: 1, V: { AE: [[740, 1420, 2500], 0, 110], AA: [[740, 1400, 2500], 0, 130], AO: [[560, 880, 2500], 0, 125], LOT: [[560, 900, 2500], 0, 100], OW: [[430, 820, 2350], 0, 130], EY: [[410, 2080, 2650], 0, 125], UW: [[330, 1650, 2250], 0, 95], UH: [[330, 1620, 2250], 0, 85], AH: [[620, 1180, 2500], 0, 80], ER: [[540, 1350, 2100], 0, 90], AY: [[600, 1350, 2500], [390, 2000, 2550], 135], AW: [[560, 1250, 2450], [360, 1450, 2300], 140], IH: [[480, 1700, 2500], 0, 75] } }, // prettier-ignore
  };
  const BATH = new Set("after afternoon afterwards answer ask asked asks asking can't shan't last past fast faster fastest glass glasses grass bath path paths dance danced dances dancing chance half laugh laughed laughing castle plant plants plank branch task basket master rather class pass passed example".split(" ")), // prettier-ignore
    WEAK = new Set("the a an to of and in on at is it it's i'm was were for with that them they but or as by my your you we he she his her be been are am have has had do does from so if can will would could".split(" ")); // prettier-ignore
  // ---- how a word is said: as it was taught, else an ending taken off and then as it was taught, else by its letters
  const KNOWN = new Map(),
    SIGNS = "IY IH EY EH AE AA AO OW UH UW AH ER AY AW OY AX W Y R L M N NG S Z SH ZH F V TH DH HH P B T D K G CH JH".split(" "), // prettier-ignore
    LETTERS = "aeiouAEIOUxyzXYZwjrlmnNsSCcfvtTDhpbBdkgqJ";
  // (the list is one long string, "word=sounds " after another: a sound is a letter of LETTERS, and the vowel with the weight on it has a ' before it)
  const teach = list => {
    for (const q of list.split(" ")) {
      const i = q.indexOf("=");
      if (i > 0) KNOWN.set(q.slice(0, i), q.slice(i + 1));
    }
  };
  const unpack = s => {
    const L = [];
    let weight = 0;
    for (const ch of s)
      if (ch === "'") weight = 1;
      else {
        const n = SIGNS[LETTERS.indexOf(ch)];
        L.push(VOWELS[n] ? n + (weight ? 1 : 0) : n);
        weight = 0;
      }
    return L;
  };
  // letters, the longest that fit first. ^ the beginning, $ the end; what follows a / has to come after them
  const RULES = (
    "^kn=N ^wr=R ^gn=N ^ps=S ^wh=W ^x=Z ^who=HH,UW ^one=W,AH,N ^over=OW,V,ER ^under=AH,N,D,ER ^be=B,IH ^de=D,IH ^re=R,IY ^un=AH,N ^sch=S,K " +
    "tion$=SH,AX,N tions$=SH,AX,N,Z sion$=ZH,AX,N cious$=SH,AX,S tious$=SH,AX,S ous$=AX,S ture$=CH,ER tures$=CH,ER,Z ight=AY,T ough$=OW ought=AO,T aught=AO,T igh=AY augh=AE,F eigh=EY " +
    "ness$=N,AX,S less$=L,AX,S ful$=F,AX,L ment$=M,AX,N,T able$=AX,B,AX,L ible$=AX,B,AX,L le$=AX,L les$=AX,L,Z ing$=IH,NG ings$=IH,NG,Z ism$=IH,Z,AX,M age$=IH,JH ages$=IH,JH,IH,Z ey$=IY y$=IY ly$=L,IY ary$=EH,R,IY ory$=AO,R,IY " +
    "er$=ER ers$=ER,Z or$=ER ors$=ER,Z ed$/td=IH,D er/r=EH,R err=EH,R arr=AE,R ear=IH,R eer=IH,R air=EH,R are$=EH,R ares$=EH,R,Z ere$=IH,R ire=AY,ER ore=AO,R oar=AO,R oor=AO,R our=AW,ER ure=Y,UH,R war=W,AO,R wor=W,ER qua=K,W,AA wa=W,AA ar=AA,R or=AO,R er=ER ir=ER ur=ER " +
    "tch=CH ch=CH ckn=K,N ck=K cqu=K,W dge=JH dg=JH gh= gg=G gn$=N gue$=G que$=K ng$=NG ngs$=NG,Z nge=N,JH ng=NG,G nk=NG,K ph=F qu=K,W sh=SH ssi=SH ss=S sc/eiy=S sc=S,K th=TH wh=W zz=Z bb=B cc=K dd=D ff=F ll=L mm=M nn=N pp=P rr=R tt=T mb$=M mn$=M " +
    "all=AO,L alk=AO,K alm=AA,M aw=AO au=AO ai=EY ay=EY ee=IY ea=IY ei=IY ew=UW eu=Y,UW ie$=AY ies$=IY,Z ie=IY oa=OW oe=OW oi=OY oy=OY oo=UW ou=AW ow$=OW ow=AW ue$=UW ui=UW " +
    "ce$=S ces$=S,IH,Z se$=Z ses$=Z,IH,Z ge$=JH ges$=JH,IH,Z ve$=V es$/~= c/eiy=S c=K g/eiy=JH g=G s$=Z x=K,S j=JH b=B d=D f=F h=HH k=K l=L m=M n=N p=P q=K r=R s=S t=T v=V w=W y=IH z=Z e$="
  )
    .split(" ")
    .map(q => {
      const [a, out] = q.split("="),
        [pat, next] = a.split("/"),
        t = pat.replace(/[\^$]/g, "");
      return { t, first: pat[0] === "^", last: pat.at(-1) === "$", next, out: out ? out.split(",") : [] };
    })
    .filter(r => r.next !== "~");
  const LONG = { a: "EY", e: "IY", i: "AY", o: "OW", u: "UW" },
    SHORT = { a: "AE", e: "EH", i: "IH", o: "AA", u: "AH" };
  const byLetters = w => {
    const L = [];
    w = w.replace(/'/g, "");
    for (let i = 0; i < w.length;) {
      let r = null;
      for (const q of RULES)
        if ((!r || q.t.length > r.t.length) && w.startsWith(q.t, i) && (!q.first || !i) && (!q.last || i + q.t.length === w.length) && (!q.next || (i + q.t.length < w.length && q.next.includes(w[i + q.t.length]))) && (i || !/^e\$?$/.test(q.t))) r = q; // prettier-ignore
      // (a last e is silent, unless there is no other vowel in the word: "me")
      if (r && r.t === "e" && !L.some(x => VOWELS[x])) r = null;
      if (r) {
        L.push(...r.out);
        i += r.t.length;
        continue;
      }
      const v = w[i];
      if (LONG[v]) {
        // (one consonant and then a vowel, or the end of a short word: it is long, as in "make" and "no")
        const open = /^[aeiou][bcdfgklmnprstvz][aeiouy]/.test(w.slice(i)) && !/^[aeiou][^e]e[a-z]{2}/.test(w.slice(i)) ? /^.[^aeiou](e(s|d)?$|ing$|[aiou])/.test(w.slice(i)) : i === w.length - 1; // prettier-ignore
        L.push((open ? LONG : SHORT)[v]);
      }
      i++;
    }
    // the weight is on the first full vowel, and what is left of short ones after it is hardly said
    let done = false;
    return L.map(x => {
      if (!VOWELS[x]) return x;
      if (!done && x !== "AX") return ((done = true), x + 1);
      return (/^(AE|AH|AA|EH)$/.test(x) ? "AX" : x) + 0;
    });
  };
  const SPELT = { a: "EY1", b: "B IY1", c: "S IY1", d: "D IY1", e: "IY1", f: "EH1 F", g: "JH IY1", h: "EY1 CH", i: "AY1", j: "JH EY1", k: "K EY1", l: "EH1 L", m: "EH1 M", n: "EH1 N", o: "OW1", p: "P IY1", q: "K Y UW1", r: "AA1 R", s: "EH1 S", t: "T IY1", u: "Y UW1", v: "V IY1", w: "D AH1 B AX0 L Y UW0", x: "EH1 K S", y: "W AY1", z: "Z EH1 D" }; // prettier-ignore
  const sounds = w => {
    if (KNOWN.has(w)) return unpack(KNOWN.get(w));
    const hard = L => /^(P|T|K|F|TH|S|SH|CH)$/.test(L.at(-1)),
      hisses = L => /^(S|Z|SH|ZH|CH|JH)$/.test(L.at(-1));
    for (const [end, back, add] of [
      ["'s", [""], L => [...L, ...(hisses(L) ? ["IH0", "Z"] : hard(L) ? ["S"] : ["Z"])]],
      ["es", ["", "e"], L => [...L, ...(hisses(L) ? ["IH0", "Z"] : hard(L) ? ["S"] : ["Z"])]],
      ["s", [""], L => [...L, ...(hisses(L) ? ["IH0", "Z"] : hard(L) ? ["S"] : ["Z"])]],
      ["ed", ["", "e"], L => [...L, ...(/^[TD]$/.test(L.at(-1)) ? ["IH0", "D"] : hard(L) ? ["T"] : ["D"])]],
      ["ing", ["", "e"], L => [...L, "IH0", "NG"]],
      ["ly", ["", "le"], L => [...L, "L", "IY0"]],
      ["er", ["", "e"], L => [...L, "ER0"]],
      ["ness", [""], L => [...L, "N", "AX0", "S"]],
      ["less", [""], L => [...L, "L", "AX0", "S"]],
    ])
      if (w.length > end.length + 1 && w.endsWith(end))
        for (const b of back) {
          const q = w.slice(0, -end.length) + b,
            one = q.replace(/(.)\1$/, "$1");
          for (const k of [q, one]) if (KNOWN.has(k)) return add(unpack(KNOWN.get(k)));
        }
    // (two words in one: "driftwood")
    for (let i = w.length - 3; i >= 3; i--)
      if (KNOWN.has(w.slice(0, i)) && KNOWN.has(w.slice(i)))
        return [...unpack(KNOWN.get(w.slice(0, i))), ...unpack(KNOWN.get(w.slice(i))).map(x => x.replace("1", "0"))];
    return byLetters(w);
  };
  const UNITS = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split(" "), // prettier-ignore
    TENS = "twenty thirty forty fifty sixty seventy eighty ninety".split(" ");
  const number = n =>
    n < 20
      ? UNITS[n]
      : n < 100
        ? TENS[((n / 10) | 0) - 2] + (n % 10 ? " " + UNITS[n % 10] : "")
        : n < 1000
          ? UNITS[(n / 100) | 0] + " hundred" + (n % 100 ? " and " + number(n % 100) : "")
          : n < 1e6
            ? number((n / 1000) | 0) + " thousand" + (n % 1000 ? (n % 1000 < 100 ? " and " : " ") + number(n % 1000) : "") // prettier-ignore
            : String(n).split("").map(d => UNITS[+d]).join(" "); // prettier-ignore
  // -> [{w, p: its sounds, weak} or {stop: "."}]
  const phones = text => {
    const L = [];
    text = String(text)
      .slice(0, 400)
      // (what stands between stars is done and not said, and nobody reads out an address)
      .replace(/\*[^*]*\*/g, " ")
      .replace(/https?:\S+/gi, " a link ")
      .replace(/[\u2018\u2019]/g, "'")
      .replace(/&/g, " and ")
      .replace(/%/g, " percent ")
      .replace(/(\d),(\d{3})/g, "$1$2")
      .replace(/(\d)\.(\d)/g, "$1 point $2")
      .replace(
        /\d+/g,
        d =>
          " " +
          (d.length > 6
            ? d
                .split("")
                .map(x => UNITS[+x])
                .join(" ")
            : number(+d)) +
          " ",
      ) // prettier-ignore
      .replace(/(\.\.\.|\u2026|[;:\u2013\u2014()"\n])/g, ", ")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
    for (const q of text.match(/[A-Za-z']+|[.,!?]/g) || []) {
      if (/[.,!?]/.test(q)) {
        if (L.length && L.at(-1).stop) {
          if (/[!?]/.test(q)) L.at(-1).stop = q;
        } else if (L.length) L.push({ stop: q });
        continue;
      }
      const w = q.toLowerCase().replace(/^'+|'+$/g, "");
      if (!w) continue;
      // (VR, NPC: letter by letter; so is a word without a vowel, unless it is a hum)
      if (
        !KNOWN.has(w) &&
        ((/^[A-Z]{2,5}$/.test(q) && text !== text.toUpperCase()) || (!/[aeiouy]/.test(w) && w.length < 6))
      ) {
        if (/^h?m+$/.test(w)) L.push({ w, p: ["HH", "M", "M", "M"] });
        else if (/^s?h+$/.test(w)) L.push({ w, p: ["SH", "SH"] });
        else L.push({ w, p: [...w].flatMap(c => (SPELT[c] ? SPELT[c].split(" ") : [])) });
        continue;
      }
      // (a word drawn out is said as it would be: "sooooo")
      L.push({ w, p: sounds(KNOWN.has(w) ? w : w.replace(/(.)\1{2,}/g, "$1$1")), weak: WEAK.has(w) });
    }
    return L;
  };
  // the same words in somebody's own accent
  const accent = (W, from) => {
    const A = FROM[from] || FROM.uk,
      all = [],
      cut = [],
      vowel = x => /\d/.test(x || ""),
      at = j => (all[j] ? all[j][0].p[all[j][1]] : "");
    for (const w of W) if (w.p) w.p.forEach((x, i) => all.push([w, i])); else all.push([{ p: [""] }, 0]); // prettier-ignore
    all.forEach(([w, i], j) => {
      const x = w.p[i],
        n = x.replace(/\d/, ""),
        st = (x.match(/\d/) || [""])[0],
        next = at(j + 1);
      if (A.flap && n === "T" && vowel(at(j - 1)) && vowel(next) && !/1/.test(next)) w.p[i] = "DX";
      if (A.bath && n === "AE" && BATH.has(w.w)) w.p[i] = "AA" + st;
      else if (from !== "us" && n === "AA" && !/^R/.test(next) && !/^(father|palm|calm)/.test(w.w)) w.p[i] = "LOT" + st;
      if (A.roll && n === "R") w.p[i] = "RR";
      if (A.roll && n === "ER") w.p[i] = "ER" + st;
      if (!A.r && n === "R" && !vowel(next)) {
        if (/^(IH|IY|EH|UH)/.test(at(j - 1))) w.p[i] = "AX0";
        else cut.push([w, i]);
      }
      if (!A.r && x === "ER0") w.p[i] = "AX0";
    });
    for (const [w, i] of cut.reverse()) w.p.splice(i, 1);
    return A.V;
  };
  // ---- the pieces of the sound
  const resonance = () => {
    let y1 = 0,
      y2 = 0,
      a = 1,
      b = 0,
      c = 0;
    return {
      set: (f, w) => {
        const r = Math.exp((-Math.PI * w) / RATE);
        c = -r * r;
        b = 2 * r * Math.cos((2 * Math.PI * f) / RATE);
        a = 1 - b - c;
      },
      run: x => {
        const y = a * x + b * y1 + c * y2;
        y2 = y1;
        return (y1 = y);
      },
    };
  };
  // kind: band, low, high, or peak with so many decibels
  const filter = (kind, f, q, db = 0) => {
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0, k = null; // prettier-ignore
    const set = (f, q) => {
      const w = (2 * Math.PI * Math.min(f, RATE * 0.46)) / RATE,
        al = Math.sin(w) / (2 * q),
        cs = Math.cos(w),
        A = 10 ** (db / 40),
        B = { band: [al, 0, -al], low: [(1 - cs) / 2, 1 - cs, (1 - cs) / 2], high: [(1 + cs) / 2, -1 - cs, (1 + cs) / 2], peak: [1 + al * A, -2 * cs, 1 - al * A] }[kind], // prettier-ignore
        a0 = kind === "peak" ? 1 + al / A : 1 + al;
      k = [...B, -2 * cs, kind === "peak" ? 1 - al / A : 1 - al].map(v => v / a0);
    };
    if (f) set(f, q);
    return {
      set,
      run: x => {
        const y = k[0] * x + k[1] * x1 + k[2] * x2 - k[3] * y1 - k[4] * y2;
        x2 = x1;
        x1 = x;
        y2 = y1;
        return (y1 = y);
      },
    };
  };
  const USUAL = {
    from: "uk",
    f0: 120,
    range: 1,
    size: 1,
    speed: 1,
    breath: 0.03,
    rough: 0.01,
    flat: 0,
    chest: 0.25,
    tin: 0,
  };
  // ---- what the mouth does, step by step: [{f: resonances, v: voice, a: breath, hiss, p: how high, in half tones}]
  const moves = (W, c) => {
    const V = Object.assign({}, VOWELS, accent(W, c.from)),
      S = [],
      F = [];
    W.forEach((w, i) => {
      if (w.stop) return void S.push({ rest: 1, ms: /[.!?]/.test(w.stop) ? 260 : 130 });
      const end = !W[i + 1] || W[i + 1].stop ? (W[i + 1] || { stop: "." }).stop : "";
      w.p.forEach((x, j) => {
        const n = x.replace(/\d/, ""),
          heavy = /1/.test(x) && !w.weak;
        if (V[n]) {
          const last = end && !w.p.slice(j + 1).some(y => /\d/.test(y)),
            [a, b, ms] = V[n];
          S.push({ vowel: 1, a, b: b || a, ms: ms * (heavy ? 1.12 : /0/.test(x) || w.weak ? 0.78 : 1) * (last ? 1.4 : 1), heavy, end: last ? end : "" }); // prettier-ignore
        } else if (REST[n]) S.push(Object.assign({ n, last: j === w.p.length - 1 }, REST[n]));
      });
    });
    const many = S.filter(s => s.vowel).length,
      put = (ms, f) => {
        const n = Math.max(1, Math.round(ms / 5 / c.speed));
        for (let i = 0; i < n; i++) F.push(f(n > 1 ? i / (n - 1) : 0));
      };
    let was = [500, 1500, 2500],
      k = 0;
    S.forEach((s, i) => {
      if (s.rest) return put(s.ms, () => ({ f: was, v: 0, a: 0 }));
      if (s.vowel) {
        const u = many > 1 ? k / (many - 1) : 0;
        k++;
        put(s.ms, t => {
          const q = clamp((t - 0.25) / 0.65, 0, 1);
          // the tune of a sentence: a little down all the way, up on what has weight, and its end by how it ends
          let p = 1.6 - 3.4 * u + (s.heavy ? 2.6 * Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.1)) : 0);
          p += { ".": -4 * t, "!": 3 * Math.sin(Math.PI * t) - 3 * t, "?": 8 * t, ",": 2 * t }[s.end] || 0;
          return { f: s.a.map((x, j) => x + (s.b[j] - x) * q), v: 1, a: c.breath, p: p * c.range };
        });
        was = s.b;
        return;
      }
      let next = was;
      for (let j = i + 1; j < S.length && j < i + 4; j++) if (S[j].vowel) { next = S[j].a; break; } // prettier-ignore
      if (s.stop) {
        // (where the tongue shuts for a K goes by the vowel after it)
        const f = s.back ? [s.f[0], clamp(next[1] * 1.05, 1480, 2300), 2300] : s.f,
          b = s.back ? [f[1] * 0.88, f[1] * 1.3, s.burst[2] * 1.3] : s.burst;
        put(s.stop * (s.last ? 0.85 : 1), () => ({ f, v: s.bar || 0, a: 0 }));
        put(s.open || (s.back ? 26 : 16), t => ({ f, v: 0, a: 0.1, hiss: [b[0], b[1], b[2] * (1 - 0.45 * t)] }));
        if (s.ah && !(i && S[i - 1].n === "S"))
          put(s.ah * (s.last ? 0.6 : 1), t => ({ f: f.map((x, j) => x + (next[j] - x) * t * 0.8), v: 0, a: 0.42 * (1 - t * 0.4) })); // prettier-ignore
        was = f;
        return;
      }
      const f = s.f || next;
      put(s.ms, t => ({ f, v: s.trill ? s.v * (0.55 + 0.45 * Math.cos(t * 2 * Math.PI * 2)) : s.v, a: s.a || 0, hiss: s.hiss, nose: s.nose })); // prettier-ignore
      was = f;
    });
    return F;
  };
  const render = (F, c) => {
    const N = F.length;
    if (!N) return new Float32Array(0);
    // (what has no height of its own has it from what is before and after)
    const P = new Float64Array(N);
    for (let i = 0, a = -1; i <= N; i++) {
      if (i < N && F[i].p === undefined) continue;
      const from = a < 0 ? (i < N ? F[i].p : 0) : F[a].p,
        to = i < N ? F[i].p : from;
      for (let j = a + 1; j < i; j++) P[j] = from + ((to - from) * (j - a)) / (i - a);
      if (i < N) P[i] = F[i].p;
      a = i;
    }
    const smooth = (g, w) => {
      const o = new Float64Array(N),
        H = [];
      let sum = 0;
      for (let k = -w; k <= w; k++) sum += H[H.push(0.5 + 0.5 * Math.cos((Math.PI * k) / (w + 1))) - 1];
      for (let i = 0; i < N; i++) {
        let s = 0;
        for (let k = -w; k <= w; k++) s += g(clamp(i + k, 0, N - 1)) * H[k + w];
        o[i] = s / sum;
      }
      return o;
    };
    const w = Math.max(2, Math.round(5 / c.speed)),
      Q = [0, 1, 2].map(j => smooth(i => F[i].f[j], w)),
      AV = smooth(i => F[i].v, 2),
      AH = smooth(i => F[i].a, 2),
      NO = smooth(i => (F[i].nose ? 1 : 0), 2),
      PI = smooth(i => P[i], 5),
      HI = smooth(i => (F[i].hiss ? F[i].hiss[2] : 0), 1),
      out = new Float32Array(Math.round(N * STEP)),
      R = [0, 1, 2, 3, 4].map(resonance),
      B = [filter("band", 3000, 1), filter("band", 3000, 1)],
      z = c.size,
      tail = [];
    if (c.chest) tail.push(filter("peak", 150, 0.9, 10 * c.chest), filter("peak", 2600, 0.8, -5 * c.chest));
    if (c.tin) tail.push(filter("high", 160 + 320 * c.tin, 0.8), filter("peak", 1700, 1.6, 9 * c.tin), filter("peak", 2900, 2.5, 5 * c.tin), filter("low", 9000 - 4700 * c.tin, 0.7)); // prettier-ignore
    let seed = 7,
      turn = 0,
      jit = 1,
      lp = 0,
      hx = 0,
      hy = 0;
    const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2147483648 - 1;
    for (let i = 0; i < out.length; i++) {
      const u = i / STEP,
        k = Math.min(N - 1, u | 0),
        k2 = Math.min(N - 1, k + 1),
        t = u - k,
        L = A => A[k] + (A[k2] - A[k]) * t;
      if (i % 24 === 0) {
        const n = L(NO);
        R[0].set(Math.max(180, L(Q[0]) * z), 70 + 50 * n);
        R[1].set(L(Q[1]) * z, 90 + 60 * n);
        R[2].set(L(Q[2]) * z, 140 + 80 * n);
        R[3].set(Math.min(3500 * z, 9000), 250);
        R[4].set(Math.min(4500 * z, 10500), 330);
        const h = F[k].hiss;
        if (h) {
          const s = Math.sqrt(z),
            lo = h[0] * s,
            hi = Math.min(h[1] * s, 11000),
            f = Math.sqrt(lo * hi);
          for (const q of B) q.set(f, f / (hi - lo));
        }
      }
      let st = L(PI);
      if (c.flat) st = Math.round(st / c.flat) * c.flat;
      turn += (c.f0 * 2 ** (st / 12) * jit) / RATE;
      if (turn >= 1) {
        turn -= 1;
        jit = 1 + rnd() * c.rough;
      }
      // the cords open slowly and shut at once; what is heard is how fast that changes
      const g = turn < 0.4216 ? 1.863 * Math.sin(7.4515 * turn) : turn < 0.62 ? -3.9587 * Math.sin(7.9174 * (turn - 0.4216)) : 0; // prettier-ignore
      lp += (g - lp) * 0.92;
      let x = lp * L(AV) * 0.5 + rnd() * L(AH) * (turn < 0.62 ? 0.5 : 0.25);
      for (const r of R) x = r.run(x);
      const y = x * 1.1 + B[1].run(B[0].run(rnd())) * L(HI) * 2.2;
      hy = 0.985 * (hy + y - hx);
      hx = y;
      let q = hy;
      for (const f of tail) q = f.run(q);
      out[i] = q;
    }
    // all of them as loud as one another, by how loud they are on the whole and not by one peak
    let e = 0,
      top = 0;
    for (const v of out) {
      e += v * v;
      top = Math.max(top, Math.abs(v));
    }
    const by = Math.min(0.16 / (Math.sqrt(e / out.length) || 1), 1.6 / (top || 1));
    for (let i = 0; i < out.length; i++) out[i] = Math.tanh(out[i] * by);
    return out;
  };
  const words = (text, who) => {
    const c = Object.assign({}, USUAL, who);
    return render(moves(phones(text), c), c);
  };
  // a syllable for every three letters or so: which one goes by the letters, so that a line always sounds the same, and a question goes up
  const SYL = { m: "M", n: "N", b: "B", p: "B", d: "D", t: "D", g: "G", k: "G", c: "G", l: "L", r: "R", w: "W", h: "HH", y: "Y", s: "S", f: "W", v: "B", j: "Y", z: "S", q: "G", x: "S" }, // prettier-ignore
    OPEN = { a: "AA1", e: "EH1", i: "IY1", o: "OW1", u: "UW1", y: "IY1" };
  const babble = (text, who) => {
    const c = Object.assign({}, USUAL, who, { speed: (who && who.speed ? who.speed : 1) * 1.75 }),
      W = [];
    for (const q of String(text)
      .slice(0, 400)
      .toLowerCase()
      .replace(/\*[^*]*\*/g, " ")
      .match(/[a-z']+|[.,!?]/g) || []) {
      // prettier-ignore
      if (/[.,!?]/.test(q)) {
        if (W.length && !W.at(-1).stop) W.push({ stop: q });
        continue;
      }
      const p = [];
      for (let i = 0; i < q.length; i += 3) {
        const s = q.slice(i, i + 3),
          a = [...s].find(x => SYL[x]),
          v = [...s].find(x => OPEN[x]);
        if (i && s.length < 2) break;
        p.push(SYL[a] || "N", OPEN[v] || "AH1");
      }
      if (p.length) W.push({ w: "", p, weak: false });
    }
    return render(moves(W, c), c);
  };
  return { RATE, words, babble, phones, teach, FROM: Object.keys(FROM), make };
})();
