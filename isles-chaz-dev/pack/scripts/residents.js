// Residents: whoever lives on the isles with a folder of their own, residents/NAME, instead of a line in each of the game's lists. Whoever looks after one changes that folder and nothing else.
//   who.js     data: {id, name, of: whose eidolon they are, persona: what an agent who thinks for them is told, quirk, npc: true for one whom nobody can be, home: an island of ours to live on, or if there is no room for their own (none: the first island), beside: the id of the resident on whose island they live, if they have none of their own (that one comes before them in ALL here), and what they are like at things, each of which may be left out:
//              hue: the colour their name stands on, plays: their instrument by the fire, cards: how they play (cards.js), rows: how they row (regatta.js), city: what they are called in Rince City, leaves: what they aren't asked to, "seek" (hide and seek) or "row",
//              voice: how they sound, as mouth.js has it: {from: uk, us, au or sc, f0: how high, size, range, speed, breath, rough, flat, chest, tin} (tongue.js). sings: which voice of a tune for several is theirs, as it is called there (jam.js, `invite`)
//              battle: {on: what they play on, team: their critters and how far each has come, say: before and after}, at the table (bugs.js), cup: the same without on, and in: which cup of the league they come for, as: what they are called there, if that is another name (league.js),
//              court: which card of the pack has their picture (cardtable.js), hat: how it sits on them, [up, back, how large] (more.js), floats: they leave no footprints, foot: the print they do leave, if it is no sole (stride.js), statue: [which place in the ring under the sea, how they stand there] (deep.js), cloud: [which place among those who can be seen in a cloud, the colour of their lightning or null] (looms.js), idle: they only stand about in Rince City (mmo.js), bench: {tool: [its shape, in words], say: their lines there, first: always there if they are at home}, what hangs on their hook in the workshop below and is in their hand when they work there (workshop.js), asides: lines in which they let on what they are (WORDS.asides),
//              says, between: what they say of their own accord, for those without a pack, and what they have with one other, in the folder of who begins (WORDS.between), asidesWith: the same for asides (WORDS.asides.between)}
//   pack.json  a pack like any that a player loads (packs.js; packs/isles/README.md, "Packs of data"): their island, critters, fish. The character in it with the resident's own id is the resident: its looks, height, lines and island are theirs
//   boot.json  their pictures for the small island that is seen while the game loads, by their id. tools/isles-boot.js writes it, and the page has it from there when it is built (area/pack.js)
//   there.json who they are in a world of its own (engram.js), by its id, such as greenhorn: {tall, model: a shape as shape.js has them}. It may be left out: then they go as they are, in the place's hat
// A new one: their folder, and what stack.js says at its head (a line and no pack.json if they look like a model of ours and live on an island of ours), and out of the lists they were in. The pack is there without being loaded, and isn't in a save. Whoever has loaded a pack with the same id plays with that one instead: so a new version can be tried in the game as it is, before it goes in here.
// It comes before all that asks for it.
"use strict";
const RESIDENTS = (() => {
  const ALL = STACK.of("resident"),
    has = (o, k) => Object.prototype.hasOwnProperty.call(o, k),
    of = id => (ALL.find(r => r.who.id === id) || { who: {} }).who;
  for (const { who } of ALL) {
    WORDS.names[who.id] = who.name;
    WORDS.quirk[who.id] = who.quirk;
    if (who.home) WORDS.homes[who.id] = who.home;
    if (who.npc) WORDS.npc.push(who.id);
    if (who.between) WORDS.between.push(...who.between);
    if (who.asides) WORDS.asides.says[who.id] = who.asides;
    if (who.asidesWith) WORDS.asides.between.push(...who.asidesWith);
    if (who.battle) {
      // (easiest first)
      const T = BUGDATA.table,
        n = T.findIndex(f => f.team[0][1] > who.battle.team[0][1]);
      T.splice(n < 0 ? T.length : n, 0, { who: who.id, ...who.battle });
    }
    if (who.of) WORDS.eidolons[who.id] = { of: who.of, persona: who.persona };
  }
  return {
    // {id: what who.js says of that}, for a list of one's own
    each: k => Object.fromEntries(ALL.filter(r => has(r.who, k)).map(r => [r.who.id, r.who[k]])),
    leaves: (id, what) => (of(id).leaves || []).includes(what),
    floats: id => !!of(id).floats,
    idle: id => !!of(id).idle,
    home: id => of(id).home,
    // on whose island they live, or ""
    beside: id => of(id).beside || "",
    // the form they have in a world of its own, or null
    there: (id, place) => {
      const r = ALL.find(r => r.who.id === id);
      return r && r.there && has(r.there, place) ? r.there[place] : null;
    },
    // (and an island of ours that nobody lives on, and one that is tried out in this build)
    packs: () => STACK.packs("resident", "island", "trial"),
    // the ready-made shapes that came with one of these, or null
    shapes: id => (STACK.of("trial").find(q => q.pack.id === id) || {}).shapes || null,
    // does this pack of a player's take the place of that one of ours? It does by its id, and that of a trial by its island as well: whoever had it as a file before it was here has it once
    instead: (theirs, p) =>
      theirs.id === p.id ||
      (STACK.packs("trial").includes(p) &&
        (theirs.islands || []).some(i => i && (p.islands || []).some(o => o.id === i.id))),
    // what they say of their own accord, where that isn't in a pack
    says: id => of(id).says || [],
    // whose pack that is: the resident's id, or ""
    whose: id => (ALL.find(r => r.pack && r.pack.id === id) || { who: { id: "" } }).who.id,
  };
})();
