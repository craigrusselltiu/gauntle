// Small DOM helpers shared by every screen.
import { norm } from "./text.js";

// h("button.big", { onclick }, "Label", child) builds an element.
export function h(tag, props, ...kids) {
  const [name, ...classes] = tag.split(".");
  const el = document.createElement(name || "div");
  if (classes.length) el.className = classes.join(" ");
  if (props && (props.nodeType || typeof props !== "object" || Array.isArray(props))) { kids.unshift(props); props = null; }
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith("on") || k in el && typeof v !== "string") el[k] = v;
    else el.setAttribute(k, v === true ? "" : v);
  }
  el.append(...kids.flat(9).filter((k) => k != null && k !== false));
  return el;
}

export const clock = (ms) => { const s = Math.floor(ms / 1000), m = Math.floor(s / 60); return `${m}:${String(s % 60).padStart(2, "0")}`; };

// First try 100, last try 30, missed 0.
export const tryScore = (tries, of) => Math.round(100 - (tries - 1) / (of - 1) * 70);

export function shake(el) {
  el.classList.remove("shake");
  void el.offsetWidth;
  el.classList.add("shake");
}

const lists = {};
export const list = (name) => lists[name] ||= fetch(`lists/${name}.json`).then((r) => {
  if (!r.ok) throw new Error(`lists/${name}.json: ${r.status}`);
  return r.json();
}).catch((e) => { delete lists[name]; throw e; });

// Fetches a picture ahead of time.
export const image = (src, cors) => new Promise((ok, no) => {
  const img = new Image();
  if (cors) img.crossOrigin = "anonymous";
  img.onload = ok;
  img.onerror = no;
  img.src = src;
});

// The tries of a round as numbered steps. `labels` say what each try gives you.
export function ladder(count, labels = []) {
  const steps = Array.from({ length: count }, (_, i) => h("li", h("b", String(i + 1)), h("span", labels[i] || "")));
  const el = h("ol.ladder", { "aria-label": "Your tries" }, steps);
  // log is a list of [text, mark, note], and mark is g, n, m or s.
  el.show = (log, over) => steps.forEach((li, i) => {
    const l = log[i];
    li.className = l ? l[1] : !over && i === log.length ? "now" : "";
    if (l) li.lastChild.replaceChildren(l[0], ...(l[2] ? [h("i", l[2])] : []));
    li.hidden = over && !l;
  });
  return el;
}

// A search box that only accepts names from `names`. Choosing fills the box; a second Enter or the
// button guesses, so a slip of the finger does not cost a try.
let pickers = 0;
export function picker({ names, also = {}, placeholder, onpick, onskip, icon }) {
  const id = `options-${++pickers}`, keys = names.map((n) => [n, norm(n), norm(n).replace(/ /g, "")]);
  let shown = [], at = 0, chosen = null;
  const used = new Set();
  const input = h("input", { type: "text", placeholder, autocomplete: "off", autocapitalize: "off", spellcheck: "false", role: "combobox", "aria-expanded": "false", "aria-controls": id, "aria-label": placeholder, enterkeyhint: "go" });
  const options = h("ul.options", { id, role: "listbox", hidden: true });
  const go = h("button.gold", { type: "submit" }, "Guess");
  const draw = () => {
    options.hidden = !shown.length;
    input.setAttribute("aria-expanded", String(!!shown.length));
    options.replaceChildren(...shown.map((n, i) => h("li", {
      role: "option", id: `${id}-${i}`, "aria-selected": String(i === at),
      onpointerdown: (e) => e.preventDefault(), onclick: () => choose(n),
    }, icon && h("img", { src: icon(n), alt: "", loading: "lazy" }), n)));
    if (shown.length) input.setAttribute("aria-activedescendant", `${id}-${at}`); else input.removeAttribute("aria-activedescendant");
    options.children[at]?.scrollIntoView({ block: "nearest" });
  };
  const choose = (n) => { chosen = n; input.value = n; shown = []; draw(); input.focus(); };
  const search = () => {
    const q = norm(input.value), tight = q.replace(/ /g, "");
    chosen = null; at = 0;
    const open = keys.filter(([n]) => !used.has(n));
    const exact = open.filter(([, k]) => k === q);
    if (exact.length === 1) chosen = exact[0][0];
    shown = !q ? [] : [...new Set([
      ...exact,
      ...open.filter(([n]) => also[n]?.some((a) => norm(a) === q)),
      ...open.filter(([, k]) => k.startsWith(q)),
      ...open.filter(([, k]) => !k.startsWith(q) && (" " + k).includes(" " + q)),
      ...open.filter(([, k, t]) => !(" " + k).includes(" " + q) && t.includes(tight)),
    ].map((x) => x[0]))].slice(0, 40);
    draw();
  };
  input.oninput = search;
  input.onblur = () => { shown = []; draw(); };
  input.onfocus = () => { if (!chosen) search(); };
  input.onkeydown = (e) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      if (!shown.length) return;
      e.preventDefault();
      at = (at + (e.key === "ArrowDown" ? 1 : shown.length - 1)) % shown.length;
      draw();
    } else if (e.key === "Escape") { shown = []; draw(); }
  };
  const el = h("form.picker", { onsubmit: (e) => {
    e.preventDefault();
    if (shown.length && !(chosen && at === 0)) return choose(shown[at]);
    if (!chosen) return shake(input);
    const n = chosen;
    used.add(n);
    input.value = ""; chosen = null; shown = [];
    draw();
    onpick(n);
  } }, h(".field", input, options), go, onskip && h("button.quiet", { type: "button", onclick: onskip }, "Skip"));
  el.use = (n) => used.add(n);
  el.focusInput = () => { if (matchMedia("(hover: hover)").matches) input.focus({ preventScroll: true }); };
  return el;
}

// Copies text, also inside an embedded page where the clipboard API can be blocked.
export async function copy(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* try the old way */ }
  const box = h("textarea", { style: "position:fixed;opacity:0" });
  box.value = text;
  document.body.append(box);
  box.select();
  const ok = document.execCommand("copy");
  box.remove();
  return ok;
}
export async function copyImage(blob) {
  try { await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]); return true; } catch { return false; }
}
export const touch = matchMedia("(hover: none) and (pointer: coarse)").matches;
// A button that says what happened for a moment. `run` returns that word.
export const sayButton = (label, run, cls = "quiet") => {
  const b = h(`button.${cls}`, { type: "button", onclick: async () => {
    const said = await run();
    if (!said) return;
    b.textContent = said;
    setTimeout(() => { b.textContent = label; }, 1600);
  } }, label);
  return b;
};
// Sends text through the share sheet on a phone, and copies it on a computer.
export const sendButton = (label, text, cls) => sayButton(label, async () => {
  if (touch && navigator.share) try { await navigator.share({ text: text() }); return "Sent"; } catch (e) { if (e.name === "AbortError") return ""; }
  return await copy(text()) ? "Copied" : "Could not copy";
}, cls);

const R = Math.PI / 180;
export function km([a, b], [c, d]) {
  const s = Math.sin((c - a) * R / 2) ** 2 + Math.cos(a * R) * Math.cos(c * R) * Math.sin((d - b) * R / 2) ** 2;
  return 12742 * Math.asin(Math.min(1, Math.sqrt(s)));
}
export function heading([a, b], [c, d]) {
  const y = Math.sin((d - b) * R) * Math.cos(c * R), x = Math.cos(a * R) * Math.sin(c * R) - Math.sin(a * R) * Math.cos(c * R) * Math.cos((d - b) * R);
  return ["N", "NE", "E", "SE", "S", "SW", "W", "NW"][Math.round((Math.atan2(y, x) / R + 360) % 360 / 45) % 8];
}
