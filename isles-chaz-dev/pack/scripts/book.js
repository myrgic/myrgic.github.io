// The book: the Journal, the bag, Create, Connect, News and Settings, and every other page. Which tab holds which page (TABS and the rest), what draws each (PAGE), and how the book opens on one.
//   BOOK.show(id, what)          opens it there. "journal": where the Journal was left. what: which of those on that page, where one of them has a page of its own
//   BOOK.at()                    the tab that is open, or ""
//   BOOK.fresh()                 the button that says what is new
//   BOOK.el(tag, class, ...what), .pic(address), .day(time), .ago(time)      pieces of a page: an element, a picture, the day in short, how long ago
//   BOOK.inTurn(who, px)         somebody's picture, made when there is time for it: the page comes first
//   BOOK.found(n, of, word)      so many of so many, with a bar
//   BOOK.oneOf(label, [[id, word]], now, f)     a few things to choose from, all of them seen
//   BOOK.sight(place)            a small picture of a place
//   BOOK.isl(L), .toAgents()     islands in words; a button to the agents
// A new page: a line in PAGE that calls the script it is about, its title in `show`, and if it has a tab, a line in one of the lists of tabs and its sign (ui.js).
// For isles.js: BOOK.start({api, S, settling}), and handles() once the page is there: its tabs and the way out can be pressed. S is asked for each time.
"use strict";
const BOOK = (() => {
  const $ = i => document.getElementById(i),
    I = B3_ISLES,
    { icon, clear } = ICONS;
  let H, A;
  const el = (t, c, ...k) => {
      const e = document.createElement(t);
      if (c) e.className = c;
      e.append(...k.filter(v => v !== null && v !== undefined));
      return e;
    },
    pic = u => {
      const i = new Image();
      i.src = u;
      i.alt = "";
      return i;
    },
    day = t => new Date(t).toLocaleDateString(undefined, { day: "numeric", month: "short" });
  // The first picture of anybody takes a while (their mesh is made for it), and there are many: so the page comes first, and then one picture at a time, with room between for whoever is clicking
  const due = [],
    nextFace = () => {
      if (!A) return; // (the page is on its way out)
      const [im, n, px] = due.shift();
      if (due.length) setTimeout(nextFace);
      if (im.isConnected) im.src = icon(n, px);
    },
    inTurn = (n, px = 64) => {
      if (ICONS.has(n, px)) return pic(icon(n, px));
      const im = pic("");
      if (due.push([im, n, px]) === 1) setTimeout(nextFace);
      return im;
    };
  // how many there are of all there could be, and a bar that says the same
  const found = (n, of, word) => {
    const u = el("u", ""),
      i = el("i", "", u);
    u.style.width = (n / of) * 100 + "%";
    i.setAttribute("aria-hidden", "true");
    if (!n) u.hidden = true;
    return el("div", "found", n + " of " + of + " " + word, i);
  };
  const TABS = {
      map: "Map",
      errands: "To do",
      fish: "Fish",
      guests: "Visitors",
      friends: "Islanders",
      album: "Album",
      guide: "Guide",
      log: "Diary",
    },
    BAGS = BAG.TABS,
    MAKE = { things: "Things", folk: "Characters", lands: "Islands", packs: "Packs" },
    MEET = { together: "Friends", agents: "Agents" },
    PRINT = { news: "News", roadmap: "Roadmap" },
    SETS = SETTINGS.TABS,
    BOOKS = [TABS, MAKE, BAGS, MEET, PRINT, SETS],
    isl = L => (L ? L.map(a => (a === "sea" ? "open sea" : I.L.find(i => i.id === a).name)).join(", ") : "Anywhere");
  const ago = t => {
    const d = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(t).setHours(0, 0, 0, 0)) / 864e5);
    return d < 1
      ? "today"
      : d < 2
        ? "yesterday"
        : "on " + new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  };
  const PAGE = {
    friend: (p, what) => FRIENDS.page(p, what && what.id, what && what.note),
    trade: p => TRADE.page(p),
    gift: (p, what) => GIFT.page(p, what),
    map: p => PAGES.map(p),
    errands: p => PAGES.errands(p),
    first: p => FIRST.page(p),
    along: p => ALONG.page(p),
    fish: p => PAGES.fish(p),
    guests: p => PAGES.guests(p),
    friends: p => PAGES.friends(p),
    eidolon: (p, id) => EIDOLONS.page(p, id),
    letin: p => LETIN.page(p),
    album: p => PAGES.album(p),
    log: p => PAGES.log(p),
    together: p => TOGETHER.page(p),
    agents: p => {
      EIDOLONS.hall(p);
      if (!TOGETHER.visiting() && !H.settling()) p.append(...ROUTINE.part(H.S.me), el("div", "row", WATCH.button()));
      p.append(el("h3", "", "Agents on this page"), ...BOT.part(oneOf));
    },
    team: (p, what) => BAG.page("team", p, what),
    bugs: (p, what) => BAG.page("bugs", p, what),
    items: p => BAG.page("items", p),
    kitchen: p => BAG.page("kitchen", p),
    ferry: p => FERRY.page(p),
    screen: p => SCREEN.page(p),
    memory: (p, q) => STORM.page(p, q),
    kept: (p, q) => LOOSE.page(p, q),
    workshop: (p, q) => WORKSHOP.page(p, q),
    garden: p => BAG.page("garden", p),
    hats: p => BAG.page("hats", p),
    league: p => BAG.page("league", p),
    rooms: p => ROOMS.page(p),
    packs: p => PACKS.page(p),
    share: p => SHARE.page(p),
    music: p => JAM.page(p),
    guide: p => GUIDE.page(p),
    folk: p => MADE.folkPage(p),
    lands: p => MADE.islePage(p),
    decor: (p, what) => DECORATOR.page(p, what),
    things: p => PAGES.things(p),
    // who lives on that island of mine: anybody of ours can be asked over, and sent home again
    neighbour: (p, id) => PAGES.neighbour(p, id),
    // what might come, and what has (roadmap.js)
    roadmap: p => PAGES.roadmap(p),
    past: p => PANEL.log(p),
    plotroom: p => PLOTROOM.page(p),
    feedback: p => FEEDBACK.page(p),
    figures: p => FIGURE.page(p),
    engram: p => ENGRAM.page(p),
    news: p => PAPER.page(p),
    ...SETTINGS.PAGE,
  };
  const SIGHT = new Map(),
    sight = n => {
      let u = SIGHT.get(n);
      if (!u) {
        const w = A.cv.width,
          h = A.cv.height;
        AREA.piece(n, 64, 64, 0.6);
        u = clear(A.cv);
        A.live(true);
        SIGHT.set(n, u);
        A.cv.width = w;
        A.cv.height = h;
      }
      return u;
    };
  // the button that says what is new, until that has been looked at. After that the way there is News in the menu
  const fresh = () => {
    const e = $("fresh"),
      L = (NOTICES.mend(H.S), NOTICES.all()),
      n = L.find(n => NOTICES.isNew(n, H.S)) || L[0];
    e.hidden = !n || H.settling();
    if (!n) return;
    const seen = !NOTICES.isNew(n, H.S);
    e.classList.toggle("seen", seen);
    $("freshest").textContent = n.title;
    e.title = "News";
    e.setAttribute("aria-label", seen ? "News" : "What's new: " + n.title);
  };
  // a few things to choose from, all of them to be seen, and the one that holds pressed in
  const oneOf = (label, L, v, f) => {
    const q = el("span", "", label),
      g = el(
        "div",
        "seg",
        ...L.map(([k, t]) => {
          const b = el("button", "", t);
          b.setAttribute("aria-pressed", k === v);
          b.onclick = () => {
            if (b.getAttribute("aria-pressed") === "true") return;
            for (const o of g.children) o.setAttribute("aria-pressed", o === b);
            f(k);
          };
          return b;
        }),
      );
    q.id = "set-" + label.replace(/\W+/g, "-");
    g.role = "group";
    g.setAttribute("aria-labelledby", q.id);
    return [q, g];
  };
  const toAgents = () => {
    const b = el("button", "", "Agents");
    b.onclick = () => show("agents");
    return b;
  };
  // what: which of those on that page, where one of them has a page of its own (bag.js)
  const LEFT = new Map(); // how far down each page of Settings was left
  const show = (t, what) => {
    if (!$("lost").hidden) return; // (a book would lie over the only button there is)
    // (the Journal opens where it was left)
    if (t === "journal") t = Object.hasOwn(TABS, H.S.leaf || "") ? H.S.leaf : "map";
    QUIET.stir();
    const b = $("book"),
      tabs = $("tabs"),
      p = $("page");
    if (p.dataset.tab === "share" && t !== "share") SHARE.closeKey();
    p.dataset.tab = b.dataset.tab = t;
    b.classList.toggle("settings", !!SETS[t]);
    if (TABS[t]) H.S.leaf = t;

    $("title").textContent = TABS[t]
      ? "Journal"
      : BAGS[t]
        ? "Bag"
        : MEET[t]
          ? "Connect"
          : t === "friend"
            ? FRIENDS.title(what && what.id)
            : t === "trade"
              ? "Swap critters"
              : t === "gift"
                ? "A present"
                : t === "screen"
                  ? "The big screen"
                  : t === "ferry"
                    ? "The Briny Dash"
                    : t === "memory"
                      ? "What Storm remembers"
                      : t === "workshop"
                        ? WORKSHOP.NAME
                        : t === "kept"
                          ? "Loose End"
                          : t === "rooms"
                            ? "Rooms"
                            : t === "decor"
                              ? "Decorate"
                              : t === "music"
                                ? "Music"
                                : MAKE[t]
                                  ? "Create"
                                  : t === "first"
                                    ? "Welcome to Myrgic Isles"
                                    : PRINT[t]
                                      ? "News"
                                      : t === "neighbour"
                                        ? "Neighbours"
                                        : t === "eidolon"
                                          ? "Eidolons"
                                          : t === "letin"
                                            ? "Let an agent in"
                                            : t === "past"
                                              ? "Log"
                                              : t === "plotroom"
                                                ? "Plotting room"
                                                : t === "feedback"
                                                  ? "Feedback"
                                                  : t === "figures"
                                                    ? "Figures"
                                                    : t === "engram"
                                                      ? "Engram"
                                                      : t === "share"
                                                        ? SHARE.title()
                                                        : t === "along"
                                                          ? "Your other devices"
                                                          : "Settings";
    tabs.replaceChildren(
      ...(BOOKS.some(q => q[t])
        ? Object.entries(BOOKS.find(q => q[t])).map(([k, word]) => {
            const e = el("button", "", UI.sign(k), el("span", "", word));
            e.id = "tab-" + k;
            e.role = "tab";
            e.setAttribute("aria-selected", k === t);
            e.setAttribute("aria-controls", "page");
            e.tabIndex = k === t ? 0 : -1;
            e.onclick = () => show(k);
            return e;
          })
        : []),
    );
    const tab = $("tab-" + t);
    b.classList.toggle("tabbed", !!tab);
    for (const [k, v] of [
      ["role", "tabpanel"],
      ["aria-labelledby", "tab-" + t],
    ])
      if (tab) p.setAttribute(k, v);
      else p.removeAttribute(k);
    p.replaceChildren();
    PAGE[t](p, what);
    // (a page with nothing on it yet but a word says so in the middle, under its picture)
    if (p.children.length === 1 && p.firstElementChild.tagName === "P" && UI.sign(t).children.length)
      p.replaceChildren(el("div", "bare", el("span", "", UI.sign(t)), p.firstElementChild));
    const was = b.open && b.contains(document.activeElement);
    if (!b.open) {
      b.showModal();
      SOUND.ui("open");
    }
    // (a shut book doesn't scroll: only now. Settings are as they were left, each page of them for itself, unless one comes for something on it)
    p.scrollTop = SETS[t] && !what ? LEFT.get(t) || 0 : 0;
    // (the keyboard and the controller go on from the tab that is open, and where there are none from the top of the page)
    const first = b.open && document.body.classList.contains("padded") && p.querySelector("[data-first]");
    if (first) first.focus({ preventScroll: true });
    else if (what && $("bagback")) $("bagback").focus({ preventScroll: true });
    else if (tab) {
      tab.focus({ preventScroll: true });
      tab.scrollIntoView({ block: "nearest", inline: "center" });
    } else if (!was) p.focus();
  };

  // what the book itself can be pressed on: its tabs, the way out, and beside it. (before ui.js, whose sounds come after)
  const handles = () => {
    for (const b of document.querySelectorAll("[data-tab]")) b.onclick = () => show(b.dataset.tab);
    $("shut").onclick = () => $("book").close();
    $("book").addEventListener("close", () => {
      if ($("page").dataset.tab === "first") FIRST.settled();
      if ($("book").open) return;
      SHARE.closeKey();
      if (!PANEL.on) A.cv.focus(); // (its line has been given the keys already)
    });
    // the arrows go from tab to tab, and Home and End to the first and the last
    $("tabs").addEventListener("keydown", e => {
      const L = [...$("tabs").children],
        i = L.indexOf(e.target),
        to = { ArrowRight: i + 1, ArrowLeft: i - 1 + L.length, Home: 0, End: L.length - 1 }[e.key];
      // (up and down are for the page under them, which has the keyboard from then on)
      if (i >= 0 && /^(ArrowDown|ArrowUp|PageDown|PageUp)$/.test(e.key)) {
        const p = $("page");
        e.preventDefault();
        p.focus({ preventScroll: true });
        p.scrollBy(0, (/Down/.test(e.key) ? 1 : -1) * (/^Page/.test(e.key) ? p.clientHeight * 0.85 : 60));
        return;
      }
      if (i < 0 || to === undefined) return;
      e.preventDefault();
      L[to % L.length].click();
    });
    $("book").addEventListener("click", e => {
      if (e.target === $("book")) $("book").close();
    });
  };
  return {
    start(h) {
      H = h;
      A = h.api;
      const p = $("page");
      p.addEventListener(
        "scroll",
        () => {
          if ($("book").open && SETS[p.dataset.tab]) LEFT.set(p.dataset.tab, p.scrollTop);
        },
        { passive: true },
      );
    },
    at: () => ($("book").open ? $("page").dataset.tab : ""),
    handles,
    show,
    fresh,
    el,
    pic,
    day,
    ago,
    inTurn,
    found,
    oneOf,
    sight,
    isl,
    toAgents,
  };
})();
