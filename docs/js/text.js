// Text matching shared by the rounds and the build tools.

export const norm = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
  .replace(/&/g, " and ").replace(/\+\+/g, "pp").replace(/\b([a-z])#/g, "$1 sharp").replace(/['\u2019.]/g, "").replace(/[^a-z0-9]+/g, " ").trim();

const bare = (s) => norm(s).replace(/^(the|a|an) /, "");

// Edit distance with swapped neighbours as one slip, giving up once it passes `max`.
function distance(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let before, row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) {
      next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] !== b[j - 1]));
      if (before && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) next[j] = Math.min(next[j], before[j - 2] + 1);
    }
    before = row;
    row = next;
  }
  return row[b.length];
}

// Finds what the player meant in `answers` ([[name, alias, ...], ...]): an exact match first,
// then a plural or a small typo. Returns the index or -1.
export function match(input, answers) {
  const typed = bare(input);
  if (!typed) return -1;
  const squash = typed.replace(/ /g, "");
  const forms = answers.map((a) => a.map(bare));
  let at = forms.findIndex((f) => f.some((x) => x === typed || x.replace(/ /g, "") === squash));
  if (at >= 0) return at;
  const plural = (a, b) => a + "s" === b || a + "es" === b || a.replace(/y$/, "ies") === b || a.replace(/fe?$/, "ves") === b;
  at = forms.findIndex((f) => f.some((x) => plural(x, typed) || plural(typed, x)));
  if (at >= 0) return at;
  const max = typed.length >= 9 ? 2 : typed.length >= 5 ? 1 : 0;
  if (!max) return -1;
  let best = max + 1;
  forms.forEach((f, i) => f.forEach((x) => {
    // A slip in the first letter is more likely a different word: Zambia is not Gambia.
    if (x.length < 5 || x[0] !== typed[0]) return;
    const d = distance(typed, x, max);
    if (d < best && (d < 2 || x.length >= 9)) { best = d; at = i; }
  }));
  return at;
}
