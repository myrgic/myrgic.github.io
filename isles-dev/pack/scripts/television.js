// The isles on a television, put there from here: Settings, Picture. Google Cast opens an address of ours on the television itself (?tv, page.html). What is seen is drawn there, and this page has nothing more to do with it: it lets go at once, and may be shut.
//   TELEVISION.rows(el)    for Settings: [a word, its buttons]. None where there is nothing to press
// The program that sends is Google's and is fetched when somebody presses the button, never before.
// RECEIVER is what the television starts. Google gives an app of ours a number of its own once somebody of us has signed up for one; it would open ?tv by itself. Until then it is DashCast, somebody else's, which opens whatever address it is told. So the button is there in the dev builds only: the game as it is out leans on nobody else's app.
"use strict";
const TELEVISION = (() => {
  const RECEIVER = { id: "84912283", tell: "urn:x-cast:com.madmod.dashcast", ours: false },
    SDK = "https://www.gstatic.com/cv/js/sender/v1/cast_sender.js?loadCastFramework=1";
  let ready = null;
  const at = q => location.href.split(/[?#]/)[0] + "?" + q,
    // (Chrome on a computer and on Android)
    can = () =>
      location.protocol === "https:" &&
      !!globalThis.chrome &&
      !!ENVIRONMENT.here &&
      (RECEIVER.ours || ENVIRONMENT.here.id !== "release");
  const sdk = () =>
    ready ||
    (ready = new Promise((ok, no) => {
      const s = document.createElement("script"),
        late = setTimeout(() => no(new Error("This browser can't send to a TV.")), 12000);
      globalThis.__onGCastApiAvailable = there => {
        clearTimeout(late);
        if (!there) return no(new Error("This browser can't send to a TV."));
        cast.framework.CastContext.getInstance().setOptions({
          receiverApplicationId: RECEIVER.id,
          autoJoinPolicy: chrome.cast.AutoJoinPolicy.PAGE_SCOPED,
        });
        ok();
      };
      s.onerror = () => {
        clearTimeout(late);
        no(new Error("Google's part for this couldn't be fetched."));
      };
      s.src = SDK;
      document.head.append(s);
    }).catch(e => {
      ready = null;
      throw e;
    }));
  const send = async () => {
    await sdk();
    const C = cast.framework.CastContext.getInstance();
    await C.requestSession();
    const s = C.getCurrentSession(),
      name = s.getCastDevice().friendlyName;
    try {
      if (!RECEIVER.ours)
        await s.sendMessage(RECEIVER.tell, { url: at("tv"), force: true, reload: false, reload_time: 0 });
      // (it goes on there without us. A moment first, or the word is lost on the way)
      await new Promise(ok => setTimeout(ok, 2500));
    } catch (e) {
      s.endSession(true);
      throw e;
    }
    s.endSession(false);
    return name;
  };
  const rows = el => {
    const wall = el("button", "", "Open the wallpaper"),
      L = [[el("span", "", "On a screen"), wall]];
    wall.type = "button";
    wall.onclick = () => open(at("wallpaper"), "_blank", "noopener");
    if (can()) {
      const b = el("button", "", "Choose a TV"),
        said = el("span", "dim", "");
      b.type = "button";
      said.setAttribute("role", "status");
      b.onclick = async () => {
        b.disabled = true;
        said.textContent = "Looking for TVs…";
        try {
          said.textContent =
            "Sent to " +
            (await send()) +
            ". The isles take a minute or two to open there, and then go on without this device.";
        } catch (e) {
          // (Google's own words for it: "cancel" when somebody shuts the list)
          said.textContent =
            e === "cancel" ? "" : e instanceof Error ? e.message : "It didn't work (" + ((e && e.code) || e) + ").";
        }
        b.disabled = false;
      };
      L.push([el("span", "", "On a TV"), el("span", "", b, " ", said)]);
    }
    return L;
  };
  return { rows };
})();
