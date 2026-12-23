// Who won. A result is [score, ms, log].

// 1 if the first result takes the round, -1 if the second does, 0 if it is drawn. Level scores go to the faster player,
// except where both missed or the round has no clock. Before day TIMED they were drawn, and duels keep those results.
export const TIMED = 10;
export const roundWinner = (a, b, timed = true) => Math.sign(a[0] - b[0] || (timed && a[0] > 0 && a[1] > 0 && b[1] > 0 ? b[1] - a[1] : 0));

// The day, from two full cards. winner is 1, -1 or 0.
export function judge(mine, theirs, timed) {
  const each = mine.map((r, i) => roundWinner(r, theirs[i], timed)), won = each.filter((w) => w > 0).length, lost = each.filter((w) => w < 0).length;
  const sum = (l, k) => l.reduce((s, r) => s + r[k], 0);
  const tests = [["rounds", won - lost], ["points", Math.round((sum(mine, 0) - sum(theirs, 0)) * 100)], ["time", sum(theirs, 1) - sum(mine, 1)]];
  const [by, gap] = tests.find(([, d]) => d) || ["level", 0];
  return { each, won, lost, winner: Math.sign(gap), by };
}
