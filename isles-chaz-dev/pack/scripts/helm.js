// The helm of the boat somebody sails belongs to a body, not to whoever plays. As a rule that is the player's own; but somebody aboard with them, for whom an agent thinks, may have it too once their owner has ticked it (Connect, Agents, More: "Steer your boat"), and finds the way as an agent does who plays (feet.js).
//   HELM.take(b, {to, run, may, end})   b takes the helm and sails there, for as long as may() says so; end({ok, text}) is called once, when that is over. -> {ok, text}
//   HELM.leave(b, why)             b lets go of it, if they have it
//   HELM.steer(hands)              [dx, dz, fast] for this moment, or null: then the player steers. hands: the player steers with their own. Theirs always come first
//   HELM.mine()                    the player takes the wheel themselves
//   HELM.b                         who has it, or null for the player
// isles.js calls start, tick and steer. Author: Chaz's side.
"use strict";
const HELM = (() => {
  const TAKEN = "Whoever plays here has taken the helm.";
  let H = null,
    b = null,
    way = null,
    may = null,
    end = null;
  const over = r => {
      const f = end;
      end = way = null;
      if (f) f(r);
    },
    drop = why => {
      b = may = null;
      over({ ok: false, text: why });
    },
    // why nobody but the player can have it now
    shut = o =>
      !H.captain() || !H.g.crew.includes(o)
        ? "You are not aboard a boat that whoever plays here sails."
        : H.busy()
          ? "Not just now: " + H.busy() + "."
          : H.up(o)
            ? "You are up in the crow's nest, and the wheel is down on deck."
            : "";
  return {
    start: h => (H = h),
    get b() {
      return b;
    },
    take: (o, { to, run, may: ok, end: f }) => {
      const no = text => ({ ok: false, text }),
        why = shut(o);
      if (why) return no(why);
      if (b && b !== o) return no("Somebody else has the helm.");
      if (H.hands()) return no("Whoever plays here is steering just now. Ask, or wait until they let go.");
      over({ ok: false, text: "You went somewhere else instead." });
      const w = FEET.get().pilot(to, !!run, r => {
        // (once there she lies still, and who brought her there still has the helm)
        if (way === w) over(r);
      });
      if (w.no) return no(w.no);
      const first = b !== o;
      b = o;
      way = w;
      end = f;
      may = ok;
      if (first) H.taken(o);
      return { ok: true, text: "You have the helm." };
    },
    leave: (o, why) => {
      if (b === o && b) drop(why);
    },
    // every moment, wherever one is: whoever is no longer aboard has let go of it
    tick: () => {
      // (whoever thought for them may have been sent away, or lost the permission: she stops with that)
      const why = b && (may() ? shut(b) : "You are not allowed to steer any more.");
      if (why) drop(why);
    },
    mine: () => {
      if (b) drop(TAKEN);
      H.took();
    },
    steer: hands => {
      if (!b) return null;
      const why = shut(b);
      if (why || hands) {
        drop(why || TAKEN);
        return null;
      }
      return way ? way.steer() : [0, 0, false];
    },
  };
})();
