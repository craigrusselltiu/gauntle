// Resolves tools/src/songs.txt to iTunes previews, and finds where each clip gets going.
// Apple allows about 20 searches a minute, so a full run takes half an hour. Re-runs only
// fetch what is missing. Needs ffmpeg.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { norm } from "../docs/js/text.js";

const OUT = "tools/cache/songs.json";
const done = existsSync(OUT) ? JSON.parse(readFileSync(OUT, "utf8")) : {};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const BAD = /\b(live|remix|karaoke|tribute|cover|acoustic|instrumental|sped|slowed|demo|edit|re-?recorded|mono|session|version|performance|rework(ed)?|revamp|refix)\b/i;

async function search(term) {
  for (let tries = 0; tries < 6; tries++) {
    const r = await fetch(`https://itunes.apple.com/search?entity=song&country=us&limit=25&term=${encodeURIComponent(term)}`);
    if (r.ok) return (await r.json()).results;
    await wait(30000);
  }
  throw new Error("iTunes keeps refusing");
}

// First moment after the fade-in where the clip is about as loud as it usually is, so the
// opening tenth of a second is never silence.
function onset(buffer) {
  const pcm = execFileSync("ffmpeg", ["-v", "error", "-i", "pipe:0", "-ac", "1", "-ar", "8000", "-f", "s16le", "pipe:1"], { input: buffer, maxBuffer: 1e8 });
  const hop = 400; // 50 ms
  const rms = [];
  for (let i = 0; i + hop * 2 <= pcm.length; i += hop * 2) {
    let sum = 0;
    for (let j = 0; j < hop; j++) sum += pcm.readInt16LE(i + j * 2) ** 2;
    rms.push(Math.sqrt(sum / hop));
  }
  const median = [...rms].sort((a, b) => a - b)[rms.length >> 1];
  for (let i = 10; i < 160; i++) if (rms[i] > median && rms[i + 1] > median * 0.8) return i / 20;
  return 1;
}

for (const line of readFileSync("tools/src/songs.txt", "utf8").split(/\r?\n/).filter(Boolean)) {
  if (done[line]) continue;
  const [title, artist] = line.split(" | ");
  const results = await search(`${title} ${artist}`);
  const fits = results.filter((r) => r.previewUrl && !BAD.test(r.artistName) && norm(r.artistName).includes(norm(artist)) &&
    norm(r.trackName).startsWith(norm(title.replace(/ \(.*/, ""))));
  const hit = fits.find((r) => !BAD.test(r.trackName) && !BAD.test(r.collectionName)) || fits.find((r) => !BAD.test(r.trackName) && !/\b(live|karaoke|session)\b/i.test(r.collectionName));
  if (!hit) { console.log("MISS", line, "|", results.slice(0, 3).map((r) => `${r.trackName} / ${r.artistName}`).join("; ")); await wait(3100); continue; }
  const audio = Buffer.from(await (await fetch(hit.previewUrl)).arrayBuffer());
  done[line] = { id: hit.trackId, url: hit.previewUrl, start: onset(audio), year: +hit.releaseDate.slice(0, 4), track: hit.trackName, artist: hit.artistName, album: hit.collectionName, art: hit.artworkUrl100, link: hit.trackViewUrl };
  writeFileSync(OUT, JSON.stringify(done, null, 1));
  await wait(3100);
}
console.log("songs", Object.keys(done).length);
