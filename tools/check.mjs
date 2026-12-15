// Checks that every picture, clip and panorama in the baked days still loads.
//   node tools/check.mjs
import { readFileSync } from "node:fs";
import { BAKED } from "../docs/js/schedule.js";
import { unpack } from "../docs/js/pack.js";

const urls = new Map();
const add = (url, day, r) => urls.set(url, [...(urls.get(url) || []), `${day} ${r.m} ${r.a || r.name}`]);
for (let n = 1; n <= BAKED; n++) {
  for (const r of unpack(readFileSync(`docs/days/${n}.txt`, "utf8"))) {
    if (r.url && r.m !== "show") add(r.url, n, r);
    for (const s of r.shots || []) add(s, n, r);
  }
}
// Wikimedia asks for few requests at a time, so it gets its own short queue.
const queues = [[...urls.keys()].filter((u) => u.includes("wikimedia")), [...urls.keys()].filter((u) => !u.includes("wikimedia"))];
let dead = 0;
const status = async (url) => {
  for (let i = 0; i < 4; i++) {
    const r = await fetch(url, { method: "HEAD", headers: { "user-agent": "link-check/1.0" } }).catch(() => ({ status: 0 }));
    if (r.status && r.status !== 429 && r.status < 500) return r.status;
    await new Promise((ok) => setTimeout(ok, 3000 * (i + 1)));
  }
  return 0;
};
const work = async (queue) => {
  for (let url; url = queue.pop();) {
    const s = await status(url);
    if (s !== 200) { dead++; console.log(s, url, urls.get(url).join("; ")); }
  }
};
await Promise.all([work(queues[0]), ...Array.from({ length: 12 }, () => work(queues[1]))]);
console.log(`${urls.size} links, ${dead} dead`);
