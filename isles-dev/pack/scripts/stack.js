// The packs the game is made of, all of them, in one list. Whoever asks which there are asks here: residents.js (who lives here), packs.js (what is always on, and what comes with the game to be tried), and isles.js for eigenform.js.
// Each has a layer:
//   stock      the game's own: lists such as its fish, which stock.js puts in under the words they have in every save, and its ten islands, each with who and what stands where (land2.js) and what can be used there (eigenform.js)
//   resident   somebody with a folder of their own in residents/ (residents.js says what `who` and `there` are). One without a pack looks like a model of ours and lives on an island of ours
//   island     an island that has a pack's word for all there is of it, its land too, and comes in as a player's would
//   trial      an island somebody is trying out in a build of their own, and nobody else sees: on says which build, by where it keeps its things (tools/dev-site/apart.js). In every other build it is as if it weren't there, wherever the branch is merged to. Once it is to be everybody's, it becomes an island. shapes: its ready-made shapes, for its pack.json has only their names. A player's pack that brings an island with the same id takes its place
//   example    not part of the game: under Create, Packs one can try it, and copy it. about: what is said of it there
// The order counts: islands and characters come into the game in the order they have here, and it is the order they had before there was this list.
// What a player loads isn't here. It lies on top of all this (packs.js), and one of theirs with the id of a resident's or an island's takes its place.
// A new one: its folder, its lines in pack.json, its names in DATA of stream.js, and its line here. `node tools/structure.js` says which of these is missing.
"use strict";
const STACK = (() => {
  const ALL = [
      { layer: "stock", pack: FISH_PACK },
      { layer: "stock", pack: VISITORS_PACK },
      { layer: "stock", pack: CRITTERS_PACK },
      { layer: "stock", pack: HEARTH_PACK },
      { layer: "stock", pack: PALM_PACK },
      { layer: "stock", pack: PINE_PACK },
      { layer: "stock", pack: EMBER_PACK },
      { layer: "stock", pack: LANTERN_PACK },
      { layer: "stock", pack: LOOSE_PACK },
      { layer: "stock", pack: MARSH_PACK },
      { layer: "stock", pack: FROST_PACK },
      { layer: "stock", pack: HIGH_PACK },
      { layer: "stock", pack: GOLD_PACK },
      { layer: "resident", who: VROKU },
      { layer: "resident", who: RINCE },
      { layer: "resident", who: BOBOBSON },
      { layer: "resident", who: DUKE },
      { layer: "resident", who: STORM_WHO },
      { layer: "resident", who: WINGNUT },
      { layer: "resident", who: ROOK },
      { layer: "resident", who: RIVET },
      // (a friend, who lives where the others do)
      { layer: "resident", who: KULLT },
      { layer: "resident", who: COG, pack: COG_PACK, there: COG_THERE },
      { layer: "resident", who: SLOW, pack: SLOW_PACK },
      // (he has looks of his own, and lives on Cog's island)
      { layer: "resident", who: ORNITH, pack: ORNITH_PACK },
      // (nobody lives on it)
      { layer: "island", pack: HANDHOLD_PACK },
      // (Chaz, 2026-12-31: "Put that on my Dev build")
      // (the worker that lays out the land has no use for the shapes, and isn't given them)
      {
        layer: "trial",
        pack: CRADLE_PACK,
        shapes: typeof CRADLE_SHAPES === "undefined" ? null : CRADLE_SHAPES,
        on: "isles-chaz-dev:",
      },
      // (Chaz, 2026-12-31: "Could we try doing a pass to build patchwork as a normal human height". Beside the small one until one of them is chosen, and by itself, for a pack holds eight characters)
      {
        layer: "trial",
        pack: PATCHWORK_PACK,
        shapes: typeof PATCHWORK_SHAPES === "undefined" ? null : PATCHWORK_SHAPES,
        on: "isles-chaz-dev:",
      },
      { layer: "example", pack: TIDEPOOL_PACK, about: "An example with one of everything in it, to try and to copy." },
      {
        layer: "example",
        pack: WHALEBONE_PACK,
        about: "An example of an island with land and buildings of its own, and who lives there.",
      },
    ],
    // (in the worker that lays out the land there is no such mark, and nothing there asks for a trial: its island comes to it with those a player made)
    here = q => !q.on || q.on === globalThis.ISLES_ENV_STORAGE,
    of = (...layers) => ALL.filter(q => layers.includes(q.layer) && here(q));
  return {
    // the lines of these layers, and the packs in them
    of,
    packs: (...layers) =>
      of(...layers)
        .filter(q => q.pack)
        .map(q => q.pack),
  };
})();
