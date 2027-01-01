// Click somewhere, or touch it with a finger, and whoever plays walks there: round what is in the way, up to somebody or to the boat if that is what was pressed. The way is found by what agents go by (feet.js); this only says where to, and when it is over.
// The player's hands come first: a key, the stick or a button ends it. Whatever has the picture or the controls for itself (a book, the cards, the camera, a board on a wave) gets no walks out of a click.
//   STROLL.press(e)     a press on the picture that was about nothing else: true if somebody goes there now
//   STROLL.to(x, z)     the same for a place, such as one on a map: true if somebody goes there now
//   STROLL.steer(hands) [dx, dz, run] while there is a way to go, or null (`steer` of the game, area/area.js)
//   STROLL.wanted        does whoever plays want that at all? Settings, Controls (S.stroll: "off"). A click on somebody near, a boat or a thing does what it always did
//   STROLL.runs(shift)  does whoever plays run just now? Running is on unless Settings say otherwise (S.run: "walk"), and Shift is the other of the two
"use strict";
const STROLL = (() => {
  const FAR = 420, // as far as a press on the ground counts: beyond it is the horizon
    TWICE = 330; // ms between two taps that are a jump
  let H = null,
    A = null,
    way = null, // {steer, at, near}: feet.js
    from = null, // where he was a moment ago: whoever is suddenly somewhere else has been taken there
    mark = null, // the ring on the ground: {x, z, t: since when, gone: since when it fades}
    clock = 0,
    tapped = null; // the last tap: [x, y, when]
  const shift = () => A.keys.has("ShiftLeft") || A.keys.has("ShiftRight"),
    wanted = () => H.S.stroll !== "off",
    runs = other => (H.S.run === "walk") === !!other;
  const stop = () => {
    way = null;
    if (mark && mark.gone === undefined) mark.gone = clock;
  };
  const go = q => {
    stop();
    if (!may()) return false;
    BOT.steer(true); // (whoever sits in the player's place just now gives it back)
    // (up from a bench first, or the way would be looked for from the seat of it)
    if (USES.on && USES.state.how !== "air") USES.up();
    const w = FEET.get().walk(q.at, q.near, () => way === w && stop(), q.who);
    if (!w) return false;
    way = w;
    from = [A.st.me.x, A.st.me.z];
    const p = q.at();
    mark = { x: p.x, z: p.z, t: clock };
    return true;
  };
  const to = (x, z) => go({ at: () => ({ x, z }), near: 1.6 });

  // where a press meets the ground, the sea or a wall: {x, z}, or null for the sky
  const ground = (x, y) => {
    const ray = AIM.ray(x, y);
    if (!ray) return null;
    const [eye, dir] = ray,
      // (the walls that are anywhere near the way of it)
      flat = Math.hypot(dir[0], dir[2]) || 1e-6,
      walls = A.st.props.filter(p => {
        if (p.soft || p.r < 1.4 || !!INDOORS.inside) return false;
        const u = ((p.x - eye[0]) * dir[0] + (p.z - eye[2]) * dir[2]) / flat;
        return u > 0 && u < FAR && Math.abs((p.x - eye[0]) * dir[2] - (p.z - eye[2]) * dir[0]) / flat < p.r * 1.5 + 2;
      });
    let high = eye[1];
    for (let d = 1; d < FAR; d += 0.8) {
      const px = eye[0] + dir[0] * d,
        py = eye[1] + dir[1] * d,
        pz = eye[2] + dir[2] * d,
        g = floor(px, pz, Math.max(high, 1));
      if (g !== null && py <= g) return { x: px, z: pz, y: g };
      if (walls.some(p => py < A.high(p.x, p.z) + p.h && A.wall(p, px, pz) < 0))
        return { x: px, z: pz, y: A.high(px, pz) };
      if (py < -30) return null;
      high = py;
    }
    return null;
  };
  // (a place in a wall or a trunk is the nearest beside it: else every way there is would be looked through for one that leads into it)
  const beside = p => {
    const free = (x, z) => FEET.get().open(x, z, floor(x, z, p.y + 3) ?? p.y);
    if (free(p.x, p.z)) return p;
    for (let r = 1.5; r < 15; r += 1.5)
      for (let k = 0; k < 12; k++) {
        // (on this side of it first)
        const a = Math.atan2(A.st.me.x - p.x, A.st.me.z - p.z) + ((k + 1) >> 1) * (k % 2 ? 1 : -1) * (Math.PI / 6),
          x = p.x + Math.sin(a) * r,
          z = p.z + Math.cos(a) * r;
        if (free(x, z)) return { x, z };
      }
    return p;
  };
  const press = e => {
    if (!wanted() || !may()) return false;
    // (somebody who was pressed, and not somebody far behind the ground that was)
    const p = ground(e.clientX, e.clientY),
      [eye] = AIM.ray(e.clientX, e.clientY) || [[0, 0, 0]],
      off = o => Math.hypot(o.x - eye[0], o.z - eye[2]),
      q = over(e);
    if (q && off(q) < (p ? Math.min(FAR, off(p) + 20 + (q === SHIPYARD.boat ? ISLES.ships[q.kind].long / 2 : 0)) : FAR)) return go({ at: () => (here(q) ? { x: q.x, z: q.z } : null), near: q === SHIPYARD.boat ? 6 : 7 + (q.guest ? q.r : 0), who: q !== SHIPYARD.boat }); // prettier-ignore
    if (!p) return false;
    const b = beside(p);
    return to(b.x, b.z);
  };
  // how high the ground is there, or the sea over it; null: nothing at all
  const floor = (x, z, from) => {
    const y = A.high(x, z, from);
    return AWAY.on ? (y === -1.2 ? null : y) : Math.max(y, H.sea);
  };
  // whoever is under the pointer, or the boat that is mine
  const over = e => {
    const L = [...A.st.herd, ...[...TOGETHER.people.values()].filter(p => p.b && TOGETHER.here(p)).map(p => p.b)].filter(b => b !== A.st.me); // prettier-ignore
    if (!AWAY.on && !TOGETHER.visiting()) L.push(SHIPYARD.boat);
    const q = AIM.pointed(e, L.map(on => ({ on }))); // prettier-ignore
    return q && q.on;
  };
  const here = b => b === SHIPYARD.boat || A.st.herd.includes(b) || [...TOGETHER.people.values()].some(p => p.b === b);
  const may = () =>
    !(
      DOING.is("jam surf sled stones archery title dragon ferry tour studio counter boats") ||
      H.settling() ||
      A.st.free ||
      document.getElementById("book").open ||
      AIM.elsewhere() ||
      HEADSET.on ||
      H.g.aboard ||
      H.g.riding !== null ||
      !!H.g.line ||
      SWIM.under ||
      LOST.showing ||
      // (whoever chose to stay put does)
      (LOCO.on && LOCO.lock) ||
      (AWAY.on && (AWAY.shows || AWAY.here?.pointer))
    );
  return {
    start: h => {
      H = h;
      A = h.api;
    },
    get wanted() {
      return wanted();
    },
    runs,
    to,
    press,
    // a finger: once goes there, and twice in the same place is a jump, with no less of the way for that. true: nobody is to jump
    tap: e => {
      // (whoever doesn't want it jumps with a tap, at once)
      if (!wanted()) return false;
      const t = performance.now(),
        again = tapped && t - tapped[2] < TWICE && Math.hypot(e.clientX - tapped[0], e.clientY - tapped[1]) < 30;
      tapped = again ? null : [e.clientX, e.clientY, t];
      return !again && press(e);
    },
    stop,
    get on() {
      return !!way;
    },
    steer: hands => {
      if (!way) return null;
      const m = A.st.me;
      if (hands || !may() || Math.hypot(m.x - from[0], m.z - from[1]) > 14) {
        stop();
        return null;
      }
      from = [m.x, m.z];
      const [dx, dz] = way.steer();
      if (!way) return null;
      const end = way.end();
      if (end) [mark.x, mark.z] = [end.x, end.z];
      return [dx, dz, runs(shift())];
    },
    tick: dt => {
      clock += dt;
      if (mark && clock - mark.gone > 0.35) mark = null;
    },
    scene: out => {
      if (!mark) return;
      const t = clock - mark.t,
        k = mark.gone === undefined ? 1 : Math.max(0, 1 - (clock - mark.gone) / 0.35),
        y = floor(mark.x, mark.z) ?? 0,
        in1 = Math.min(1, t / 0.25);
      out.dot([mark.x, y + 0.3, mark.z], 2.6 + (1 - in1) * 3 + Math.sin(t * 5) * 0.2, [1, 0.96, 0.75], 0.95 * k * in1, { s: 6, lie: 1 }); // prettier-ignore
      out.dot([mark.x, y + 0.28, mark.z], 0.7, [1, 0.96, 0.75], 0.8 * k * in1, { s: 0, lie: 1 });
    },
  };
})();
