// What lies under a pointer: whoever or whatever there is something to do with is held as rounds in the world, and a mouse, a finger, a look or a hand is on the one it comes nearest to.
// For isles.js: AIM.start({...}). pointed({clientX, clientY}, only) -> the offer (offers.js) under that dot of the screen; aimed(eye, dir) -> the one a line out of somebody's eyes or hand meets; ray(x, y) -> the line through a dot; over1(b) -> where over somebody a mark can stand; elsewhere(): something else has the picture. cam() is the camera of the picture drawn last, and until there is one nothing is under anything. Author: wingnut.
"use strict";
const AIM = (() => {
  const $ = id => document.getElementById(id);
  const { SHIPS } = SHIPYARD;
  let H, A;
  // where over somebody, or a boat, a mark can stand on the glass
  const over1 = b => {
    const E = H.cam(),
      V = A.b3;
    if (!E) return null;
    const f = V.norm(V.sub(E.to, E.eye)),
      r = V.norm(V.cross(f, [0, 1, 0])),
      u = V.cross(r, f),
      k = innerHeight / 2 / Math.tan(E.fov / 2),
      p = b.deck
        ? [b.deck[12], b.deck[13] + (b.size || 10) + 2, b.deck[14]]
        : [b.x, (b.y || 0) + (b.up || 0) + (SHIPS[b.kind] ? 9 : (b.size || 10) + 2.4), b.z],
      d = V.sub(p, E.eye),
      far = V.dot(d, f);
    if (far < 4) return null;
    const x = innerWidth / 2 + (V.dot(d, r) * k) / far,
      y = innerHeight / 2 - (V.dot(d, u) * k) / far;
    return x < 30 || x > innerWidth - 30 || y < 120 || y > innerHeight - 170 ? null : [x, y];
  };
  // something else has the picture, and nobody in it is for pressing
  const elsewhere = () => DOING.is("table photo spyglass arrival", "jam");
  // which of those a mouse is over: whoever it is about, as wide on the screen as they are, and the nearest to the middle of them
  // where whatever is offered is, in rounds: [x, y, z, how wide]
  const rounds = b => {
    const s = SHIPS[b.kind],
      // (a boat is long: three rounds in a row)
      L = s
        ? [-0.6, 0, 0.6].map(i => [
            b.x + Math.sin(b.yaw) * s.long * i,
            3,
            b.z + Math.cos(b.yaw) * s.long * i,
            Math.max(s.wide, s.long * 0.4),
          ])
        : b.deck
          ? [[b.deck[12], b.deck[13] + b.size / 2, b.deck[14], b.size * 0.6]]
          : [[b.x, b.y + (b.up || 0) + b.size / 2, b.z, b.size * 0.6]];
    return L;
  };
  // what a line out of somebody's eyes or hand meets: the offer it goes nearest to, and none that it goes past
  const aimed = (eye, dir) => {
    if ($("book").open || (!HEADSET.on && (AWAY.on || elsewhere()))) return null;
    const V = A.b3;
    let best = null,
      least = 1;
    for (const q of [...OFFERS.all, ...FRIENDS.about()])
      // (somebody who stands there is met from his feet to the top of his head)
      for (const [x, y, z, w] of SHIPS[q.on.kind]
        ? rounds(q.on)
        : rounds(q.on).flatMap(([x, y, z, w]) => [-0.62, 0, 0.62].map(k => [x, y + k * w, z, w * 0.62]))) {
        const d = V.sub([x, y, z], eye),
          far = V.len ? V.len(d) : Math.hypot(...d),
          c = Math.acos(Math.max(-1, Math.min(1, V.dot(d, dir) / (far || 1)))) / Math.max(0.06, Math.atan2(w, far));
        if (c < least) ((least = c), (best = q));
      }
    return best;
  };
  // a line from the eye through a dot of the screen: [eye, which way], or null while nothing has been drawn
  const ray = (x, y) => {
    const E = H.cam();
    if (!E) return null;
    const V = A.b3,
      f = V.norm(V.sub(E.to, E.eye)),
      r = V.norm(V.cross(f, [0, 1, 0])),
      u = V.cross(r, f),
      k = innerHeight / 2 / Math.tan(E.fov / 2),
      [a, b] = [(x - innerWidth / 2) / k, (innerHeight / 2 - y) / k];
    return [E.eye, V.norm([0, 1, 2].map(i => f[i] + r[i] * a + u[i] * b))];
  };
  // (half: as wide and as high as that to either side, for whoever asks about more than a dot)
  const pointed = (e, only, half = [0, 0]) => {
    const E = H.cam();
    if (!E || $("book").open || (AWAY.on && AWAY.here?.pointer)) return null;
    if (elsewhere()) return null;
    const V = A.b3,
      f = V.norm(V.sub(E.to, E.eye)),
      r = V.norm(V.cross(f, [0, 1, 0])),
      u = V.cross(r, f),
      k = innerHeight / 2 / Math.tan(E.fov / 2);
    let best = null,
      least = 1;
    for (const q of only || [...OFFERS.all, ...FRIENDS.about()]) {
      const L = rounds(q.on);
      for (const [x, y, z, w] of L) {
        const d = V.sub([x, y, z], E.eye),
          far = V.dot(d, f);
        if (far < 1) continue;
        const c =
          Math.hypot(
            Math.max(0, Math.abs(innerWidth / 2 + (V.dot(d, r) * k) / far - e.clientX) - half[0]),
            Math.max(0, Math.abs(innerHeight / 2 - (V.dot(d, u) * k) / far - e.clientY) - half[1]),
          ) / Math.max(16, (w * k) / far);
        if (c < least) {
          least = c;
          best = q;
        }
      }
    }
    return best;
  };
  return {
    start: h => {
      H = h;
      ({ A } = h);
    },
    over1,
    elsewhere,
    rounds,
    aimed,
    ray,
    pointed,
  };
})();
