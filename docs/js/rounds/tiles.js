// Letter-tile rounds: Five Letters and Equation share one board, keyboard and colouring.
import { h, list, shake, tryScore } from "../ui.js";
import { play as sound } from "../sound.js";

const WORDS = { good: "correct", near: "wrong place", miss: "not in it" };

export function marks(guess, answer) {
  const out = Array(guess.length).fill("miss"), left = {};
  [...answer].forEach((c, i) => { if (guess[i] === c) out[i] = "good"; else left[c] = (left[c] || 0) + 1; });
  [...guess].forEach((c, i) => { if (out[i] !== "good" && left[c] > 0) { out[i] = "near"; left[c]--; } });
  return out;
}

function board({ root, answer, keys, valid, invalid, short, ctx, show = (c) => c }) {
  const n = answer.length, tries = 6;
  let typed = "", over = false;
  const cells = Array.from({ length: tries }, () => Array.from({ length: n }, () => h("div.tile", { role: "img", "aria-label": "empty" })));
  const rows = cells.map((r) => h("div.tiles", r));
  const note = h("p.note", { role: "status" });
  const buttons = {};
  const pad = h("div.keys", keys.map((row, r) => h("div.keyrow",
    r === keys.length - 1 && h("button.key.wide", { type: "button", onclick: () => press("Enter") }, "Enter"),
    [...row].map((c) => buttons[c] = h("button.key", { type: "button", onclick: () => press(c) }, show(c))),
    r === keys.length - 1 && h("button.key.wide", { type: "button", onclick: () => press("Backspace") }, "Delete"))));
  root.append(h("div.board", { style: `--n:${n}` }, rows), note, pad);

  const draw = () => cells[ctx.moves.length]?.forEach((el, i) => {
    el.textContent = typed[i] ? show(typed[i]) : "";
    el.className = typed[i] ? "tile typed" : "tile";
    el.setAttribute("aria-label", typed[i] || "empty");
  });
  const paint = (guess, row) => marks(guess, answer).forEach((m, i) => {
    const el = cells[row][i], key = buttons[guess[i]];
    el.textContent = show(guess[i]);
    el.className = `tile ${m}`;
    el.style.setProperty("--i", i);
    el.setAttribute("aria-label", `${guess[i]}, ${WORDS[m]}`);
    if (!key.classList.contains("good") && !(key.classList.contains("near") && m === "miss")) key.className = `key ${m}`;
  });
  const check = () => {
    const at = ctx.moves.indexOf(answer);
    if (at < 0 && ctx.moves.length < tries) return;
    over = true;
    document.removeEventListener("keydown", onkey);
    pad.remove();
    ctx.finish(at < 0 ? 0 : tryScore(at + 1, tries));
  };
  function press(k) {
    if (over) return;
    note.textContent = "";
    if (k === "Backspace") typed = typed.slice(0, -1);
    else if (k === "Enter") {
      const bad = typed.length < n ? short : valid(typed) ? "" : invalid;
      if (bad) { note.textContent = bad; return shake(rows[ctx.moves.length]); }
      const guess = typed;
      typed = "";
      ctx.move(guess, [...guess].map(show).join(""), marks(guess, answer).map((m) => m[0]).join(""));
      paint(guess, ctx.moves.length - 1);
      return check();
    } else if (buttons[k] && typed.length < n) { typed += k; sound("key"); }
    draw();
  }
  function onkey(e) {
    if (!root.isConnected) return document.removeEventListener("keydown", onkey);
    if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector("dialog[open]")) return;
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (k === "Enter" && e.target.closest?.("button:not(.key)")) return;
    if (k === "Enter" || k === "Backspace" || buttons[k]) { e.preventDefault(); press(k); }
  }
  document.addEventListener("keydown", onkey);
  ctx.moves.forEach(paint);
  check();
}

export const word = {
  name: "Five Letters",
  rule: "Find today's Wordle answer in six tries. Green is the right letter in the right place. Amber is in the word but elsewhere.",
  reveal: (p) => p.a.toUpperCase(), tries: () => 6,
  warm: () => list("words"),
  async play(root, p, ctx) {
    const known = new Set((await list("words")).match(/.{5}/g));
    board({ root, ctx, answer: p.a, keys: ["qwertyuiop", "asdfghjkl", "zxcvbnm"], valid: (w) => known.has(w) || w === p.a, invalid: "Not in the word list", short: "Five letters needed", show: (c) => c.toUpperCase() });
  },
};

// Works out "12+3*4" without eval. Returns NaN for anything malformed.
export function value(s) {
  if (!/^\d+([-+*/]\d+)*$/.test(s) || /(^|\D)0\d/.test(s)) return NaN;
  return s.match(/[-+]?[^-+]+/g).reduce((sum, term) => {
    const parts = term.replace(/^[-+]/, "").match(/[*/]?\d+/g);
    const v = parts.slice(1).reduce((t, x) => x[0] === "*" ? t * x.slice(1) : t / x.slice(1), +parts[0]);
    return term[0] === "-" ? sum - v : sum + v;
  }, 0);
}
export const balanced = (s) => {
  const [left, right, extra] = s.split("=");
  return extra === undefined && /^\d+$/.test(right ?? "") && /[-+*/]/.test(left) && Math.abs(value(left) - value(right)) < 1e-9;
};
const sign = (c) => ({ "*": "×", "/": "÷", "-": "−" })[c] || c;
export const sum = {
  name: "Equation",
  rule: "Find the hidden calculation in six tries. It is eight characters long with the equals sign, and every guess must be true. Multiply and divide come before add and subtract.",
  reveal: (p) => [...p.a].map(sign).join(""), tries: () => 6,
  play: (root, p, ctx) => board({ root, ctx, answer: p.a, keys: ["1234567890", "+-*/="], valid: balanced, invalid: "It must be true, with one plain number after the equals sign", short: "Use all eight characters", show: sign }),
};
