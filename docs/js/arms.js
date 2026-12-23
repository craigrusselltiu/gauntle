// Coats of arms. A player's arms are five numbers: [pattern, colour, colour, emblem, helm].
import emblems from "./emblems.js";

export const COLOURS = [["Red", "#d3243a"], ["Blue", "#1d5cc0"], ["Green", "#12854f"], ["Purple", "#76409c"], ["Black", "#24262e"], ["Orange", "#e56e17"], ["Gold", "#f6bb16"], ["White", "#f5f2ea"]];
export const PATTERNS = ["Halves", "Split", "Slash", "Quarters", "Chevron", "Stripes", "Checks", "Rays", "Cross", "Plain"];
export const HELMS = ["Flat", "Pointed", "Horned", "Plumed", "Winged", "Crowned"];
export const EMBLEMS = Object.keys(emblems);
const OPEN = [PATTERNS.length, COLOURS.length, COLOURS.length, EMBLEMS.length - 6, HELMS.length - 1]; // what players may choose

// The shield runs from -1 to 1 across and 1 to -1.25 down. It breaks along five cracks that meet near the middle.
const RIM = [[0, 0.96], [0.5, 0.97], [1, 1], [1, 0.45], [0.98, 0.1], [0.9, -0.25], [0.72, -0.62], [0.42, -0.97], [0, -1.25], [-0.42, -0.97], [-0.72, -0.62], [-0.9, -0.25], [-0.98, 0.1], [-1, 0.45], [-1, 1], [-0.5, 0.97]];
const HUB = [0.05, 0.02];
const CRACKS = [[0, [-0.1, 0.62], [0.12, 0.34]], [4, [0.66, -0.04], [0.38, 0.12]], [7, [0.2, -0.66], [0.26, -0.3]], [10, [-0.44, -0.5], [-0.3, -0.2]], [13, [-0.6, 0.3], [-0.36, 0.06]]];
const wedge = (k) => {
  const [from, a, b] = CRACKS[k], [to, c, d] = CRACKS[(k + 1) % 5], rim = [];
  for (let i = from; ; i = (i + 1) % RIM.length) { rim.push(RIM[i]); if (i === to) break; }
  return [HUB, b, a, ...rim, c, d];
};
// Losing round 1 costs piece 0, and so on.
export const PIECES = [0, 3, 1, 4, 2].map(wedge);

const pick = (n) => Math.floor(Math.random() * n);
export const random = () => { const a = OPEN.map(pick); if (a[1] === a[2]) a[2] = (a[2] + 4) % COLOURS.length; return a; };
// Arms for someone who has not sent any, always the same for the same name.
export const fromName = (name) => {
  let x = 7;
  const a = OPEN.map((n, i) => { for (const c of name + i) x = (x * 31 + c.codePointAt(0)) % 1000003; return x % n; });
  if (a[1] === a[2]) a[2] = (a[2] + 4) % COLOURS.length;
  return a;
};
export const clean = (a, name) => Array.isArray(a) && a.length === 5 && a.every((v, i) => Number.isInteger(v) && v >= 0 && v < OPEN[i]) ? a : fromName(name);

const bright = (hex) => [1, 3, 5].reduce((s, i, k) => s + parseInt(hex.slice(i, i + 2), 16) / 255 * [0.3, 0.6, 0.1][k], 0);
const inkFor = (a, b) => {
  const gap = (c) => Math.min(Math.abs(bright(c) - bright(a)), Math.abs(bright(c) - bright(b)));
  return [COLOURS[7][1], COLOURS[4][1], COLOURS[6][1]].reduce((x, y) => gap(y) > gap(x) + 0.02 ? y : x);
};

function field(g, pattern, b) {
  const shape = (...pts) => { g.beginPath(); for (const [x, y] of pts) g.lineTo(x, y); g.fill(); };
  g.fillStyle = b;
  if (pattern === 0) g.fillRect(0, -2, 2, 4);
  if (pattern === 1) g.fillRect(-2, -2, 4, 2);
  if (pattern === 2) shape([-0.95, 1.5], [1.6, -1.05], [1.6, 1.5]);
  if (pattern === 3) { g.fillRect(-2, 0, 2, 2); g.fillRect(0, -2, 2, 2); }
  if (pattern === 4) shape([-1.1, -0.55], [0, 0.55], [1.1, -0.55], [1.1, -1.25], [0, -0.15], [-1.1, -1.25]);
  if (pattern === 5) for (const x of [-0.72, 0, 0.72]) g.fillRect(x - 0.18, -2, 0.36, 4);
  if (pattern === 6) for (let i = 0; i < 24; i++) if ((i + (i >> 2)) % 2) g.fillRect(-1 + (i % 4) * 0.5, 0.5 - (i >> 2) * 0.5, 0.5, 0.5);
  if (pattern === 7) for (let i = 0; i < 6; i++) { const t = i * Math.PI / 3, u = t + Math.PI / 6; shape([0, 0], [3 * Math.cos(t), 3 * Math.sin(t)], [3 * Math.cos(u), 3 * Math.sin(u)]); }
  if (pattern === 8) { g.fillRect(-0.2, -2, 0.4, 4); g.fillRect(-2, -0.12, 4, 0.4); }
}

const trace = (g, pts) => { g.beginPath(); for (const [x, y] of pts) g.lineTo(x, y); g.closePath(); };
// Paints the whole shield face so that it fills a canvas 8 wide by 9 tall.
export function face(canvas, [pattern, a, b, emblem]) {
  const g = canvas.getContext("2d"), s = canvas.width / 2, one = COLOURS[a][1], two = COLOURS[b][1];
  g.setTransform(s, 0, 0, -s, s, s);
  g.fillStyle = one;
  g.fillRect(-1, -1.25, 2, 2.25);
  field(g, pattern, two);
  // The emblem, with a thin edge in the darker colour so it holds up on a busy pattern.
  const path = new Path2D(emblems[EMBLEMS[emblem]]), ink = pattern === 9 ? inkFor(one, one) : inkFor(one, two), k = 1.3 / 512;
  g.save();
  g.translate(-0.65, 0.7);
  g.scale(k, -k);
  g.lineJoin = "round";
  g.lineWidth = 26;
  g.strokeStyle = bright(ink) > 0.5 ? "#24262e" : "#f5f2ea";
  g.stroke(path);
  g.fillStyle = ink;
  g.fill(path);
  g.restore();
  g.lineJoin = "round";
  trace(g, RIM);
  g.lineWidth = 0.2;
  g.strokeStyle = "#24262e";
  g.stroke();
  trace(g, RIM);
  g.lineWidth = 0.13;
  g.strokeStyle = "#c9ced8";
  g.stroke();
  return canvas;
}

// A small flat shield for lists and headers. `gone` lists the rounds whose piece has been knocked off.
export function badge(arms, gone = [], width = 64) {
  const canvas = document.createElement("canvas"), whole = document.createElement("canvas");
  canvas.width = whole.width = width * 2;
  canvas.height = whole.height = Math.round(width * 2.25);
  face(whole, arms);
  const g = canvas.getContext("2d"), s = canvas.width / 2 * 0.96;
  PIECES.forEach((pts, i) => {
    g.save();
    g.setTransform(s, 0, 0, -s, canvas.width / 2, canvas.width / 2);
    trace(g, pts);
    if (gone.includes(i)) { g.fillStyle = "rgba(20,22,40,.16)"; g.fill(); return g.restore(); }
    g.clip();
    g.setTransform(0.96, 0, 0, 0.96, canvas.width * 0.02, canvas.width * 0.02);
    g.drawImage(whole, 0, 0);
    g.restore();
    if (gone.length) { g.setTransform(s, 0, 0, -s, canvas.width / 2, canvas.width / 2); trace(g, pts); g.lineWidth = 0.035; g.strokeStyle = "#24262e"; g.stroke(); }
  });
  canvas.style.width = `${width}px`;
  canvas.className = "shield";
  canvas.setAttribute("aria-hidden", "true");
  return canvas;
}
