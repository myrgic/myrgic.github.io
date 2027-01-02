// Models the engine can draw, by name. Whoever brings some says so here, and then they are known everywhere: to the engine, with the face and the way of standing that go with them.
//   MODELS.has(name), .of(name)        is there one of that name, and what it is: {rig, pal, gait, face, ...} as tools/blender writes it, or undefined. Only ask: whoever changes one goes by what follows
//   MODELS.names()                     all there are
//   MODELS.soon(name)                  whether its shape is one of those that are fetched once the game has begun (`later` in pack.json), and not here yet. Until then it is as large as it will be, and not drawn (picture.js).
//   MODELS.want(name)                  the same, for whoever would show it now: it is fetched before the others
//   MODELS.comes(f)                    f() whenever more shapes have come, for whoever left something blank till then
//   MODELS.add(HD_BOATS)               a whole file of them, as tools/blender writes it
//   MODELS.put(name, D)                one as it is, and nothing said of its face or stance
//   MODELS.like(to, from, {pal})       the same shape under another name, with what is given in place of its own
//   MODELS.open(to, from)              and opened with it, for a shape that has nothing packed to open again (made.js, know)
//   MODELS.alter(name, {tall})         something else about one, if there is one of that name
//   MODELS.opened(name)                from the engine's cache: {D, front, parts}, or null as long as nobody has needed it
//   MODELS.built(name, G, D)           one put together in the game (shape.js, forms.js). D: how it is drawn, if not as G has it
//   MODELS.drop(name)                  gone again. What was worked out from it is another matter: forget
//   MODELS.forgets(f)                  for whoever keeps something by a model's name: f(name) throws it away. It may be asked for at any time, and is then worked out anew
//   MODELS.forget(name)                all that is kept by that name goes, here and in the engine: before it gets another look, or when it is gone
//   MODELS.leave(name), .wanted(name)  nobody has this any more (a friend's, after a visit): it goes once it hasn't been seen for a while. Or somebody has it again
//   MODELS.key(name)                   what its colours are kept by on the graphics card (palKey), for whoever draws it
//   MODELS.leaving                     the names that are about to go
//   MODELS.seen(mons, T, used)         what is in this picture, once for each. used(name): is somebody of that name about all the same?
// It runs beside the page too, where the land is made (NEEDS in stream.js). Shapes out of a pack have more to them, and say so themselves (meshes.js).
"use strict";
const MODELS = (() => {
  const has = name => Object.hasOwn(HD_MONS, name),
    of = name => (has(name) ? HD_MONS[name] : undefined);
  const wants = new Set(), // who was to be seen before their shape was there
    blank = [];
  const soon = name => !!(has(name) && HD_MONS[name].late);
  const want = name => soon(name) && !!wants.add(HD_MONS[name].late);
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
  const put = (name, D) => void (HD_MONS[name] = D);
  const open = (to, from) => {
    const M = monModel(from);
    if (M) MON_M[to] = Object.assign({}, M, { D: HD_MONS[to] });
  };
  const alter = (name, q) => void (has(name) && Object.assign(HD_MONS[name], q));
  const opened = name => (Object.hasOwn(MON_M, name) && MON_M[name]) || null;
  const built = (name, G, D = G.D) => {
    HD_MONS[name] = D;
    MON_M[name] = { D, front: G.front, parts: G.parts };
    MON_FACE[name] = G.face;
    MON_STANCE[name] = D.stance;
  };
  const drop = name => {
    for (const o of [HD_MONS, MON_M, MON_FACE, MON_STANCE]) delete o[name];
  };
  // ---- what is kept by a name, and letting go of it
  const WAIT = 20, // seconds
    cares = [],
    turned = new Map(), // name: how many looks it had before. The colours on the graphics card are kept by a name that can't be taken back (src/b3dgl.js), so another look asks for them by another
    left = new Map(); // name: when it was last seen, or 0
  let next = 0;
  const key = (k, name = k) => (turned.has(name) ? k + "'" + turned.get(name) : k);
  const forget = name => {
    for (const f of cares) f(name);
    for (const L of [MON_DOTS, REACH, B3B_WHO, B3GAIT, SOFT]) L.delete(name);
    // (these two are kept by name and act, and by name and part)
    for (const L of [FLOOR, TOPS]) for (const k of [...L.keys()]) if (k.startsWith(name)) L.delete(k);
    turned.set(name, (turned.get(name) || 0) + 1);
  };
  // (shapes have come: whoever was opened without theirs is opened anew, and those of the same shape in other colours with them)
  const came = shapes => {
    for (const [name, D] of Object.entries(HD_MONS)) {
      if (Object.hasOwn(shapes, D.late)) {
        Object.assign(D, shapes[D.late]);
        delete D.late;
      } else if (!Object.hasOwn(shapes, name)) continue;
      if (!opened(name)) continue;
      delete MON_M[name];
      forget(name);
    }
    for (const f of blank) f();
  };
  if (typeof ENGINE !== "undefined") Object.assign(ENGINE, { came, wants });
  const gone = name => {
    drop(name);
    for (const o of [MON_EYE, MON_LOOK, MON_DOT, MON_SMALL]) delete o[name];
    forget(name);
  };
  const seen = (mons, T, used) => {
    if (turned.size)
      for (const m of mons) {
        const tag = key("", m.name);
        if (tag && !String(m.palKey).endsWith(tag)) m.palKey += tag;
      }
    if (!left.size) return;
    for (const m of mons) if (left.has(m.name)) left.set(m.name, T);
    if (T < next && next < T + 2) return;
    next = T + 1;
    for (const [n, t] of left)
      if (!t || t > T || used(n)) left.set(n, T);
      else if (T - t > WAIT) {
        left.delete(n);
        gone(n);
      }
  };
  return {
    has,
    of,
    soon,
    want,
    comes: f => void blank.push(f),
    names: () => Object.keys(HD_MONS),
    add,
    put,
    like,
    open,
    alter,
    opened,
    built,
    drop,
    forget,
    forgets: f => void cares.push(f),
    leave: name => void (has(name) && left.set(name, 0)),
    wanted: name => void left.delete(name),
    get leaving() {
      return [...left.keys()];
    },
    seen,
    key,
  };
})();
