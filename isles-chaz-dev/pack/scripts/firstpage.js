// The first page, for whoever is new: what your friends should call you, and who you will be; and what comes right after it, ashore, with the first of them to say hello. The evening itself is evening.js, the flight over the isles before it arrival.js.
// For isles.js: FIRST.start({...}) before the book is opened, then FIRST.page is what `show("first")` draws and FIRST.settled is for when it closes. FIRST.answer(called, me) answers it for an agent. everybody and myName are for Settings too, where both can be changed. S is asked for each time. Author: wingnut.
"use strict";
const FIRST = (() => {
  const W = WORDS,
    N = TOGETHER,
    $ = id => document.getElementById(id);
  const { face } = GETABOUT;
  let H, A, be, cap, el, keep, name, openSlot, reload, say, settling, show; // prettier-ignore
  // ---- the first evening: what you are called, and who you are. However the page is closed, what is picked on it holds
  let picked = null;
  const settled = () => {
      if (!settling()) return;
      if (SLOTS.same() && SLOTS.begun()) {
        // (begun in another tab since this one asked: over to that, and not over it)
        reload();
        return;
      }
      H.S.setup = 1;
      NOTICES.begun(H.S); // (to somebody new all of it is)
      if (picked) {
        N.callMe(picked.name.value);
        be(picked.me);
      }
      picked = null;
      keep();
      // whoever meets one here: the Duke, who is always about, or else the first there is
      const L = A.st.herd.filter(b => !b.guest && b.isle === H.home),
        who = L.find(b => b.name === "duke") || L[0];
      EVENING.begin(who ? who.name : "");
      keep();
      // (whoever has an invitation is waited for, and isn't flown about)
      if (N.due || !ARRIVAL.go(() => welcome(who))) welcome(who);
    },
    // ashore, and somebody comes to say hello
    welcome = who => {
      const m = A.st.me;
      if (who) {
        LAYING.calm(who);
        who.act = "";
        who.actK = 0;
        who.x = m.x + Math.sin(m.yaw + 0.5) * 11;
        who.z = m.z + Math.cos(m.yaw + 0.5) * 11;
        A.settleIn(who);
        face(who, m);
        who.hold = 8;
        A.strike(who, "wave");
      }
      keep();
      if (N.due) show("together");
      else if (who)
        say(
          who,
          "Welcome to Hearth Isle" +
            (N.called ? ", " + N.called : "") +
            "! Stay the evening, and I'll show you how we live.",
        );
    };
  const myName = () => {
    const i = el("input", "");
    i.maxLength = 16;
    i.value = N.called;
    i.autocomplete = "nickname";
    i.spellcheck = false;
    i.placeholder = cap(name(H.S.me));
    return i;
  };
  // everybody there is to be, with a picture: on the first page and in Settings
  const everybody = (label, me, f) =>
    el(
      "fieldset",
      "who",
      el("legend", "ask", label),
      ...Object.keys(W.names)
        .filter(k => !W.npc.includes(k))
        .map(k => {
          const i = el("input", "");
          i.type = "radio";
          i.name = "who";
          i.value = k;
          i.checked = k === me;
          i.onchange = () => f(k);
          return el("label", "it", i, BOOK.inTurn(k, 128), el("b", "", cap(name(k))), el("span", "", cap(W.quirk[k])));
        }),
    );
  const page = p => {
    const n = myName(),
      l = el("label", "ask", "What should your friends call you?"),
      go = el("button", "go", "Start");
    n.id = "firstname";
    l.htmlFor = n.id;
    picked = { name: n, me: H.S.me };
    n.onkeydown = e => {
      if (e.key === "Enter") go.click();
    };
    go.onclick = () => {
      $("book").close();
      settled();
    }; // (the dialog says that it closed a moment later: too late for whoever leaves at once)

    const L = everybody("Who will you be?", H.S.me, k => {
      picked.me = k;
      n.placeholder = cap(name(k));
    });
    // (what #ways in page.html offers while it loads, for whoever came to look a moment later)
    const words = el("a", "", "Play in words (agents, screen readers)");
    words.href = "?words" + location.hash;
    words.style.color = "inherit";
    p.append(
      l,
      n,
      L,
      ...ALONG.part("I have isles on another device").map(b => el("p", "", b)),
      el(
        "div",
        "row last",
        go,
        words,
        el("p", "dim", "You'll meet the others about the isles. Both can be changed in Settings."),
      ),
    );
    // (whoever began new ones by mistake, or thought better of it: nothing is in these yet)
    const was = SLOTS.before();
    if (was) {
      const back = el("button", "back", "Back to my other isles");
      back.onclick = () => {
        picked = null;
        // (those that friends have a link to stay, and those that were begun in another tab)
        if (SLOTS.empty()) SLOTS.drop(SLOTS.on);
        if (N.asked) history.replaceState(null, "", "#visit=" + N.asked); // (who came on an invitation goes on it all the same)
        openSlot(was.id);
      };
      p.append(back);
    }
  };
  return {
    start: h => {
      H = h;
      ({ A, be, cap, el, keep, name, openSlot, reload, say, settling, show } = h);
    },
    page,
    settled,
    everybody,
    myName,
    // what is asked on the first page, answered
    answer: (called, me) => {
      if (!picked) show("first");
      if (called) picked.name.value = called;
      if (me) picked.me = me;
      $("book").close();
      settled();
    },
  };
})();
