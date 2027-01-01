// What a hand does with its fingers: the eight gestures of VRChat, by the same numbers and made with the same fingers, so that whoever comes from there need not learn anything (docs.vrchat.com/docs/touch, creators.vrchat.com/avatars/animator-parameters, looked up 2026-12-31).
// It goes by three things a controller knows: is the grip closed, is a finger on the trigger, does the thumb rest on something. GESTURE.of({grip, trigger, on, thumb, was}) gives {id: 0 to 7, w: how hard, 0 to 1}; GESTURE.curl(id, w, holds) how far each finger is closed, from the thumb to the little one; GESTURE.face(left, right, how) the look on whoever makes them, or "": how is what they have chosen (HOW), and to begin with that is nothing, for one wants to point at something without pulling a face (Vroku's side, 2026-12-31).
// headset.js reads a player's own; osc.js takes them from outside, and for whoever an agent plays. wear.js bends the fingers. Author: rivet.
"use strict";
const GESTURE = (() => {
  const NAMES = ["Neutral", "Fist", "HandOpen", "FingerPoint", "Victory", "RockNRoll", "HandGun", "ThumbsUp"],
    // [grip, a finger on the trigger, the thumb down] -> which
    BY = { 111: 1, 110: 7, 101: 3, 100: 6, "001": 4, "011": 5, "000": 2, "010": 0 },
    // thumb, forefinger, middle, ring, little: 0 straight, 1 closed
    CURL = [
      [0.3, 0.3, 0.35, 0.4, 0.45],
      [1, 1, 1, 1, 1],
      [0, 0, 0, 0, 0],
      [1, 0, 1, 1, 1],
      [1, 0, 0, 1, 1],
      [1, 0, 1, 1, 0],
      [0, 0, 1, 1, 1],
      [0, 1, 1, 1, 1],
    ],
    // (a face comes with those that are made on purpose, and not with a fist or an open hand, which are there all the time)
    LOOKS = { 4: "happy", 7: "happy" },
    clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  // (was: which it was just before. A worn grip that rests at the edge would go to and fro between two of them, so what is shut opens later than it shut)
  const of = ({ grip = 0, trigger = 0, on = false, thumb = false, was = 0 }) => {
    const shut = [1, 3, 6, 7].includes(was),
      g = grip > (shut ? 0.22 : 0.35),
      t = on || trigger > ([1, 5, 7].includes(was) ? 0.03 : 0.08),
      id = BY["" + +g + +t + +!!thumb];
    // (as there: a fist is one without the trigger being pulled as well, only not a hard one)
    return { id, w: clamp(trigger) };
  };
  // holds: something is in the hand, and the fingers are about it whatever they would do else
  const curl = (id, w = 0, holds = false) => {
    if (holds) return [0.7, 0.72, 0.78, 0.8, 0.82];
    const c = CURL[id] || CURL[0];
    return id === 1 ? c.map(v => v * (0.82 + 0.18 * w)) : c.slice();
  };
  // (fingers take a moment)
  const ease = (was, to, dt) => (was ? was.map((v, i) => v + (to[i] - v) * (1 - Math.exp(-dt * 22))) : to.slice());
  // [what is kept in the save, in words]: the number of each goes to friends
  const HOW = [["", "No"], ["all", "Yes"], ["eyes", "Only the eyes"], ["mouth", "Only the mouth"]], // prettier-ignore
    face = (l, r, how) => {
      const k = how > 0 && (LOOKS[r] || LOOKS[l]);
      return k ? k + ["", "", "Eyes", "Mouth"][how] : "";
    };
  return {
    NAMES,
    HOW,
    of,
    curl,
    ease,
    face,
    chosen: k =>
      Math.max(
        0,
        HOW.findIndex(q => q[0] === (k || "")),
      ),
  };
})();
