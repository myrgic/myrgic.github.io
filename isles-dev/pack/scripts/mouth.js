// A mouth: text goes in, and out comes somebody saying it. Every sound is worked out here, and nobody was recorded. The cords are a buzz or a breath, the mouth is five resonances over it, and a sentence is how those move (the way Dennis Klatt's machines spoke).
//   MOUTH.words(text, who)    -> Float32Array at MOUTH.RATE: the text, said
//   MOUTH.babble(text, who)   -> the same as a run of small syllables that mean nothing, one for every few letters
//   MOUTH.sing(notes, who)    -> {pcm, lead}: words on notes, for a jam (sing, below). MOUTH.beatbox(notes, who): a mouth for a set of drums
//   MOUTH.serenade(text, who) -> the same as sing, for any words: the tune is made up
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
    IY: [[300, 2150, 2960], 0, 130],
    IH: [[410, 1850, 2570], 0, 70],
    EY: [[480, 1780, 2520], [340, 2080, 2650], 130],
    EH: [[550, 1720, 2500], 0, 95],
    AE: [[680, 1680, 2450], [650, 1560, 2430], 140], // prettier-ignore
    AA: [[720, 1180, 2600], 0, 135],
    LOT: [[620, 960, 2450], 0, 82],
    AO: [[600, 950, 2570], 0, 135],
    OW: [[540, 1080, 2350], [420, 850, 2300], 135],
    UH: [[450, 1100, 2350], 0, 68],
    UW: [[340, 1150, 2250], [310, 880, 2200], 150], // prettier-ignore
    AH: [[630, 1220, 2550], 0, 85],
    ER: [[470, 1270, 1580], 0, 125],
    AY: [[710, 1180, 2550], [400, 1950, 2550], 155],
    AW: [[780, 1350, 2550], [420, 900, 2350], 155],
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
    NG: { f: [260, 2150, 2550], v: 0.42, ms: 75, nose: 1 }, // prettier-ignore
    S: { f: [320, 1700, 2600], v: 0, hiss: [4600, 8800, 0.34], ms: 105 },
    Z: { f: [300, 1700, 2600], v: 0.3, hiss: [4600, 8800, 0.2], ms: 80 },
    SH: { f: [320, 1900, 2700], v: 0, hiss: [2300, 6000, 0.36], ms: 110 },
    ZH: { f: [300, 1900, 2700], v: 0.3, hiss: [2300, 6000, 0.2], ms: 75 }, // prettier-ignore
    F: { f: [340, 1100, 2200], v: 0, hiss: [900, 9000, 0.13], ms: 95 },
    V: { f: [300, 1100, 2200], v: 0.2, hiss: [1200, 9000, 0.1], ms: 80 },
    TH: { f: [340, 1350, 2600], v: 0, hiss: [2600, 9500, 0.055], ms: 88 },
    DH: { f: [300, 1350, 2600], v: 0.18, hiss: [1600, 9500, 0.09], ms: 50 },
    HH: { f: null, v: 0, a: 0.5, ms: 90 }, // prettier-ignore
    P: { f: [300, 850, 2200], stop: 65, burst: [400, 1700, 0.55], ah: 64 },
    B: { f: [220, 780, 2150], stop: 75, burst: [300, 1300, 0.55], bar: 0.09 },
    T: { f: [320, 1750, 2650], stop: 55, burst: [3200, 8000, 0.45], ah: 60 },
    D: { f: [260, 1750, 2650], stop: 45, burst: [2600, 6500, 0.45], bar: 0.18 }, // prettier-ignore
    K: { f: [320, 1900, 2450], stop: 60, burst: [1500, 3600, 0.7], ah: 66, back: 1 },
    G: { f: [260, 1900, 2450], stop: 50, burst: [1400, 3200, 0.6], bar: 0.18, back: 1 },
    CH: { f: [320, 1850, 2700], stop: 50, burst: [2300, 6000, 0.4], open: 65 },
    JH: { f: [260, 1850, 2700], stop: 45, burst: [2300, 6000, 0.45], open: 62, bar: 0.14 }, // prettier-ignore
  };
  // how all of them go together: glide, how many steps of five thousandths of a second either way the mouth takes to get somewhere (on the whole, and for how loud the cords are); hum, hush: what the nose gives of an M, and what it takes from the mouth; unroll, out: an R, a W and a Y have no end, and a B is told from a D by how the vowel leaves it: how much of what was before is still in a vowel as it begins (and by which sound: ROLL), and for how many thousandths of a second; box, edge, top: what is taken out at 600 hertz and put in at 2600 and 4200, in decibels, for a throat is no row of five bells; sheen: the breath that is in every vowel, far up; hiss, air, hums: how loud all that hisses is, all breath, and all M and N, beside the vowels
  const WAY = {
    glide: 4,
    cords: 2,
    hum: 0.8,
    hush: 0.6,
    unroll: 0.55,
    out: 55,
    box: -4,
    edge: 4,
    top: 5,
    sheen: 0.012,
    hiss: 1.7,
    air: 1.2,
    hums: 1.6,
  };
  // and the other way round: how much of what comes next is in a vowel by its end
  const AHEAD = { NG: 0.8 };
  const ROLL = { R: 1, RR: 0.7, W: 0.9, Y: 0.8, B: 0.7, D: 0.7, G: 0.7, M: 0.4, N: 0.4, P: 0.2, T: 0.2, K: 0.2 };
  // ---- where somebody is from: other vowels; r: an R is said though no vowel follows; flap: a T between two vowels is a soft D; bath: "can't" and "last" have the long a
  const FROM = {
    us: { r: 1, flap: 1, V: { AE: [[610, 1880, 2500], [650, 1650, 2430], 150], AO: [[680, 1050, 2550], 0, 140], OW: [[540, 1000, 2350], [410, 780, 2300], 140], AA: [[740, 1160, 2550], 0, 145] } }, // prettier-ignore
    uk: { bath: 1, V: { AE: [[760, 1580, 2450], 0, 115], AA: [[680, 1060, 2550], 0, 165], AO: [[420, 720, 2550], 0, 185], OW: [[520, 1480, 2450], [390, 1020, 2350], 145], AH: [[690, 1260, 2550], 0, 80], ER: [[500, 1480, 2550], 0, 150], EY: [[540, 1850, 2550], [390, 2120, 2650], 135], UW: [[320, 1500, 2250], [300, 1250, 2200], 150], UH: [[430, 1080, 2350], 0, 68], AY: [[740, 1260, 2550], [410, 1950, 2550], 160] } }, // prettier-ignore
    au: { bath: 1, V: { AE: [[640, 1800, 2500], 0, 125], LOT: [[600, 920, 2450], 0, 95], AA: [[760, 1420, 2550], 0, 165], AO: [[400, 700, 2550], 0, 155], OW: [[620, 1380, 2450], [400, 1400, 2350], 150], AH: [[740, 1380, 2550], 0, 80], ER: [[440, 1600, 2550], 0, 150], EY: [[650, 1560, 2500], [400, 2150, 2650], 150], IY: [[420, 1900, 2700], [300, 2300, 2950], 130], AY: [[680, 1000, 2500], [420, 1950, 2550], 170], UW: [[330, 1650, 2250], [310, 1750, 2200], 120], EH: [[460, 1900, 2600], 0, 95] } }, // prettier-ignore
    sc: { r: 1, roll: 1, V: { AE: [[740, 1420, 2500], 0, 110], AA: [[740, 1400, 2500], 0, 130], AO: [[560, 880, 2500], 0, 125], LOT: [[560, 900, 2500], 0, 100], OW: [[470, 900, 2350], [420, 820, 2320], 140], EY: [[410, 2080, 2650], 0, 125], UW: [[330, 1650, 2250], 0, 95], UH: [[330, 1620, 2250], 0, 85], AH: [[620, 1180, 2500], 0, 80], ER: [[540, 1350, 2100], 0, 90], AY: [[690, 1270, 2500], [400, 1980, 2550], 150], AW: [[790, 1390, 2500], [420, 1020, 2320], 160], IH: [[480, 1700, 2500], 0, 75] } }, // prettier-ignore
  };
  const BATH = new Set("castle sandcastle after afternoon afterwards answer ask asked asks asking can't shan't last past fast faster fastest glass glasses grass bath path paths dance danced dances dancing chance half laugh laughed laughing castle plant plants plank branch task basket master rather class pass passed example".split(" ")), // prettier-ignore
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
  // Words that are written one way and said two: which it is, is said by the words beside it. [the one way, the other, when it is the other: (the word before, the one before that, the word after)]. What is seldom is left out: better a rule that always holds than one that guesses
  const DOES = /^(i|you|we|they|to|don't|didn't|can|can't|could|couldn't|will|won't|would|i'll|you'll|we'll|they'll|i'd|you'd|we'd|never|always|should|shouldn't|must|may|might|let's|let|please|just|and|then|who|not)$/,
    HAD = /^(have|has|had|haven't|hasn't|hadn't|i've|you've|we've|they've|was|were|been|be|is|are|somebody|he|she|already|ever|being|get|got)$/,
    THING = /^(it|them|this|that|these|those|the|a|an|my|your|our|their|his|her|me|us|him|you|everything|something)$/,
    TWO = {
      live: ["L IH1 V", "L AY1 V", (a, b, n) => /^(music|show|shows|band|bands|stream|streams|from|broadcast|audience|wire|wires|set|sets|gig|recording)$/.test(n) || /^(going|go|gone|went|currently|streaming|broadcasting|playing)$/.test(a)],
      lives: ["L IH1 V Z", "L AY1 V Z", a => /^(our|their|your|nine|two|three|many|other|past|whole|people's|save|saved|saves|extra)$/.test(a)],
      wind: ["W IH1 N D", "W AY1 N D", (a, b, n) => /^(it|them|up|down|back|him|me|your)$/.test(n) && !/^(the|a|no|of|some|more|this|that)$/.test(a)],
      winds: ["W IH1 N D Z", "W AY1 N D Z", (a, b, n) => /^(up|down|through|around|round|its)$/.test(n) && !/^(the|all|strong|no|of)$/.test(a)],
      read: ["R IY1 D", "R EH1 D", (a, b) => HAD.test(a) || (/^(never|always|just|not|already|only|even|all|ever)$/.test(a) && HAD.test(b))],
      close: ["K L OW1 S", "K L OW1 Z", (a, b, n) => (THING.test(n) && !/^(so|very|too|stand|standing|stood|come|came|keep|stay|is|are|was|that|this)$/.test(a)) || (/^(to|don't|didn't|can|will|can't|won't|must)$/.test(a) && n !== "to")],
      use: ["Y UW1 S", "Y UW1 Z", (a, b, n) => DOES.test(a) || (THING.test(n) && !/^(no|any|the|of|some|what|a|much|good|little|more)$/.test(a))],
      tear: ["T IH1 R", "T EH1 R", (a, b, n) => /^(it|them|up|down|apart|off|through|out)$/.test(n) || /^(to|don't|will|can|might|could)$/.test(a)],
      record: ["R EH1 K ER0 D", "R IH0 K AO1 R D", (a, b, n) => /^(to|don't|can|will|let's|i|you|we|they|cannot|could|i'll)$/.test(a) || THING.test(n)],
      lead: ["L IY1 D", "L EH1 D", (a, b, n) => /^(pipe|weight|weights|paint|soldier|shot|lined)$/.test(n) || /^(heavy|molten|like)$/.test(a)],
      minute: ["M IH1 N AX0 T", "M AY0 N UW1 T", a => /^(very|so|most)$/.test(a)],
      tears: ["T IH1 R Z", "T EH1 R Z", (a, b, n) => /^(it|them|up|down|apart|off|through)$/.test(n)],
    }; // prettier-ignore
  const twice = L => {
    const W = L.filter(q => q.w);
    W.forEach((q, i) => {
      const own = q.w.endsWith("'s") ? q.w.slice(0, -2) : q.w; // (the wind's, a minute's)
      if (!Object.hasOwn(TWO, own)) return;
      const t = TWO[own],
        at = k => (W[i + k] ? W[i + k].w : ""),
        // (what comes after a stop has nothing to do with it)
        n = L[L.indexOf(q) + 1],
        next = n && n.w ? at(1) : "";
      q.p = t[t[2](at(-1), at(-2), next) ? 1 : 0].split(" ");
      if (own !== q.w) q.p.push(/^(P|T|K|F|S)$/.test(q.p.at(-1)) ? "S" : "Z");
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
    // (somebody's whose name nobody was taught)
    if (/[a-z]'s$/.test(w)) {
      const L = sounds(w.slice(0, -2));
      return [...L, ...(hisses(L) ? ["IH0", "Z"] : hard(L) ? ["S"] : ["Z"])];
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
  const SHORT1 = new Set("ai ui uk usa eu id ufo irl aka faq ip osc abc ui ios api".split(" "));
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
      // (VR, NPC: letter by letter, as is all that has no vowel, unless it is a hum; and a few that have one. Any other word in capitals is a word)
      if ((/^[A-Z]{2,5}$/.test(q) && SHORT1.has(w)) || (!KNOWN.has(w) && !/[aeiouy]/.test(w) && w.length < 6)) {
        if (/^h?m+$/.test(w)) L.push({ w, p: ["HH", "M", "M", "M"] });
        else if (/^s?h+$/.test(w)) L.push({ w, p: ["SH", "SH"] });
        else L.push({ w, p: [...w].flatMap(c => (SPELT[c] ? SPELT[c].split(" ") : [])) });
        continue;
      }
      // (a word drawn out is said as it would be: "sooooo")
      // (a word in capitals among others that aren't is what it is all about: "I DID ask")
      const big = /^[A-Z][A-Z']+$/.test(q) && text !== text.toUpperCase();
      L.push({ w, big, p: sounds(KNOWN.has(w) ? w : w.replace(/(.)\1{2,}/g, "$1$1")), weak: WEAK.has(w) && !big });
    }
    twice(L);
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
  // Little words as they are said in passing, which is not how they are said alone. Before a vowel some are fuller: [before a consonant, before a vowel]
  const PASSING = { a: ["AX0"], an: ["AX0 N"], the: ["DH AX0", "DH IY0"], to: ["T AX0", "T UW0"], and: ["AX0 N D"], of: ["AX0 V"], for: ["F ER0"] }, // prettier-ignore
    WH = /^(what|who|whose|where|when|why|which|how|what's|who's|where's|how's|why's)$/;
  const passing = W =>
    W.map((w, i) => {
      const q = w.p && w.weak && Object.hasOwn(PASSING, w.w) ? PASSING[w.w] : null,
        next = W[i + 1];
      // (not where a phrase ends on it: "what are you looking at?". And "that" before a pause or another little word is the thing itself)
      if (!q || !next || next.stop || !i || (w.w === "that" && next.weak)) return w;
      // (for singing and for whoever asks, the words stay as they are)
      return Object.assign({}, w, { p: (/\d/.test(next.p[0] || "") && q[1] ? q[1] : q[0]).split(" ") });
    });
  const HARD = /^(P|T|K|CH)$/,
    SOFT = /^(B|D|G|JH)$/,
    AIRY = /^(F|TH|S|SH|HH)$/,
    BUZZ = /^(V|DH|Z|ZH)$/,
    NASAL = /^(M|N|NG)$/,
    // where the second resonance sets out from behind a consonant: partly the consonant's own place, partly that of the vowel, for the mouth is on its way there already
    FROM2 = { lips: [0.36, 430], tongue: [0.2, 1400], teeth: [0.3, 1120] },
    WHERE = { P: "lips", B: "lips", M: "lips", F: "lips", V: "lips", T: "tongue", D: "tongue", N: "tongue", S: "tongue", Z: "tongue", DX: "tongue", TH: "teeth", DH: "teeth" }; // prettier-ignore
  // ---- what the mouth does, step by step: [{f: resonances, v: voice, a: breath, hiss, p: how high, in half tones}]
  const moves = (W0, c) => {
    const W = passing(W0),
      V = Object.assign({}, VOWELS, accent(W, c.from)),
      S = [],
      F = [];
    let h = 7;
    for (const w of W) for (const x of w.w || w.stop || "") h = (Math.imul(h, 31) + x.charCodeAt(0)) | 0;
    const dice = () => ((h = (Math.imul(h, 1664525) + 1013904223) | 0) >>> 0) / 4294967296;
    // ---- phrases: from one stop to the next. The last word in each that means something carries it
    const said = []; // {a, b: its words, stop, wh}
    for (let a = 0; a < W.length;) {
      let b = a;
      while (b < W.length && !W[b].stop) b++;
      if (b > a) {
        let head = -1,
          run = 0;
        for (let i = a; i < b; i++) {
          W[i].lift = 0;
          if (W[i].weak || !W[i].p.some(x => /1/.test(x))) {
            run = 0;
            continue;
          }
          head = W[i].big || head < 0 || !W[head].big ? i : head;
          // (of several in a row every other one is passed over lightly)
          W[i].lift = W[i].big ? 1.5 : ++run % 2 ? 0.7 + 0.5 * dice() : 0.25 + 0.3 * dice();
        }
        if (head < 0) head = b - 1;
        W[head].head = true;
        said.push({
          a,
          b,
          // (no two are quite as sure of themselves as one another)
          way: 0.8 + 0.45 * dice(),
          stop: (W[b] || { stop: "." }).stop,
          wh: WH.test(W[a].w) || (b > a + 1 && WH.test(W[a + 1].w)),
        });
      }
      a = b + 1;
    }
    // ---- how long each sound is
    said.forEach((P, pi) => {
      for (let i = P.a; i < P.b; i++) {
        const w = W[i],
          L = w.p.map(x => x.replace(/\d/, "")),
          at = w.p.map((x, j) => (/\d/.test(x) ? j : -1)).filter(j => j >= 0),
          end = at.at(-1),
          close = i === P.b - 1,
          many = at.length > 2 ? 0.84 : at.length > 1 ? 0.93 : 1,
          heavy = at.find(j => /1/.test(w.p[j]));
        L.forEach((n, j) => {
          const final = close && j >= (end ?? 0),
            before = L[j - 1],
            after = L[j + 1],
            base = { w: i, phrase: pi, final };
          if (V[n]) {
            const strong = j === heavy && !w.weak,
              full = /1/.test(w.p[j]),
              // (the same vowel is shorter before a T than before a D, most of all at the end)
              shut = HARD.test(after) ? 0.85 : AIRY.test(after) ? 0.93 : BUZZ.test(after) ? 1.12 : SOFT.test(after) ? 1.07 : NASAL.test(after) ? 1.0 : after ? 1 : 1.08, // prettier-ignore
              [a, b, ms] = V[n],
              ease = strong ? 0 : full ? 0.04 : 0.1, // (how far it is let slip towards no vowel at all)
              slip = f => f.map((x, k) => x + ([500, 1450, 2500][k] - x) * ease);
            S.push({ ...base, n, vowel: 1, a: slip(a), b: slip(b || a), turns: !!b, strong, v: strong ? 1 : full ? 0.95 : 0.88, ms: ms * (strong ? 1.14 : full ? 0.92 : 0.76) * many * (final ? shut * 1.38 : 1 + (shut - 1) * 0.6) }); // prettier-ignore
          } else if (REST[n]) {
            const cluster = (before && !V[before]) || (after && !V[after]),
              dark = n === "L" && !(after && V[after]),
              k = (cluster ? 0.8 : 1) * (j === 0 ? 1.08 : 0.94) * (final ? 1.22 : 1) * (w.weak ? 0.86 : 1);
            S.push({ ...base, n, k, first: !j || j === heavy - 1, last: j === L.length - 1, ...REST[n], ...(dark ? { f: [410, 830, 2700] } : null) }); // prettier-ignore
          }
        });
      }
      S.push({ rest: 1, phrase: pi, ms: pi === said.length - 1 ? 90 : /[.!?]/.test(P.stop) ? 450 : 150 });
    });
    const put = (ms, f) => {
      const n = Math.max(1, Math.round((ms * 1.13) / 5 / c.speed));
      for (let i = 0; i < n; i++) F.push(f(n > 1 ? i / (n - 1) : 0));
    };
    const marks = said.map(() => ({ from: -1, to: 0, L: [] }));
    let was = [500, 1500, 2500];
    S.forEach((s, i) => {
      const M = marks[s.phrase],
        t0 = F.length;
      if (s.rest) return put(s.ms, () => ({ f: was, v: 0, a: 0 }));
      if (M.from < 0) M.from = t0;
      if (s.vowel) {
        const roll = i && ROLL[S[i - 1].n],
          ahead = S[i + 1] && S[i + 1].f && AHEAD[S[i + 1].n];
        // (one that turns into another goes late and quickly if it is short, and takes its time if it is long)
        put(s.ms, t => {
          const q = s.turns ? clamp((t - 0.22) / 0.62, 0, 1) : t;
          const f = s.a.map((x, j) => x + (s.b[j] - x) * q),
            r = roll ? WAY.unroll * clamp(1 - (t * s.ms) / (WAY.out * roll), 0, 1) ** 1.3 : 0;
          const e = ahead ? ahead * clamp(1 - ((1 - t) * s.ms) / 60, 0, 1) : 0,
            f2 = e ? f.map((x, j) => x + (S[i + 1].f[j] - x) * e) : f;
          return { f: r ? f2.map((x, j) => x + (was[j] - x) * r) : f2, v: s.v, a: c.breath * (s.final ? 1 + t : 1) };
        });
        was = s.b;
        M.L.push({ a: t0, b: F.length, s });
        M.to = F.length;
        return;
      }
      const near = S.slice(i + 1, i + 4).find(q => q.vowel),
        next = near ? near.a : was,
        to = WHERE[s.n] && FROM2[WHERE[s.n]],
        // (between two vowels it belongs to both of them)
        by = S[i + 1] && S[i + 1].vowel ? next : was,
        own = s.f && to ? [s.f[0], by[1] * to[0] + to[1], s.f[2] * 0.7 + by[2] * 0.3] : s.f;
      if (s.stop) {
        const then = S[i + 1],
          f = s.back ? [s.f[0], clamp(by[1] * 1.05, 1480, 2300), by[1] > 1700 ? 2650 : 2250] : own,
          b = s.back ? [f[1] * 0.88, f[1] * 1.3, s.burst[2] * 1.3] : s.burst,
          // (before another that shuts the mouth it isn't let go of: "hat box")
          held = s.last && then && !then.rest && (then.stop || NASAL.test(then.n)) && !s.open;
        put(s.stop * s.k * (held ? 1.25 : 1), t => ({ f, v: (s.bar || 0) * (1 - 0.5 * t), a: 0 }));
        if (!held) {
          const soft = s.final && then && then.rest ? 0.55 : 1;
          put(s.open ? s.open * s.k : s.back ? 26 : 15, t => ({ f, v: 0, a: 0.1, hiss: [b[0], b[1], b[2] * soft * (1 - 0.45 * t)] })); // prettier-ignore
          if (s.ah && !(i && S[i - 1].n === "S" && S[i - 1].w === s.w))
            put(s.ah * (s.first && !W[s.w].weak ? 1.08 : 0.55), t => ({ f: f.map((x, j) => x + (next[j] - x) * t * 0.85), v: 0, a: 0.42 * (1 - t * 0.4) * soft })); // prettier-ignore
        }
        was = f;
        return;
      }
      const f = own || next;
      put(s.ms * s.k, t => ({ f, v: s.trill ? s.v * (0.55 + 0.45 * Math.cos(t * 2 * Math.PI * 2)) : s.v, a: s.a || 0, hiss: s.hiss && [s.hiss[0], s.hiss[1], s.hiss[2] * (0.5 + 0.6 * Math.sin(Math.PI * clamp(t * 1.06, 0, 1)))], nose: s.nose })); // prettier-ignore
      was = f;
      M.to = F.length;
    });
    // ---- the tune of it. Each phrase begins anew, a little lower than the one before, and comes down as it goes; what means something stands out of that; and the last of those carries how it is meant
    said.forEach((P, pi) => {
      const M = marks[pi];
      if (M.from < 0) return;
      const long = M.to - M.from || 1,
        top = 1.9 - 0.7 * (pi % 4),
        line = f => top - 3.2 * clamp((f - M.from) / long, 0, 1),
        asks = P.stop === "?" && !P.wh,
        T = [[M.from, line(M.from)]], // prettier-ignore
        heads = M.L.filter(q => q.s.strong || W[q.s.w].head),
        core = heads.filter(q => W[q.s.w].head).at(-1) || M.L.at(-1);
      for (const q of heads) {
        const mid = q.a + (q.b - q.a) * 0.5;
        if (q === core) break;
        const up = 2.5 * W[q.s.w].lift;
        T.push([q.a - 4, line(q.a) + up * 0.15], [mid, line(mid) + up], [q.b + 10, line(q.b) + up * 0.1]);
      }
      if (core) {
        const { a, b } = core,
          mid = a + (b - a) * 0.38,
          e = Math.max(M.to, b),
          at = line(mid),
          // (where there is more after it, all of that is said at the height it has come down to)
          off = e - b > 12;
        while (T.length > 1 && T.at(-1)[0] >= a - 5) T.pop();
        if (asks)
          T.push([a - 4, at - 0.5], [mid, at - 1.2], [off ? b + 4 : a + (b - a) * 0.6, at - 0.2], [e, at + 6.6]);
        else if (P.stop === ",")
          T.push([a - 4, at + 0.4], [mid, at + 3], [off ? b + 4 : a + (b - a) * 0.75, at - 0.8], [e, at + 1.4]); // prettier-ignore
        else {
          const loud = (P.stop === "!" ? 5 : P.wh ? 3.8 : 2.9) * (W[core.s.w].big ? 1.6 : P.way);
          T.push([a - 4, at + 0.6], [mid, at + loud], [off ? b + 5 : a + (b - a) * 0.86, -2.4], [e, P.stop === "!" ? -3.4 : -4.2]); // prettier-ignore
        }
      }
      let k = 0;
      for (let f = M.from; f < M.to && f < F.length; f++) {
        while (k + 1 < T.length && T[k + 1][0] <= f) k++;
        const [x0, y0] = T[k],
          [x1, y1] = T[k + 1] || T[k],
          u = x1 > x0 ? clamp((f - x0) / (x1 - x0), 0, 1) : 0;
        F[f].p = (y0 + (y1 - y0) * (0.5 - 0.5 * Math.cos(Math.PI * u))) * c.range * 1.16;
        // (one grows a little quieter to the end, and louder on what stands out)
        if (F[f].v > 0.5) F[f].v *= 1 - 0.22 * ((f - M.from) / long) ** 2;
      }
    });
    return F;
  };
  // glide: over how many steps of two hundred a second one height goes into the next
  // as it is as far as .6, and bent only above that: a curve over all of it would be heard in all of it
  const soft = x => (Math.abs(x) < 0.6 ? x : Math.sign(x) * (0.6 + 0.38 * Math.tanh((Math.abs(x) - 0.6) / 0.38)));
  const SNAP = 3.9587 * Math.sin(7.9174 * (0.62 - 0.4216));
  const render = (F, c, glide = 5) => {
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
    const w = Math.max(1, Math.round(WAY.glide / c.speed)),
      Q = [0, 1, 2].map(j => smooth(i => F[i].f[j], w)),
      AV = smooth(i => F[i].v, WAY.cords),
      AH = smooth(i => F[i].a, 2),
      NO = smooth(i => (F[i].nose ? 1 : 0), 4), // (a vowel beside an M is half through the nose already)
      PI = smooth(i => P[i], glide),
      LO = F[0].loud === undefined ? null : smooth(i => (F[i].loud === undefined ? 1 : F[i].loud), 2),
      // (the nose opens and shuts at once)
      NM = smooth(i => (F[i].nose ? 1 : 0), 1),
      HI = smooth(i => (F[i].hiss ? F[i].hiss[2] : 0), F[0].loud === undefined ? 3 : 2),
      out = new Float32Array(Math.round(N * STEP)),
      R = [0, 1, 2, 3, 4].map(resonance),
      nose = resonance(),
      tone = [
        filter("peak", 600 * c.size, 0.8, WAY.box),
        filter("peak", 2600 * c.size, 0.9, WAY.edge),
        filter("peak", 4200 * Math.sqrt(c.size), 0.8, WAY.top),
      ],
      fine = filter("high", 3800, 0.7),
      B = [filter("band", 3000, 1), filter("band", 3000, 1)],
      z = c.size,
      tail = [];
    if (c.chest) tail.push(filter("peak", 150, 0.9, 10 * c.chest), filter("peak", 2600, 0.8, -5 * c.chest));
    if (c.tin) tail.push(filter("high", 160 + 320 * c.tin, 0.8), filter("peak", 1700, 1.6, 9 * c.tin), filter("peak", 2900, 2.5, 5 * c.tin), filter("low", 9000 - 4700 * c.tin, 0.7)); // prettier-ignore
    nose.set(260 * Math.sqrt(z), 90);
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
      // (no cords hold a note still: three slow waves that never meet)
      const s1 = i / RATE,
        flutter = c.flat ? 1 : 1 + 0.0035 * (Math.sin(79.8 * s1) + Math.sin(44.6 * s1) + Math.sin(29.5 * s1));
      const step = (c.f0 * 2 ** (st / 12) * jit * flutter) / RATE;
      turn += step;
      if (turn >= 1) {
        turn -= 1;
        jit = 1 + rnd() * c.rough;
      }
      // the cords open slowly and shut at once; what is heard is how fast that changes
      let g = turn < 0.4216 ? 1.863 * Math.sin(7.4515 * turn) : turn < 0.62 ? -3.9587 * Math.sin(7.9174 * (turn - 0.4216)) : 0; // prettier-ignore
      // (they shut at .62 of a turn, all at once: a step that falls between two samples is shared out between them, or there is a hiss of false notes about every high voice)
      const late = (turn - 0.62) / step;
      if (late >= 0 && late < 1) g -= SNAP * 0.5 * (1 - late) ** 2;
      else if (late < 0 && late > -1) g += SNAP * 0.5 * (1 + late) ** 2;
      lp += (g - lp) * 0.92;
      let x = lp * L(AV) * 0.5 + rnd() * L(AH) * (turn < 0.62 ? 0.5 : 0.25) * (L(AV) < 0.4 ? WAY.air : 1);
      const n1 = L(NM),
        hum = nose.run(x);
      for (const r of R) x = r.run(x);
      if (n1 > 0.001) x = (x * (1 - WAY.hush * n1) + hum * WAY.hum * n1) * (1 + (WAY.hums - 1) * n1);
      for (const f of tone) x = f.run(x);
      // (it comes and goes with the cords)
      x += fine.run(rnd()) * L(AV) * WAY.sheen * (turn < 0.62 ? 1 : 0.35);
      const y = x * 1.1 + B[1].run(B[0].run(rnd())) * L(HI) * 2.2 * WAY.hiss;
      hy = 0.985 * (hy + y - hx);
      hx = y;
      let q = LO ? hy * L(LO) : hy;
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
    for (let i = 0; i < out.length; i++) out[i] = soft(out[i] * by);
    return out;
  };
  // what is seen of it, twenty times a second: 0 shut, 1 a little open, 2 open, 3 round. It goes along with the sound, as `lips`
  // (between two syllables it only closes, and doesn't go back to whatever face they had)
  const lips = F => lips1(F).map((x, i, L) => x || (L[i - 1] && (L[i + 1] || L[i + 2]) ? 1 : 0));
  const lips1 = F =>
    Uint8Array.from({ length: Math.ceil(F.length / 10) }, (_, i) => {
      let open = 0,
        n = 0,
        f2 = 0;
      for (const q of F.slice(i * 10, i * 10 + 10)) if (q.v > 0.5) ((open += q.f[0]), (f2 += q.f[1]), n++);
      if (n < 4) return F[i * 10].hiss ? 1 : 0;
      return f2 / n < 1130 && open / n < 640 ? 3 : open / n > 500 ? 2 : 1;
    });
  const words = (text, who) => {
    const c = Object.assign({}, USUAL, who),
      F = moves(phones(text), c);
    // (whispered: what the voice does, air does)
    const seen = lips(F);
    if (c.air) for (const q of F) ((q.a = Math.max(q.a, q.v * 0.62)), (q.v = 0));
    return Object.assign(render(F, c), { lips: seen });
  };
  // a voice that came in a file, over the line or off a slider: what is in it, within what can be heard, and nothing else. Null if it is none
  const clean = q => {
    if (!q || typeof q !== "object" || Array.isArray(q)) return null;
    const n = (k, a, b, or) => (Number.isFinite(q[k]) ? Math.round(clamp(q[k], a, b) * 1000) / 1000 : or);
    return {
      from: typeof q.from === "string" && Object.hasOwn(FROM, q.from) ? q.from : "uk",
      f0: n("f0", 45, 400, 128),
      size: n("size", 0.65, 1.6, 1),
      range: n("range", 0, 2.5, 1),
      speed: n("speed", 0.5, 1.6, 1),
      breath: n("breath", 0, 0.6, 0.03),
      rough: n("rough", 0, 0.16, 0.01),
      flat: n("flat", 0, 4, 0),
      chest: n("chest", 0, 1, 0),
      tin: n("tin", 0, 1, 0),
    };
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
    const F = moves(W, c);
    return Object.assign(render(F, c), { lips: lips(F) });
  };
  // ---- singing
  // A word cut up as it is sung, "drunk-en": its sounds shared out among the pieces, a vowel to each, and what stands between two vowels goes with the second as far as one can begin a word with it
  const START = new Set("P B T D K G CH JH F V TH DH S Z SH HH M N L R RR W Y P,L P,R B,L B,R T,R T,W D,R D,W K,L K,R K,W G,L G,R F,L F,R TH,R SH,R S,P S,T S,K S,M S,N S,L S,W S,T,R S,P,R S,K,R S,K,W S,P,L".split(" ")); // prettier-ignore
  const pieces = (L, from) => {
    const word = L.join("")
      .replace(/[^a-z']/gi, "")
      .toLowerCase();
    let W = word ? phones(word) : [];
    if (!W.length) return L.map(() => null);
    accent(W, from);
    const P = W.flatMap(w => w.p || []),
      at = P.map((x, i) => (/\d/.test(x) ? i : -1)).filter(i => i >= 0);
    if (at.length !== L.length) {
      // (sung in more or fewer pieces than it is said in: each by itself)
      return L.map(q => {
        W = phones(q.replace(/[^a-z']/gi, "") || "a");
        accent(W, from);
        const p = W.flatMap(w => w.p || []);
        return p.some(x => /\d/.test(x)) ? p : [...p, "AX0"];
      });
    }
    return parted(P, at);
  };
  // the sounds of a word, a vowel to each piece. at: where its vowels are
  const parted = (P, at) => {
    const cuts = at.slice(1).map((v, k) => {
      let c = v;
      while (c - 1 > at[k] && START.has(P.slice(c - 1, v).join(","))) c--;
      return c;
    });
    return at.map((_, k) => P.slice(k ? cuts[k - 1] : 0, k < cuts.length ? cuts[k] : P.length));
  };
  // any words at all, sung to a tune made up for them: the same words have the same tune. What has weight in the words falls on the beat, and the little ones between. Two lines belong together: the first goes up and is left open, the second comes home. Under them, though nobody plays them, are the chords every other song has, and what falls on a beat is one of their notes
  const serenade = (text, who) => {
    const c = Object.assign({}, USUAL, who),
      W = phones(text);
    accent(W, c.from);
    let h = 2166136261;
    for (const x of String(text).toLowerCase().replace(/[^a-z]/g, "")) h = Math.imul(h ^ x.charCodeAt(0), 16777619) >>> 0; // prettier-ignore
    const dice = () => (h = (Math.imul(h, 1664525) + 1013904223) >>> 0) / 4294967296,
      CHORD = { 1: [0, 4, 7], 4: [0, 5, 9], 5: [-1, 2, 7], 6: [0, 4, 9] },
      ASKS = dice() < 0.5 ? [1, 4, 1, 5] : [1, 6, 4, 5],
      TELLS = [1, 4, 5, 1],
      SCALE = [-3, -1, 0, 2, 4, 5, 7, 9, 11, 12, 14],
      // (what makes this tune this one and no other: how far each beat strays from the way up and down)
      turn = Array.from({ length: 8 }, () => Math.round((dice() - 0.5) * 5)),
      beat = 0.42 / clamp(c.speed, 0.75, 1.25),
      base = Math.round(midi(c.f0)) + 1,
      near = (L, x) => L.reduce((a, b) => (Math.abs(b - x) < Math.abs(a - x) ? b : a)),
      LINES = [],
      N = [];
    let line = [];
    const end = stop => {
      // (a line ends on its feet: "look for me")
      if (line.length && line.at(-1).whole) line.at(-1).weak = false;
      if (line.length) LINES.push({ L: line, stop });
      line = [];
    };
    for (const w of W) {
      if (w.stop) {
        // (two or three words are no line yet)
        if (line.length > 3 || w.stop !== ",") end(w.stop);
        continue;
      }
      const P = w.p || [],
        at = P.map((x, i) => (/\d/.test(x) ? i : -1)).filter(i => i >= 0);
      if (at.length)
        parted(P, at).forEach((s, i) => line.push({ s, weak: w.weak || /0$/.test(P[at[i]]), whole: at.length === 1 }));
      if (line.length > 15) end(",");
    }
    end(".");
    let t = 0;
    LINES.forEach(({ L, stop }, n) => {
      // (one with no weight anywhere gets some: every other syllable)
      if (!L.some(q => !q.weak)) L.forEach((q, i) => (q.weak = i % 2 > 0));
      // (and two heavy ones in a row after a light one are as they are)
      const tells = n % 2 === 1 || (n === LINES.length - 1 && stop !== "?"),
        first = L.findIndex(q => !q.weak);
      let at = -0.5 * first;
      L.forEach((q, i) => {
        q.at = at;
        if (q.weak) return void (at += 0.5);
        const next = L.findIndex((o, j) => j > i && !o.weak),
          light = (next < 0 ? L.length : next) - i - 1;
        at += (light < 2 ? 1 : Math.ceil(light / 2) + 1) - light * 0.5;
      });
      // (the last is held to the end of its bar, and that of a pair that asks is not as long)
      const long = Math.max(4, Math.ceil((L.at(-1).at + 1.25) / 4) * 4),
        tone = q => {
          const u = clamp(q.at / long, 0, 1),
            ch = CHORD[(tells ? TELLS : ASKS)[Math.min(3, Math.floor(u * 4))]],
            way = tells ? 9 - 8 * u : 2 + 9 * Math.sin(Math.PI * Math.min(0.72, u));
          return near([...ch, ...ch.map(x => x + 12)], way + turn[Math.floor(Math.max(0, q.at)) % 8]);
        };
      L.forEach((q, i) => {
        if (i === L.length - 1)
          q.p = stop === "?" ? 7 : tells ? 0 : near([2, 7], L[i - 1] && L[i - 1].p !== undefined ? L[i - 1].p : 4); // prettier-ignore
        else if (!q.weak) q.p = tone(q);
      });
      L.forEach((q, i) => {
        if (q.p !== undefined) return;
        const a = L.slice(0, i).findLast(o => o.p !== undefined),
          b = L.slice(i + 1).find(o => o.p !== undefined),
          x = a && b ? a.p + (b.p - a.p) * 0.55 : b ? b.p - 3 : a.p;
        q.p = near(SCALE, x);
      });
      t += Math.max(0, 0.5 * first - (n ? 0.5 : 0)) * beat;
      L.forEach((q, i) => {
        const to = i + 1 < L.length ? L[i + 1].at : long - (n === LINES.length - 1 ? 0 : 0.6);
        N.push({ t: t + q.at * beat, d: Math.max(0.3, to - q.at) * beat * 0.97, p: base + q.p, v: q.weak ? 0.58 : q.at % 4 ? 0.74 : 0.84, w: q.s }); // prettier-ignore
      });
      t += long * beat;
    });
    return N.length ? sing(N, c) : { pcm: new Float32Array(0), lead: 0 };
  };
  const long = x => {
    const q = REST[x];
    return !q ? 0 : q.stop ? q.stop * 0.8 + (q.open || (q.back ? 26 : 16)) + (q.ah || 0) * 0.7 : q.ms * 0.85;
  };
  const midi = hz => 69 + 12 * Math.log2(hz / 440);
  // notes: [{t, d: when and how long, in seconds, p: the note (69 is the a of 440, and it needn't be whole), v: how loud, w: a piece of a word ("drunk-" when it goes on), "_" for more of the one before, or a list of sounds}]. The vowel is there at t, and what comes before it is before it.
  // -> {pcm, lead: how many seconds of it are before the first note's time}
  const sing = (notes, who) => {
    const c = Object.assign({}, USUAL, who, { speed: 1, flat: 0 }),
      tuned = !!(who && who.flat), // (whoever speaks in steps sings in steps too: no slide and no wobble)
      V = Object.assign({}, VOWELS, (FROM[c.from] || FROM.uk).V),
      N = notes.filter(n => n.d > 0).sort((a, b) => a.t - b.t);
    if (!N.length) return { pcm: new Float32Array(0), lead: 0 };
    // who sings which sounds
    for (let i = 0; i < N.length;) {
      if (Array.isArray(N[i].w) || N[i].w === "_" || !N[i].w) {
        i++;
        continue;
      }
      let j = i;
      const L = [];
      for (;;) {
        while (j < N.length && N[j].w === "_") j++;
        if (j >= N.length || typeof N[j].w !== "string") break;
        L.push(j);
        const more = /-$/.test(N[j].w);
        j++;
        if (!more) break;
      }
      pieces(L.map(k => String(N[k].w).replace(/-$/, "")), c.from).forEach((p, k) => (N[L[k]].s = p)); // prettier-ignore
      i = Math.max(j, i + 1);
    }
    const Q = N.map(n => {
      const s = Array.isArray(n.w) ? n.w : n.w === "_" ? null : n.s || ["L", "AA1"],
        v = s ? s.findIndex(x => /\d/.test(x)) : -1;
      return { n, on: s ? s.slice(0, Math.max(0, v)) : [], vowel: s && v >= 0 ? s[v].replace(/\d/, "") : null, off: s ? s.slice(v + 1).filter(x => REST[x]) : [] }; // prettier-ignore
    });
    for (let i = 1; i < Q.length; i++) if (Q[i].n.w === "_") { Q[i].vowel = Q[i - 1].vowel; Q[i].off = Q[i - 1].off; Q[i - 1].off = []; Q[i].more = true; } // prettier-ignore
    const lead = Math.min(0.35, Q[0].on.reduce((s, x) => s + long(x), 0) / 1000 + 0.03),
      t0 = N[0].t - lead,
      end = Math.max(...N.map(n => n.t + n.d)) + 0.3,
      F = Array.from({ length: Math.ceil((end - t0) * 200) }, () => ({ f: [500, 1500, 2500], v: 0, a: 0 })),
      at = t => Math.round((t - t0) * 200),
      put = (a, b, f) => {
        const i0 = Math.max(0, at(a)),
          i1 = Math.min(F.length, at(b));
        for (let i = i0; i < i1; i++) F[i] = Object.assign({ loud: 1 }, f(i1 - i0 > 1 ? (i - i0) / (i1 - i0 - 1) : 0, (i - i0) / 200)); // prettier-ignore
      },
      base = midi(c.f0);
    // one consonant, from a to b
    const shape = (x, a, b, next, loud) => {
      const s = REST[x];
      if (!s) return;
      if (s.stop) {
        const f = s.back ? [s.f[0], clamp(next[1] * 1.05, 1480, 2300), 2300] : s.f,
          q = s.back ? [f[1] * 0.88, f[1] * 1.3, s.burst[2] * 1.3] : s.burst,
          l = b - a,
          u = (s.open || (s.back ? 26 : 16)) / 1000,
          h = ((s.ah || 0) * 0.7) / 1000,
          k = Math.min(1, l / (u + h + 0.02));
        put(a, b - (u + h) * k, () => ({ f, v: s.bar || 0, a: 0, loud }));
        put(b - (u + h) * k, b - h * k, t => ({ f, v: 0, a: 0.1, hiss: [q[0], q[1], q[2] * (1 - 0.45 * t)], loud }));
        if (h) put(b - h * k, b, t => ({ f: f.map((y, j) => y + (next[j] - y) * t * 0.8), v: 0, a: 0.4 * (1 - t * 0.4), loud })); // prettier-ignore
      } else put(a, b, t => ({ f: s.f || next, v: s.trill ? s.v * (0.55 + 0.45 * Math.cos(t * 12.6)) : s.v, a: s.a || 0, hiss: s.hiss, nose: s.nose, loud })); // prettier-ignore
    };
    Q.forEach((q, i) => {
      const { n } = q,
        then = Q[i + 1],
        loud = 0.45 + 0.75 * (n.v === undefined ? 0.7 : n.v),
        [a, b0] = V[q.vowel] || V.AX,
        b = b0 || a,
        room = then ? then.n.t - n.t : 99,
        joined = then && room - n.d < 0.09,
        // (what shuts this one and opens the next has to fit in before the next vowel, and leaves half of the note to sing on)
        tail = [...q.off.map(x => [x, 0]), ...(then && joined ? then.on.map(x => [x, 1]) : [])],
        need = tail.reduce((s, [x]) => s + long(x), 0) / 1000,
        stop = joined ? then.n.t : n.t + n.d + (q.off.length ? Math.min(0.12, need) : 0),
        k = Math.min(1, ((stop - n.t) * 0.5) / (need || 1)),
        open = stop - need * k;
      // (its own beginning, if nobody before it had room for that)
      if (!i || Q[i - 1].joined === false) {
        let t = n.t - Math.min(i ? n.t - Q[i - 1].stop : 9, q.on.reduce((s, x) => s + long(x), 0) / 1000);
        const k1 = (n.t - t) / (q.on.reduce((s, x) => s + long(x), 0) / 1000 || 1);
        for (const x of q.on) {
          const l = (long(x) / 1000) * k1;
          shape(x, t, t + l, a, loud);
          t += l;
        }
      }
      q.joined = !!joined;
      q.stop = stop;
      const d = open - n.t;
      // (and out of an R or a B the vowel comes as it does in talking)
      const by = q.on.at(-1),
        roll = ROLL[by] || 0,
        out = roll && REST[by].f;
      put(n.t, open, (t, secs) => {
        // (a vowel of two halves is held on its first, and turns at the very end)
        const turn = clamp((secs - (d - Math.min(0.14, d * 0.45))) / Math.min(0.14, d * 0.45), 0, 1) * (then && then.more ? 0 : 1), // prettier-ignore
          wob = tuned ? 0 : 0.28 * Math.sin(2 * Math.PI * 5.4 * secs) * clamp((secs - 0.28) * 3, 0, 1),
          scoop = tuned || q.more || secs > 0.09 ? 0 : -0.7 * (1 - secs / 0.09),
          swell = 0.88 + 0.12 * Math.sin(Math.PI * Math.min(1, t * 1.1)),
          fade = joined ? 1 : Math.min(1, (d - secs) / 0.05);
        const r = out ? WAY.unroll * clamp(1 - (secs * 1000) / (WAY.out * 1.3 * roll), 0, 1) ** 1.3 : 0;
        return { f: a.map((y, j) => y + (b[j] - y) * turn + (out ? (out[j] - y) * r : 0)), v: 1, a: c.breath, p: n.p - base + wob + scoop, loud: loud * swell * fade }; // prettier-ignore
      });
      let t = open;
      for (const [x, o] of tail) {
        const l = (long(x) / 1000) * k;
        shape(x, t, t + l, o || !then ? (then && V[then.vowel] ? V[then.vowel][0] : b) : b, loud);
        t += l;
      }
    });
    // high up an "oo" or "ee" has its note above where the mouth rings lowest, and is hardly heard. Singers open their mouths for it, until the one is on the other
    let hz = 0;
    for (const q of F) {
      if (q.p !== undefined) hz = (c.f0 * 2 ** (q.p / 12)) / c.size;
      if (q.v && hz * 1.04 > q.f[0]) q.f = [hz * 1.04, Math.max(q.f[1], hz * 1.9), Math.max(q.f[2], hz * 2.7)];
    }
    return { pcm: Object.assign(evened(render(F, c, tuned ? 1 : 4)), { lips: lips(F) }), lead };
  };
  // one sound as loud as the next, nearly: what is quiet for some tenths of a second comes up, and what is loud down a little
  const evened = o => {
    const W = Math.round(RATE * 0.03),
      n = Math.ceil(o.length / W),
      e = new Float64Array(n);
    for (let k = 0; k < n; k++) {
      let s = 0;
      for (let i = k * W; i < Math.min(o.length, (k + 1) * W); i++) s += o[i] * o[i];
      e[k] = s / W;
    }
    const at = k => {
        let s = 0;
        for (let j = -4; j <= 4; j++) s += e[clamp(k + j, 0, n - 1)];
        return Math.sqrt(s / 9);
      },
      G = Array.from({ length: n + 1 }, (_, k) => clamp((0.16 / Math.max(0.004, at(k))) ** 0.7, 0.5, 5));
    for (let i = 0; i < o.length; i++) {
      const u = i / W,
        k = u | 0;
      o[i] = soft(o[i] * (G[k] + (G[k + 1] - G[k]) * (u - k)));
    }
    return o;
  };
  // on the drums of a jam with nothing but a mouth. A note is the drum's number: 36 the deep one, 38 the bright one, all others brass
  const beatbox = (notes, who) => {
    const c = Object.assign({}, USUAL, who),
      end = Math.max(...notes.map(n => n.t)) + 0.4,
      t0 = notes[0].t - 0.02,
      o = new Float32Array(Math.ceil((end - t0) * RATE));
    let seed = 11;
    const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2147483648 - 1,
      z = c.size;
    for (const n of notes) {
      const i0 = Math.round((n.t - t0) * RATE),
        v = 0.4 + 0.6 * (n.v === undefined ? 0.7 : n.v);
      // (b: lips and a chest. k: the back of the tongue and a breath of "ah" behind it. ts: teeth)
      const kick = n.p === 36 || n.p === 41 || n.p === 45,
        snare = n.p === 38,
        l = kick ? 0.2 : snare ? 0.17 : n.p === 49 ? 0.38 : 0.06,
        A = filter("band", kick ? 420 * z : snare ? 1750 * z : 7200, kick ? 1.2 : snare ? 1.1 : 0.9),
        B = filter("peak", snare ? 950 * z : 5600, 2, snare ? 9 : 4);
      let ph = 0;
      for (let i = 0; i < l * RATE && i0 + i < o.length; i++) {
        const t = i / RATE;
        let x;
        if (kick) {
          ph += ((58 + 150 * Math.exp(-t * 42)) * Math.sqrt(z)) / RATE;
          x = Math.sin(2 * Math.PI * ph) * Math.exp(-t * 17) + A.run(rnd()) * 1.6 * Math.exp(-t * 120);
        } else if (snare)
          x = B.run(A.run(rnd())) * 2.4 * (Math.exp(-t * 90) + 0.5 * Math.exp(-t * 24) * Math.min(1, t * 90));
        else x = B.run(A.run(rnd())) * 0.9 * Math.exp(-t * (n.p === 49 ? 9 : 70));
        o[i0 + i] += x * v;
      }
    }
    for (let i = 0; i < o.length; i++) o[i] = Math.tanh(o[i] * 0.9) * 0.6;
    return { pcm: o, lead: 0.02 };
  };
  return { RATE, words, babble, phones, teach, clean, sing, serenade, beatbox, FROM: Object.keys(FROM), make };
})();
