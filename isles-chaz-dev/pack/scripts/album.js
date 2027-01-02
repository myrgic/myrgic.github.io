// The album: pictures of what happened, taken by themselves when there is something to remember, or with the camera (photo.js), and the drawer they lie in.
//   ALBUM.wish(c)            a picture of this moment, in a second, called c. H.g.shot is the one that is asked for: {c, t} and, from the camera, {dev, then, large}
//   ALBUM.after()            after each picture that is drawn: is one due?
//   ALBUM.open()             the drawer, and what is in it into the save. keep(): what is new goes in. safe: the pictures are in there, and needn't stand in the save
//   ALBUM.less()             there is no room for the save: the oldest picture goes, if they stand in it. true if one did
//   ALBUM.give(id, L)        the pictures of other isles of mine: put there, or gone without L
// The page of the book is in pages.js. For isles.js: launch(ALBUM).
"use strict";
const ALBUM = (() => {
  let H;
  // the pictures are some megabytes. Kept with the rest they were all written again at every save, while the picture stood still, and a browser asked for that much at once may forget it: they are in its database instead, and only go there when there is a new one. Where there is none (or none that opens) they stay with the rest, as they used to
  const OWN = SLOTS.at("album"); // (each of my isles has its own)
  let db = null,
    safe = false,
    last = "";
  const sign = () => H.S.album.map(q => q[2]).join(),
    put = then => {
      const s = sign();
      if (!db || s === last) return;
      const t = db.transaction("kept", "readwrite");
      t.objectStore("kept").put(H.S.album, OWN);
      t.oncomplete = () => {
        last = s;
        if (then) then();
      };
    };
  const wish = c => {
    if (!H.g.shot) H.g.shot = { c, t: 0.9 };
  };
  // dev: how the picture is made out of what is on the screen (photo.js); then: who is to have it
  const snap = (c, dev, then, large) => {
    SOUND.shutter();
    H.A.again(); // (a phone doesn't keep what is on the screen: it is drawn once more, and read at once)
    // (large: how large it is to be instead, if more than what the screen has)
    const q = large && large(H.A.cv.width, H.A.cv.height);
    if (q) {
      [H.A.cv.width, H.A.cv.height] = q;
      H.A.frame(...q);
    }
    const u = dev ? dev(H.A.cv, c) : H.A.cv.toDataURL("image/png");
    if (q) H.A.again();
    H.S.album.push([u, c, Date.now()]);
    if (then) then(u);
    // (in its drawer there is room for more than in the save)
    while (H.S.album.length > (safe ? 40 : 14)) H.S.album.shift();
    H.keep();
  };
  const after = () => {
    if (H.g.shot && (H.g.shot.t -= 0.017) <= 0) {
      const { c, dev, then, large } = H.g.shot;
      H.g.shot = null;
      snap(c, dev, then, large);
    }
  };
  return {
    start: h => void (H = h),
    wish,
    after,
    get safe() {
      return safe;
    },
    keep: () => safe && put(),
    // (pictures that lie in the drawer take no room in the save: letting go of them would help nobody)
    less: () => !safe && H.S.album.length > 4 && !!H.S.album.shift(),
    // what is there and what came with the save, in the order it was taken
    open: () =>
      new Promise(done => {
        const q = indexedDB.open("isles", 1);
        q.onupgradeneeded = () => q.result.createObjectStore("kept");
        q.onerror = q.onblocked = done;
        q.onsuccess = () => {
          db = q.result;
          const g = db.transaction("kept").objectStore("kept").get(OWN);
          g.onerror = done;
          g.onsuccess = () => {
            const had = Array.isArray(g.result) ? g.result : [],
              mine = H.S.album.map(p => p[2]);
            H.S.album = had
              .filter(p => !mine.includes(p[2]))
              .concat(H.S.album)
              .sort((a, b) => a[2] - b[2])
              .slice(-40); // (as many as the drawer holds: see snap)
            last = had.map(p => p[2]).join();
            // (only when they are in there do they leave the other place)
            const good = () => {
              safe = true;
              H.keep();
              done();
            };
            if (sign() === last) good();
            else put(good);
          };
        };
      }).catch(() => {}),
    // the pictures of other isles of mine, or these: put there, or gone. It says whether that is so
    give: (id, L) =>
      new Promise(done => {
        if (!db) return done(false);
        const t = db.transaction("kept", "readwrite"),
          o = t.objectStore("kept");
        if (L) o.put(L, SLOTS.at("album", id));
        else o.delete(SLOTS.at("album", id));
        t.oncomplete = () => done(true);
        t.onerror = t.onabort = () => done(false);
      }).catch(() => false),
  };
})();
