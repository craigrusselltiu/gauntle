// Pin Drop: one street-level panorama, one guess on the map.
import { h, image, km, list } from "../ui.js";
import { look } from "../panorama.js";

let leaflet;
const getLeaflet = () => leaflet ||= new Promise((ok, no) => {
  document.head.append(h("link", { rel: "stylesheet", href: "vendor/leaflet.css" }), h("script", { src: "vendor/leaflet.js", onload: () => ok(window.L), onerror: () => { leaflet = null; no(new Error("The map did not load")); } }));
});

export const pin = {
  name: "Pin Drop",
  rule: "Where in the world is this? Drag the photo to look around, then put one pin on the map. A perfect pin scores 100, 500 km away scores 78, and 2,000 km away scores 37.",
  reveal: (p) => p.name,
  tell: (score, log) => log?.[0]?.[1] || `${Math.round(-2000 * Math.log(Math.max(score, 0.5) / 100)).toLocaleString("en")} km away`,
  warm: (p) => [image(p.url, true), getLeaflet(), list("world")],
  async play(root, p, ctx) {
    const [L, world] = await Promise.all([getLeaflet(), list("world")]);
    const view = h("div.pano"), box = h("div.map", { role: "application", "aria-label": "Map. Arrows move it, plus and minus zoom, Enter puts the pin in the middle." }), go = h("button.gold", { type: "button", disabled: true, onclick: () => { const d = km([mine.lat, mine.lng], [p.lat, p.lng]); ctx.move([mine.lat, mine.lng], `${Math.round(d).toLocaleString("en")} km away`, d < 500 ? "g" : d < 2500 ? "n" : "m"); end(); } }, "Place your pin");
    root.append(view, h("div.chart", box, go));
    look(view, p.url);

    const map = L.map(box, { minZoom: 1, maxZoom: 9, zoomSnap: 0.5, preferCanvas: true, attributionControl: false, maxBounds: [[-85, -240], [85, 240]] }).setView([25, 10], 1);
    // The map grows under the mouse.
    new ResizeObserver(() => map.invalidateSize()).observe(box);
    const draw = (move) => { for (const c of world.land) L.polygon(move(c.g), { weight: 0.8, color: "#6f8f6a", fillColor: "#e9f2d8", fillOpacity: 1, interactive: false }).addTo(map); };
    draw((g) => g);
    // Names appear as you zoom in, and only those on screen are drawn.
    const names = L.layerGroup().addTo(map);
    const label = (kind, text, at) => L.marker(at, { interactive: false, keyboard: false, icon: L.divIcon({ className: kind, html: h("span", text), iconSize: [0, 0] }) }).addTo(names);
    const relabel = () => {
      names.clearLayers();
      const z = map.getZoom(), b = map.getBounds();
      for (const c of world.land) if (c.z <= z && b.contains(c.at)) label("country", c.n, c.at);
      for (const [n, lat, lng, min] of world.cities) if (min <= z && b.contains([lat, lng])) label("city", n, [lat, lng]);
    };
    map.on("moveend", relabel);
    relabel();

    let mine, marker;
    const mark = (at, who) => L.marker(at, { interactive: false, keyboard: false, icon: L.divIcon({ className: `pin ${who}`, iconSize: [22, 22] }) }).addTo(map);
    const place = (at) => {
      if (ctx.moves.length) return;
      marker?.remove();
      marker = mark(at, "you");
      mine = at.wrap();
      go.disabled = false;
      go.textContent = "Lock it in";
    };
    map.on("click", (e) => place(e.latlng));
    box.addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target === box) place(map.getCenter()); });
    function end() {
      const at = ctx.moves[0], d = km(at, [p.lat, p.lng]);
      // Draw the short way round, even across the date line.
      const turn = 360 * Math.round((at[1] - p.lng) / 360), goal = [p.lat, p.lng + turn];
      const move = (g) => typeof g[0] === "number" ? [g[0], g[1] + turn] : g.map(move);
      if (turn) { map.setMaxBounds(null); draw(move); }
      go.remove();
      marker?.remove();
      L.polyline([at, goal], { color: "#d3243a", weight: 3, dashArray: "4 7" }).addTo(map);
      mark(at, "you");
      mark(goal, "goal");
      map.fitBounds([at, goal], { padding: [40, 40], maxZoom: 5 });
      root.append(h("div.credit", h("p", h("strong", `${p.name}, ${Math.round(d).toLocaleString("en")} km from your pin`), h("a", { href: p.page, target: "_blank", rel: "noopener" }, `Photo by ${p.by}, ${p.lic}`))));
      ctx.finish(Math.round(1e4 * Math.exp(-d / 2000)) / 100);
      root.classList.add("ended");
      setTimeout(() => { map.invalidateSize(); map.fitBounds([at, goal], { padding: [50, 50], maxZoom: 5 }); }, 60);
    }
    if (ctx.moves.length) end();
  },
};
