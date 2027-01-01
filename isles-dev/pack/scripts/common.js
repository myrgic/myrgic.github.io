// What the scripts of the places, the shops, the boats and whoever lives on the islands are handed, beyond what every script is (HOST in isles.js): one list, the same for all of them. What only one of them needs stands where isles.js starts it.
//   COMMON.of(host)   that list, with all of host behind it
// Words: fresh (one of some lines, not one just said), a ("an apple"), item ("a melon", by its id), isleNames. Money: shells, pay, earn (over somebody's head). Two people: hello, chat, bond, hearts, pair. The book: found, face, shut, portrait. Boats: boat, fleet, launch, away1, toHull, place, hulls. Getting about: through, arrive, free.
"use strict";
const COMMON = (() => {
  const I = B3_ISLES,
    { SHIPS, afloat, boat, fleet, moor, overBy, toHull } = SHIPYARD;
  const of = host => {
    const { A, g, HOME } = host;
    const more = {
      through: DOORS.through,
      chat: GREETING.chat,
      hello: (b, t) => {
        const m = A.st.me;
        m.look = Math.atan2(b.x - m.x, b.z - m.z);
        b.path = b.then = null;
        b.hold = 8;
        if (b.act !== "sit") GETABOUT.face(b, m);
        MOMENTS.talk(b);
        host.say(b, t);
      },
      hearts: k => GREETING.hearts(GREETING.pairOf(host.S.me, k)),
      pair: k => GREETING.pairOf(host.S.me, k),
      bond: GREETING.bond,
      company: HOUSEHOLD.company,
      saying: b => g.says.some(q => q.b === b && q.t > 0),
      fresh: SPEECH.fresh1,
      float: SPEECH.float,
      isleNames: L => L.map(host.isleName).join(" or "),
      a: (n, big) => (/^[aeiou]/i.test(n) ? "an " : "a ") + (big ? n : n[0].toLowerCase() + n.slice(1)),
      item: id => more.a(MORE.FOODS[id] || (MARKET.DISHES[id] || [id])[0]),
      today: () => MORE.today(),
      found: BOOK.found,
      face: BOOK.inTurn,
      shut: () => document.getElementById("book").close(),
      portrait: (d, px, turn, now, near) => ICONS.portrait(d.name, px, turn, d.pal ? d : undefined, now, near),
      hands: DRAWN.hands,
      vessel: DRAWN.vessel,
      away: () => AWAY.on,
      shells: CARDS.purse,
      pay: n => CARDS.earn(-n),
      earn: (n, b) => {
        CARDS.earn(n);
        SPEECH.float("+" + n, b.x, (b.y || 0) + (b.size || 10) * 0.8, b.z);
      },
      boat,
      fleet: () => (TOGETHER.visiting() ? [boat] : [boat, ...fleet]),
      // a boat just bought lies where it was for sale
      launch: (k, x, z, yaw) => fleet.push(afloat(k, x, z, yaw)),
      // and one that has to make room goes to the stage at home
      away1: o => Object.assign(o, moor(o.kind, HOME, overBy(o.kind)), { v: 0, tr: 0, sea: null, live: {} }),
      toHull,
      place: SAILING.place,
      hulls: () => [boat, ...fleet].map(o => [o.x, o.z, SHIPS[o.kind].long]),
      // (somebody can stand there)
      free: (x, z) => GETABOUT.open(A.st.me, x, z) && I.h(x, z) > 1.2,
      arrive: (i, from) => {
        g.isle = i;
        A.st.vis = 0;
        BOARDING.touchdown(i, from);
      },
    };
    return Object.setPrototypeOf(more, host);
  };
  return { of };
})();
