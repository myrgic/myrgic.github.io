// The newspaper of the isles: the page News, with everything that was ever new (news/, and notices.js). Its front page has the film of the newest release and the latest stories; whatever is older lies under its day, a headline each, and opens where it stands. One can look for a word, or read all that somebody wrote.
// It keeps one's place (S.paper: the story, and whether it lay open), and goes back there unless something new has come since. Then the front page comes first, with a button to where one was.
// For isles.js: PAPER.start({el, cap, name, keep, S}) before the book is opened, then PAPER.page is what `show("news")` draws. S is asked for each time, for the save may be another one by then.
"use strict";
const PAPER = (() => {
  const FRONT = [3, 6]; // so many stories stand on the front page at least, and at most, where more is new
  let H = null,
    place = null; // what is on the page just now: where one is in it, or null
  // (by the clock of whoever reads it)
  const say = (d, o) => new Date(d).toLocaleString(undefined, o),
    whole = d => say(d, { day: "numeric", month: "long", year: "numeric", hour: "numeric", minute: "2-digit" }),
    dayOf = d => say(d, { day: "numeric", month: "long", year: "numeric" });
  // somebody's picture, drawn when there is time for it
  const later = (n, px) => {
    const i = new Image();
    i.alt = "";
    i.className = "face";
    setTimeout(() => (i.src = ICONS.icon(n, px * 2)), 60);
    return i;
  };
  // a paragraph may begin with when that part of it came, "@2026-12-27T10:44Z "
  const part = t => {
    const m = /^@(\d{4}-\d\d-\d\dT\d\d:\d\dZ) /.exec(t),
      p = H.el("p", "", m ? t.slice(m[0].length) : t);
    if (m) {
      const w = H.el("time", "when", say(m[1], { hour: "numeric", minute: "2-digit" }));
      w.dateTime = m[1];
      p.prepend(w);
    }
    return p;
  };
  // (what lies in a day that is shut has a place all the same, as far as a browser says)
  const shown = a => !a.hidden && (!a.closest("details") || a.closest("details").open);
  // where one is: the story under the upper edge. Above the first of them, or among what was looked for, it is no place to keep
  const mark = p => {
    if (!place || !place.p.isConnected || p.dataset.tab !== "news" || !document.getElementById("book").open) return;
    if (place.asked()) return;
    const top = p.getBoundingClientRect().top + 90,
      a = place.all.find(a => shown(a) && a.getBoundingClientRect().bottom > top);
    if (!a || (a === place.all[0] && a.getBoundingClientRect().top > top - 60)) {
      if (place.gone) H.S.paper = null;
      return;
    }
    place.gone = true;
    H.S.paper = [a.dataset.id, a.classList.contains("shut") ? 0 : 1];
  };
  const page = p => {
    const { el, S } = H,
      L = NOTICES.all(),
      still = matchMedia("(prefers-reduced-motion:reduce)").matches,
      // (whoever has never looked would find everything marked)
      last = S.news !== undefined,
      isNew = n => last && NOTICES.isNew(n, S),
      some = L.filter(isNew).length,
      front = Math.max(FRONT[0], Math.min(FRONT[1], some)),
      was = Array.isArray(S.paper) && L.some(n => n.id === S.paper[0]) ? S.paper.slice() : null,
      watching = REEL.begins;
    // (a video plays while it can be seen, and no longer)
    const seen = new IntersectionObserver(
        L => {
          for (const { target: v, isIntersecting: on } of L)
            if (!on) v.pause();
            else {
              if (!v.src) v.src = NOTICES.media(v.dataset.src);
              if (!still) v.play().catch(() => {});
            }
        },
        { root: p, threshold: 0.35 },
      ),
      // (and a picture is only made ready when it is nearly there)
      soon = new IntersectionObserver(
        L => {
          for (const { target: i, isIntersecting: on } of L)
            if (on && !i.src) {
              i.src = NOTICES.media(i.dataset.src);
              soon.unobserve(i);
            }
        },
        { root: p, rootMargin: "400px" },
      );
    let by = null;
    const find = el("input", ""),
      top = el("button", "", "Front page"),
      whose = el("button", "whose", ""),
      none = el("p", "dim", "Nothing in the paper about that."),
      ahead = el("div", "ahead"),
      days = [],
      all = [];
    // under the heading that stays, and not behind it
    const goTo = (e, smooth) =>
      p.scrollTo({
        top: p.scrollTop + e.getBoundingClientRect().top - p.getBoundingClientRect().top - 74,
        behavior: smooth && !still ? "smooth" : "auto",
      });
    const fold = (a, shut) => {
      a.classList.toggle("shut", shut);
      const b = a.querySelector("h3>button");
      if (b) b.setAttribute("aria-expanded", !shut);
    };
    const piece = (n, folded) => {
      const a = el("article", "piece"),
        h = el("h3", ""),
        who = el("p", "by", el("span", "", whole(n.date))),
        name = el("button", "", H.cap(H.name(n.by)));
      a.dataset.id = n.id;
      a.words = [n.title, ...n.text].join(" ").toLowerCase();
      a.by = n.by;
      name.title = "All that " + H.cap(H.name(n.by)) + " wrote";
      name.onclick = () => ((by = n.by), sift(), top.focus({ preventScroll: true }));
      who.prepend(later(n.by, 40), name);
      // (whoever plays a release can't open them: the repository is private)
      for (const k of (ENGINE.pack.build || {}).release ? [] : n.prs) {
        const l = el("a", "", "#" + k);
        l.href = "https://github.com/myrgic/oracle-modeller/pull/" + k;
        l.target = "_blank";
        l.rel = "noopener";
        l.title = "The pull request it came with";
        who.append(l);
      }
      if (folded) {
        const b = el("button", "", n.title);
        b.onclick = () => (fold(a, !a.classList.contains("shut")), mark(p));
        h.append(b);
      } else h.append(n.title);
      if (isNew(n)) h.append(el("i", "fresh", "New"));
      a.append(h, who);
      // (a release has its films: reel.js)
      if (n.release && REEL.films(n).length) a.append(...REEL.show(n));
      for (const m of n.media) {
        if (n.release && m.kind === "video") continue;
        const v = el(m.kind === "video" ? "video" : "img", "");
        v.dataset.src = m.src;
        if (m.kind === "video") {
          v.muted = v.loop = v.playsInline = v.controls = true;
          v.preload = "none";
          v.setAttribute("aria-label", m.alt);
          if (m.poster) v.poster = NOTICES.media(m.poster);
          seen.observe(v);
        } else {
          v.alt = m.alt;
          soon.observe(v);
        }
        a.append(v);
        if (m.sound) {
          const b = el("button", "listen", "Play it with sound");
          b.onclick = () => {
            v.muted = false;
            v.volume = Math.min(1, H.S.sound || 1);
            v.currentTime = 0;
            v.play().catch(() => {});
          };
          // (the isles are quiet as long as it is heard)
          let loud = false;
          const quiet = on => {
            if (on !== loud) SOUND.hush((loud = on));
          };
          v.addEventListener("play", () => quiet(!v.muted));
          v.addEventListener("volumechange", () => quiet(!v.paused && !v.muted));
          v.addEventListener("pause", () => quiet(false));
          v.addEventListener("emptied", () => quiet(false));
          a.append(b);
        }
      }
      a.append(...n.text.map(part));
      if (folded) fold(a, true);
      all.push(a);
      return a;
    };
    // opened where it lies, its day as well
    const reach = (a, open, smooth) => {
      const d = a.closest("details");
      if (d) d.open = true;
      if (open && a.classList.contains("shut")) fold(a, false);
      goTo(a, smooth);
    };
    // what was asked for, and nothing else
    const sift = () => {
      const q = find.value.trim().toLowerCase().split(/\s+/).filter(Boolean),
        on = q.length > 0 || !!by;
      let n = 0;
      for (const a of all) {
        a.hidden = on && !((!by || a.by === by) && q.every(w => a.words.includes(w)));
        if (!a.hidden) n++;
      }
      for (const d of days) {
        if (on && d.was === undefined) d.was = d.open;
        d.hidden = on && !d.querySelector(".piece:not([hidden])");
        if (on) d.open = true;
        else if (d.was !== undefined) {
          d.open = d.was;
          d.was = undefined;
        }
      }
      ahead.hidden = on;
      none.hidden = !on || n > 0;
      whose.hidden = !by;
      if (by) {
        whose.textContent = "By " + H.cap(H.name(by)) + " ✕";
        whose.setAttribute("aria-label", "By " + H.cap(H.name(by)) + ". Show everybody's again");
      }
      p.scrollTop = 0;
    };
    find.type = "search";
    find.placeholder = "Find a story";
    find.setAttribute("aria-label", "Find a story");
    find.oninput = sift;
    whose.hidden = none.hidden = true;
    whose.onclick = () => ((by = null), sift(), find.focus({ preventScroll: true }));
    top.onclick = () => {
      find.value = "";
      by = null;
      sift();
      S.paper = null;
      place.gone = false;
    };

    const stories = L.slice(0, front).map(n => piece(n, false)),
      older = new Map();
    for (const n of L.slice(front)) {
      const k = dayOf(n.date);
      older.set(k, [...(older.get(k) || []), n]);
    }
    for (const [k, N] of older) {
      const d = el(
        "details",
        "day",
        el("summary", "", el("b", "", k), el("span", "dim", N.length + (N.length > 1 ? " stories" : " story"))),
        ...N.map(n => piece(n, true)),
      );
      // (the day before is open to begin with, so that one sees what lies in them; and those with something not seen yet)
      d.open = !days.length || N.some(isNew);
      days.push(d);
    }
    // the newest release's film first of all, however much has been written since
    const rel = L.find(n => n.release && REEL.films(n).length),
      at = rel && all.find(a => a.dataset.id === rel.id);
    if (at && at !== all[0]) {
      const F = REEL.films(rel),
        b = el("button", "lead", ""),
        i = new Image();
      i.src = NOTICES.media(F[0].poster);
      i.alt = "";
      b.append(i, el("span", "", el("small", "", "The films of " + rel.release + ", " + REEL.length(rel)), el("b", "", rel.title))); // prettier-ignore
      b.onclick = () => {
        reach(at, true, false);
        at.querySelector(".stage1 .play").click();
      };
      ahead.append(b);
    }
    const old = was && all.find(a => a.dataset.id === was[0]);
    if (old && some) {
      const b = el("button", "", "Go on reading: " + L.find(n => n.id === was[0]).title);
      b.onclick = () => reach(old, !!was[1], true);
      ahead.append(b);
    }
    p.append(
      el("div", "finder", find, whose, top),
      ahead,
      none,
      ...stories,
      ...(days.length ? [el("h3", "page-earlier", "Earlier")] : []),
      ...days,
    );
    place = { p: find, all, gone: false, asked: () => !!by || !!find.value.trim() };
    if (!p.onscroll) p.onscroll = () => mark(p);
    // (show puts a new page at its top, so this comes after it. What was asked for by a press, a film, comes before one's place)
    if (watching && at) reach(at, true, false);
    else if (old && !some) setTimeout(() => find.isConnected && !place.gone && reach(old, !!was[1], false));
    NOTICES.seen(S);
    BOOK.fresh();
    H.keep();
  };
  return {
    start: h => {
      H = h;
    },
    page,
  };
})();
