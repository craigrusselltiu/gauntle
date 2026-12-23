// A 360 degree photo viewer: one screen-filling triangle and a shader that looks up the photo.
import { h } from "./ui.js";

const VERT = "attribute vec2 p;varying vec2 v;void main(){v=p;gl_Position=vec4(p,0.,1.);}";
const FRAG = `precision highp float;varying vec2 v;uniform sampler2D photo;uniform vec2 turn,size;
void main(){vec3 d=normalize(vec3(v*size,-1.));float c=cos(turn.y),s=sin(turn.y);
d=vec3(d.x,d.y*c-d.z*s,d.z*c+d.y*s);
float u=(atan(d.x,-d.z)+turn.x)/6.2831853+.5;
gl_FragColor=texture2D(photo,vec2(fract(u),.5-asin(clamp(d.y,-1.,1.))/3.1415927));}`;

export function look(box, url) {
  const canvas = h("canvas", { tabindex: "0", role: "img", "aria-label": "Street view. Drag or use the arrow keys to look around." });
  const note = h("p.loading", { role: "status" });
  box.append(canvas, note);
  const gl = canvas.getContext("webgl");
  // Without WebGL the flat photo still plays.
  if (!gl) return box.replaceChildren(h("img", { src: url, alt: "Panorama" }));
  let yaw = 0, pitch = 0, zoom = 1, ready = false, queued = false;

  const prog = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    gl.attachShader(prog, s);
  }
  gl.linkProgram(prog);
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const at = gl.getAttribLocation(prog, "p"), turn = gl.getUniformLocation(prog, "turn"), size = gl.getUniformLocation(prog, "size");
  gl.enableVertexAttribArray(at);
  gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);

  const draw = () => { if (!queued) { queued = true; requestAnimationFrame(paint); } };
  function paint() {
    queued = false;
    if (!ready || !canvas.clientWidth) return;
    const dpr = Math.min(2, devicePixelRatio), w = Math.round(canvas.clientWidth * dpr), t = Math.round(canvas.clientHeight * dpr);
    if (canvas.width !== w || canvas.height !== t) { canvas.width = w; canvas.height = t; gl.viewport(0, 0, w, t); }
    const k = 0.9 / zoom;
    gl.uniform2f(turn, yaw, pitch);
    gl.uniform2f(size, w > t ? k : k * w / t, w > t ? k * t / w : k);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  // The floor of most of these photos is the car that took them, so looking down stops short of it.
  const steer = (dx, dy) => { yaw += dx; pitch = Math.max(-0.4, Math.min(1, pitch + dy)); draw(); };
  const magnify = (by) => { zoom = Math.max(1, Math.min(4, zoom * by)); draw(); };

  const load = () => {
    note.textContent = "Loading the view";
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const max = gl.getParameter(gl.MAX_TEXTURE_SIZE);
      let source = img;
      if (img.width > max) {
        source = h("canvas", { width: max, height: max / 2 });
        source.getContext("2d").drawImage(img, 0, 0, max, max / 2);
      }
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, source);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      ready = true;
      note.remove();
      draw();
    };
    img.onerror = () => note.replaceChildren("The view did not load. ", h("button.quiet", { type: "button", onclick: load }, "Retry"));
    img.src = url;
  };
  load();

  const fingers = new Map();
  const gap = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
  canvas.onpointerdown = (e) => { canvas.setPointerCapture(e.pointerId); fingers.set(e.pointerId, [e.clientX, e.clientY]); };
  canvas.onpointerup = canvas.onpointercancel = (e) => fingers.delete(e.pointerId);
  canvas.onpointermove = (e) => {
    const was = fingers.get(e.pointerId);
    if (!was) return;
    const before = fingers.size === 2 && gap();
    fingers.set(e.pointerId, [e.clientX, e.clientY]);
    if (before) return magnify(gap() / before);
    const k = 1.5 / zoom / Math.max(canvas.clientWidth, canvas.clientHeight);
    steer((was[0] - e.clientX) * k, (e.clientY - was[1]) * k);
  };
  canvas.addEventListener("wheel", (e) => { e.preventDefault(); magnify(Math.exp(-e.deltaY / 500)); }, { passive: false });
  canvas.onkeydown = (e) => {
    const d = { ArrowLeft: [-0.12, 0], ArrowRight: [0.12, 0], ArrowUp: [0, 0.1], ArrowDown: [0, -0.1] }[e.key];
    if (d) { e.preventDefault(); steer(...d); }
  };
  new ResizeObserver(draw).observe(canvas);
}
