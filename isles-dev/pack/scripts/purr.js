// Stroking an animal that lives on the isles: a cat, say, that a pack brings as a character. "pet": true in a character says that it may be (character.js, made.js), and then the button says "Pet NAME" before it says "Talk to". It turns round to one, one steps up, a hand goes over it from the brow to the back, again and again, and it stays, leans in and purrs. Asleep it may be stroked as well, and sleeps on.
//   PURR.tame(b)           may b be stroked?
//   PURR.word(b)           the offer, for offers.js
//   PURR.pat(b)            begins (whoever plays strokes b)
//   PURR.on                whom I am stroking, or null
//   PURR.tick(dt, moved)   every moment. moved: whoever plays wants to go, and that ends it
// At a friend's one strokes theirs just so: their page is told of it as of a hello, so that the cat stays (together.js). What it does for the two is what a talk does (bond), once in a while and not with every stroke.
// Author: Chaz's side.
"use strict";
const PURR = (() => {
  const LONG = 4.2, // (seconds: so long one goes on, if one doesn't walk off)
    UP = 0.35, // (the step up to it, and the hand out)
    STROKE = 1.15,
    AGAIN = 60, // (seconds until it brings the two nearer once more)
    SAYS = ["Prrrrrr.", "Prrrr, prrrr.", "Mrrrp. Prrrrr.", "*leans in*", "*purrs with its eyes shut*", "Prrrrrrrrr."];
  let H = null,
    A = null,
    T = 0,
    job = null;
  const last = new Map(),
    clamp = v => Math.max(0, Math.min(1, v)),
    ease = k => k * k * (3 - 2 * k),
    tame = b => !!b && !b.guest && MADE.tame(b.name),
    // where its head is, and how far one's arm goes
    head = (b, k = 0) => {
      const s = b.size * (0.42 - 0.5 * k),
        up = b.size * (0.86 - 0.3 * k * k) * (b.act === "sleep" ? 0.55 : 1);
      return [b.x + Math.sin(b.yaw) * s, (b.y || 0) + up, b.z + Math.cos(b.yaw) * s];
    },
    reach = m => {
      const a = b3Limbs(m.name).arms[-1];
      if (!a) return m.size * 0.3;
      const { S, E, H: hand } = a,
        l = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
      return (E ? l(S, E) + l(E, hand) : l(S, hand)) * m.k;
    };
  const pat = b => {
    const m = A.st.me;
    if (job || !tame(b)) return;
    // (awake it turns to whoever strokes it, and is stroked from in front; asleep it is let lie, and one bends over it)
    const up = b.act !== "sleep",
      [x, , z] = up ? [b.x, 0, b.z] : head(b),
      a = Math.atan2(m.x - x, m.z - z),
      far = Math.max(m.r + 0.5, reach(m) * 0.62) + (up ? b.size * 0.42 : 0);
    job = { b, up, far, t: 0, n: 0, from: [m.x, m.z], to: [x + Math.sin(a) * far, z + Math.cos(a) * far] };
    if (up) b.look = a;
    b.path = b.then = null;
    // (a hello would wake it over there)
    if (TOGETHER.visiting()) up && TOGETHER.hello(b);
    else if (b.act !== "sleep") b.act = "";
    if (T - (last.get(b.name) || -999) > AGAIN) {
      last.set(b.name, T);
      if (!TOGETHER.visiting()) GREETING.bond(m, b, 2);
    }
  };
  const busy = () => !!H.g.line || DOING.is("aboard swim dragon");
  const tick = (dt, moved) => {
    T += dt;
    if (!job) return;
    const { b } = job,
      m = A.st.me,
      was = job.t;
    job.t += dt;
    if ((moved && was > 0.15) || job.t > LONG || !A.st.herd.includes(b) || busy()) return void (job = null);
    // (it stays for as long as this goes on, and a moment more)
    b.hold = Math.max(b.hold || 0, 1.2);
    const [x, , z] = head(b);
    m.look = Math.atan2(x - m.x, z - m.z);
    if (job.t < UP) {
      const e = ease(clamp(job.t / UP)),
        [f, g] = [job.from, job.to],
        [nx, nz] = [f[0] + (g[0] - f[0]) * e, f[1] + (g[1] - f[1]) * e];
      if (!A.blocked(m, nx, nz)) {
        A.tread(m, Math.hypot(nx - m.x, nz - m.z), dt);
        [m.x, m.z] = [nx, nz];
        m.y = A.high(nx, nz, m.y);
      }
    }
    // (where one can't get close, it comes the rest of the way)
    else if (job.up && !TOGETHER.visiting()) {
      const dx = m.x - b.x,
        dz = m.z - b.z,
        d = Math.hypot(dx, dz),
        s = Math.min(d - job.far, dt * 9);
      if (s > 0.05) {
        const [nx, nz] = [b.x + (dx / d) * s, b.z + (dz / d) * s];
        if (!A.blocked(b, nx, nz)) {
          A.tread(b, s, dt);
          [b.x, b.z] = [nx, nz];
          b.y = A.high(nx, nz, b.y);
        }
      }
    }
    // the hand: over the brow and down the back, then lifted and forward again
    if (!job.hand)
      job.hand = GRIP.hold(
        m,
        0,
        () => {
          const q = ((job ? job.t : 0) % STROKE) / STROKE,
            // (over the ears of one that looks up at whoever it is, and all along the back of a sleeper)
            [hx, hy, hz] = head(b, (q < 0.7 ? ease(q / 0.7) : 1 - ease((q - 0.7) / 0.3)) * (job && job.up ? 0.4 : 1));
          return [hx, hy + (q > 0.7 ? Math.sin(((q - 0.7) / 0.3) * Math.PI) * 1.4 : 0), hz];
        },
        LONG - 0.35,
      );
    const n = Math.floor((job.t - UP) / STROKE);
    if (n >= job.n && job.t > UP) {
      job.n = n + 1;
      SOUND.purr(b.x, b.z);
      H.g.hearts.push({ a: m, b, t: 0 });
      // (into the hand: a push from the side away from whoever strokes it)
      if (b.act !== "sleep") GRIP.knock(b, { x: 2 * b.x - m.x, z: 2 * b.z - m.z }, 2.2);
      if (job.n === 2 && b.act !== "sleep" && !TOGETHER.visiting())
        SPEECH.say(b, SAYS[Math.floor(Math.random() * SAYS.length)]);
    }
  };
  const word = b => (tame(b) ? ["Pet " + H.name(b.name), () => pat(b)] : null);
  return {
    start: h => {
      H = h;
      A = h.api;
    },
    tame,
    word,
    pat,
    tick,
    get on() {
      return job ? job.b : null;
    },
  };
})();
