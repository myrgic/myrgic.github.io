// One picture, put together: every script that has something to show is asked in its turn (`scene`), then the lamps, what flies about and how it all looks. Who comes after whom is in here, and nowhere else.
//   PICTURE.scene(s, t, cam)     what area.js asks for before it draws: s is the picture (s.mons what stands in it, s.lamps, s.env, ...)
//   PICTURE.ringed(x, z, t, much), .ripple([x, y, z])     a ring on the water; and one with a plop
//   PICTURE.cam                  the camera of the picture before, or null
//   PICTURE.tick(dt)             the rings grow and are gone
//   PICTURE.lost()               the browser has taken the picture away: whoever plays is told so, and the isles are kept
// Something new that is seen: a line in `scene`, where it belongs. A game out there on foot needs none (core/plays.js).
// For isles.js: PICTURE.start({A, T, g, dark}) before the first picture. T is asked for each time. How one thing or a boat gets into it: drawn.js.
"use strict";
const PICTURE = (() => {
  const I = B3_ISLES,
    SEA = I.SEA,
    TAU = Math.PI * 2,
    dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z),
    { R0, boat, fleet } = SHIPYARD,
    { land, open } = GETABOUT,
    { hull, sailing } = SAILING,
    { dusk, thing } = DRAWN,
    { tackle } = FISHING;
  let H,
    A,
    cam0 = null; // (the camera there was last)
  const rings = [];
  // (the water does it by itself where it is worked out, ripples.js; further off a ring is drawn)
  const ringed = (x, z, t = 0, much = 0.22) => {
    if (RIPPLES.has(x, z)) RIPPLES.poke(x, z, 1.8 + much * 1.6, much);
    else if (rings.length < 24) rings.push([x, z, t]);
  };
  const ripple = p => {
    ringed(p[0], p[2], 0, 0.55);
    SOUND.plop(p[0], p[2]);
  };
  const DOTS = new Float32Array(4096 * 16); // (what flies about in a picture. The next one writes over it)
  const scene = (s, t, cam) => {
    if (!AWAY.on || AWAY.here.hours) s.env = HOURS.env(s.env, WEATHER.cloud, WEATHER.puddles);
    const V = A.b3,
      out = new B3FX.Out(DOTS),
      st = A.st;
    DRAWN.next();
    out.most = 60; // (which of them there is room for is seen to at the end: pour)
    cam0 = s.cam;
    // (whoever makes somebody sees them, and the sea)
    if (STUDIO.on) {
      s.snow = null;
      STUDIO.scene(s, out);
      return pour(s, out);
    }
    if (AWAY.on) {
      STORM.scene(s, out);
      s.env = Object.assign({}, s.env, { isles: null });
      s.snow = null;
      AWAY.scene(s, out);
      if (PHOTO.on) PHOTO.scene(s);
      else if (AWAY.id !== "city") MOMENTS.scene(s);
      // (in the city everybody is a sprite: city.js sees to them)
      const over = AWAY.id === "city" ? [] : TOGETHER.scene(s, out);
      if (AWAY.here.fish)
        for (const L of [H.g.line, ...over])
          if (L) {
            const m = s.mons.find(m => m.who === L.b.id);
            if (m && dist(L.b, st.me) < 220) tackle(s, m, L, out);
          }
      BUGS.scene(s, out);
      if (AWAY.bodily) {
        HELD.scene(s, out);
        PALMS.scene(s, out);
        OSC.scene(s);
      }
      if (HEADSET.on && !GAZE.on) VIEW.scene(s, cam);
      return pour(s, out);
    }
    AWAY.doors(s, out, H.T);
    // (the shader has room for eight shores: the nearest)
    const eye = st.free ? { x: st.free.eye[0], z: st.free.eye[2] } : st.me;
    if (I.L.length > 8)
      s.env = Object.assign({}, s.env, {
        // (one of them out of sight: with none at all the shader takes it for a sea without shores)
        isles: [{ x: 1e6, z: 1e6, r: 1, p: 0 }, ...I.L.filter(i => !i.cut)]
          .sort((a, b) => dist(a, eye) - a.r - dist(b, eye) + b.r)
          .slice(0, 8)
          .map(i => [i.x, i.z, i.r, i.p]),
      });
    DRAWN.boats(s, out);
    EMBERS.scene(s, out);
    if (!SWIM.under) {
      WEATHER.scene(s, out);
      WATERS.scene(s, out);
      if (!INDOORS.inside && !SWIM.under && KNOBS.clouds()) {
        CLOUDS.scene(s, WEATHER.cloud);
        LOOMS.scene(s);
      }
      WINTER.scene(s, out);
    }
    if (!INDOORS.inside) CARDTABLE.scene(s, out);
    REGATTA.scene(s, out);
    if (!INDOORS.inside) BOARD.scene(s, out);
    RINGS.scene(s, out);
    SEEK.scene(s, out);
    TOYS.scene(s, out);
    YARD.scene(s);
    CAIRN.scene(s);
    PHOTO.held(s);
    GLASS.held(s);
    if (GLASS.on) GLASS.scene(s);
    // (what the player holds up or has open leaves people out of their own picture, and of nobody else's)
    if (PHOTO.on && !GAZE.on) PHOTO.scene(s);
    else if (!GAZE.on && !DOING.is("table", "bugs jam")) MOMENTS.scene(s);
    CARRY.scene(s, out);
    GRIP.scene(s, out);
    // (whoever is over comes before whatever they hold: an instrument looks for the hands it is in, and finds none otherwise)
    const lines = TOGETHER.scene(s, out);
    TONGUE.scene(s);
    VOICE.scene(out, s);
    JAM.scene(s, out);
    HELD.scene(s, out);
    PALMS.scene(s, out);

    if (!INDOORS.inside) BUGS.scene(s, out);
    WILD.scene(s, out);
    MARKS.scene(s, out);
    ABOARD.scene(s, out, sailing());
    DRIFT.scene(s, out);
    TRAFFIC.scene(s, out);
    PATROL.scene(s, out);
    SAILRACE.scene(s, out);
    SHELLS.scene(s, out);
    MARKET.scene(s, out);
    dusk(s, A.afar(1500) - 90, () => GREEN.scene(s, out));
    dusk(s, A.afar(900) - 90, () => PATCH.scene(s, out));
    CHESS.scene(s, out);
    USES.scene(s, out);
    TAG.scene(s, out);
    LOCALS.scene(s, out);
    STORM.scene(s, out);
    LOOSE.scene(s, out);
    SCREEN.scene(s);
    FERRY.scene(s, out);
    MORE.scene(s, out);
    BOATS.scene(s, out);
    if (!GAZE.on) COUNTER.scene(s);
    LOST.scene(s, out);
    // no sea inside the nearest rowboats
    // (where grass may stand, on a machine that draws it blade by blade, and who treads on it)
    if (!AWAY.on && !INDOORS.inside) {
      s.lawn = (x, z, y) =>
        A.high(x, z, y + 9) < y + 0.4 && open(A.st.me, x, z) && !CHESS.paved(x, z) && !LOOSE.paved(x, z);
      s.lawnBy = [A.st.me.x, A.st.me.y, A.st.me.z];
    }
    s.dry = [
      boat,
      ...(TOGETHER.visiting() ? [] : fleet),
      ...[...TOGETHER.people.values()].filter(p => p.ship.to).map(p => p.ship),
    ]
      .filter(o => R0(o.kind))
      .sort((a, b) => dist(a, st.me) - dist(b, st.me))
      .slice(0, 4)
      .map(o => [o.x, o.z, o.yaw, SEA + SWELL.at(o.x, o.z) - hull(o)[13]]);
    // nor over the decks of the ships nearest to the camera, when a wave stands higher than they do
    {
      const e = { x: s.cam.eye[0], z: s.cam.eye[2] };
      s.hulls = sailing()
        .filter(o => DECK.PLAN[o.kind] && dist(o, e) < 900)
        .sort((a, b) => dist(a, e) - dist(b, e))
        .slice(0, 2)
        .map(o => ({ M: hull(o), long: DECK.PLAN[o.kind].long, beam: DECK.PLAN[o.kind].beam }));
    }
    {
      const i = I.L.find(i => i.id === "loose");
      if (i && dist(i, st.me) < A.afar(1500)) {
        const [x, z] = I.from(i, [I.MILL[0] + 6.6, I.MILL[1]]),
          y = I.h(...I.from(i, I.MILL)) + I.HUB;
        s.mons.push(
          thing(
            "vane",
            "vane",
            V.mm(V.trs([x, y, z], Math.atan2(i.dx, i.dz), [1, 1, 1], 0, H.T * 0.42), V.trs([0, -21, 0], 0, [1, 1, 1])),
          ),
        );
        s.mons[s.mons.length - 1].far = A.afar(1500) - 60;
        if (dist(i, st.me) < A.afar(500)) {
          const p = I.from(i, I.MILL),
            a = [p[0] - i.dz * 7.4, p[1] + i.dx * 7.4];
          for (let k = 0; k < 7; k++) {
            const q = (H.T * 0.11 + k / 7) % 1;
            out.dot(
              [a[0] + q * 9 + Math.sin(k * 2 + H.T * 0.5) * q * 1.6, y - 6 + q * 17, a[1] + q * 3],
              1.4 + q * 4.2,
              [1, 0.98, 0.95],
              0.5 * Math.sin(q * Math.PI),
              { s: 0 },
            );
          }
          if (H.dark()) {
            const q = I.from(i, I.BENCH);
            out.lamp([q[0], I.h(...q) + 9, q[1]], 30, [1, 0.75, 0.4], 1);
          }
        }
      }
    }
    for (const o of H.g.crew) s.mons.push(A.bodyOf(o));
    MATES.scene(s, out);
    WYRM.scene(s, out);
    // (after whoever is over is in the picture: they hold things as well)
    PLAYS.scene(s, out, (far, f) => dusk(s, A.afar(far) - 90, f));
    for (const L of [H.g.line, ...st.herd.map(b => b.fishing), ...lines])
      if (L) {
        const m = s.mons.find(m => m.who === L.b.id);
        if (m && (L.b === st.me || dist(L.b, st.me) < 220)) tackle(s, m, L, out);
      }
    EIGENFORM.scene(out, H.T, H.dark());
    ROOMS.scene(out, land);
    for (const r of rings) {
      const q = r[2] / 0.9;
      for (let i = 0; i < 22; i++) {
        const a = (i / 22) * TAU,
          R = 0.5 + q * 3.2;
        out.dot([r[0] + Math.cos(a) * R, SEA + 0.14, r[1] + Math.sin(a) * R], 0.62, [1, 1, 1], 0.75 * (1 - q), {
          lie: 1,
        });
      }
    }
    for (const h of H.g.hearts) {
      const c = [0, 1, 2].map(
        a => (a === 0 ? h.a.x + h.b.x : a === 1 ? h.a.y + h.b.y + h.a.size + h.b.size : h.a.z + h.b.z) / 2,
      );
      for (let i = 0; i < 3; i++) {
        const q = h.t / 1.8 - i * 0.14;
        if (q > 0 && q < 1)
          out.dot(
            [c[0] + Math.sin(i * 2.2 + q * 4) * 1.6, c[1] + 1 + q * 6, c[2] + Math.cos(i * 2.2) * 1.2],
            1.5,
            [1, 0.45, 0.55],
            Math.sin(q * Math.PI),
            { s: 12 },
          );
      }
    }
    if (H.g.dig && dist(H.g.dig, st.me) < 60) {
      const y = land(H.g.dig.x, H.g.dig.z);
      for (let i = 0; i < 9; i++) {
        const q = (H.T * 0.4 + i / 9) % 1,
          a = i * 2.4;
        out.dot(
          [H.g.dig.x + Math.cos(a) * 1.8, y + 0.4 + q * 5, H.g.dig.z + Math.sin(a) * 1.8],
          0.7,
          [1, 0.92, 0.5],
          Math.sin(q * Math.PI),
          { s: 2, add: 1 },
        );
      }
    }
    if (H.dark() && !SWIM.under && !H.g.aboard && !(WINTER.on() && !(H.g.isle && H.g.isle.id === "lantern")))
      WEATHER.flies(out, !!H.g.isle && H.g.isle.id === "lantern");
    INDOORS.scene(s, out);
    SWIM.scene(s, out);
    LURK.scene(s, out);
    RIPPLES.scene(s);
    WAKE.scene(s, out);
    STRIDE.scene(s, out);
    ABYSS.scene(s, out);
    OSC.scene(s);
    if (GAZE.on) GAZE.scene(s);
    else VIEW.scene(s, cam);
    if (HEADSET.on && !GAZE.on) JAM.scene(s, out, true);
    if (!SWIM.under && !INDOORS.inside) SWELL.scene(s, out);
    pour(s, out);
  };
  // A lamp that wasn't there a moment ago comes up, and one that is gone goes down: nothing is switched on or off in the blink of a picture. Known again by where it is and how far it shines, for some are carried
  let glims = [],
    glimT = 0;
  const EASED = L => {
    // (for one picture out of somebody else's eyes nothing comes up or goes down)
    if (GAZE.on) return L;
    const d = H.T - glimT,
      jump = d > 0.4 || d < 0 || !glims.length,
      out = [];
    glimT = H.T;
    for (const q of glims) q.old = true;
    for (const q of L) {
      let was = null,
        near = 9;
      for (const o of glims) {
        const e = Math.abs(o.r - q.r) + Math.hypot(o.p[0] - q.p[0], o.p[1] - q.p[1], o.p[2] - q.p[2]);
        if (o.old && e < near) ((near = e), (was = o));
      }
      if (was) was.old = false;
      out.push({ p: q.p, r: q.r, c: q.c, k: jump ? 1 : Math.min(1, (was ? was.k : 0) + d * 1.4) });
    }
    if (!jump) for (const q of glims) if (q.old && q.k > 0.03) out.push({ p: q.p, r: q.r, c: q.c, k: q.k - d * 1.4 });
    glims = out;
    return out.filter(q => q.k > 0).map(q => ({ p: q.p, r: q.r, c: q.c.map(v => v * q.k) }));
  };
  // all of it into the picture
  const pour = (s, out) => {
    BALLOON.veil(s);
    // (and who has no shape yet, just after the game has begun, is there and not seen)
    s.mons = s.mons.filter(m => !MODELS.want(m.name));
    // (what a friend's visit left behind goes once nobody is that any more)
    MODELS.seen(
      s.mons,
      H.T,
      n =>
        BUGS.on ||
        [A.st.me, ...A.st.herd, ...(AWAY.kept ? AWAY.kept.herd : [])].some(
          b => b.name === n || (b.rider && b.rider.name === n),
        ),
    );
    if (!GAZE.on) STROLL.scene(out);
    // (sat down, or at something that has its own camera: what stands about there is what one came for)
    if (s.hole && s.hole.knee && (USES.on || CARDTABLE.on || CHESS.on)) s.hole.keep = 60;
    if (!KNOBS.blur()) s.post = Object.assign({}, s.post, { dof: 0 });
    s.look = LIGHT.look(A.st.tod, INDOORS.inside || (SWIM.under && "sea"), WEATHER.cloud || 0, AWAY.on);
    RETRO.scene(s, out);
    TOOLS.scene(s, out);
    const fx = s.fx,
      n = fx ? Math.min(fx.n, 4096 - out.n) : 0;
    if (n > 0) {
      out.p.copyWithin(n * 16, 0, out.n * 16);
      out.p.set(fx.p.subarray(0, n * 16));
      out.n += n;
    }
    s.fx = { p: out.p, n: out.n, solids: fx ? fx.solids.concat(out.solids) : out.solids };
    // (at the card table and the fire the light is set for the lamps that are nearest)
    // There is room for eight, or four: those that matter most from here, by how bright and how near they are, and not whoever asked first. One that is about to lose its place, or is far off, goes down slowly: no light is switched off by somebody walking
    {
      const few = s.look && !CARDTABLE.on && !CHESS.on ? 8 : 4,
        e =
          CARDTABLE.on || CHESS.on || !s.cam
            ? null
            : [(s.cam.to[0] + s.cam.eye[0]) / 2, 0, (s.cam.to[2] + s.cam.eye[2]) / 2],
        L = EASED(out.lamps.concat(s.lamps || []));
      if (!e) s.lamps = L.slice(0, few);
      else {
        for (const q of L) {
          q.d = Math.hypot(q.p[0] - e[0], q.p[2] - e[2]);
          q.s = (Math.max(...q.c) * q.r) / (18 + q.d);
        }
        L.sort((a, b) => b.s - a.s);
        const next = L[few] ? L[few].s : 0;
        s.lamps = L.slice(0, few).map(q => {
          const k = Math.min(1, next ? (q.s / next - 1) * 5 : 1) * A.clamp((330 - q.d) / 80, 0, 1);
          return { p: q.p, r: q.r, c: q.c.map(v => v * k) };
        });
      }
    }
    if (s.look && CARDTABLE.on) s.look.glow = Math.min(s.look.glow, 0.9);
    if (PHOTO.on && !GAZE.on) PHOTO.wall(s);
  };
  // the picture is gone, and only loading the page again brings it back (area.js). It lies over everything, for behind it all goes on and looks as if it could be played. (No dialog: a browser shuts one at the second Escape, whatever the page says)
  const lost = () => {
    const $ = i => document.getElementById(i),
      e = $("lost");
    if (!e.hidden) return;
    if (WALLPAPER.on) return WALLPAPER.lost();
    if ($("book").open) $("book").close();
    $("lostkept").hidden = !(H && H.keep()); // (it may be gone before the game has begun)
    $("again").onclick = () => location.reload();
    e.hidden = false;
    for (const o of document.body.children) if (o !== e) o.inert = true;
    $("again").focus();
  };
  return {
    start(h) {
      H = h;
      A = h.api;
    },
    get cam() {
      return cam0;
    },
    tick(dt) {
      for (let k = rings.length - 1; k >= 0; k--) if ((rings[k][2] += dt) > 0.9) rings.splice(k, 1);
    },
    lost,
    ringed,
    ripple,
    scene,
  };
})();
