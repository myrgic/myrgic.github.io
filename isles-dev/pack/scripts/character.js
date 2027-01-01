// A character as it is written down, whichever editor made it: "character/2". One form for all of them, in a file, in a pack and under a clipboard, so that whoever opens one finds the pieces they know in the same place and leaves the others as they are. `write` turns one of the game's own (made.js) into that, `read` turns it back, or one of the older "character/1". Nothing here knows the page: node can use it too (tools/isles-model.js, tests/isles-character.js). Author: Chaz's side.
//   {isles: "character/2",
//    name, tall, quirk, says                who they are (a pack adds id and lives)
//    voice     {from: uk, us, au or sc, f0, size, range, speed, breath, rough, flat, chest, tin}: how they sound (mouth.js, `clean`). Without one it goes by their name
//    pet       true: an animal that may be stroked (purr.js)
//    body      what they stand on, by who makes it:
//              {by: "parts", size: {heads, legs, ...}, walk, face, muzzle, coat}     the studio (forms.js): face is the shape of the head
//              {by: "drawn", stand, walk, outline, drawn}                            the easel (sculpt.js)
//              {by: "shapes", stand, walk, outline, parts}                           written by hand or by an agent (shape.js)
//              {by: "ours", body, head}                                              the body of one of ours, and another's head
//              {by: "mesh", shape}                                                   a finished model out of a pack (meshes.js): "word" in the pack that has it, "pack:word" anywhere else
//    wear      what is on it, a word for each: hair, ears, tail, hat, top, shoes, ... (PARTS in forms.js, but for what is of the body or the face). With "drawn" those that can be taken off a studio character and put on another: KEYS in worn.js
//    face      {eyes, pair, brows, mouth, marks}: the studio's words, or as shape.js has them
//    colours   by name: {skin, hair, top, ...}
//    paint     only with "ours" and "mesh": its colours by number, {"b0": "#rrggbb"}
//    standin   {body, head}: who a game shows that can't show this one
//    made      only with "parts": the model as it was made, {of, model}. As long as the choice is the one it was made of, they look the way they did, also when a part has been drawn anew since. Change the choice by hand, and they are made afresh
//    stood     with "made": the parts one of ours stood in for (pieces.js)}
// What is called something else is named. A whole piece beside these is kept as well (`more`, KEEPS letters at most), so that it is there again when the file goes back to the newer game it came from; a word this game doesn't know, for a hat or a size, is not.
"use strict";
const CHARACTER = (() => {
  const F = typeof FORMS === "undefined" ? require("./studio/forms.js").FORMS : FORMS,
    W = typeof WORN === "undefined" ? require("./worn.js").WORN : WORN;
  const KIND = "character/2",
    OLD = "character/1",
    KEEPS = 2000; // (letters of what isn't known)
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k),
    plain = o => !!o && typeof o === "object" && !Array.isArray(o),
    of = o => (plain(o) ? o : {}),
    some = o => Object.keys(o).length > 0,
    copy = v => (v === undefined ? undefined : JSON.parse(JSON.stringify(v))),
    // only what is there
    only = o => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)),
    pick = (o, L) => only(Object.fromEntries(L.filter(k => own(o, k)).map(k => [k, o[k]]))),
    rest = (o, L) => Object.fromEntries(Object.entries(o).filter(([k]) => !L.includes(k)));
  const WHO = ["name", "tall", "quirk", "says", "pet", "voice"],
    PLACE = ["id", "lives", "isle"],
    PIECES_OF = ["body", "wear", "face", "colours", "paint", "standin", "made", "stood"],
    // where a part of the studio's belongs. What is in neither list is worn, a new one as well
    BODY = ["face", "muzzle", "coat"],
    FACE = ["eyes", "pair", "brows", "mouth", "marks"],
    STANCE = ["stand", "walk", "outline"],
    FIELDS = {
      parts: ["by", "size", "walk", ...BODY],
      drawn: ["by", ...STANCE, "drawn"],
      shapes: ["by", ...STANCE, "parts"],
      ours: ["by", "body", "head"],
      mesh: ["by", "shape"],
    },
    LOOKS = ["eyes", "mouth", "marks"]; // (the face of a model that was drawn or written)
  // a choice in a few letters, whatever order it is written in: does a model still belong to it?
  const sorted = v =>
    Array.isArray(v)
      ? v.map(sorted)
      : plain(v)
        ? Object.fromEntries(
            Object.keys(v)
              .sort()
              .map(k => [k, sorted(v[k])]),
          )
        : v;
  const mark = look => {
    let h = 0x811c9dc5;
    for (const c of JSON.stringify(sorted(look))) h = Math.imul(h ^ c.charCodeAt(0), 0x01000193) >>> 0;
    return h.toString(36);
  };

  // ---- one of the game's own, written down
  const write = q => {
    const o = /** @type {any} */ ({ isles: KIND, ...pick(q, [...PLACE, ...WHO]) }),
      m = q.model,
      standin = only({ body: q.body, head: q.head });
    if (q.look) {
      const { size, part, colour, walk } = q.look;
      o.body = { by: "parts", size, walk, ...pick(part, BODY) };
      o.wear = rest(part, [...BODY, ...FACE]);
      o.face = pick(part, FACE);
      o.colours = colour;
      if (m) o.made = { of: mark(q.look), model: m };
      if (q.stood && q.stood.length) o.stood = q.stood;
    } else if (q.mesh) o.body = { by: "mesh", shape: q.mesh };
    else if (m) {
      const by = m.drawn ? "drawn" : "shapes",
        face = pick(m, LOOKS);
      o.body = { by, ...pick(m, FIELDS[by].slice(1)) };
      if (m.wear) o.wear = m.wear;
      if (some(face)) o.face = face;
      o.colours = m.colours;
    } else o.body = { by: "ours", ...standin };
    if (q.pal && some(q.pal)) o.paint = q.pal;
    if (o.body.by !== "ours" && some(standin)) o.standin = standin;
    return copy({ ...o, ...of(q.more) });
  };

  // ---- and read again: {q: as the game has it, though nothing in it has been looked at yet (cleanFolk in made.js does that), notes: what wasn't known, in words} or {problems: [in words]}
  const read = raw => {
    if (!plain(raw)) return { problems: ["There is no character in that file."] };
    if (raw.isles === OLD) return { q: rest(raw, ["isles"]), notes: [] };
    if (raw.isles !== KIND && raw.isles !== undefined)
      return {
        problems: [
          typeof raw.isles === "string" && /^character\/\d+$/.test(raw.isles)
            ? "That was saved by a newer version of the game."
            : 'That is no character: "isles" has to be "' + KIND + '".',
        ],
      };
    const o = copy(raw),
      notes = [],
      bad = [],
      // (what isn't known in a piece)
      odd = (piece, L) => {
        for (const k of Object.keys(of(o[piece])))
          if (!L.includes(k)) notes.push(piece + "." + k.slice(0, 30) + ": there is nothing called that");
      };
    for (const k of ["body", "wear", "face", "colours", "paint", "standin", "made"])
      if (k === "body" ? !plain(o[k]) : o[k] !== undefined && !plain(o[k])) bad.push(k + ": has to be in { }");
    const by = of(o.body).by;
    if (plain(o.body) && !(typeof by === "string" && own(FIELDS, by)))
      bad.push("body.by: has to be one of " + Object.keys(FIELDS).join(", "));
    if (bad.length) return { problems: bad };
    odd("body", FIELDS[by]);
    odd("standin", ["body", "head"]);
    const B = o.body,
      q = pick(o, [...PLACE, ...WHO]),
      no = (k, why) => own(o, k) && notes.push(k + ": " + why);
    Object.assign(q, pick(of(o.standin), ["body", "head"]));
    q.pal = o.paint || {};
    if (by === "parts") {
      const part = { ...pick(B, BODY), ...pick(of(o.face), FACE), ...rest(of(o.wear), [...BODY, ...FACE]) },
        look = only({ size: B.size, part, colour: o.colours, walk: B.walk });
      odd("face", FACE);
      odd("colours", Object.keys(F.COLOURS));
      for (const k of Object.keys(of(B.size)))
        if (!own(F.SIZES, k)) notes.push("body.size." + k.slice(0, 30) + ": there is nothing called that");
      odd(
        "wear",
        Object.keys(F.PARTS).filter(k => ![...BODY, ...FACE].includes(k)),
      );
      // (a part out of a pack that is away has a colon in its name: pieces.js says what becomes of it)
      for (const [k, v] of Object.entries(part))
        if (own(F.PARTS, k) && !(typeof v === "string" && (own(F.PARTS[k], v) || v.includes(":"))))
          notes.push(k + ": there is no " + JSON.stringify(v).slice(0, 40) + ". " + first(k) + " is there instead");
      q.look = look;
      const M = o.made;
      if (M && plain(M.model) && M.of === mark(look)) {
        q.model = M.model;
        if (Array.isArray(o.stood)) q.stood = o.stood;
      }
    } else {
      no("made", "goes only with a body by parts");
      if (by !== "drawn") no("wear", "goes only with a body by parts or one that is drawn");
      if (by === "ours") {
        Object.assign(q, pick(B, ["body", "head"]));
        no("face", "a body of ours has the face of its head");
        no("colours", 'a body of ours has its colours under "paint"');
      } else if (by === "mesh") {
        if (typeof B.shape === "string") q.mesh = B.shape;
        else return { problems: ["body.shape: has to be a word, the name of a shape in a pack"] };
        no("face", "a finished model has its own");
        no("colours", 'a finished model has its colours under "paint"');
      } else {
        odd("face", LOOKS);
        const words = by === "drawn" ? Object.entries(of(o.wear)) : [],
          fit = words.filter(([, v]) => typeof v === "string"),
          wear = fit.length ? Object.fromEntries(fit) : undefined;
        for (const [k, v] of words)
          if (typeof v !== "string") notes.push("wear." + k.slice(0, 30) + ": has to be a word");
          else if (v !== "none" && !W.knows(k, v))
            notes.push("wear." + k.slice(0, 30) + ": " + (W.KEYS.includes(k) ? "there is no " + JSON.stringify(v).slice(0, 40) : "it can't be put on a body that is drawn") + ". It is kept, and not seen"); // prettier-ignore
        q.model = only({ ...pick(B, FIELDS[by].slice(1)), wear, colours: o.colours, ...pick(of(o.face), LOOKS) });
      }
    }
    const more = rest(o, ["isles", ...PLACE, ...WHO, ...PIECES_OF]);
    const stays = keep(more);
    for (const k of Object.keys(more))
      notes.push(k.slice(0, 30) + ": there is nothing called that yet. " + (stays ? "It is kept" : "It is too much to keep")); // prettier-ignore
    if (stays) q.more = stays;
    return { q, notes };
  };
  const first = k => String(Object.values(F.PARTS[k])[0]);
  // what isn't known, as it may be in a save: not too much of it, and nothing that has a name here
  const keep = m => {
    if (!plain(m)) return null;
    const o = rest(m, ["isles", "__proto__", ...PLACE, ...WHO, ...PIECES_OF]);
    return some(o) && JSON.stringify(o).length <= KEEPS ? copy(o) : null;
  };
  // is it one of these, by how it is written? (a pack needn't say "isles" of each)
  const is = q => plain(q) && (q.isles === KIND || (plain(q.body) && own(q.body, "by")));
  return { KIND, OLD, write, read, is, more: keep, mark };
})();
