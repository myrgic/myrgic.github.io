// What the game's own packs bring, put into the game's lists: fish and visitors into WORDS.fish and WORDS.guests, critters and their moves into BUGDATA.bugs and BUGDATA.moves. The packs are those of the layer "stock" in stack.js, and lie in builtin/. Whoever reads the lists reads them as ever and needn't know that they came out of a pack.
// A pack that a player loads gets its id in front of every word of it (packs.js: "tidepool:lantern"). These don't: a fish of ours is f_koi in every save and on every friend's page. That a pack is one of ours is said by stack.js and not by its file, or anybody's could say so.
// The order in the file is the order in the journal, so a new one goes at the end.
// Loaded by a player, such a file is a pack like any other, and brings what is in it a second time under its own id: a copy to change.
// It comes right after stack.js, before all that reads those lists.
"use strict";
const STOCK = (() => {
  // [the list in a pack, the game's: in a row, or by their words]
  const LISTS = /** @type {[string, any][]} */ ([
    ["fish", WORDS.fish],
    ["visitors", WORDS.guests],
    ["critters", BUGDATA.bugs],
    ["moves", BUGDATA.moves],
  ]);
  for (const p of STACK.packs("stock"))
    for (const [k, to] of LISTS)
      // (a copy, for the pack stays as it was written)
      for (const { id, ...q } of p[k] || [])
        if (Array.isArray(to)) to.push({ id, ...q });
        else to[id] = q;
  return { LISTS };
})();
