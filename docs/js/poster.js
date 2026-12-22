// The result as a picture to send: the day's bands, without any answers.
import { copyImage, touch } from "./ui.js";

const W = 1200, ROW = 128, LEAN = 0.176; // the same ten-degree lean as the page
const RED = "#d7263d", BLUE = "#1f4fd8", DIM_RED = "#64192a", DIM_BLUE = "#1a2d70", FACE = '"Sofia Sans Extra Condensed"';

// `rows` are { label, mine, theirs, lead, left, right }: lead runs from -1 to 1, left and right say which side is lit.
export async function poster({ day, names, headline, rows, foot }) {
  await Promise.all([document.fonts.load(`900 90px ${FACE}`), document.fonts.load(`800 40px ${FACE}`)]).catch(() => {}); // a fallback face will do
  const canvas = document.createElement("canvas"), g = canvas.getContext("2d");
  canvas.width = W;
  canvas.height = 250 + rows.length * ROW + 210;
  const say = (text, x, y, size, align, weight = 900, most = 520) => { g.font = `${weight} ${size}px ${FACE}`; g.textAlign = align; g.fillText(text, x, y, most); };
  const band = (y, tall, lead, left, right) => {
    const x = W / 2 + lead * W * 0.4, s = tall * LEAN / 2;
    g.fillStyle = right ? BLUE : DIM_BLUE;
    g.fillRect(0, y, W, tall);
    g.fillStyle = left ? RED : DIM_RED;
    g.beginPath();
    for (const [a, b] of [[0, y], [x + s, y], [x - s, y + tall], [0, y + tall]]) g.lineTo(a, b);
    g.fill();
    g.fillStyle = "#fff";
  };
  g.textBaseline = "middle";
  band(0, 250, 0, true, true);
  say("Gauntle", 48, 56, 60, "left");
  say(`Day ${day}`, W - 48, 56, 44, "right", 800);
  say(names[0], 48, 168, 130, "left");
  say(names[1], W - 48, 168, 130, "right");
  rows.forEach((r, i) => {
    const y = 254 + i * ROW;
    band(y, ROW - 4, r.lead, r.left, r.right);
    say(r.label, W / 2, y + ROW / 2, 48, "center", 800);
    say(String(r.mine), 48, y + ROW / 2, 88, "left");
    say(String(r.theirs), W - 48, y + ROW / 2, 88, "right");
  });
  const y = 254 + rows.length * ROW;
  g.fillStyle = "#14181f";
  g.fillRect(0, y, W, canvas.height - y);
  g.fillStyle = "#fff";
  say(headline, W / 2, y + 82, 112, "center", 900, W - 96);
  say(foot, W / 2, y + 164, 36, "center", 800, W - 96);
  return new Promise((ok) => canvas.toBlob(ok, "image/png"));
}

// Opens the share sheet on a phone, copies on a computer, and saves the file where neither is allowed.
export async function sendPicture(card) {
  const picture = poster(card);
  if (touch) {
    const files = [new File([await picture], `gauntle-day-${card.day}.png`, { type: "image/png" })];
    if (navigator.canShare?.({ files })) try { await navigator.share({ files }); return "Sent"; } catch (e) { if (e.name === "AbortError") return ""; }
  }
  if (await copyImage(picture)) return "Copied";
  const a = document.createElement("a");
  a.href = URL.createObjectURL(await picture);
  a.download = `gauntle-day-${card.day}.png`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  return "Saved";
}
