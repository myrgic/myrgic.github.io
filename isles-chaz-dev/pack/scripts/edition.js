// Which version this is: a release by its number, and anything else as what it was built from (build in area/pack.js).
//   EDITION.now()    {short, long, dev}: for the corner of the picture, for Settings, and whether it is anything but a release
"use strict";
const EDITION = (() => {
  const now = () => {
    const { version: v, build: b = {} } = ENGINE.pack;
    if (b.release) return { short: "v" + v + " alpha", long: "Myrgic Isles, version " + v + ", an alpha." };
    const from = [b.of, b.commit && b.commit + (b.changed ? " with edits" : "")].filter(Boolean);
    return {
      dev: true,
      short: ["dev", ...from].join(" · "),
      long:
        "Myrgic Isles, a dev version" +
        (from.length ? " (" + from.join(", ") + ")" : "") +
        ". The last release was " +
        v +
        ".",
    };
  };
  return { now };
})();
