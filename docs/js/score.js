// Who won the day. Each side is a list of five [score, ms]. winner is 1 for you, -1 for the rival.
export function score(mine, theirs) {
  const total = (l, i) => l.reduce((s, r) => s + r[i], 0);
  const won = mine.filter((r, i) => r[0] > theirs[i][0]).length, lost = mine.filter((r, i) => r[0] < theirs[i][0]).length;
  const tests = [["rounds", won - lost], ["points", total(mine, 0) - total(theirs, 0)], ["time", total(theirs, 1) - total(mine, 1)]];
  const [by, gap] = tests.find(([, d]) => d) || ["level", 0];
  return { mine: won, theirs: lost, drawn: 5 - won - lost, winner: Math.sign(gap), by };
}
