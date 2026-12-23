// localStorage as JSON. Embedded pages can be refused storage, so it falls back to memory.
const memory = {};
let disk = null;
try { disk = window.localStorage; disk.getItem("gauntle"); } catch { disk = null; }

export function load(key, fallback) {
  try { return JSON.parse(memory[key] ?? disk?.getItem(`gauntle:${key}`) ?? "null") ?? fallback; } catch { return fallback; }
}
export function save(key, value) {
  const text = JSON.stringify(value);
  if (disk) try { disk.setItem(`gauntle:${key}`, text); delete memory[key]; return; } catch { /* full: keep it for this visit */ }
  memory[key] = text;
}
