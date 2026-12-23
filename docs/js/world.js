// The tournament field: two knights, their shields and the crowd. Everything here is drawn from simple shapes.
import * as T from "../vendor/three.js";
import { COLOURS, face, PIECES } from "./arms.js";

const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
// The five rounds run from early morning to night. sky is [top, horizon].
const HOURS = [
  { sky: ["#6fb4e8", "#ffd9b0"], sun: "#ffe2b8", power: 2.6, at: [-7, 5, 6], fill: "#b9cdf2", low: "#7f9a58", soft: 1.5, grass: "#7fb84e" },
  { sky: ["#3f9fe6", "#c9ecff"], sun: "#fff4dc", power: 2.9, at: [-5, 9, 6], fill: "#cfe4ff", low: "#86a860", soft: 1.6, grass: "#74b944" },
  { sky: ["#1f86de", "#aee0ff"], sun: "#ffffff", power: 2.7, at: [1, 11, 6], fill: "#d8ecff", low: "#8cb266", soft: 1.6, grass: "#6cb53e" },
  { sky: ["#6a4fa8", "#ff9d5c"], sun: "#ffc497", power: 2.4, at: [8, 4, 5], fill: "#cdb4dc", low: "#8a6a4a", soft: 1.3, grass: "#8a9a44" },
  { sky: ["#0d1444", "#3d3f8f"], sun: "#a9bcff", power: 1.5, at: [5, 8, 6], fill: "#5a68c0", low: "#33406a", soft: 1.5, grass: "#3f6a5a" },
];
const STEEL = "#b9c1cf", DARK = "#1d1f2b", WOOD = "#b5793f", BRASS = "#f2b52a", SKIN = "#7d8799";

const ease = (t) => t * t * (3 - 2 * t), out = (t) => 1 - (1 - t) ** 3, lerp = (a, b, t) => a + (b - a) * t;
const rand = (a, b) => a + Math.random() * (b - a);

export function world(canvas) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(36, 1, 0.1, 120);
  scene.fog = new T.Fog("#ffffff", 20, 105);

  const steps = new T.DataTexture(new Uint8Array([120, 190, 255]), 3, 1, T.RedFormat);
  steps.needsUpdate = true;
  const paint = (color, more) => new T.MeshToonMaterial({ color, gradientMap: steps, ...more });
  const ink = new T.MeshBasicMaterial({ color: DARK, side: T.BackSide });
  const add = (to, geo, material, x = 0, y = 0, z = 0, line = 0) => {
    const m = new T.Mesh(geo, typeof material === "string" ? paint(material) : material);
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    // The outline is the same shape turned inside out and a little larger.
    if (line) {
      geo.computeBoundingBox();
      const box = geo.boundingBox, size = box.getSize(new T.Vector3()), mid = box.getCenter(new T.Vector3()), o = new T.Mesh(geo, ink), k = [size.x, size.y, size.z].map((v) => 1 + 2 * line / Math.max(v, 0.05));
      o.scale.set(...k);
      o.position.set(mid.x * (1 - k[0]), mid.y * (1 - k[1]), mid.z * (1 - k[2]));
      m.add(o);
    }
    to.add(m);
    return m;
  };
  const texture = (w, h, draw) => {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    draw(c.getContext("2d"), w, h);
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  };

  /* ---------- light and land ---------- */

  const hemi = new T.HemisphereLight(), sun = new T.DirectionalLight(), torch = new T.PointLight("#ff9a3d", 0, 14, 1.4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -5, near: 1, far: 30 });
  sun.shadow.bias = -0.002;
  sun.shadow.normalBias = 0.03;
  torch.position.set(0, 2.6, -2.4);
  scene.add(hemi, sun, torch);

  const lawn = paint("#ffffff", { map: texture(64, 256, (g) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? "#ffffff" : "#eef6e2"; g.fillRect(0, i * 32, 64, 32); } }) });
  lawn.map.wrapS = lawn.map.wrapT = T.RepeatWrapping;
  lawn.map.repeat.set(1, 9);
  const ground = add(scene, new T.PlaneGeometry(140, 110), lawn, 0, 0, -20);
  ground.rotation.x = -Math.PI / 2;
  const hills = [[-22, 9, -40, "#5f9a6a"], [16, 12, -46, "#578f72"], [40, 9, -40, "#5f9a6a"], [-46, 12, -46, "#578f72"]].map(([x, r, z, c]) => { const m = add(scene, new T.SphereGeometry(r, 28, 14), c, x, -r * 0.62, z); m.scale.x = 2.1; m.castShadow = false; return m; });

  // A castle on the horizon.
  const castle = new T.Group();
  castle.position.set(-11.5, 2.6, -40);
  castle.scale.setScalar(0.72);
  scene.add(castle);
  const stone = paint("#c9c3d6"), roof = paint("#5b5fa8");
  for (const [x, w, t, cone] of [[0, 2.6, 4, 0], [-2.7, 1.5, 5.6, 1], [2.7, 1.5, 5, 1], [0.4, 1.4, 7.6, 1], [-4.6, 1.3, 3.2, 1], [4.8, 1.4, 3.4, 1]]) {
    add(castle, new T.CylinderGeometry(w / 2, w / 2 * 1.08, t, 14), stone, x, t / 2, 0).castShadow = false;
    if (cone) add(castle, new T.ConeGeometry(w * 0.68, w * 1.5, 14), roof, x, t + w * 0.75, 0).castShadow = false;
  }

  const stripes = (a, b) => texture(256, 8, (g) => { for (let i = 0; i < 12; i++) { g.fillStyle = i % 2 ? a : b; g.fillRect(i * 256 / 12, 0, 22, 8); } });
  const flags = [];
  const flag = (x, y, z, color, size = 1) => {
    add(scene, new T.CylinderGeometry(0.035, 0.035, y, 6), DARK, x, y / 2, z);
    const geo = new T.BufferGeometry(), n = 8, pts = [];
    for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, s = (t) => 0.36 * (1 - t); pts.push(a, s(a), 0, a, -s(a), 0, b, s(b), 0, b, s(b), 0, a, -s(a), 0, b, -s(b), 0); }
    geo.setAttribute("position", new T.BufferAttribute(new Float32Array(pts), 3));
    const m = new T.Mesh(geo, new T.MeshBasicMaterial({ color, side: T.DoubleSide }));
    m.position.set(x, y - 0.4 * size, z);
    m.scale.setScalar(size);
    m.base = Float32Array.from(pts);
    scene.add(m);
    flags.push(m);
  };
  const tent = (x, z, a, b, size = 1) => {
    const g = new T.Group(), map = stripes(a, b);
    g.position.set(x, 0, z);
    g.scale.setScalar(size);
    add(g, new T.CylinderGeometry(1.15, 1.3, 1.7, 24, 1, true), paint("#ffffff", { map }), 0, 0.85, 0);
    add(g, new T.ConeGeometry(1.62, 1.5, 24, 1, true), paint("#ffffff", { map }), 0, 2.4, 0);
    add(g, new T.PlaneGeometry(0.75, 1.5), new T.MeshBasicMaterial({ color: DARK }), 0, 0.75, 1.31);
    add(g, new T.SphereGeometry(0.1, 10, 8), BRASS, 0, 3.2, 0);
    scene.add(g);
    flag(x, 4.1 * size, z, a, size);
  };
  const [red, blue, green, purple, , orange, gold, white] = COLOURS.map((c) => c[1]);
  tent(-7.6, -8, red, white, 1.15);
  tent(-11, -11.5, gold, blue, 1.25);
  tent(7.4, -8.4, blue, white, 1.15);
  tent(11.2, -12, white, green, 1.3);
  tent(-15.5, -15, purple, white, 1.4);
  tent(16, -16.5, orange, white, 1.4);

  // The stand, with a crowd of simple pegs that jump.
  for (let r = 0; r < 4; r++) add(scene, new T.BoxGeometry(8.6, 0.5, 0.8), r % 2 ? "#a86e39" : WOOD, 0, 0.45 + r * 0.45, -11 - r * 0.8);
  add(scene, new T.BoxGeometry(8.9, 0.7, 0.14), paint("#ffffff", { map: stripes(red, gold) }), 0, 0.7, -10.45);
  for (const x of [-4.5, 4.5]) { add(scene, new T.CylinderGeometry(0.08, 0.08, 4.6, 8), DARK, x, 2.3, -10.6); add(scene, new T.CylinderGeometry(0.08, 0.08, 4.9, 8), DARK, x, 2.4, -14); }
  const awning = add(scene, new T.BoxGeometry(9.6, 0.12, 4.2), paint("#ffffff", { map: stripes(blue, white) }), 0, 4.7, -12.3);
  awning.rotation.x = 0.07;
  for (const x of [-4.5, 0, 4.5]) flag(x, 6.1, -14, x ? gold : red, 0.9);
  const COUNT = 4 * 17, crowd = new T.InstancedMesh(new T.CapsuleGeometry(0.17, 0.34, 3, 10), paint("#ffffff"), COUNT), heads = new T.InstancedMesh(new T.SphereGeometry(0.15, 10, 8), paint("#ffffff"), COUNT), seat = [];
  const SKINS = ["#f3c9a5", "#d79a6b", "#9a6240", "#6d432c", "#efb88f"];
  for (let i = 0; i < COUNT; i++) {
    const r = Math.floor(i / 17);
    seat.push({ x: -4 + (i % 17) * 0.5 + rand(-0.08, 0.08), y: 0.98 + r * 0.45, z: -11 - r * 0.8, p: rand(0, 6), s: rand(0.7, 1.3) });
    crowd.setColorAt(i, new T.Color(COLOURS[[0, 1, 2, 3, 5, 6, 7][Math.floor(rand(0, 7))]][1]));
    heads.setColorAt(i, new T.Color(SKINS[Math.floor(rand(0, 5))]));
  }
  scene.add(crowd, heads);
  const dummy = new T.Object3D();
  let cheer = 0;
  const seatCrowd = (t) => {
    seat.forEach((s, i) => {
      dummy.position.set(s.x, s.y + Math.abs(Math.sin(t * 7 * s.s + s.p)) * (0.03 + cheer * 0.42), s.z);
      dummy.updateMatrix();
      crowd.setMatrixAt(i, dummy.matrix);
      dummy.position.y += 0.44;
      dummy.updateMatrix();
      heads.setMatrixAt(i, dummy.matrix);
    });
    crowd.instanceMatrix.needsUpdate = heads.instanceMatrix.needsUpdate = true;
  };

  // The rail behind the fighters, and torches for the last two rounds.
  const rail = paint("#ffffff", { map: stripes(red, white) });
  rail.map.wrapS = T.RepeatWrapping;
  rail.map.repeat.x = 2;
  add(scene, new T.BoxGeometry(17, 0.24, 0.12), rail, 0, 0.85, -3.2);
  for (let x = -8; x <= 8; x += 2) add(scene, new T.CylinderGeometry(0.07, 0.08, 0.95, 8), DARK, x, 0.47, -3.2);
  const fires = [-4.6, 4.6].map((x) => {
    add(scene, new T.CylinderGeometry(0.05, 0.07, 2, 8), "#5c3a22", x, 1, -2.6);
    add(scene, new T.CylinderGeometry(0.17, 0.1, 0.24, 10), DARK, x, 2, -2.6);
    const f = new T.Mesh(new T.ConeGeometry(0.15, 0.55, 8), new T.MeshBasicMaterial({ color: "#ffb02e" })), core = new T.Mesh(new T.ConeGeometry(0.08, 0.32, 8), new T.MeshBasicMaterial({ color: "#fff2b0" }));
    f.position.set(x, 2.36, -2.6);
    core.position.set(0, -0.08, 0.09);
    f.add(core);
    scene.add(f);
    return f;
  });

  /* ---------- the knights ---------- */

  const SIZE = 0.62; // half the width of a shield
  const wood = paint(WOOD), spareWood = paint("#8f5a2c");
  function helm(kind, trim) {
    const g = new T.Group(), steel = paint(STEEL), pts = (l) => l.map(([x, y]) => new T.Vector2(x, y));
    const shell = kind === 1 ? [[0.35, 0], [0.4, 0.05], [0.41, 0.42], [0.34, 0.68], [0.17, 0.9], [0, 1]] : [[0.35, 0], [0.4, 0.05], [0.42, 0.5], [0.38, 0.68], [0.3, 0.74], [0, 0.77]];
    add(g, new T.LatheGeometry(pts(shell), 28), steel, 0, 0, 0, 0.028);
    const wrap = (r, tall, y, half, color) => add(g, new T.CylinderGeometry(r, r, tall, 20, 1, true, -half, half * 2), paint(color, { side: T.DoubleSide }), 0, y, 0);
    wrap(0.426, 0.085, 0.45, 1.05, DARK);
    wrap(0.432, 0.6, 0.32, 0.085, BRASS);
    wrap(0.43, 0.05, 0.53, 1.15, BRASS);
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) {
      const a = s * (0.36 + (i % 3) * 0.17), y = 0.17 + Math.floor(i / 3) * 0.1;
      add(g, new T.SphereGeometry(0.02, 6, 5), DARK, Math.sin(a) * 0.412, y, Math.cos(a) * 0.412);
    }
    if (kind === 2) for (const s of [-1, 1]) { const horn = add(g, new T.TorusGeometry(0.3, 0.075, 8, 14, 1.9), "#f3e6cd", s * 0.36, 0.86, 0, 0.018); horn.rotation.z = s > 0 ? -1.75 : 3.0; }
    if (kind === 3) for (let i = 0; i < 6; i++) add(g, new T.SphereGeometry(0.17 - i * 0.012, 12, 9), trim, 0, 0.86 + Math.sin(i * 0.55) * 0.24, 0.04 - i * 0.135, 0.02);
    if (kind === 4) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const f = add(g, new T.ConeGeometry(0.1, 0.66 - i * 0.12, 4), i % 2 ? trim : white, s * (0.42 + i * 0.05), 0.82 - i * 0.14, -0.05 - i * 0.05, 0.015); f.rotation.z = -s * (0.35 + i * 0.32); f.scale.z = 0.4; }
    if (kind === 5) { add(g, new T.CylinderGeometry(0.43, 0.4, 0.16, 20, 1, true), paint(BRASS, { side: T.DoubleSide }), 0, 0.72, 0); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; add(g, new T.ConeGeometry(0.1, 0.26, 4), BRASS, Math.sin(a) * 0.42, 0.9, Math.cos(a) * 0.42); add(g, new T.SphereGeometry(0.04, 8, 6), i % 2 ? red : blue, Math.sin(a) * 0.42, 1.05, Math.cos(a) * 0.42); } }
    return g;
  }

  function knight(side) {
    const k = { side, root: new T.Group(), man: new T.Group(), gone: new Set(), arms: null, slab: [] };
    const { root, man } = k;
    root.add(man);
    scene.add(root);
    k.boots = [-0.19, 0.19].map((x) => { const b = add(man, new T.SphereGeometry(0.19, 14, 10), SKIN, x, 0.13, 0.06, 0.024); b.scale.set(0.9, 0.75, 1.3); return b; });
    k.coat = paint(red);
    k.trim = paint(gold);
    add(man, new T.CylinderGeometry(0.3, 0.46, 0.78, 20), k.coat, 0, 0.62, 0, 0.028);
    add(man, new T.CylinderGeometry(0.372, 0.392, 0.1, 20), k.trim, 0, 0.62, 0);
    k.head = new T.Group();
    k.head.position.y = 0.94;
    man.add(k.head);
    // The sword arm is on the far side from the shield.
    k.arm = new T.Group();
    k.arm.position.set(-0.4, 0.9, 0.02);
    man.add(k.arm);
    add(k.arm, new T.SphereGeometry(0.17, 12, 10), STEEL, 0, 0, 0, 0.022);
    add(k.arm, new T.CylinderGeometry(0.1, 0.09, 0.36, 10), SKIN, -0.06, -0.2, 0.06, 0.02).rotation.x = -0.3;
    k.hand = new T.Group();
    k.hand.position.set(-0.08, -0.4, 0.14);
    k.arm.add(k.hand);
    add(k.hand, new T.SphereGeometry(0.15, 12, 10), STEEL, 0, 0, 0, 0.022);
    add(k.hand, new T.CylinderGeometry(0.04, 0.04, 0.34, 8), "#5c3a22", 0, 0.02, 0);
    add(k.hand, new T.SphereGeometry(0.07, 8, 8), BRASS, 0, -0.18, 0);
    add(k.hand, new T.BoxGeometry(0.46, 0.08, 0.1), BRASS, 0, 0.2, 0, 0.018);
    const blade = new T.Shape([[-0.085, 0], [0.085, 0], [0.085, 1], [0, 1.2], [-0.085, 1]].map(([x, y]) => new T.Vector2(x, y)));
    add(k.hand, new T.ExtrudeGeometry(blade, { depth: 0.04, bevelEnabled: false }), "#e4e9f2", 0, 0.22, -0.02, 0.02);

    k.shield = new T.Group();
    man.add(k.shield);
    const map = new T.CanvasTexture(Object.assign(document.createElement("canvas"), { width: 768, height: 864 }));
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 8;
    k.map = map;
    const front = paint("#ffffff", { map });
    PIECES.forEach((pts) => {
      const mx = pts.reduce((a, p) => a + p[0], 0) / pts.length, my = pts.reduce((a, p) => a + p[1], 0) / pts.length;
      const s = new T.Shape(pts.map(([x, y]) => new T.Vector2((x - mx) * SIZE, (y - my) * SIZE)));
      const geo = new T.ExtrudeGeometry(s, { depth: 0.11, bevelEnabled: false }), pos = geo.attributes.position, uv = geo.attributes.uv, n = geo.attributes.normal;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i) / SIZE + mx, y = pos.getY(i) / SIZE + my;
        uv.setXY(i, (x + 1) / 2, 1 - (1 - y) / 2.25);
        // The face is flat, but lit as though it bulged.
        if (n.getZ(i) > 0.9) { const v = new T.Vector3(x * 0.55, y * 0.25, 1).normalize(); n.setXYZ(i, v.x, v.y, v.z); }
      }
      const m = add(k.shield, geo, [front, wood], mx * SIZE, my * SIZE, 0, 0.026);
      m.home = m.position.clone();
      k.slab.push(m);
    });
    return k;
  }
  const knights = [knight(-1), knight(1)];

  // The resting pose. `t` is time, so a waiting knight breathes.
  const STAND = 1.72, TURN = 0.62;
  function rest(k, t = 0) {
    const s = -k.side, b = calm ? 0 : Math.sin(t * 2 + (s > 0 ? 0 : 1.4));
    k.root.position.set(k.side * STAND, 0, 0);
    k.root.rotation.set(0, s * TURN, 0);
    k.man.position.set(0, 0, 0);
    k.man.rotation.set(0, 0, 0);
    k.head.position.y = 0.94 + b * 0.012;
    k.head.rotation.set(0, b * 0.05, 0);
    k.arm.rotation.set(-0.35 + b * 0.03, 0, 0.12);
    k.hand.rotation.set(0.25, 0, 0.3);
    k.shield.position.set(0.16, 0.72 + b * 0.012, 0.5);
    k.shield.rotation.set(-0.05, 0.1, 0);
    k.boots.forEach((f, i) => f.position.set(i ? 0.19 : -0.19, 0.13, i ? 0.02 : 0.12));
  }
  knights.forEach((k) => rest(k));

  /* ---------- things that fly ---------- */

  const flying = [];
  const chips = Array.from({ length: 40 }, () => { const m = add(scene, new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial({ color: WOOD }), 0, -9, 0); m.receiveShadow = false; m.visible = false; return m; });
  const throwIt = (m, v, spin, life, floor = 0.03) => { m.visible = true; flying.push({ m, v, spin, life, floor, age: 0 }); };
  function burst(at, colors, count, force, long = 1) {
    let left = count;
    for (const m of chips) {
      if (!left) break;
      if (m.visible) continue;
      left--;
      m.material.color.set(colors[left % colors.length]);
      m.scale.set(rand(0.03, 0.07), rand(0.06, 0.2), 0.03);
      m.position.copy(at);
      const a = rand(0, Math.PI * 2);
      throwIt(m, new T.Vector3(Math.cos(a) * force * rand(0.3, 1), rand(1.5, 4) * Math.min(1.4, force / 2), Math.sin(a) * force * rand(0.3, 1) + 0.8), rand(-14, 14), rand(0.8, 1.5) * long);
    }
  }
  function fly(dt) {
    for (let i = flying.length - 1; i >= 0; i--) {
      const f = flying[i], p = f.m.position;
      f.age += dt;
      f.v.y -= 9.8 * dt;
      p.addScaledVector(f.v, dt);
      f.m.rotation.x += f.spin * dt;
      f.m.rotation.z += f.spin * 0.6 * dt;
      if (p.y < f.floor && f.v.y < 0) {
        p.y = f.floor;
        f.v.set(f.v.x * 0.45, -f.v.y * 0.32, f.v.z * 0.45);
        f.spin *= 0.4;
        // A piece of shield settles flat with its painted side up.
        if (f.flat && f.v.y < 0.7) { f.m.rotation.set(-Math.PI / 2, 0, f.m.rotation.z); f.v.set(0, 0, 0); flying.splice(i, 1); continue; }
      }
      if (f.life && f.age > f.life) { f.m.visible = false; flying.splice(i, 1); }
    }
  }

  /* ---------- pieces of shield ---------- */

  function put(k, gone) {
    k.gone = new Set(gone);
    k.slab.forEach((m, i) => {
      if (k.gone.has(i) && m.parent === scene) return; // it lies where it fell
      const at = flying.findIndex((f) => f.m === m);
      if (at >= 0) flying.splice(at, 1);
      if (m.parent !== k.shield) k.shield.add(m);
      m.position.copy(m.home);
      m.rotation.set(0, 0, 0);
      m.scale.setScalar(1);
      m.visible = !k.gone.has(i);
      if (!m.visible) litter(k, m, i);
    });
  }
  // Pieces lost earlier lie on the grass in front of their owner.
  function litter(k, m, i) {
    scene.add(m);
    m.visible = true;
    m.scale.setScalar(0.8);
    m.position.set(k.side * (2.7 - i * 0.42), 0.02, 1.15 + (i % 3) * 0.42);
    m.rotation.set(-Math.PI / 2, 0, i * 1.7);
  }
  function smash(k, i) {
    const m = k.slab[i];
    k.gone.add(i);
    scene.attach(m);
    const f = { m, v: new T.Vector3(k.side * rand(0.6, 1.4), rand(4, 5), rand(1.8, 2.6)), spin: rand(7, 11) * -k.side, life: 0, floor: 0.03, age: 0, flat: true };
    flying.push(f);
  }

  /* ---------- the clock and the camera ---------- */

  let time = 0, last = 0, running = false, hour = 0, aim = 0, shake = 0, dolly = 0, busy = false, inset = { top: 0, bottom: 0 }, onsky = () => {};
  const mix = (a, b, t) => new T.Color(a).lerp(new T.Color(b), t);
  function light() {
    const i = Math.min(3, Math.floor(hour)), t = hour - i, a = HOURS[i], b = HOURS[i + 1], sky = [0, 1].map((j) => `#${mix(a.sky[j], b.sky[j], t).getHexString()}`), night = Math.max(0, hour - 2.6) / 1.4;
    sun.color.copy(mix(a.sun, b.sun, t));
    sun.intensity = lerp(a.power, b.power, t);
    sun.position.set(...a.at.map((v, j) => lerp(v, b.at[j], t)));
    hemi.color.copy(mix(a.fill, b.fill, t));
    hemi.groundColor.copy(mix(a.low, b.low, t));
    hemi.intensity = lerp(a.soft, b.soft, t);
    lawn.color.copy(mix(a.grass, b.grass, t));
    scene.fog.color.set(sky[1]);
    torch.intensity = night * 26;
    for (const f of fires) f.visible = night > 0.1;
    api.sky = sky;
    onsky(sky);
  }
  function size() {
    const w = canvas.clientWidth, h = canvas.clientHeight, dpr = Math.min(2, devicePixelRatio);
    if (w && h && (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr))) { renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); }
    look(w || 1, h || 1);
  }
  // Fits both knights into the part of the window that the page leaves free.
  function look(w, h) {
    const free = Math.max(120, h - inset.top - inset.bottom), aspect = w / free;
    camera.aspect = w / h;
    const wide = 5.9 - dolly * 0.5, tall = 3.0 - dolly * 0.5, k = Math.tan(camera.fov * Math.PI / 360);
    const far = Math.max(tall / (2 * k), wide / (2 * k * aspect)) * h / free;
    camera.position.set((rand(-1, 1) * shake) * 0.14, 1.75 + rand(-1, 1) * shake * 0.1 + far * 0.05, far);
    camera.lookAt(0, 1.0, 0);
    // On a tall window the spare room goes above the knights rather than below them.
    const spare = free - tall * h / (2 * k * far);
    camera.setViewOffset(w, h, 0, (inset.bottom - inset.top) / 2 - spare * 0.28, w, h);
    camera.updateProjectionMatrix();
  }
  const tweens = new Set();
  // Runs f from 0 to 1 over ms. It keeps its own time, so it also finishes when nothing is being drawn.
  const tween = (ms, f) => new Promise((ok) => {
    if (calm || !running) { f(1); return ok(); }
    tweens.add({ ms, f, ok, at: 0 });
  });

  function frame(now) {
    if (!running) return;
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    time += dt;
    for (const w of [...tweens]) { w.at += dt * 1000; const t = Math.min(1, w.at / w.ms); w.f(t); if (t === 1) { tweens.delete(w); w.ok(); } }
    if (!busy) knights.forEach((k) => rest(k, time));
    if (hour !== aim) { hour = Math.abs(aim - hour) < 0.01 ? aim : lerp(hour, aim, 1 - Math.exp(-dt * 2.2)); light(); }
    cheer = Math.max(0, cheer - dt * 0.35);
    shake = Math.max(0, shake - dt * 4);
    fly(dt);
    seatCrowd(time);
    for (const f of flags) {
      const p = f.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) { const x = f.base[i * 3]; p.setZ(i, Math.sin(time * 5 - x * 5) * 0.13 * x); p.setY(i, f.base[i * 3 + 1] + Math.sin(time * 4 - x * 4) * 0.05 * x); }
      p.needsUpdate = true;
    }
    for (const f of fires) f.scale.set(1, 1 + Math.sin(time * 17 + f.position.x) * 0.16, 1);
    size();
    renderer.render(scene, camera);
  }

  /* ---------- the fight ---------- */

  const charge = (k, x, turn, hop, lean) => {
    const s = -k.side;
    k.root.position.set(k.side * x, Math.abs(Math.sin(hop * Math.PI)) * 0.2, 0);
    k.root.rotation.y = s * lerp(TURN, 1.35, turn);
    k.man.rotation.x = lean;
    k.boots.forEach((f, i) => { f.position.z = Math.sin(hop * Math.PI + i * Math.PI) * 0.26; });
  };

  const fall = (k, t) => {
    k.man.rotation.x = -Math.PI / 2 * t * t;
    k.man.position.y = 0.42 * t * t + Math.sin(t * Math.PI) * 0.15;
  };
  // Each scene takes the stage from the one before, whose remaining moves then do nothing.
  let scenes = 0;
  const stage = () => { const my = ++scenes; busy = true; dolly = 0; return { on: () => my === scenes, move: (ms, f) => my === scenes ? tween(ms, (t) => { if (my === scenes) f(t); }) : Promise.resolve() }; };

  const api = {
    sky: HOURS[0].sky,
    set onsky(f) { onsky = f; light(); },
    dress(side, arms) {
      const k = knights[side], key = arms.join();
      if (k.arms === key) return;
      k.arms = key;
      face(k.map.image, arms);
      k.map.needsUpdate = true;
      const [, a, b, , h] = arms;
      k.coat.color.set(COLOURS[a][1]);
      k.trim.color.set(COLOURS[b][1]);
      if (k.helm === `${h},${b}`) return;
      k.helm = `${h},${b}`;
      k.head.traverse((o) => { o.geometry?.dispose(); if (o.material !== ink) o.material?.dispose(); });
      k.head.clear();
      k.head.add(helm(h, COLOURS[b][1]));
    },
    // Which rounds each side has lost, as [mine, theirs].
    score(lost) { scenes++; busy = false; dolly = 0; knights.forEach((k, i) => { rest(k, time); put(k, lost[i]); }); },
    hour(i, now) { aim = i; if (now || calm || !running) { hour = i; light(); } },
    room(top, bottom) { inset = { top, bottom }; },
    start() { if (running) return; running = true; last = performance.now(); requestAnimationFrame(frame); },
    stop() { running = false; for (const w of tweens) { w.f(1); w.ok(); } tweens.clear(); },
    cheer(n = 1) { cheer = Math.max(cheer, n); },

    // One clash over round i. winner is 1 for the left knight, -1 for the right, 0 for a draw. hit() is called on contact.
    async clash(i, winner, hit = () => {}) {
      const { on, move } = stage(), both = (f) => knights.forEach(f), lose = winner ? knights[winner > 0 ? 1 : 0] : null;
      await move(260, (t) => { dolly = ease(t); both((k) => { charge(k, STAND + ease(t) * 0.35, 0, 0, -0.16 * ease(t)); k.arm.rotation.x = lerp(-0.35, -2.5, ease(t)); }); });
      await move(430, (t) => both((k) => { charge(k, lerp(STAND + 0.35, 0.62, t * t), ease(Math.min(1, t * 1.6)), t * 3, lerp(-0.16, 0.24, t)); k.shield.position.z = lerp(0.5, 0.62, t); }));
      hit();
      if (!on()) return;
      shake = calm ? 0 : 1;
      cheer = winner ? 1 : 0.5;
      const mid = new T.Vector3(0, 0.95, 0.25);
      burst(mid, winner ? [WOOD, "#d9a566", COLOURS[+lose.arms.split(",")[1]][1]] : ["#fff4c2", BRASS], winner ? 22 : 12, winner ? 3.4 : 2.2);
      if (lose) smash(lose, i);
      await move(90, () => {});
      const from = 0.62;
      await move(620, (t) => both((k) => {
        const hurt = k === lose, far = hurt ? 2.1 : lose ? 1.0 : 1.75;
        charge(k, lerp(from, far, out(t)), 1 - ease(t) * 0.8, 0, hurt ? -0.55 * Math.sin(Math.min(1, t * 1.2) * Math.PI) : 0.1 * (1 - t));
        k.root.position.y = hurt ? Math.sin(t * Math.PI) * 0.38 : 0;
        k.head.rotation.z = hurt ? Math.sin(t * 16) * 0.22 * (1 - t) : 0;
        k.arm.rotation.x = hurt ? lerp(-2.5, -0.5, t) : lerp(-2.5, winner && !hurt ? -2.9 : -0.35, t);
      }));
      if (lose) { const win = knights[winner > 0 ? 0 : 1]; await move(520, (t) => { win.root.position.y = Math.abs(Math.sin(t * Math.PI * 2)) * 0.22; }); }
      const start = knights.map((k) => [k.root.position.x, k.root.rotation.y, k.arm.rotation.x, k.shield.position.z]);
      await move(520, (t) => {
        dolly = 1 - ease(t);
        both((k, j) => {
          const [x, turn, arm, z] = start[j];
          k.root.position.set(lerp(x, k.side * STAND, ease(t)), Math.abs(Math.sin(t * Math.PI * 3)) * 0.08, 0);
          k.root.rotation.y = lerp(turn, -k.side * TURN, ease(t));
          k.arm.rotation.x = lerp(arm, -0.35, ease(t));
          k.shield.position.z = lerp(z, 0.5, t);
          k.man.rotation.x = 0;
        });
      });
      if (on()) { dolly = 0; busy = false; }
    },

    // The end of the day: the loser goes down and the winner celebrates.
    // `still` goes straight to how they end up.
    async finale(winner, still) {
      const { on, move } = stage();
      const lose = knights[winner > 0 ? 1 : 0], win = knights[winner > 0 ? 0 : 1], colours = win.arms.split(",").slice(1, 3).map((c) => COLOURS[c][1]);
      if (!winner) { busy = false; cheer = 1; return; }
      rest(lose); rest(win);
      if (still || calm) { fall(lose, 1); win.arm.rotation.x = -2.9; win.hand.rotation.set(0, 0, 0); win.root.rotation.y = -win.side * 0.2; return; }
      await move(300, (t) => { lose.man.rotation.x = 0.12 * Math.sin(t * Math.PI); });
      move(700, (t) => { fall(lose, t); if (t === 1 && !calm) shake = 0.6; });
      for (let n = 0; n < 4 && on(); n++) {
        cheer = 1;
        burst(new T.Vector3(win.side * STAND, 2.4, 0.2), [...colours, "#ffffff"], 10, 2.6, 1.6);
        await move(460, (t) => { win.root.position.y = Math.sin(t * Math.PI) * 0.5; win.arm.rotation.x = -2.9; win.hand.rotation.set(0, 0, 0); win.root.rotation.y = -win.side * lerp(TURN, 0.2, n ? 1 : t); });
      }
      // Both stay as they fell until the field is set again.
    },

    // A picture of the field as it stands, with its sky, for sharing.
    picture(w, h, room) {
      const c = document.createElement("canvas"), g = c.getContext("2d"), was = inset, sky = g.createLinearGradient(0, 0, 0, h * 0.62);
      c.width = w; c.height = h;
      inset = room;
      renderer.setPixelRatio(1);
      renderer.setSize(w, h, false);
      look(w, h);
      seatCrowd(time);
      renderer.render(scene, camera);
      sky.addColorStop(0, api.sky[0]);
      sky.addColorStop(1, api.sky[1]);
      g.fillStyle = sky;
      g.fillRect(0, 0, w, h);
      g.drawImage(canvas, 0, 0, w, h);
      inset = was;
      size();
      renderer.render(scene, camera);
      return c;
    },
  };
  light();
  return api;
}
