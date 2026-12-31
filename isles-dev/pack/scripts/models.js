// Models the engine can draw, by name. Whoever brings some says so here, and then they are known everywhere: to the engine, with the face and the way of standing that go with them.
//   MODELS.add(HD_BOATS)               a whole file of them, as tools/blender writes it
//   MODELS.like(to, from, {pal})       the same shape under another name, with what is given in place of its own
//   MODELS.built(name, G, D)           one put together in the game (shape.js, forms.js). D: how it is drawn, if not as G has it
//   MODELS.drop(name)                  gone again. What the engine has on the graphics card is another matter: `forget` in area.js
// It runs beside the page too, where the land is made (NEEDS in stream.js). Shapes out of a pack have more to them, and say so themselves (meshes.js).
"use strict";
const MODELS = (() => {
  const add = list => {
    Object.assign(HD_MONS, list);
    for (const n in list) {
      MON_FACE[n] = list[n].face;
      MON_STANCE[n] = list[n].stance;
    }
  };
  const like = (to, from, other) => {
    HD_MONS[to] = Object.assign({}, HD_MONS[from], other);
    MON_FACE[to] = MON_FACE[from];
    MON_STANCE[to] = MON_STANCE[from];
  };
  const built = (name, G, D = G.D) => {
    HD_MONS[name] = D;
    MON_M[name] = { D, front: G.front, parts: G.parts };
    MON_FACE[name] = G.face;
    MON_STANCE[name] = D.stance;
  };
  const drop = name => {
    for (const o of [HD_MONS, MON_M, MON_FACE, MON_STANCE]) delete o[name];
  };
  return { add, like, built, drop };
})();
