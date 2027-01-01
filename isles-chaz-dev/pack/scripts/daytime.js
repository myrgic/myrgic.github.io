// What hour it is on the isles: the one outside, or a day in a quarter of an hour (Settings), one slept into, a friend's, or one said in the console. The light of it is hours.js.
//   DAYTIME.TOD()       one of four words: day, eve, dusk, night
//   DAYTIME.HOUR[word]  that word as the game says it ("daytime")
//   DAYTIME.aim()       the hour the light is making for, 0 to 24
//   DAYTIME.hourNow()   the hour the light is at, for the dial
//   DAYTIME.outside()   the word without sleep, friends or a word said in the console (an hour said there counts)
//   DAYTIME.tick(dt, still)   looks once in a second what part of the day it is (g.tod), and what the place is called. still: in a place away from the isles, where the hour stands
//   DAYTIME.due()       look at once: somebody has slept, has come back, or has said another hour
//   DAYTIME.say(word), .set(hour)   it is that, whatever it is outside; null: as the clock has it again
//   DAYTIME.later(), .sleep(word)   the part of the day that comes after this one, [word, as one says it], and to sleep till then
// For isles.js: DAYTIME.start({S, T, g, A}) before the first picture; S and T are asked for each time.
"use strict";
const DAYTIME = (() => {
  const N = TOGETHER;
  let H, g;
  const TOD = () => {
      const theirs = N.hour();
      if (theirs) return theirs;
      if (g.hour) return g.hour; // (said in the console)
      const t = outside();
      // (slept through some of it: till the hour outside goes on by itself)
      if (g.slept && g.slept[0] !== t) g.slept = null;
      return g.slept ? g.slept[1] : t;
    },
    oclock = () =>
      g.at !== null
        ? g.at
        : H.S.clock === "quick"
          ? ((H.T / 900) * 24 + 9) % 24
          : new Date().getHours() + new Date().getMinutes() / 60,
    // the hour it is, or where only a word is known (slept into, a friend's, said in the console) one that goes with that
    aim = () => {
      if (N.clock() !== null) return N.clock();
      const t = TOD();
      return t !== outside() || (N.hour() && t) ? HOURS.WORD[t] : oclock();
    },
    hourNow = () => (HOURS.now === null ? oclock() : HOURS.now),
    outside = () => {
      const q = oclock();
      return q < 5.5 || q >= 21.5 ? "night" : q < 7.5 || q >= 19.5 ? "dusk" : q >= 17 ? "eve" : "day";
    },
    HOUR = { day: "daytime", eve: "evening", dusk: "dusk", night: "night" };
  // once in a second
  let next = 0;
  const tick = (dt, still) => {
    if ((next -= dt) >= 0) return;
    next = 1;
    const t = still ? g.tod : TOD();
    if (t !== g.tod) {
      g.tod = t;
      // (what one sees goes over by itself: hours.js)
      H.A.st.tod = t;
    }
    PLACENAME.show();
  };
  const due = () => {
    next = 0;
  };
  // what somebody does to it
  const say = t => {
      g.hour = t;
      g.at = null;
      due();
    },
    // (at once: nobody wants to watch the sun go round for it)
    set = h => {
      g.at = h;
      g.hour = g.slept = null;
      due();
      if (h !== null) HOURS.set(h);
    },
    later = () =>
      ({
        day: ["eve", "the evening"],
        eve: ["night", "the night"],
        dusk: ["night", "the night"],
        night: ["day", "the morning"],
      })[g.tod],
    sleep = t => {
      g.slept = [outside(), t];
      due();
    };
  return {
    tick,
    due,
    say,
    set,
    later,
    sleep,
    HOUR,
    TOD,
    aim,
    hourNow,
    outside,
    start: h => {
      H = h;
      g = h.g;
    },
  };
})();
