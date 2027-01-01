// A routine: what somebody does by themselves for a good while, such as fishing for an hour, written down beforehand as a plan. The game goes through the plan step by step, with no agent and no player there, for as long as it says. A plan is data and never code: it can be read whole before it begins, does nothing its body may not do at that moment, and always ends.
// Three layers, each called only when the one below can't settle it:
//   the plan    go, do, say, wait, until, repeat, if. What goes wrong is tried again, and then from the last place it went to
//   reflexes    `when` something happens, or so many times, or not at all for so long, `then` something is done in the same moment
//   a mind      a reflex whose `then` is "ask" stops the steps and hands everything over (`brief`): what it is for, how it stands, what was done and came of it, what was tried, what set it off. Whoever answers goes on from there. If nobody does, it looks after itself
// The body remembers (`past`, kept in the save by the plan's name): how often it has done this and for how long, how long a catch usually takes, what whoever thought for it noted, and which answer helped when it was stuck. So it knows by itself how long is too long, and what has helped before it tries again by itself before it asks anybody: whoever thinks is needed less often the longer somebody does a thing.
// Nothing goes faster for being done like this: it takes the time it would take the player, with the same rod and the same fish.
// The clock is the game's own (`tick`): while the isles stand still, so does all of this.
//   ROUTINE.read(plan, knows)   {no: what is wrong with it} or {plan}, made whole
//   ROUTINE.over(R, body)       R is a body's reflex (reflex.js), and what comes back is used in its place, with this laid over it: {begin, answer, end, pause, yield, displaced, brief, status, going, state, resume} as well. body:
//     id(), who(), act(word, rest, done)   does it; done({ok, text}) once it is over. halt() leaves off on the way
//     rest()   puts the rod away, true once none is out
//     knows(word, rest)   what is wrong with it, or "".  near(name)   as for a reflex.  is(what)   whether it is dark, light, wet or dry
//     idle(kind)   why it can't come to a bite or a catch at all just now, or "".  past(name)   what it remembers of a plan called that, an object of its own to write to
//     look()   how things are.  tell(text), wake(why)   for whoever thinks for it.  over(text)   it has ended.  changed()
//   ROUTINE.mind(f)             f(handover) is called whenever a body asks: {who, why, text, look}. It gives back, or promises, {what, note, plan}, or nothing. -> a function that takes it away again
//   ROUTINE.PLANS               a few that are ready. .all()   those under way
//   ROUTINE.send(id, plan)      has somebody of the player's begin one, or whoever plays themself, with nobody thinking for them. -> {ok, text}. .of(id)   what they have, or null. .part(id)   its part of a page
//   ROUTINE.past(id, name), .save(id, state)   what lies in the save, S.routines: {id: {past: {name: ...}, now}}. now is gone on with when the page is loaded again
// feet.js and seat.js call `over`, eidolons.js and watch.js show it, isles.js calls start and tick. Author: Chaz's side.
"use strict";
const ROUTINE = (() => {
  const EVENTS = {
      bite: "something bites",
      catch: "something is caught",
      speech: "a player speaks",
      wave: "somebody waves",
      near: "somebody comes near",
      fail: "a step fails again and again",
    },
    IS = ["dark", "light", "wet", "dry"],
    DEEP = 4,
    STEPS = 40,
    LONGEST = 720, // minutes
    GAP = 0.4, // (between two steps)
    WALK = 240, // (so long may one be on the way somewhere)
    PATIENCE = 90,
    ASKS = 12, // (in an hour. Whoever thinks costs something)
    TALK = 4, // (so often may it speak in a minute)
    KEPT = 200,
    HELD = 300, // (so long has an answer to hold for the body to trust it another time)
    ENOUGH = 8, // (so many catches, and it knows how long one takes)
    BEFORE = "Nobody has said yet what it is for.",
    q = s => JSON.stringify(String(s)),
    cap = s => s.replace(/^./, c => c.toUpperCase()),
    num = (v, low, high, usual) => (typeof v === "number" && v === v ? Math.max(low, Math.min(high, v)) : usual),
    words = (v, n) => (typeof v === "string" ? v.trim().replace(/\s+/g, " ").slice(0, n) : ""),
    clock = s => {
      const m = Math.floor(s / 60);
      return m + ":" + String(Math.floor(s % 60)).padStart(2, "0");
    },
    long = s => (s < 90 ? Math.round(s) + " seconds" : Math.round(s / 60) + " minutes");

  // ---- reading a plan
  class Wrong extends Error {}
  const wrong = t => {
    throw new Wrong(t);
  };
  // what is waited for: {kind, name, not}
  const event = t => {
    const s = words(t, 80),
      not = /^no\s+/i.test(s),
      w = s.replace(/^no\s+/i, ""),
      kind = w.split(" ")[0].toLowerCase(),
      name = w.slice(kind.length).trim();
    if (!Object.hasOwn(EVENTS, kind) || (name && kind !== "near") || (not && !/^(bite|catch|speech)$/.test(kind)))
      wrong(q(s) + " can't be waited for. There are: " + Object.keys(EVENTS).join(", ") + ", near with a name, and no bite, no catch or no speech."); // prettier-ignore
    return { kind, name, not, text: (not ? "no " : "") + kind + (name ? " " + name : "") };
  };
  const steps = (L, knows, deep, n) => {
    if (!Array.isArray(L) || !L.length) wrong("steps have to be a list with something in it.");
    if (deep > DEEP) wrong("That goes too deep: " + DEEP + " lists in each other at most.");
    return L.map(s => {
      if (++n.n > STEPS) wrong("That is too long: " + STEPS + " steps at most.");
      if (!s || typeof s !== "object" || Array.isArray(s)) wrong('Each step is an object, such as {"go": "dock"}.');
      const kinds = ["go", "do", "say", "wait", "until", "repeat", "if"].filter(k => Object.hasOwn(s, k));
      // (a repeat without a number goes on until the time is up)
      if (!kinds.length && Object.hasOwn(s, "steps")) return { repeat: 0, steps: steps(s.steps, knows, deep + 1, n) };
      if (kinds.length !== 1) wrong("Each step is one of go, do, say, wait, until, repeat and if, and this isn't: " + JSON.stringify(s).slice(0, 80)); // prettier-ignore
      const k = kinds[0];
      if (k === "repeat") return { repeat: Math.round(num(s.repeat, 0, 1000, 0)), steps: steps(s.steps, knows, deep + 1, n) }; // prettier-ignore
      if (k === "wait") return { wait: num(s.wait, 1, 3600, 10) };
      if (k === "until") {
        const e = event(s.until);
        if (e.not || e.kind === "fail") wrong("until waits for something that happens, and " + q(e.text) + " belongs in reflexes."); // prettier-ignore
        // (without seconds the body goes by what it remembers)
        return { until: e.text, ...(s.seconds === undefined ? {} : { seconds: num(s.seconds, 1, 3600, 60) }) };
      }
      if (k === "if") {
        if (!IS.includes(s.if)) wrong("if knows " + IS.join(", ") + ".");
        return { if: s.if, steps: steps(s.steps, knows, deep + 1, n), ...(s.else ? { else: steps(s.else, knows, deep + 1, n) } : {}) }; // prettier-ignore
      }
      const rest = words(s[k], 120);
      if (!rest) wrong(k + " needs something after it.");
      const oops = knows(k, rest);
      if (oops) wrong(k + " " + q(rest) + ": " + oops);
      return { [k]: rest, ...(k === "go" && s.run === true ? { run: true } : {}) };
    });
  };
  const THEN = ["ask", "pull", "do", "go", "say", "skip", "end"];
  const read = (plan, knows = () => "") => {
    try {
      let p = plan;
      if (typeof p === "string") {
        if (p.length > 12000) wrong("That plan is too long.");
        try {
          p = JSON.parse(p);
        } catch (e) {
          wrong("The plan has to be JSON: " + e.message);
        }
      }
      if (!p || typeof p !== "object" || Array.isArray(p)) wrong("The plan has to be an object with steps.");
      const reflexes = p.reflexes === undefined ? [] : p.reflexes;
      if (!Array.isArray(reflexes) || reflexes.length > 12) wrong("reflexes is a list of twelve at most.");
      const R = reflexes.map(r => {
        if (!r || typeof r !== "object") wrong("Each reflex is an object with when and then.");
        const e = event(r.when),
          then = words(r.then, 130) || "ask",
          w = then.split(" ")[0].toLowerCase(),
          rest = then.slice(w.length).trim();
        if (!THEN.includes(w) || !rest === ["do", "go", "say"].includes(w))
          wrong("then is ask, pull, skip or end, or do, go or say with what comes after it, and not " + q(then) + ".");
        const oops = /^(pull|do|go|say)$/.test(w) ? knows(w, rest) : "";
        if (oops) wrong(q(then) + ": " + oops);
        // (what sets off what it does itself would never stop)
        if (e.kind === "fail" && /^(do|go|say|pull)$/.test(w)) wrong("After fail there is ask, skip or end.");
        return { when: e.text, then, ...(e.not ? (r.seconds === undefined ? {} : { seconds: num(r.seconds, 10, 7200, 300) }) : { times: Math.round(num(r.times, 1, 1000, 1)), ...(r.within ? { within: num(r.within, 1, 7200, 60) } : {}) }) }; // prettier-ignore
      });
      if (!R.some(r => r.when === "fail")) R.push({ when: "fail", times: 1, then: "ask" });
      return {
        plan: {
          name: words(p.name, 60) || "A routine",
          ...(words(p.why, 300) ? { why: words(p.why, 300) } : {}),
          minutes: num(p.minutes, 1, LONGEST, 30),
          steps: steps(p.steps, knows, 1, { n: 0 }),
          reflexes: R,
        },
      };
    } catch (e) {
      if (e instanceof Wrong) return { no: e.message };
      throw e;
    }
  };
  const said = s =>
    s.repeat !== undefined
      ? "repeat"
      : ["go", "do", "say", "until", "if"].filter(k => s[k]).map(k => k + " " + s[k])[0] || "wait " + s.wait;

  // ---- one body's
  const running = new Set(),
    minds = new Set();
  const over = (R, body) => {
    let run = null,
      news = "",
      last = "";
    const copy = L => L.map(f => ({ ...f }));
    // what happened, a line for each, as in tools/eigen: who did what, what came of it, and because of what
    const rec = (who, did, more = {}, because = run.cause) => {
      const id = ++run.n,
        e = { v: 2, id, at: Math.round(run.t), who, did, ...more, ...(because ? { because: [because] } : { root: "begun" }) }; // prettier-ignore
      run.log.push(e);
      if (run.log.length > KEPT) run.log.shift();
      return id;
    };
    // ---- what it remembers of doing this
    const past = name => {
      const p = body.past(name || run.plan.name);
      if (!p.n)
        Object.assign(p, { v: 1, runs: 0, secs: 0, n: {}, gap: { n: 0, mean: 0, sq: 0 }, knows: {}, notes: [] });
      return p;
    };
    // how long is too long to wait for a catch: far beyond what it usually was
    const patience = (kind, usual) => {
      const g = past().gap;
      return kind === "catch" && g.n >= ENOUGH
        ? Math.max(45, Math.min(1800, g.mean + 4 * Math.sqrt(g.sq / g.n)))
        : usual;
    };
    const caught = () => {
      const p = past(),
        g = p.gap,
        d = run.t - run.from;
      run.from = run.t;
      if (d <= 0) return;
      // (what was long ago counts for less and less: the sea, the rod and the fish change)
      g.n = Math.min(200, g.n + 1);
      const by = d - g.mean;
      g.mean += by / g.n;
      g.sq += by * (d - g.mean) - (g.n === 200 ? g.sq / g.n : 0);
    };
    const remembers = () => {
      const p = past(),
        K = Object.entries(p.knows).filter(([, k]) => k.held);
      if (!p.runs && !p.notes.length && !K.length) return "";
      return [
        "What your body remembers of " + q(run.plan.name) + ": done " + p.runs + (p.runs === 1 ? " time" : " times") + " before, " + long(p.secs) + " in all" + (p.n.catch ? ", " + p.n.catch + " caught" : "") + (p.gap.n >= ENOUGH ? ", one about every " + long(p.gap.mean) : "") + ".", // prettier-ignore
        ...K.map(([k, v]) => "- When " + k + ", " + q(v.what) + " helped (" + v.held + (v.held === 1 ? " time" : " times") + ")" + (v.note ? ": " + v.note : "") + "."), // prettier-ignore
        ...p.notes.map(t => "- A note: " + t),
      ].join("\n");
    };
    // the same trouble by another name: what it was at, and what set it off
    const trouble = w => (w.e.kind === "fail" || w.e.not ? w.r.when + " at " + q(where()) : "");
    const trust = held => {
      const y = run && run.tried;
      if (!y) return;
      const k = past().knows[y.key];
      run.tried = null;
      if (k) held ? k.held++ : k.not++;
    };
    const top = plan => [{ L: plan.steps, i: 0, k: "", left: 1 }];
    const start = (plan, was) => {
      run = {
        plan,
        t: 0,
        n: 0,
        cause: 0,
        log: [],
        notes: [],
        count: {},
        left: {}, // (how often a repeat is still to be gone through, by where it stands)
        fails: {},
        ...was,
        most: plan.minutes * 60,
        stack: top(plan),
        anchor: top(plan),
        now: null,
        rest: 0,
        ask: null,
        pause: null,
        asked: [],
        alone: 0,
        ear: 0,
        said: [], // (when it spoke, in the last minute)
        from: (was && was.t) || 0, // (when the wait for the next catch began)
        tried: null, // {key, t}: the answer that is on trial
      };
      run.when = plan.reflexes.map(r => ({ r, e: event(r.when), hits: [], since: run.t, near: null, was: [] }));
      for (const w of run.when) if (w.e.kind === "near") w.near = body.near(w.e.name);
      running.add(P);
    };
    // from the last place it went to, with what was repeated already still counted
    const anew = () => {
      run.stack = copy(run.anchor);
      run.now = null;
      run.rest = 1;
    };
    const drop = () => {
      const n = run.now;
      run.now = null;
      if (n && n.busy) body.halt();
    };
    const finish = why => {
      if (!run) return;
      const r = run,
        p = past();
      if (r.tried && r.t - r.tried.t > HELD / 3) trust(true);
      drop();
      p.runs++;
      p.secs += Math.round(r.t - (r.before || 0));
      rec("the body", "ends", { said: why });
      last = q(r.plan.name) + " has ended after " + long(r.t) + ": " + why + counted(r);
      run = null;
      running.delete(P);
      save(body.id(), null);
      body.tell(cap(last));
      news = "your routine has ended";
      body.wake(news);
      body.over(last);
      body.changed();
    };
    const counted = r => (r.count.catch ? " Caught: " + r.count.catch + "." : "");

    // ---- the steps
    const advance = () => {
      for (let n = 0; n < 50; n++) {
        const f = run.stack[run.stack.length - 1];
        if (!f) return finish("All of it is done.");
        if (f.i >= f.L.length) {
          if (f.left !== 1) {
            f.i = 0;
            if (f.left) run.left[f.k] = --f.left;
            // (one round takes a moment, whatever is in it)
            run.rest = GAP;
            return;
          }
          delete run.left[f.k];
          run.stack.pop();
          if (run.stack.length) run.stack[run.stack.length - 1].i++;
          continue;
        }
        const s = f.L[f.i],
          k = f.k + "." + f.i;
        if (s.repeat !== undefined) {
          const left = run.left[k] ?? s.repeat;
          run.stack.push({ L: s.steps, i: 0, k, left });
          continue;
        }
        if (s.if) {
          const L = body.is(s.if) ? s.steps : s.else;
          if (L) run.stack.push({ L, i: 0, k: k + (L === s.steps ? "a" : "b"), left: 1 });
          else f.i++;
          continue;
        }
        if (s.go) run.anchor = copy(run.stack);
        return begin(s, k);
      }
      run.rest = GAP;
    };
    // (friends who are over hear it as well: no more than so often in a minute)
    const speaks = () => {
      run.said = run.said.filter(t => run.t - t < 60);
      return run.said.length < TALK && !!run.said.push(run.t);
    };
    const begin = (s, k, extra) => {
      if (s.say && !speaks()) return void (run.rest = extra ? GAP : 5);
      const n = (run.now = { s, k, t: 0, res: null, busy: false, extra });
      // (the time on the way to the water is none that a fish took)
      if (s.do) run.from = run.t;
      n.id = rec(body.who(), said(s).split(" ")[0], { on: said(s).split(" ").slice(1).join(" ") });
      const w = ["go", "do", "say", "pull"].find(w => s[w]);
      if (!w) return;
      n.busy = true;
      body.act(w, s[w], r => {
        n.res = n.res || r;
        n.busy = false;
      }, !!s.run); // prettier-ignore
    };
    const done = text => {
      const { s, k, id, extra } = run.now;
      run.cause = rec("the world", "answers", { ok: true, said: text }, id);
      run.now = null;
      run.rest = GAP;
      // (something a reflex did in between: then on from the last place)
      if (extra) return anew();
      delete run.fails[k];
      if (s.until || s.do) run.alone = 0;
      run.stack[run.stack.length - 1].i++;
    };
    const failed = text => {
      const { k, id, extra } = run.now;
      drop();
      run.cause = rec("the world", "answers", { ok: false, said: text }, id);
      if (extra) return anew();
      const n = (run.fails[k] = (run.fails[k] || 0) + 1);
      body.changed();
      // the same once more, then from the last place it went to, and then it is for somebody who thinks
      if (n === 1) run.rest = 3;
      else if (n === 2) {
        anew();
        run.rest = 6;
      } else {
        run.fails[k] = 1;
        if (!felt("fail", text)) anew();
      }
    };
    const work = dt => {
      if ((run.rest -= dt) > 0) return;
      const n = run.now;
      if (!n) return advance();
      n.t += dt;
      const { s } = n;
      if (s.wait) return void (n.t >= s.wait && done("Time has gone by."));
      if (s.until) {
        if (n.hit) return done(cap(n.hit) + ".");
        const kind = event(s.until).kind,
          no = body.idle(kind),
          most = s.seconds || patience(kind, kind === "catch" ? 180 : 60);
        if (no) failed(no);
        else if (n.t > most) failed("In " + long(most) + " it never came to it: " + s.until + ".");
        return;
      }
      if (n.res) return n.res.ok ? done(n.res.text) : failed(n.res.text);
      if (n.t > WALK) failed("It took longer than " + long(WALK) + ".");
    };

    // everything stands still, reflexes too, until somebody says go on: no time goes by for it, and no rod is out
    const HOLD = "Everything is paused, until somebody says go on.";
    const hold = () => {
      drop();
      run.ask = null;
      run.pause = { t: Infinity, why: HOLD };
      run.held = { out: true, t: 0 };
      // (what is on trial has neither held nor failed)
      run.tried = null;
    };
    // what the body goes on doing by itself while it waits for an answer, in words, or ""
    const goesOn = () =>
      run.ask && run.when.some(w => w.e.kind === "bite" && !w.e.not && w.r.then === "pull") && !body.idle("bite")
        ? "still pulling on bites"
        : "";

    // ---- what happens, and what is done about it at once. -> whether a reflex took it
    const fire = (w, why) => {
      w.hits = [];
      w.since = run.t;
      const [word] = w.r.then.split(" "),
        rest = w.r.then.slice(word.length).trim(),
        id = rec("the body", "feels", { on: w.r.when, said: why });
      run.cause = id;
      if (word === "ask") return void ask(w, why);
      if (word === "end") return finish("As it was to: " + why + ".");
      if (word === "skip") {
        // (past the innermost step it is at. What is under way is left off)
        drop();
        const f = run.stack[run.stack.length - 1];
        if (f) f.i++;
        run.rest = GAP;
        return;
      }
      // a pull and a word don't get in the way of anything
      if (word === "pull" || word === "say") {
        if (word === "say" && !speaks()) return;
        body.act(word, rest, r => run && rec("the world", "answers", { ok: r.ok, said: r.text }, rec(body.who(), word, { on: rest }, id))); // prettier-ignore
        return;
      }
      if (run.ask || run.pause) return;
      drop();
      begin({ [word]: rest }, "reflex", true);
    };
    const felt = (kind, text) => {
      if (!run) return false;
      run.count[kind] = (run.count[kind] || 0) + 1;
      const n = run.now;
      if (n && n.s.until && event(n.s.until).kind === kind && kind !== "near") n.hit = EVENTS[kind];
      const total = past().n;
      total[kind] = (total[kind] || 0) + 1;
      if (kind === "catch") caught();
      if (kind === "catch") run.cause = rec("the world", "happens", { on: "catch", said: text || EVENTS.catch });
      let took = false;
      if (run.held) return false;
      for (const w of run.when) {
        if (w.e.kind !== kind || kind === "near") continue;
        if (w.e.not) {
          w.since = run.t;
          continue;
        }
        w.hits.push(run.t);
        if (w.r.within) w.hits = w.hits.filter(t => run.t - t <= w.r.within);
        if (w.hits.length < w.r.times) continue;
        took = true;
        fire(w, (w.r.times > 1 ? w.r.times + " times: " : "") + (text || EVENTS[kind]));
        if (!run) break;
      }
      if (run) body.changed();
      return took;
    };
    const notice = () => {
      const n = run.now;
      if (n && n.s.until && /^near/.test(n.s.until)) {
        n.near = n.near || body.near(event(n.s.until).name);
        if (n.near.no) n.t = Infinity;
        else if (n.near.f().length) n.hit = EVENTS.near;
      }
      for (const w of run.when) {
        const most = w.e.not && (w.r.seconds || patience(w.e.kind, 300));
        if (w.e.not && run.t - w.since > most) fire(w, w.r.when + " in " + long(most));
        else if (w.near && !w.near.no) {
          const L = w.near.f(),
            fresh = L.some(b => !w.was.includes(b));
          w.was = L;
          if (fresh && ++run.count.near !== 0) {
            w.hits.push(run.t);
            if (w.r.within) w.hits = w.hits.filter(t => run.t - t <= w.r.within);
            if (w.hits.length >= w.r.times) fire(w, w.e.name ? q(w.e.name) + " is near" : "a player comes near");
          }
        }
        if (!run) return;
      }
    };

    // ---- asking somebody who thinks
    const ask = (w, why) => {
      run.asked = run.asked.filter(t => run.t - t < 3600);
      if (run.ask) return;
      const key = trouble(w),
        k = key && Object.hasOwn(past().knows, key) ? past().knows[key] : null,
        again = !!run.tried && run.tried.key === key;
      if (again) trust(false);
      // it has been here before, and knows what helped: nobody has to be asked
      if (k && !again && k.held > k.not) {
        rec("the body", "remembers", { on: k.what, said: "It helped before, when " + key + "." });
        run.tried = { key, t: run.t };
        return act(k.what);
      }
      if (run.asked.length >= ASKS) return alone(w.e.kind === "fail");
      run.asked.push(run.t);
      const a = (run.ask = { why, t: 0, fail: w.e.kind === "fail", id: run.cause, key });
      past().n.ask = (past().n.ask || 0) + 1;
      news = "your routine needs you: " + why.replace(/\.$/, "");
      body.tell("Your routine has stopped and asks for you: " + why);
      body.wake(news);
      body.changed();
      const h = { who: body.who(), why, text: brief().join("\n"), look: body.look() };
      for (const f of [...minds])
        Promise.resolve()
          .then(() => f(h))
          .then(r => {
            // (the first answer counts, and one that comes too late for this doesn't)
            if (r && run && run.ask === a) answer(r);
          })
          .catch(e => console.warn("isles routine: whoever was asked stumbled", e));
    };
    // nobody has answered: what can go on goes on, and what can't is tried again after a while, later each time
    const alone = fail => {
      run.ask = null;
      rec("the body", "decides", { said: "nobody answered" });
      if (fail) {
        run.alone++;
        run.pause = { t: Math.min(600, 45 * Math.pow(2, run.alone - 1)), why: "It rests for a while and then tries once more." }; // prettier-ignore
      }
      body.changed();
    };
    const no = text => ({ ok: false, text }),
      yes = text => ({ ok: true, text });
    // what: go on, again, skip, pause, end, or begin with a plan. note: what whoever is asked next ought to know
    const answer = ({ what = "", note, plan }) => {
      const w = String(what).trim().toLowerCase() || (plan ? "begin" : "go on");
      if (w === "begin") return begins(plan, note);
      if (!run) return no("No routine is under way. Begin one, with a plan.");
      if (!["go on", "again", "skip", "pause", "end"].includes(w)) return no("Answer with go on, again, skip, pause, end, or begin with a plan."); // prettier-ignore
      jot(note);
      run.cause = rec("a mind", "answers", { on: w, ...(words(note, 300) ? { said: words(note, 300) } : {}) }, run.ask ? run.ask.id : run.cause); // prettier-ignore
      if (w === "pause") {
        hold();
        news = "";
        body.changed();
        return yes(HOLD);
      }
      const key = run.ask && run.ask.key;
      if (key && w !== "end") {
        const K = past().knows;
        // (another answer than the last one begins anew, and there is room for so many)
        if (!Object.hasOwn(K, key) || K[key].what !== w) K[key] = { what: w, held: 0, not: 0 };
        if (words(note, 300)) K[key].note = words(note, 300);
        for (const o of Object.keys(K).slice(0, -12)) delete K[o];
        run.tried = { key, t: run.t };
      }
      const paused = run.pause;
      run.ask = run.pause = run.held = null;
      run.alone = 0;
      news = "";
      if (w === "end") {
        finish("Whoever thinks for it ended it.");
        return yes("It has ended.");
      }
      act(w, paused);
      return yes({ "go on": "It goes on where it was.", again: "It begins again from the last place it went to.", skip: "It goes on with the next step." }[w]); // prettier-ignore
    };
    const act = (w, paused) => {
      if (w === "skip") {
        drop();
        const f = run.stack[run.stack.length - 1];
        if (f) f.i++;
      } else if (w === "again") {
        drop();
        anew();
      }
      // (the body has done something else meanwhile)
      else if (paused) anew();
      if (run.now) run.now.t = 0;
      for (const o of run.when) o.since = run.t;
      body.changed();
    };
    const jot = note => {
      const t = words(note, 300);
      if (!t) return;
      run.notes = [...run.notes, t].slice(-6);
      const p = past();
      p.notes = [...p.notes.filter(o => o !== t), t].slice(-6);
    };
    const begins = (plan, note) => {
      const p = read(plan, body.knows);
      if (p.no) return no(p.no);
      let was = null;
      if (run) {
        // (what is known goes along: another plan for the same work)
        drop();
        was = { t: 0, n: run.n, log: run.log, notes: run.notes, count: run.count, cause: rec("a mind", "begins", { on: p.plan.name }, run.ask ? run.ask.id : run.cause) }; // prettier-ignore
        for (const e of was.log) e.at -= Math.round(run.t);
        if (!p.plan.why && run.plan.why) p.plan.why = run.plan.why;
      }
      start(p.plan, was);
      jot(note);
      news = last = "";
      // (what somebody was on the way to before is over with this)
      body.halt();
      body.changed();
      return yes(q(p.plan.name) + (was ? " takes its place" : " has begun") + ". It goes on by itself for " + long(run.most) + " at most, and wait comes back when it asks for you."); // prettier-ignore
    };

    // ---- in words
    const where = () => {
      const n = run.now,
        f = run.stack[run.stack.length - 1];
      return n ? said(n.s) : f && f.L[f.i] ? said(f.L[f.i]) : "";
    };
    const status = () =>
      run
        ? {
            name: run.plan.name,
            why: run.plan.why || "",
            t: run.t,
            left: Math.max(0, run.most - run.t),
            step: where(),
            count: { ...run.count },
            ask: run.ask ? run.ask.why : "",
            goesOn: goesOn(),
            held: !!run.held,
            pause: run.pause ? run.pause.why : "",
            log: run.log.slice(-12),
          }
        : null;
    const line = e =>
      "- " + (e.at < 0 ? "before" : clock(e.at)) + " " + [e.who, e.did, e.on && q(e.on), e.ok === false ? "(refused)" : ""].filter(Boolean).join(" ") + (e.said ? ": " + e.said : ""); // prettier-ignore
    const brief = () => {
      if (!run) return [];
      const r = run,
        head = "Your routine " + q(r.plan.name) + ": " + long(r.t) + " gone, " + long(r.most - r.t) + " left, now at " + q(where()) + "." + counted(r); // prettier-ignore
      if (!r.ask)
        return [head + (r.pause ? " " + r.pause.why : " It goes on by itself. If you go or do something it waits for you, until you say routine, go on.")]; // prettier-ignore
      const bad = r.log.filter(e => e.ok === false);
      return [
        "YOUR ROUTINE ASKS FOR YOU. You take over work that is under way, and needn't begin at the beginning.",
        "Why now: " + r.ask.why,
        ...(goesOn() ? ["Until you answer, your body is " + goesOn() + ", so more may be caught meanwhile. Say pause and nothing at all goes on."] : []), // prettier-ignore
        "What it is for: " + (r.plan.why || BEFORE),
        head,
        "The plan: " + JSON.stringify({ steps: r.plan.steps, reflexes: r.plan.reflexes }),
        ...(bad.length ? ["What was tried and didn't work:", ...bad.slice(-4).map(line)] : []),
        "What was done, the latest last:",
        ...r.log.slice(-10).map(line),
        ...(remembers() ? [remembers()] : []),
        "The steps stand still while you think, and reflexes such as a pull go on. After " + PATIENCE + " seconds of the game's time without an answer it looks after itself.", // prettier-ignore
        "Answer with routine: go on, again (from the last place), skip (this step), pause (everything), end, or begin with another plan. A note is kept for whoever is asked next.", // prettier-ignore
        "",
      ];
    };

    const P = Object.create(R, Object.getOwnPropertyDescriptors({
      // the reflex hears everything first: it was set for this very moment
      felt: (kind, text) => {
        const own = R.felt(kind);
        return felt(kind, text) || own;
      },
      tick: dt => {
        R.tick(dt);
        if (!run) return;
        if (run.held) {
          if (run.held.out && body.rest()) run.held.out = false;
          // (not for ever, or the isles would be kept awake for somebody who has forgotten it)
          if ((run.held.t += dt) > run.most) return finish("Nobody said go on.");
          return;
        }
        run.t += dt;
        if (run.t >= run.most) return finish("Its time is up.");
        if ((run.ear -= dt) <= 0) {
          run.ear = 0.3;
          notice();
          if (!run) return;
        }
        if (run.tried && !run.ask && !run.pause && run.t - run.tried.t > HELD) trust(true);
        if (run.ask) {
          if ((run.ask.t += dt) > PATIENCE) alone(run.ask.fail);
          return;
        }
        if (run.pause) {
          if ((run.pause.t -= dt) > 0) return;
          run.pause = null;
          return anew();
        }
        work(dt);
      },
      went: read => {
        const w = R.went(read) || news;
        if (read) news = "";
        return w;
      },
      begin: begins,
      answer,
      end: (why = "It was stopped.") => finish(why),
      // the body is wanted elsewhere for so long, and it goes on after
      pause: (s, why) => {
        if (!run || run.held) return;
        drop();
        run.ask = null;
        run.pause = { t: s, why };
        body.changed();
      },
      // whoever thinks does something themselves
      yield: () => {
        if (!run) return;
        P.pause(60, "It waits while you do something yourself, and goes on a minute after.");
      },
      // it was away, or somewhere else was made of where it is
      displaced: () => run && !run.pause && (drop(), anew()),
      brief,
      remembers: () => (run ? remembers() : ""),
      status,
      who: () => body.who(),
      id: () => body.id(),
      body: () => body.body(),
      // what is kept in the save, to go on with after the page was loaded again
      state: () => run && { plan: run.plan, t: Math.round(run.t), n: run.n, notes: run.notes, count: run.count, left: { ...run.left }, log: run.log.slice(-20), ...(run.held ? { held: 1 } : {}) }, // prettier-ignore
      resume: s => {
        // (who it goes to may not be here yet, or no more: then it notices on the way, and asks)
        const p = read(s && s.plan, (word, rest) => (word === "go" ? "" : body.knows(word, rest)));
        if (p.no) return false;
        const list = v => (Array.isArray(v) ? v : []);
        start(p.plan, {
          t: num(s.t, 0, LONGEST * 60, 0),
          n: num(s.n, 0, 1e9, 0),
          notes: list(s.notes).filter(t => typeof t === "string").map(t => t.slice(0, 300)).slice(-6),
          count: Object.fromEntries(Object.entries(s.count || {}).filter(([k, v]) => Object.hasOwn(EVENTS, k) && Number.isFinite(v))), // prettier-ignore
          log: list(s.log).filter(e => e && typeof e === "object" && Number.isFinite(e.at)).slice(-20),
        });
        run.before = run.t;
        rec("the body", "wakes", { said: "The page was loaded again." });
        if (s.held) hold();
        return true;
      },
      get going() {
        return !!run;
      },
      // goes up whenever something happens that is worth a look: watch.js
      marks: () => (run ? (run.count.bite || 0) + (run.count.catch || 0) + run.asked.length + run.log.filter(e => e.ok === false).length : 0), // prettier-ignore
      get asking() {
        return !!run && !!run.ask;
      },
      get last() {
        return last;
      },
      get armed() {
        return !!run || R.armed;
      },
      // (what R tells of itself is asked of R, whatever stands before it)
      get on() {
        return R.on;
      },
    })); // prettier-ignore
    return P;
  };

  // ---- in the save
  let H = null,
    due = 1,
    woken = false;
  const own = o => !!o && typeof o === "object" && !Array.isArray(o),
    zero = v => num(v, 0, 1e9, 0),
    drawer = id => {
      const S = H.S.routines || (H.S.routines = {}),
        o = Object.hasOwn(S, id) && own(S[id]) ? S[id] : (S[id] = {});
      if (!own(o.past)) o.past = {};
      return o;
    },
    // (a save may come from anywhere: only what can be meant stays)
    heal = p => ({
      v: 1,
      runs: zero(p.runs),
      secs: zero(p.secs),
      n: Object.fromEntries(Object.entries(own(p.n) ? p.n : {}).filter(([k]) => k === "ask" || Object.hasOwn(EVENTS, k)).map(([k, v]) => [k, zero(v)])), // prettier-ignore
      gap: own(p.gap) ? { n: zero(p.gap.n), mean: zero(p.gap.mean), sq: zero(p.gap.sq) } : { n: 0, mean: 0, sq: 0 },
      knows: Object.fromEntries(
        Object.entries(own(p.knows) ? p.knows : {})
          .filter(([k, v]) => / at /.test(k) && own(v) && ["go on", "again", "skip"].includes(v.what))
          .slice(0, 12)
          .map(([k, v]) => [words(k, 160), { what: v.what, held: zero(v.held), not: zero(v.not), ...(words(v.note, 300) ? { note: words(v.note, 300) } : {}) }]), // prettier-ignore
      ),
      notes: (Array.isArray(p.notes) ? p.notes : []).map(t => words(t, 300)).filter(Boolean).slice(-6), // prettier-ignore
    }),
    past = (id, name) => {
      const P = drawer(id).past,
        k = "to " + words(name, 60).toLowerCase();
      if (!Object.hasOwn(P, k)) {
        const L = Object.keys(P);
        if (L.length > 11) delete P[L[0]];
        P[k] = {};
      }
      return P[k];
    },
    save = (id, state) => {
      const o = drawer(id);
      if (!!o.now !== !!state) soon = true;
      if (state) o.now = state;
      else delete o.now;
    };
  let soon = false;
  SAVE.part(
    "routines",
    q => {
      if (!own(q)) return undefined;
      return UNREAD.part("routines", q, q => {
        for (const o of Object.values(q))
          if (own(o) && own(o.past))
            for (const k of Object.keys(o.past)) o.past[k] = heal(own(o.past[k]) ? o.past[k] : {});
        return q;
      });
    },
    q => q,
  );

  // ---- with nobody thinking for them: a driver like any other (eidolons.js), which has the seat for as long as there is something to do, and gives it to any agent who comes
  const alone = {
    name: "nobody. They go by a routine",
    routine: true,
    start: seat =>
      void seat.on(e => {
        if (e.kind !== "over") return;
        H.toast(seat.routine.last, seat.name);
        setTimeout(() => !seat.routine.going && EIDOLONS.free(seat.id) && EIDOLONS.rest(seat.id));
      }),
    stop: () => {},
  };
  const of = id => {
    if (id === H.S.me) return FEET.made ? FEET.made.routine : null;
    const s = SEAT.get(id);
    return s ? s.routine : null;
  };
  const send = (id, plan) => {
    if (TOGETHER.visiting()) return { ok: false, text: "Not while you are out visiting." };
    if (id === H.S.me) return FEET.get().routine.answer({ what: "begin", plan });
    const fresh = !EIDOLONS.awake(id),
      seat = fresh ? EIDOLONS.wake(id, alone) : SEAT.get(id),
      r = seat.routine.answer({ what: "begin", plan });
    if (!r.ok && fresh) EIDOLONS.rest(id);
    return r;
  };
  // why somebody is asked for, and what goes on meanwhile
  const waits = s => s.ask.replace(/[.\s]+$/, "") + " · waiting for your answer" + (s.goesOn ? ", " + s.goesOn : "");
  const part = id => {
    const { el } = H,
      P = of(id),
      s = P && P.status(),
      me = id === H.S.me,
      who = me ? "you" : H.cap(H.name(id)),
      button = (t, f) => {
        const b = el("button", "", t);
        b.type = "button";
        b.onclick = () => {
          const r = f();
          if (r && !r.ok) H.toast(r.text);
          // (the watch view has shut the book, and it stays shut)
          if (f !== watch) H.show(id === H.S.me ? "agents" : "eidolon", id);
        };
        return b;
      },
      watch = () => WATCH.set(true),
      out = [el("h3", "", me ? "Something your character does by itself" : "Something " + who + " does alone")];
    if (s)
      out.push(
        el("p", "", s.name + ": " + long(s.left) + " left." + (s.count.catch ? " Caught: " + s.count.catch + "." : "") + (s.ask ? " Needs somebody: " + waits(s) : s.pause ? " " + s.pause : "")), // prettier-ignore
        el(
          "div",
          "row",
          ...(s.ask || s.pause ? [button("Go on", () => P.answer({ what: "go on" }))] : []),
          ...(s.goesOn ? [button("Pause everything", () => P.answer({ what: "pause" }))] : []),
          button("Watch", watch),
          button("Stop", () => P.end("You stopped it.")),
        ),
      );
    else {
      const time = el("select", "");
      time.setAttribute("aria-label", "For how long");
      for (const m of [15, 30, 60, 120, 240]) time.append(new Option(m < 60 ? m + " minutes" : m / 60 + (m > 60 ? " hours" : " hour"), m, m === 60, m === 60)); // prettier-ignore
      out.push(
        el("p", "dim", "It takes as long as it would take you. " + (me ? "Walk with your own keys and you have your character back at once." : "Call them over, or let an agent in, whenever you like.")), // prettier-ignore
        el(
          "div",
          "row",
          time,
          ...Object.values(PLANS).map(p => button(p.label, () => send(id, { ...p.plan, minutes: +time.value }))),
        ),
      );
    }
    return out;
  };
  const tick = dt => {
    if ((due -= dt) > 0) return;
    due = 1;
    if (running.size) AJAR.come();
    // (what was under way when the page was left)
    if (!woken && !H.settling() && !TOGETHER.visiting() && !AWAY.on) {
      woken = true;
      for (const [id, o] of Object.entries(own(H.S.routines) ? H.S.routines : {})) {
        const now = own(o) && o.now;
        if (!now || of(id)?.going) continue;
        try {
          if (id === H.S.me) FEET.get().routine.resume(now);
          else if (EIDOLONS.wake(id, alone) && !SEAT.get(id).routine.resume(now)) EIDOLONS.rest(id);
        } catch (e) {
          delete o.now;
        }
      }
    }
    for (const P of running) save(P.id(), P.state());
    if (soon) H.keep();
    soon = false;
  };

  // the same words for whoever has a body here: seat.js, bot.js
  const WHATS = ["look", "begin", "go on", "again", "skip", "pause", "end"];
  const ABOUT =
    'Something you do by yourself for a good while, without being asked at every step: the game goes through your plan, does your reflexes in the same moment, tries again what fails, and calls you only when a reflex says ask. begin takes plan, JSON such as {"name":"An hour of fishing","why":"fish for supper","minutes":60,"steps":[{"go":"dock"},{"do":"fish"},{"repeat":0,"steps":[{"until":"catch"}]}],"reflexes":[{"when":"bite","then":"pull"},{"when":"speech","then":"ask"}]}. Steps: go, do, say, wait (seconds), until (bite, catch, speech, wave, near NAME; with seconds), repeat (0: until the time is up), if (dark, light, wet, dry; with steps and else). Without seconds your body goes by how long it has taken before. Under the same name it remembers from one time to the next, your notes too. A reflex goes off when something happens (times, within seconds), or with no bite, no catch or no speech for so many seconds; then is ask, pull, skip, end, or do, go or say with something. When it asks, look tells you how it stands: answer with go on, again, skip, pause, end or begin with another plan. Reflexes such as a pull go on while it waits for you; pause stops those too.';
  const tool = (P, { what, plan, note }) => {
    if (what !== "look") return P.answer({ what, plan, note });
    const s = P.status();
    return s
      ? { ok: true, text: [...P.brief(), ...(P.asking ? [] : [P.remembers()].filter(Boolean)), "The plan: " + JSON.stringify(P.state().plan), "What was done:", ...s.log.map(e => JSON.stringify(e))].join("\n") } // prettier-ignore
      : { ok: true, text: P.last || "No routine is under way." };
  };

  const PLANS = {
    fish: {
      label: "Fish",
      plan: {
        name: "Fishing",
        why: "Fish off the landing stage and catch what bites.",
        steps: [{ go: "dock" }, { do: "fish" }, { repeat: 0, steps: [{ until: "catch" }] }],
        reflexes: [{ when: "bite", then: "pull" }],
      },
    },
    about: {
      label: "Wander and rest",
      plan: {
        name: "A quiet round",
        why: "Go about the island without hurry, and sit down here and there.",
        steps: [
          {
            repeat: 0,
            steps: [{ go: "dock" }, { do: "think" }, { wait: 25 }, { go: "home" }, { do: "sit" }, { wait: 60 }],
          },
        ],
        reflexes: [{ when: "wave", then: "do wave" }],
      },
    },
  };
  return {
    read,
    over,
    tool,
    WHATS,
    ABOUT,
    PLANS,
    PATIENCE,
    start: h => void (H = h),
    tick,
    past,
    save,
    alone,
    toast: t => H.toast(t),
    send,
    of,
    part,
    waits,
    all: () => [...running],
    mind: f => {
      minds.add(f);
      return () => minds.delete(f);
    },
  };
})();
