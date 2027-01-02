// The page Settings in the book: who one is, the controls, sound, picture and light, the headset, several isles in one browser and files of them, which build, and what every key and button does. What a setting does is with what it is about (KNOBS, LIGHT, VIEW, VOICE, SLOTS, APP); here is only its row.
// For isles.js: SETTINGS.start({...}) before the book is opened, then SETTINGS.PAGE has what `show` draws for each of its tabs (TABS). S is asked for each time, for the save may be another one by then. leaving: nothing is kept any more, the page is on its way out; it is set here too, by "Start again".
"use strict";
const SETTINGS = (() => {
  const W = WORDS,
    N = TOGETHER,
    $ = id => document.getElementById(id);
  const { padKind } = KEYS;
  const { everybody, myName } = FIRST;
  let H, A, cap, el, keep, moreIsles, name, openSlot, pick, show; // prettier-ignore
  let heard = null; // (who tells what a button of the controller is for)
  const part = (t, ...k) => el("section", "", el("h3", "", t), ...k),
    rows = (...k) => el("div", "set", ...k.flat());
  // a key held down presses again and again, some only after a second: on what asks "Sure?" none of that counts, or it would say yes by itself
  const unheld = b => {
    b.addEventListener("keydown", e => e.repeat && e.preventDefault());
    return b;
  };
  // a double click is no answer to "Sure?" either: there has to be a moment's peace before it
  const meant = b => {
    const was = +b.dataset.sure;
    return (b.dataset.sure = Date.now()) - was > 600;
  };
  // how much light: all of it at once, or each by itself
  const light = () => {
    const box = el("div", ""),
      // (a slider isn't made anew while it is held: only the word over them is put right)
      turn = (label, k, most = 1) =>
        KNOBS.slide(label, {
          v: Math.round((LIGHT.mine[k] / most) * 100),
          says: v => (v ? v + "%" : "Off"),
          f: v => {
            LIGHT.one(k, (v / 100) * most);
            for (const b of box.querySelectorAll('[aria-labelledby="set-All-of-it"] button'))
              b.setAttribute("aria-pressed", b.textContent.toLowerCase() === LIGHT.mine.set);
          },
        }),
      one = (label, k, list) =>
        pick(label, list, String(LIGHT.mine[k]), v => {
          LIGHT.one(k, k === "tone" ? v : +v);
          keep();
          draw();
        }),
      draw = () => {
        const L = LIGHT.mine,
          at = document.activeElement && box.contains(document.activeElement) ? document.activeElement : null,
          row = at && at.parentNode.getAttribute("aria-labelledby"),
          say = at && at.textContent;
        box.replaceChildren(
          rows(
            pick(
              "All of it",
              [
                ["plain", "Plain"],
                ["soft", "Soft"],
                ["full", "Full"],
              ],
              L.set,
              v => {
                LIGHT.all(v);
                keep();
                draw();
              },
            ),
            one("Colours", "tone", [
              ["natural", "Natural"],
              ["golden", "Golden"],
              ["film", "Film"],
              ["dream", "Dream"],
              ["storm", "Cold"],
              ["old", "Old photo"],
            ]),
            turn("Glow", "glow", 2),
            turn("Sunbeams", "rays"),
            turn("Shaded corners", "ao"),
            turn("Edge light", "rim"),
            turn("Dark rim", "edge"),
            turn("Real sky light (try)", "sky"),
            turn("Film grade (try)", "film"),
          ),
        );
        if (row)
          for (const b of box.querySelectorAll('[aria-labelledby="' + row + '"] button'))
            if (b.textContent === say) b.focus();
      };
    draw();
    return box;
  };
  // a controller's buttons: what each does. Whatever is pressed is told, to see whether it is right
  const buttons = () => {
    const box = el("dl", "how"),
      told = el("p", "dim", "Press a button on it, and here is what it does."),
      said = {
        a: "Yes",
        b: H.S.padJump === "b" ? "Back, jump" : "Back, get up",
        n: H.S.padJump === "b" ? "Get up, or the third button" : "Jump, or the third button",
        w: "The second button, or the bag. In the water, dive",
        l: "Turns to the thing before that you can do here. Held, further off. In here, the tab or part before",
        r: "Turns to the next thing you can do here. Held, nearer. In here, the next tab or part",
        zl: "Looks the way you're facing. In the water and on the dragon, down",
        zr: "The second button. In the water and on the dragon, up",
        minus: "Map",
        plus: "The menu",
        l3: "The menu in a ring",
        r3: "The menu in a ring",
      },
      printed = k => ({ l3: "Left stick, pressed", r3: "Right stick, pressed" })[k] || A.padName(k),
      hears = e => {
        if (!told.isConnected) return;
        if (said[e.detail]) told.textContent = printed(e.detail) + ": " + said[e.detail] + ".";
      };
    // (Settings is drawn anew each time: the one before listens no longer)
    if (heard) document.removeEventListener("padded", heard);
    document.addEventListener("padded", (heard = hears));
    for (const [k, t] of Object.entries(said)) box.append(el("dt", "", printed(k)), el("dd", "", t));
    box.append(
      el("dt", "", "Cross"),
      el("dd", "", "Left waves, up cheers, down sits, right thinks. In here, and wherever there is something to choose, from one thing to the next, as with the left stick"), // prettier-ignore
    );
    return part("Controller", told, box);
  };
  // which controller: what is printed on it, and which button says yes
  const controller = () => {
    const set = () => {
        A.pads(padKind(), H.S.padSwap);
        keep();
      },
      to = el("button", "", "What each button does");
    to.onclick = () => show("help");
    return part(
      "Controller",
      rows(
        pick("Buttons", [["nintendo", "Nintendo"], ["xbox", "Xbox"], ["ps", "PlayStation"]], padKind(), v => ((H.S.pad = v), set())), // prettier-ignore
        pick("If yes and back are the wrong way round", [["", "They aren't"], ["1", "Swap them"]], H.S.padSwap ? "1" : "", v => ((H.S.padSwap = v ? 1 : 0), set())), // prettier-ignore
        pick("Jump with", [["", A.padName("n")], ["b", A.padName("b")]], H.S.padJump || "", v => ((H.S.padJump = v), set())), // prettier-ignore
      ),
      to,
    );
  };
  // (only where both are: ENVIRONMENT)
  const builds = () => {
    if (!ENVIRONMENT.canChoose()) return [];
    const current = ENVIRONMENT.here,
      status = el("p", "said", ""),
      sure = "Sure? A visit, an open door or an agent's line ends",
      offered = ENVIRONMENT.offered().map(e => {
        const says = e.name + (e === current ? " · Open now" : e.available ? "" : " · Not hosted yet"),
          b = unheld(el("button", "", says));
        b.disabled = e === current || !e.available;
        // (asked in the page, as wherever something ends: a controller can't answer the browser's own question)
        b.onblur = () => {
          delete b.dataset.sure;
          b.textContent = says;
        };
        b.onclick = () => {
          let over = false;
          status.textContent = "";
          ENVIRONMENT.switchTo(e.id, {
            confirm: () => {
              const was = +b.dataset.sure || 0;
              b.dataset.sure = Date.now();
              b.textContent = sure;
              // (a double click is no answer)
              return !!was && Date.now() - was > 600;
            },
            keep: () => {
              const ok = !H.leaving && keep();
              if (!ok)
                status.textContent =
                  (over ? "Your visit, open door or line to an agent has ended, but what" : "What") +
                  " you did here can't be kept just now, so this page stays open.";
              return ok;
            },
            close: () => {
              const out = !!(N.door || N.role || N.due);
              over = out || !!HARNESS.code;
              if (out) N.end();
              HARNESS.shut();
            },
            // (kept to the last: the other build may never come, stopped or without a net, and then this page plays on)
            navigate: url => {
              status.textContent = "Opening " + e.name + "…";
              location.assign(url);
            },
          });
        };
        return b;
      });
    status.setAttribute("role", "status");
    return [
      part(
        "Choose a build",
        el("p", "", "Now: " + current.name + " · " + EDITION.now().short),
        el(
          "p",
          "dim",
          "Release is the game as it is out. Shared Dev is what we are working on, and may break. Each keeps isles of its own, and friends meet only in the same one.",
        ),
        el("div", "row", ...offered),
        status,
      ),
    ];
  };
  // what does what: on a phone the touches, elsewhere the keys, and a controller's buttons for whoever has one
  const how = (t, c, L) =>
    el("section", c, el("h3", "", t), el("dl", "how", ...L.flatMap(([k, v]) => [el("dt", "", k), el("dd", "", v)])));
  // whose isles these are, which of them, and this device
  const you = p => {
    const mine = myName(),
      ml = el("label", "", "Your name");
    mine.id = "set-name";
    ml.htmlFor = mine.id;
    mine.onchange = () => {
      N.callMe(mine.value);
      mine.value = N.called;
    };
    p.append(
      part(
        "You",
        rows([ml, mine]),
        everybody("You are", H.S.me, k => {
          BECOME.be(k);
          mine.placeholder = cap(name(H.S.me));
        }),
      ),
    );
    const save = el("button", "", "Save to a file"),
      file = el("label", "file", "Open a saved file"),
      inp = el("input", "");
    inp.type = "file";
    inp.accept = ".json,application/json";
    file.append(inp);
    save.onclick = () => {
      keep();
      PRESS.save(JSON.stringify(UNREAD.whole(H.S)), "isles.json");
    };
    inp.onchange = async () => {
      try {
        const t = await inp.files[0].text(),
          q = JSON.parse(t);
        if (q.v !== 1 || !q.fish) throw 0;
        // (it is brought up to date when it opens, and goes there as it came: what isn't known here would be lost on the way. Here it is only tried)
        OLDSAVES.mend(JSON.parse(t));
        await once(() => another({ album: [], ...q }));
      } catch (e) {
        tell("That isn't a file from the isles.");
      }
    };
    const wipe = unheld(el("button", "wipe", "Start again"));
    wipe.onclick = async () => {
      if (!SLOTS.same()) return keep(); // (they are somebody else's by now: that is said)
      if (wipe.dataset.sure) {
        if (!meant(wipe)) return;
        H.leaving = true; // (nothing is kept from here on, or the old ones were back before the page is gone)
        try {
          localStorage.setItem(SLOTS.at(SLOTS.KEY), SLOTS.NEW);
          SLOTS.choose(SLOTS.on); // (and not those that another tab went over to)
          SLOTS.renew(); // (another tab that has them open is not to write the old ones back)
          localStorage.removeItem(SLOTS.at("isles.links")); // (nor is an agent of theirs to come back: harness.js)
          for (const k of ["isles.along", "isles.along.was", "isles.along.joins"]) localStorage.removeItem(SLOTS.at(k)); // (and the ones begun now don't go to other devices in their place)
          await H.album.give(SLOTS.on);
          await LOG.clear();
        } catch (e) {}
        location.reload();
      } else {
        wipe.dataset.sure = Date.now();
        wipe.textContent = "Sure? Everything here goes";
      }
    };
    const said = el("p", "said", ""),
      tell = t => (said.textContent = t),
      // (they would be left standing in the sea)
      company = () => {
        const c = N.visiting() || N.people.size > 0;
        if (c) tell("Say goodnight to your friends first.");
        return c;
      },
      another = async q => {
        const no = await moreIsles(q);
        if (no) tell(no);
      },
      more = el("button", "", "Start another"),
      slots = el("ul", "slots");
    said.setAttribute("role", "status");
    inp.addEventListener("click", () => (inp.value = "")); // (the same file twice is a change as well)
    // (once is enough: a second press comes while the page is on its way out)
    let busy = false;
    const once = async f => {
      if (busy || H.leaving || company()) return;
      busy = true;
      await f();
      busy = false;
    };
    more.onclick = () => once(another);
    // (it may be an old list: another tab has deleted these, and there are others by that number)
    const still = q => {
      const ok = SLOTS.mark(q.id) === q.mark;
      if (!ok) mooring();
      return ok;
    };
    const mooring = () =>
      slots.replaceChildren(
        ...SLOTS.list().map(q => {
          const li = el("li", q.on ? "on" : ""),
            called = q.name || (W.names[q.me] ? cap(name(q.me)) : "") || "Isles " + q.id,
            row = el("div", "row");
          if (q.on) row.append(el("b", "", "Open now"));
          else {
            const go = el("button", "", "Open"),
              off = unheld(el("button", "wipe", "Delete"));
            go.setAttribute("aria-label", "Open " + called);
            off.setAttribute("aria-label", "Delete " + called);
            go.onclick = () => once(() => still(q) && openSlot(q.id));
            off.onclick = async () => {
              if (!off.dataset.sure) {
                off.dataset.sure = Date.now();
                off.textContent = "Sure? It can't be undone";
                off.setAttribute("aria-label", "Sure? Delete " + called + ". It can't be undone");
                return;
              }
              if (!meant(off) || !still(q)) return;
              SLOTS.drop(q.id);
              await H.album.give(q.id);
              LOG.drop(q.id);
              mooring();
              more.focus();
            };
            if (!q.broken) row.append(go);
            row.append(off);
          }
          li.append(
            W.names[q.me] ? BOOK.inTurn(q.me, 96) : el("span", "face", ""),
            el(
              "div",
              "",
              el("b", "", called),
              el(
                "span",
                "dim",
                q.broken
                  ? "These can't be read"
                  : !q.begun
                    ? "Not begun yet"
                    : q.on
                      ? "Isles " + q.id
                      : "Isles " + q.id + (q.last ? ", last played " + BOOK.ago(q.last) : ""),
              ),
            ),
            row,
          );
          return li;
        }),
      );
    mooring();
    p.append(
      part(
        "Your isles",
        el(
          "p",
          "dim",
          H.kept
            ? "Everything is kept in this browser as you go. You can have several isles here, each a game of its own with its own link for friends. A file takes one to another browser, and opens as isles of its own beside these."
            : "This browser won't keep anything for this page, so save to a file before you close it.",
        ),
        slots,
        el("div", "row", more, file, save, ...ALONG.part(), wipe, ...EVENING.part(), ...ARRIVAL.part()),
        said,
      ),
      ...(L => (L.length ? [part("This device", rows(...L))] : []))(APP.rows(el, pick, keep)),
      ...builds(),
    );
  };
  const controls = p =>
    p.append(
      part(
        "Controls",
        rows(
          pick("Play with", [["", "By itself"], ["mouse", "Mouse and keys"], ["touch", "Touch"]], HANDS.mine, v => HANDS.set(v)), // prettier-ignore
        ),
        el("p", "dim", "By itself it goes by what you use: touch the screen and the thumb buttons come, move the mouse and they go. To look round, hold the right button of the mouse, or use two fingers on the trackpad."),
      ), // prettier-ignore
      part(
        "Getting about",
        rows(
          pick(
            "Running",
            [
              ["", "On"],
              ["walk", "Off"],
            ],
            H.S.run || "",
            v => {
              H.S.run = v;
              keep();
            },
          ),
        ),
        el("p", "dim", APP.touch ? "Off, a firm push of the stick runs." : "Hold Shift for the other of the two."),
        rows(
          pick(APP.touch ? "Tap to go there" : "Click to go there", [["", "On"], ["off", "Off"]], H.S.stroll || "", v => {
            H.S.stroll = v;
            STROLL.stop();
            keep();
          }), // prettier-ignore
        ),
        el(
          "p",
          "dim",
          APP.touch
            ? "Off, a tap on the ground jumps."
            : "Off, a click on the ground does nothing. People, boats and things can still be clicked.",
        ),
      ),
      part(
        "From where you see",
        rows(
          pick("View", VIEW.NAMES.map(v => [v, VIEW.SAYS[v]]), VIEW.how, v => VIEW.set(v, true)), // prettier-ignore
          pick(
            "Your own eyes see",
            [
              ["narrow", "Narrow"],
              ["", "Normal"],
              ["wide", "Wide"],
            ],
            H.S.sight || "",
            v => {
              H.S.sight = v;
              keep();
            },
          ),
        ),
        // (only where there is a headset. It wants the player's own press, and the book out of the way)
        ...(HEADSET.there
          ? [
              (() => {
                const b = el("button", "", "Put on the headset");
                b.type = "button";
                b.id = "visor";
                b.onclick = () => ($("book").close(), HEADSET.toggle());
                return b;
              })(),
              rows(
                // (measured by itself; whoever says how tall they are is believed)
                pick("You are this tall", [["", "Measure me"], ...[150, 160, 170, 180, 190, 200].map(v => [String(v), v + " cm"])], String(H.S.vrTall || ""), v => ((H.S.vrTall = +v || 0), keep(), HEADSET.measure())), // prettier-ignore
                pick("Match me by", [["", "My height"], ["arms", "My arms"]], H.S.vrBy || "", v => ((H.S.vrBy = v), keep(), HEADSET.measure())), // prettier-ignore
                pick("How large you feel", [["0.6", "Much smaller"], ["0.7", "Smaller"], ["", "As it comes"], ["1", "Larger"], ["1.15", "Much larger"]], String(H.S.vrSize || ""), v => ((H.S.vrSize = +v || 0), keep(), HEADSET.measure())), // prettier-ignore
                pick("Hand gestures move your face", GESTURE.HOW, H.S.vrFace || "", v => ((H.S.vrFace = v), keep())), // prettier-ignore
                pick("Lines out of your hands", [["", "When you point"], ["at", "Only at things"], ["all", "Always"]], H.S.vrLine || "", v => ((H.S.vrLine = v), keep())), // prettier-ignore
                pick("On the monitor", [["", "Nothing"], ["on", "What I see"]], H.S.vrShow === "on" ? "on" : "", v => ((H.S.vrShow = v), keep())), // prettier-ignore
                pick("Other programs (OSC)", [["", "Off"], ["1", "On"]], String(H.S.osc || ""), v => ((H.S.osc = +v || 0), keep())), // prettier-ignore
                pick("Body trackers", [["", "Off"], ["1", "On"]], String(H.S.vrBody || ""), v => ((H.S.vrBody = +v || 0), keep())), // prettier-ignore
                pick("Sharpness in there", [["", "By itself"], ["1", "Full"], ["0.8", "80%"], ["0.65", "65%"]], String(H.S.vrFine || ""), v => ((H.S.vrFine = +v || 0), keep())), // prettier-ignore
                pick("Glow and blur in there", [["", "Off"], ["1", "On"]], String(H.S.vrGlow || ""), v => ((H.S.vrGlow = +v || 0), keep())), // prettier-ignore
              ),
            ]
          : []),
        el(
          "p",
          "dim",
          "Q goes from one to the next, and so does coming nearer than the nearest. Through your own eyes the mouse looks round by itself; Escape lets go of it.",
        ),
      ),
      ...(APP.touch
        ? []
        : [
            part(
              "Mouse and trackpad",
              rows(
                pick(
                  "Scrolling",
                  [
                    ["", "Automatic"],
                    ["turn", "Looks round"],
                    ["zoom", "Zooms"],
                  ],
                  H.S.scroll || "",
                  v => {
                    H.S.scroll = A.st.scroll = v;
                    keep();
                  },
                ),
              ),
            ),
          ]),
      controller(),
    );
  const picture = p =>
    p.append(
      part("Graphics", ...KNOBS.picture(el, pick, rows)),
      part("Light", el("p", "dim", "Plain is the easiest on a phone or an old computer."), light()),
      part(
        "Picture",
        rows(
          MINIMAP.there ? pick("Small map", [["1", "On"], ["0", "Off"]], MINIMAP.on ? "1" : "0", v => MINIMAP.set(v === "1")) : [], // prettier-ignore
          pick(
            "Drawn",
            [
              ["0", "As it is"],
              ["1", "Retro sprites"],
            ],
            RETRO.on ? "1" : "0",
            v => {
              RETRO.set(v === "1");
              for (const b of document.querySelectorAll('[aria-labelledby="set-Dots"] button'))
                b.setAttribute(
                  "aria-pressed",
                  b.textContent === { 216: "Chunky", 360: "Pixelly", 540: "Normal", 1080: "Smooth" }[H.S.dots],
                );
              keep();
            },
          ),
          pick(
            "Dots",
            [
              ["216", "Chunky"],
              ["360", "Pixelly"],
              ["540", "Normal"],
              ["1080", "Smooth"],
            ],
            String(H.S.dots),
            v => {
              H.S.dots = +v;
              $("dots").value = v;
              keep();
            },
          ),
          pick(
            "Outlines",
            [
              ["0", "None"],
              ["0.5", "Soft"],
              ["1", "Bold"],
            ],
            String(H.S.ink),
            v => {
              H.S.ink = +v;
              keep();
            },
          ),
        ),
      ),
      wall(),
    );
  const wall = () =>
    part(
      "Wallpaper",
      el("p", "dim", "The isles as a picture to leave on, with nothing over it. They go round by themselves, at the hour it is where you are."),
      rows(...TELEVISION.rows(el)),
    ); // prettier-ignore
  const sound = p =>
    p.append(
      part("Sound", KNOBS.sound(pick, rows)),
      part("Your voice", KNOBS.voice(), KNOBS.hint()),
      VOICE.settings(part, rows, pick),
    );
  const world = p =>
    p.append(
      part(
        "The isles",
        rows(
          pick(
            "The hour",
            [
              ["real", "As outside"],
              ["quick", "15-minute days"],
            ],
            H.S.clock,
            v => {
              H.S.clock = v;
              DAYTIME.due();
              keep();
            },
          ),
          pick(
            "Close-ups",
            [
              ["1", "When something happens"],
              ["0", "Never"],
            ],
            String(H.S.closeups === 0 ? 0 : 1),
            v => {
              H.S.closeups = +v;
              keep();
            },
          ),
          pick(
            "Weather",
            [
              ["1", "Comes and goes"],
              ["0", "Always fair"],
            ],
            String(H.S.weather === 0 ? 0 : 1),
            v => {
              H.S.weather = +v;
              keep();
            },
          ),
          pick(
            "Winter",
            [
              ["0", "Off"],
              ["2", "In midwinter"],
              ["1", "All year"],
            ],
            String(H.S.winter > 0 ? H.S.winter : 0),
            v => {
              H.S.winter = +v;
              keep();
              // (the land is built with it or without it)
              if (!N.people.size) location.reload();
            },
          ),
        ),
      ),
    );
  // the way out first, then what does what, for whatever is in one's hands just now
  const help = p => {
    const writes = el("button", "", "Write to us"),
      home = el("button", "", "Take me home"),
      pad = buttons(),
      // (what each does: KEYS and input in headset.js)
      visor = how("Headset", "keys", [
        ["Left stick", "Walk. All the way, run"],
        ["Right stick", "Turn. Over a page, roll it"],
        ["Either, pressed", "A menu in a ring: poses, things to hold, music, the mirror"],
        ["Left hand, held up", "What you can do here, and the pages of the book. Point at it with the other"],
        ["Trigger", "What that hand points at. At nothing: what there is to do"],
        ["Grip", "Take hold, and let go or throw"],
        ["A", "Jump. In the water, up"],
        ["B", "The second thing there is to do. Over a page, back. In the water, down"],
        ["X", "The third"],
        ["Y", "The map, and away with it. At chess, at cards, in a rowing race and behind the camera: leave"],
        ["Open hand, held up", "Somebody who stands before you puts theirs up to it. To and fro, it is a wave"],
      ]),
      padded = document.body.classList.contains("padded");
    writes.onclick = () => show("feedback");
    home.onclick = () => ($("book").close(), HOMEWARD.go());
    p.append(
      part(
        "Stuck?",
        el("p", "", "If there's no way out of where you are, go home from here. It's in the smiley menu too."),
        home,
      ),
      ...(HEADSET.on ? [visor] : []),
      ...(padded ? [pad] : []),
      how("Touch", "touches", [
        [
          "Tap",
          STROLL.wanted
            ? "Go there, or do what there is to do with whom you touch"
            : "Jump, or do what there is to do with whom you touch",
        ],
        ...(STROLL.wanted ? [["Tap twice", "Jump"]] : []),
        ["Stick", "Go and steer. A small push walks"],
        ["Drag", "Look round"],
        ["Pinch", "Nearer and further"],
        ["The smile", "What you can always do: wave, sit or lie down, a photo, music, go home"],
        ["▲  ▼", "In the water: come up and dive. Wade in deep to swim"],
      ]),
      how("Keys", "keys", [
        [
          "Click",
          (STROLL.wanted ? "Go there. On" : "On") + " somebody near, a boat or the dragon: what their button says",
        ],
        ["W A S D", "Go and steer, or the arrows"],
        ["Shift", "Walk instead of running. At sea and on the dragon: hurry"],
        ["Space", "Jump"],
        ["C", "What you can always do: wave, sit or lie down, a photo, music. In the water: dive"],
        ["Space", "In the water: come up. Wade in deep to swim"],
        ["E  F  R", "What the button with that letter says. It changes with where you are"],
        ["R", "Where no button has that letter, or held: a menu in a ring, with poses, moods, the camera and the book"],
        ["X", "More: what else there is to do here. While it is open each number stays with its line"],
        ["G", "Call the dragon, once she knows you"],
        ["J  M", "Journal, map"],
        ["H", "This page"],
        ["L", "The small map, on or off"],
        ["I", "Bag"],
        ["B", "Put things out"],
        ["P", "The camera"],
        ["V", "The spyglass"],
        ["Q", "Change the view"],
        ["1 to 8", "Wave, cheer, sit, think, nap, dance, laugh, flex"],
        ["9", "Music: pick a tune and an instrument"],
        ["T", "Talk, with friends over"],
        ["N", "Speak, with friends over"],
        ["Esc", "Close what is open"],
      ]),
      how("Trackpad", "keys", [
        ["Two fingers", "Look round"],
        ["Pinch", "Nearer and further"],
      ]),
      how("Mouse", "keys", [
        ["Right button", "Hold it and move: look round"],
        ["Wheel", "Nearer and further"],
      ]),
      ...(padded ? [] : [pad]),
      ...(HEADSET.there && !HEADSET.on ? [visor] : []),
      ...(FEEDBACK.open
        ? [
            part(
              "Feedback",
              el("p", "dim", "Something broken, an idea, something you like: tell those who make the game."),
              writes,
            ),
          ]
        : []),
      part("Developer mode and the log", ...PANEL.part(pick)),
      el("p", "dim", EDITION.now().long),
    );
  };
  // its pages, in the order of their tabs
  const TABS = {
      set: "You",
      controls: "Controls",
      picture: "Picture",
      sound: "Sound",
      world: "The isles",
      help: "Help",
    },
    PAGE = { set: you, controls, picture, sound, world, help };
  return {
    start(h) {
      H = h;
      ({ A, cap, el, keep, moreIsles, name, openSlot, pick, show } = h); // prettier-ignore
    },
    TABS,
    PAGE,
  };
})();
