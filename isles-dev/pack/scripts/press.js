// What buttons in the book do in many places, each said once: ask twice before something goes, and hand out a file. More of the kind belongs here, not beside whoever needs it first.
//   PRESS.twice(b, "Sure? It can't be undone", f)     the first press asks (these words, and `label` for whoever has it read out), the next does f
//   PRESS.save(text or Blob, "isles.json", type)      a file for whoever plays, by the browser's own way
// The two in isles.js that throw the isles away also wait a moment between the presses (`meant`), and stay there.
"use strict";
const PRESS = (() => {
  const twice = (b, words, f, label) => {
    b.onclick = () => {
      if (b.dataset.sure) return f();
      b.dataset.sure = 1;
      b.textContent = words;
      if (label) b.setAttribute("aria-label", label);
    };
    return b;
  };
  const save = (what, name, type = "application/json") => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(what instanceof Blob ? what : new Blob([what], { type }));
    a.download = name;
    a.click();
    // (some browsers fetch it only a while after)
    setTimeout(() => URL.revokeObjectURL(a.href), 1e4);
  };
  return { twice, save };
})();
