// Saves the daily Wordle answers for yesterday to three days ahead. A GitHub Action runs this every day.
import { writeFileSync } from "node:fs";
import { pack } from "../docs/js/pack.js";
import { dateOf } from "../docs/js/schedule.js";

const today = Math.floor((Date.now() - dateOf(1)) / 864e5) + 1, words = {};
for (let n = today - 1; n <= today + 3; n++) {
  const date = new Date(dateOf(n)).toISOString().slice(0, 10);
  const r = await fetch(`https://www.nytimes.com/svc/wordle/v2/${date}.json`);
  if (!r.ok) throw new Error(`No word for ${date}: ${r.status}`);
  const word = (await r.json()).solution;
  if (!/^[a-z]{5}$/.test(word)) throw new Error(`Not a word for ${date}: ${word}`);
  words[n] = word;
}
writeFileSync("docs/lists/wordle.txt", pack(words));
