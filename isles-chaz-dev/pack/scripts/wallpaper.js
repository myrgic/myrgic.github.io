// The isles as a picture on the wall: ?wallpaper in the address. Nothing lies over it, no key plays, nothing is heard, and the round of the picture (tour.js) goes on at half its pace for as long as the page is open, at the hour it is outside. It goes on by itself for days: it keeps the screen on, every few hours it begins afresh between two shots, and so it does if the picture is lost.
//   ?wallpaper             in any browser. Enter, the right arrow or a click: the next shot. F or a double click: the whole screen
//   ?wallpaper&numbers     how many pictures a second, and what draws them, in the corner
//   ?tv=live               the same on a television (?tv is a film): page.html has the little page round it that keeps it going (television.js puts it there)
// Whatever happens here is kept nowhere: area/benchmark.js gives the page a copy of the isles in this browser, or new ones, and `keep` in isles.js does nothing.
// For isles.js: WALLPAPER.on; .start(h) in place of the title; .tick(dt); .may() whether the round may have the lens just now.
"use strict";
const WALLPAPER = (() => {
  const Q = new URLSearchParams(typeof location === "undefined" ? "" : location.search),
    on = Q.has("wallpaper") && !Q.has("benchmark"),
    FRESH = 6 * 3600, // seconds until it begins afresh: whatever a page gathers in days is gone then, and a newer build is there, but where the game's own worker keeps the one it has (ui/app.js)
    RATE = 30, // pictures a second; and SLOW for what can't keep that up, for an even twenty is calmer to look at than twenty-six that stumble
    SLOW = 20;
  let H = null,
    A = null,
    T = 0, // seconds since it began, by the clock
    begun = 0,
    rate = RATE, // pictures in the last second, by the clock on the wall (AREA.beat().pace leaves out whatever takes longer than a tenth)
    drawn = 0,
    since = 0,
    behind = 0,
    slow = false,
    asking = false,
    going = false, // the page is about to be loaded again: whatever is still drawn no longer counts
    lock = null,
    note = null;
  const awake = async () => {
    try {
      if (lock || document.hidden || !navigator.wakeLock) return;
      lock = await navigator.wakeLock.request("screen");
      lock.addEventListener("release", () => (lock = null));
    } catch (e) {}
  };
  const tell = word => parent !== self && parent.postMessage({ isles: word }, location.origin);
  // (only if the page can be had: without a net the picture that is there is better than none)
  const afresh = async () => {
    if (asking) return;
    asking = true;
    try {
      // (a page opened from a file can't be asked for, and is always there)
      if (location.protocol === "file:" || (await fetch(location.href, { cache: "no-store" })).ok) {
        going = true;
        // (the page round it gives it the time of a first start)
        tell("again");
        return void location.reload();
      }
    } catch (e) {}
    asking = false;
    return true;
  };
  const numbers = () => {
    const b = AREA.beat(),
      cv = A.cv;
    note.textContent =
      rate.toFixed(rate < 10 ? 1 : 0) + " pictures a second, " + Math.round(b.work * 1000) + " ms of work in each" +
      "\n" + cv.width + " × " + cv.height + ", detail " + b.rich + (b.ease ? ", light eased " + b.ease : "") + (slow ? ", held at " + SLOW : "") +
      "\n" + (A.R.chip || "?") +
      "\n" + (/(?:Chrome|Firefox|Version)\/[\d]+/.exec(navigator.userAgent) || ["?"])[0] + ", screen " + innerWidth + " × " + innerHeight + ", on for " + Math.round(T / 60) + " min"; // prettier-ignore
  };
  const start = h => {
    H = h;
    A = h.api;
    document.body.classList.add("wallpaper");
    SOUND.hush(true);
    A.cap(RATE);
    TOUR.slow(0.5);
    // (also for whoever has asked for less motion: every shot stands still then)
    TOUR.follow(() => null);
    const next = () => !TOUR.dark && TOUR.cut(),
      full = () =>
        (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {}); // prettier-ignore
    // (before the game hears of it: nobody plays here)
    const mine = (kind, f) =>
      addEventListener(
        kind,
        e => {
          if (e.ctrlKey || e.metaKey || e.altKey) return;
          e.stopImmediatePropagation();
          if (f) f(e);
        },
        true,
      );
    mine("keydown", e => {
      if (e.repeat) return;
      if (e.code === "KeyF") full();
      else if (["Enter", "NumpadEnter", "ArrowRight", "Space"].includes(e.code)) next();
    });
    mine("click", next);
    mine("dblclick", full);
    for (const k of ["keyup", "pointerdown", "pointermove", "pointerup", "mousedown", "mouseup", "mousemove", "touchstart", "touchmove", "touchend", "wheel"]) mine(k); // prettier-ignore
    // (nor with a controller, whose stick may drift)
    try {
      Object.defineProperty(navigator, "getGamepads", { value: () => [], configurable: true });
    } catch (e) {}
    document.addEventListener("visibilitychange", awake);
    awake();
    if (Q.has("numbers")) {
      note = document.createElement("p");
      note.id = "wallnote";
      document.body.append(note);
    }
  };
  return {
    on,
    start,
    may: () => !!H && !AWAY.on && !INDOORS.inside,
    tick: () => {
      if (!on || !H) return;
      const at = performance.now();
      T = (at - (begun = begun || at)) / 1000;
      drawn++;
      if (T > FRESH && TOUR.dark) afresh().then(no => no && (begun = performance.now() - (FRESH - 600) * 1000));
      if (at - since < 1000) return;
      if (since) rate = (drawn * 1000) / (at - since);
      drawn = 0;
      since = at;
      // (the little page round it on a television hears that all is well)
      if (!going) tell("drawn");
      if (note) numbers();
      behind = T > 20 && rate < 26 ? behind + 1 : 0;
      if (behind > 20 && !slow) A.cap((slow = true) && SLOW);
    },
    // the picture is gone, and only loading the page again brings it back: as soon as the page can be had
    lost: () => {
      const again = () => afresh().then(no => no && setTimeout(again, 30000));
      setTimeout(again, 3000);
    },
  };
})();
