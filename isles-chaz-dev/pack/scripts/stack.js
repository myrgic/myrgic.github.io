// The packs the game is made of, all of them, in one list. Whoever asks which there are asks here: residents.js (who lives here), packs.js (what is always on, and what comes with the game to be tried), and isles.js for eigenform.js.
// Each has a layer:
//   stock      lists of the game's own, such as its fish: stock.js puts them in, under the words they have in every save
//   things     what stands on an island of the game's own and can be used there
//   resident   somebody with a folder of their own in residents/ (residents.js says what `who` and `there` are). One without a pack looks like a model of ours and lives on an island of ours
//   island     an island of ours that comes as a pack, in builtin/
//   example    not part of the game: under Settings, Packs one can try it, and copy it. about: what is said of it there
// The order counts: islands and characters come into the game in the order they have here, and it is the order they had before there was this list.
// What a player loads isn't here. It lies on top of all this (packs.js), and one of theirs with the id of a resident's or an island's takes its place.
// A new one: its folder, its lines in pack.json, its names in DATA of stream.js, and its line here. `node tools/structure.js` says which of these is missing.
"use strict";
const STACK = (() => {
  const ALL = [
      { layer: "stock", pack: FISH_PACK },
      { layer: "stock", pack: VISITORS_PACK },
      { layer: "stock", pack: CRITTERS_PACK },
      { layer: "things", pack: HEARTH_PACK },
      { layer: "resident", who: WINGNUT },
      { layer: "resident", who: ROOK },
      { layer: "resident", who: COG, pack: COG_PACK, there: COG_THERE },
      { layer: "resident", who: SLOW, pack: SLOW_PACK },
      // (he has looks of his own, and lives on Cog's island)
      { layer: "resident", who: ORNITH, pack: ORNITH_PACK },
      // (nobody lives on it)
      { layer: "island", pack: HANDHOLD_PACK },
      { layer: "example", pack: TIDEPOOL_PACK, about: "An example with one of everything in it, to try and to copy." },
      {
        layer: "example",
        pack: WHALEBONE_PACK,
        about: "An example of an island with land and buildings of its own, and who lives there.",
      },
    ],
    of = (...layers) => ALL.filter(q => layers.includes(q.layer));
  return {
    // the lines of these layers, and the packs in them
    of,
    packs: (...layers) =>
      of(...layers)
        .filter(q => q.pack)
        .map(q => q.pack),
  };
})();
