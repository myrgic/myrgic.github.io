// Pages of the book that are about something no script has to itself yet: the fish and what lay on the sea floor, the album, the diary, who might live on my island, and the roadmap. Each of them puts what it shows into p. Once fishing or the album has a script of its own, its page goes there.
// Settings is settings.js, and most others are with what they are about (BAG.page, FRIENDS.page).
// For isles.js: PAGES.start({el, pic, ...}) before the book is opened: how a page is built, and what these ask or do. S is asked for each time, for the save may be another one by then.
"use strict";
const PAGES = (() => {
  const W = WORDS,
    I = B3_ISLES;
  let H,
    el,
    pic,
    inTurn,
    found,
    day,
    isl,
    name,
    cap,
    adrift,
    homeOf,
    moveIn,
    show,
    HOUR,
    A,
    g,
    keep,
    boat,
    fleet,
    hearts,
    over,
    pairOf,
    putOn,
    set,
    sight,
    stuck,
    toAgents,
    fresh;
  // the list on the map: anywhere one has been before
  const ferry = p => {
    if (TOGETHER.on() || AWAY.on) return;
    const B = MORE.mine().been,
      L = I.L.filter(i => B[i.id] && i !== g.isle);
    if (!L.length) return;
    const why = stuck();
    p.append(
      el("h3", "", "The ferry"),
      el("p", "dim", why || "It takes you anywhere you've been before, and tows your boat along."),
      el(
        "div",
        "row ferry",
        ...L.map(i => {
          const b = el("button", "", i.name);
          b.disabled = !!why;
          b.onclick = () => over(i);
          return b;
        }),
      ),
    );
  };
  // somebody's picture, drawn when there is time for it
  const later = (n, px) => {
    const i = new Image();
    i.alt = "";
    i.className = "face";
    setTimeout(() => (i.src = ICONS.icon(n, px * 2)), 60);
    return i;
  };
  return {
    start: q => {
      H = q;
      ({
        el,
        pic,
        inTurn,
        found,
        day,
        isl,
        name,
        cap,
        adrift,
        homeOf,
        moveIn,
        show,
        HOUR,
        A,
        g,
        keep,
        boat,
        fleet,
        hearts,
        over,
        pairOf,
        putOn,
        set,
        sight,
        stuck,
        toAgents,
        fresh,
      } = q);
    },
    fish: p => {
      const n = W.fish.filter(f => H.S.fish[f.id]).length;
      p.append(
        found(n, W.fish.length, "found"),
        el(
          "div",
          "grid",
          ...W.fish.map(f => {
            const r = H.S.fish[f.id];
            return el(
              "div",
              "it" + (r ? "" : " no"),
              inTurn(f.id),
              el("b", "", r ? f.name : "Not yet"),
              r ? f.say : null,
              r
                ? el(
                    "div",
                    "",
                    el(
                      "span",
                      "",
                      r.n +
                        " caught, longest " +
                        r.best +
                        " cm" +
                        (r.by && r.by !== H.S.me ? " (" + name(r.by) + ")" : ""),
                    ),
                  )
                : el(
                    "span",
                    "",
                    isl(f.at) + (f.on ? ". " + cap(f.on.map(o => HOUR[o]).join(" or ")) + "." : ". Any time."),
                  ),
            );
          }),
        ),
        el("h3", "", "From the sea floor"),
        el("p", "dim", "Swim out to where gold comes up from the deep, and dive for the chest."),
        found(SWIM.list.filter(q => SWIM.have[q.id]).length, SWIM.list.length, "found"),
        el(
          "div",
          "grid",
          ...SWIM.list.map(q => {
            const k = SWIM.have[q.id];
            return el(
              "div",
              "it" + (k ? "" : " no"),
              pic(SWIM.icon(q)),
              el("b", "", k ? q.name : "Not yet"),
              k ? q.say : null,
              k > 1 ? el("div", "", el("span", "", k + " of them")) : null,
            );
          }),
        ),
      );
    },
    album: p => {
      if (!H.S.album.length) {
        p.append(
          el("p", "", "No pictures yet. The good moments take their own, and Photo takes one whenever you like."),
        );
        return;
      }
      p.append(
        el(
          "div",
          "shots",
          ...H.S.album
            .slice()
            .reverse()
            .map(([u, c, t]) => {
              const a = el("a", "", "Save");
              a.href = u;
              a.download = c.replace(/[^\w]+/g, "-").toLowerCase() + ".png";
              const i = pic(u);
              i.alt = c;
              const s = el("button", "", "Share");
              s.setAttribute("aria-label", "Share: " + c);
              s.onclick = () => SHARE.picture(u, c.replace(/[^\w]+/g, "-").toLowerCase());
              return el(
                "figure",
                "",
                i,
                el("figcaption", "", el("span", "", c + ", " + day(t)), a, ...(SHARE.pictures ? [s] : [])),
              );
            }),
        ),
      );
    },
    log: p => {
      p.append(
        H.S.log.length
          ? el(
              "ul",
              "log",
              ...H.S.log.map(([t, s]) =>
                el(
                  "li",
                  "",
                  el(
                    "time",
                    "",
                    new Date(t).toLocaleString(undefined, {
                      day: "numeric",
                      month: "short",
                      hour: "2-digit",
                      minute: "2-digit",
                    }),
                  ),
                  s,
                ),
              ),
            )
          : el("p", "", "Nothing has happened yet, which is also nice."),
      );
    },
    neighbour: (p, id) => {
      const i = I.L.find(i => i.made && i.id === (id || H.S.home));
      if (TOGETHER.visiting() || !i) {
        p.append(
          el(
            "p",
            "",
            TOGETHER.visiting()
              ? "Go home first. These are somebody else's isles."
              : "Raise an island first. It's under Create.",
          ),
        );
        return;
      }
      if (adrift()) return p.append(el("p", "", "Go ashore first."));
      const make = el("button", "", "Make somebody new");
      make.onclick = () => MADE.newFolk(i.id);
      p.append(
        el("p", "dim", "Who should live on " + i.name + "? They still get about, and can go back whenever you say."),
        el(
          "div",
          "grid",
          ...Object.keys(W.names)
            .filter(n => n !== H.S.me && !W.npc.includes(n) && !MADE.knows(n))
            .map(n => {
              const here = homeOf({ name: n }) === i,
                b = el(
                  "button",
                  "it",
                  inTurn(n, 128),
                  el("b", "", cap(name(n))),
                  el("span", "", here ? "Lives here" : "Ask them over"),
                );
              b.setAttribute("aria-pressed", here);
              b.onclick = () => {
                moveIn(n, here ? null : i);
                if (here) show("neighbour", i.id);
                else document.getElementById("book").close();
              };
              return b;
            }),
        ),
        el("div", "row", make),
      );
    },
    roadmap: p => {
      const day = d => new Date(d + "T12:00Z").toLocaleDateString(undefined, { day: "numeric", month: "long" }),
        more = (word, t) => (t ? el("p", "", el("b", "", word + " "), t) : null);
      p.append(
        el("p", "dim", "Ideas for the isles. They are no promises, and nobody has settled what comes first."),
        el(
          "div",
          "plans",
          ...ROADMAP.ideas.map(q =>
            el(
              "section",
              "it",
              el("h3", "", q.name),
              el("p", "", q.say),
              more("There already:", q.has),
              more("Leans on:", q.after && q.after.join(", ") + "."),
            ),
          ),
        ),
        el("h3", "", "In the game"),
        el(
          "ul",
          "log",
          ...ROADMAP.done.map(q =>
            el("li", "", el("b", "", q.name), el("small", "", " " + day(q.day)), el("div", "", q.say)),
          ),
        ),
      );
    },
    map: p => {
      const where = o => {
        const i = I.at(o.x, o.z, 2.1);
        return i ? "at " + i.name : "out at sea";
      };
      p.append(SEACHART.draw());
      const L = [];
      if (!TOGETHER.visiting()) {
        const by = new Map();
        for (const o of [boat, ...fleet]) {
          const k = g.aboard && o === boat ? "under you" : where(o);
          by.set(k, [...(by.get(k) || []), BOATS.called(o.kind)]);
        }
        for (const [k, q] of by)
          L.push(
            cap(q.length > 1 ? q.slice(0, -1).join(", ") + " and " + q[q.length - 1] : q[0]) +
              (q.length > 1 ? " are " : " is ") +
              k +
              ".",
          );
      }
      if (SAVE.had("dragon") && !WYRM.up) L.push("The dragon is " + where(WYRM.b) + ".");
      const left = SHELLS.left().length;
      L.push(
        left
          ? left + (left === 1 ? " shell lies" : " shells lie") + " on the beaches."
          : "No shells left on the beaches till the next tide.",
      );
      const deep = SWIM.left().length;
      L.push(
        deep
          ? (deep === 1 ? "The cross marks a chest" : "The " + deep + " crosses mark chests") + " on the sea floor."
          : "No chests left on the sea floor till the next tide.",
      );
      if (H.S.weather !== 0) L.push("The storm is where the cloud is, and goes round.");
      p.append(el("p", "dim", "You are the red dot. " + L.join(" ")));
      if (MINIMAP.there) {
        const small = el("button", "", MINIMAP.on ? "Hide the small map" : "Show the small map");
        small.onclick = () => {
          MINIMAP.set(!MINIMAP.on);
          small.textContent = MINIMAP.on ? "Hide the small map" : "Show the small map";
        };
        p.append(el("div", "row", small));
      }
      ferry(p);
    },
    errands: p => {
      p.append(el("h3", "", "Somebody would like"));
      MARKET.page(p);
      p.append(el("h3", "", "Games"));
      GAMES.page(p);
      const f = el("button", "", "Figures from Greenhorn Isle");
      f.onclick = () => show("figures");
      p.append(f);
    },
    guests: p => {
      const n = W.guests.filter(q => H.S.met[q.id]).length;
      p.append(
        found(n, W.guests.length, "met"),
        el("p", "dim", "The more you put out on an island, the more come."),
        el(
          "div",
          "grid",
          ...W.guests.map(q => {
            const r = H.S.met[q.id];
            return el(
              "div",
              "it" + (r ? "" : " no"),
              inTurn(q.id),
              el("b", "", r ? q.name : "Not yet"),
              el(
                "span",
                "",
                r
                  ? r.n +
                      (r.n === 1 ? " visit" : " visits") +
                      " since " +
                      day(r.first) +
                      (r.gift ? ". Left you: " + r.gift.toLowerCase() : "")
                  : (q.winter ? "Any island, in winter" : isl(q.at)) +
                      (q.lives
                        ? ". She lives there."
                        : q.need
                          ? ". Likes to see " + q.need + " thing" + (q.need > 1 ? "s" : "") + " out."
                          : "."),
              ),
            );
          }),
        ),
      );
    },
    friends: p => {
      const L = [],
        all = Object.keys(W.names),
        row = k => {
          const h = hearts(k),
            e = el("span", "hearts", "♥".repeat(h) + "♡".repeat(5 - h));
          e.role = "img";
          e.setAttribute("aria-label", h + " of 5 hearts");
          return e;
        },
        by = (a, b) => (H.S.bonds[b[0]] || 0) - (H.S.bonds[a[0]] || 0);
      for (const a of all) for (const b of all.slice(all.indexOf(a) + 1)) L.push([pairOf(a, b), a, b]);
      const mine = L.filter(q => q.includes(H.S.me)).sort(by),
        rest = L.filter(q => !q.includes(H.S.me)).sort(by),
        near = rest.filter(q => hearts(q[0])),
        far = rest.length - near.length;
      p.append(
        el("p", "dim", "It grows when you talk, and most of all on a trip in the boat."),
        el(
          "div",
          "grid close",
          ...mine.map(([k, a, b]) => {
            const o = a === H.S.me ? b : a;
            return el("div", "it", inTurn(o), el("b", "", cap(name(o))), row(k));
          }),
        ),
        el("div", "row", el("span", "dim", "An agent, such as Claude, can think for whoever is yours."), toAgents()),
      );
      LOCALS.page(p);
      p.append(
        el("h3", "", "Among themselves"),
        ...near.map(([k, a, b]) => el("div", "pair", cap(name(a)) + " and " + name(b), row(k))),
      );
      if (far)
        p.append(
          el(
            "p",
            "dim",
            (near.length ? far + " more pairs are" : "They are all") + " still getting to know each other.",
          ),
        );
    },
    things: p => {
      if (!GUESTS.may) {
        p.append(
          el(
            "p",
            "",
            "What is out here is " +
              TOGETHER.who(0) +
              "'s. Yours is still standing at home. If they trust you, you can put things out here as well.",
          ),
        );
        return;
      }
      const off = adrift(),
        on = off ? 0 : putOn(g.isle);
      p.append(
        el(
          "p",
          "dim",
          WYRM.up
            ? "Land first."
            : off
              ? SWIM.on
                ? "Swim ashore first."
                : "Go ashore first."
              : "Pick one, carry it where you like, and put it down. " + on + " out on " + g.isle.name + ".",
        ),
        el(
          "div",
          "grid",
          ...W.things
            .filter(t => H.S.have[t.id])
            .map(t => {
              const b = el("button", "it", pic(sight(t.id)), el("b", "", t.name), el("small", "", LURES.says(t.id)));
              b.disabled = off;
              b.onclick = () => {
                document.getElementById("book").close();
                set(t);
              };
              return b;
            }),
        ),
      );
      const left = W.things.filter(t => !H.S.have[t.id]).length;
      if (left) p.append(el("p", "dim", left + " more to come: visitors leave them, and letters lead to them."));
    },
    news: p => {
      // (by the clock of whoever reads it)
      const day = d =>
          new Date(d).toLocaleString(undefined, {
            day: "numeric",
            month: "long",
            year: "numeric",
            hour: "numeric",
            minute: "2-digit",
          }),
        // a paragraph may begin with when that part of it came, "@2026-12-27T10:44Z "
        part = t => {
          const m = /^@(\d{4}-\d\d-\d\dT\d\d:\d\dZ) /.exec(t),
            p = el("p", "", m ? t.slice(m[0].length) : t);
          if (m) {
            const w = el(
              "time",
              "when",
              new Date(m[1]).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" }),
            );
            w.dateTime = m[1];
            p.prepend(w);
          }
          return p;
        },
        still = matchMedia("(prefers-reduced-motion:reduce)").matches,
        // (a video plays while it can be seen, and no longer)
        seen = new IntersectionObserver(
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
        ),
        // (whoever has never looked would find everything marked)
        last = H.S.news !== undefined;
      for (const n of NOTICES.all()) {
        const a = el("article", "piece"),
          who = el("p", "by", el("span", "", cap(name(n.by)) + ", " + day(n.date)));
        const face = later(n.by, 40);
        who.prepend(face);
        // (whoever plays a release can't open them: the repository is private)
        for (const k of (ENGINE.pack.build || {}).release ? [] : n.prs) {
          const l = el("a", "", "#" + k);
          l.href = "https://github.com/myrgic/oracle-modeller/pull/" + k;
          l.target = "_blank";
          l.rel = "noopener";
          l.title = "The pull request it came with";
          who.append(l);
        }
        const h = el("h3", "", n.title);
        if (last && NOTICES.isNew(n, H.S)) h.append(el("i", "fresh", "New"));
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
        }
        a.append(...n.text.map(part));
        p.append(a);
      }
      NOTICES.seen(H.S);
      fresh();
      keep();
    },
  };
})();
