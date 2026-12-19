// Axis engine: one shared runtime for every site in the collection.
// Each site supplies a definition: params, three scenarios, metrics, notes,
// setup(ctx) to build its scene and update(ctx, dt) to step its model.
import * as THREE from './lib/three.module.min.js';
import { SITES, CATS } from './catalog.js';

export { THREE };

const $ = (tag, attrs = {}, html = '') => {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') el.className = v; else if (k in el && typeof v !== 'string') el[k] = v; else el.setAttribute(k, v);
  }
  if (html) el.innerHTML = html;
  return el;
};
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;

export function fmt(v, dp = 2, unit = '') {
  if (v == null || Number.isNaN(v)) return '—';
  if (typeof v === 'string') return v;
  if (!Number.isFinite(v)) return v > 0 ? '∞' : '−∞';
  const a = Math.abs(v);
  let s;
  if (a >= 1e9) s = (v / 1e9).toFixed(2) + 'B';
  else if (a >= 1e6) s = (v / 1e6).toFixed(2) + 'M';
  else if (a >= 1e4) s = Math.round(v).toLocaleString('en-US');
  else s = v.toFixed(dp);
  if (unit === '$') return (v < 0 ? '−$' : '$') + s.replace('-', '');
  return s.replace('-', '−') + (unit ? (unit === '%' || unit === '°' || unit === '×' ? unit : ' ' + unit) : '');
}

// Seeded random numbers so every scenario replays the same way.
export function rng(seed = 1) {
  let s = seed >>> 0 || 1;
  const r = () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  r.normal = () => { let u = 0, v = 0; while (!u) u = r(); while (!v) v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  return r;
}

const RAMP = ['#2b2d6e', '#2a5aa8', '#1f9bb0', '#3ecf8e', '#c8e86b', '#ffd166', '#ff8c5a'];
function ramp(t) {
  t = clamp(t, 0, 1) * (RAMP.length - 1);
  const i = Math.min(RAMP.length - 2, Math.floor(t));
  return new THREE.Color(RAMP[i]).lerp(new THREE.Color(RAMP[i + 1]), t - i);
}

// 4D helpers: rotate in the six planes, then project to 3D by perspective along w.
export function rot4(p, a) {
  let [x, y, z, w] = p, c, s, t;
  const pl = [[0, 1, a.xy], [0, 2, a.xz], [0, 3, a.xw], [1, 2, a.yz], [1, 3, a.yw], [2, 3, a.zw]];
  const v = [x, y, z, w];
  for (const [i, j, ang] of pl) {
    if (!ang) continue;
    c = Math.cos(ang); s = Math.sin(ang);
    t = v[i] * c - v[j] * s; v[j] = v[i] * s + v[j] * c; v[i] = t;
  }
  return v;
}
export function proj4(v, d = 3) { const k = d / (d - v[3]); return [v[0] * k, v[1] * k, v[2] * k, k]; }

function orbit(camera, dom, target, state) {
  const sph = new THREE.Spherical().setFromVector3(camera.position.clone().sub(target));
  const home = { r: sph.radius, th: sph.theta, ph: sph.phi };
  let drag = null, pinch = null;
  const apply = () => {
    sph.phi = clamp(sph.phi, 0.08, Math.PI - 0.08);
    sph.radius = clamp(sph.radius, home.r * 0.25, home.r * 3);
    camera.position.copy(new THREE.Vector3().setFromSpherical(sph).add(target));
    camera.lookAt(target);
  };
  const pts = new Map();
  dom.addEventListener('pointerdown', e => { pts.set(e.pointerId, e); dom.setPointerCapture(e.pointerId); drag = { x: e.clientX, y: e.clientY }; state.touched(); });
  dom.addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId)) return;
    pts.set(e.pointerId, e);
    if (pts.size === 2) {
      const [a, b] = [...pts.values()];
      const d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
      if (pinch) { sph.radius *= pinch / d; apply(); }
      pinch = d; return;
    }
    if (!drag) return;
    sph.theta -= (e.clientX - drag.x) * 0.006; sph.phi -= (e.clientY - drag.y) * 0.006;
    drag = { x: e.clientX, y: e.clientY }; apply();
  });
  const up = e => { pts.delete(e.pointerId); if (pts.size < 2) pinch = null; if (!pts.size) drag = null; };
  dom.addEventListener('pointerup', up); dom.addEventListener('pointercancel', up);
  dom.addEventListener('wheel', e => { e.preventDefault(); sph.radius *= Math.exp(e.deltaY * 0.001); apply(); state.touched(); }, { passive: false });
  dom.addEventListener('dblclick', () => { sph.radius = home.r; sph.theta = home.th; sph.phi = home.ph; apply(); });
  apply();
  return { spin(d) { if (!drag) { sph.theta += d; apply(); } }, apply };
}

function skyTexture([top, bottom]) {
  const c = document.createElement('canvas'); c.width = 4; c.height = 256; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, top); gr.addColorStop(1, bottom); g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// Merge simple geometries (with a transform each) into one, for instancing props.
export function merge(parts) {
  const pos = [], nor = [], col = [];
  for (const [g0, m, color] of parts) {
    const g = (g0.index ? g0.toNonIndexed() : g0.clone()); if (m) g.applyMatrix4(m);
    pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array);
    const c = new THREE.Color(color || '#ffffff'); for (let i = 0; i < g.attributes.position.count; i++) col.push(c.r, c.g, c.b);
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return out;
}
const M4 = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(s, s, s));
// A standing person about 1.75 units tall, feet at y = 0, facing +z. Colours: shirt, trousers, skin.
export function personGeometry(shirt = '#4d7cff', pants = '#2a3142', skin = '#e0b48f') {
  return merge([
    [new THREE.CapsuleGeometry(0.075, 0.72, 4, 8), M4(-0.1, 0.43), pants], [new THREE.CapsuleGeometry(0.075, 0.72, 4, 8), M4(0.1, 0.43), pants],
    [new THREE.CapsuleGeometry(0.17, 0.42, 4, 10), M4(0, 1.12), shirt],
    [new THREE.CapsuleGeometry(0.06, 0.55, 4, 8), M4(-0.26, 1.08, 0, 0, 0, 0.12), shirt], [new THREE.CapsuleGeometry(0.06, 0.55, 4, 8), M4(0.26, 1.08, 0, 0, 0, -0.12), shirt],
    [new THREE.SphereGeometry(0.12, 14, 10), M4(0, 1.6), skin],
  ]);
}
// A small car about 4.2 long (x), 1.8 wide, 1.45 tall, wheels on y = 0.
export function carGeometry(body = '#d84a4a') {
  const w = new THREE.CylinderGeometry(0.33, 0.33, 0.22, 14);
  return merge([
    [new THREE.BoxGeometry(4.2, 0.65, 1.75), M4(0, 0.6), body], [new THREE.BoxGeometry(2.2, 0.55, 1.55), M4(-0.2, 1.2), body],
    [new THREE.BoxGeometry(2.25, 0.42, 1.5), M4(-0.2, 1.22), '#1b2433'],
    [w, M4(1.35, 0.33, 0.85, Math.PI / 2), '#111418'], [w, M4(-1.35, 0.33, 0.85, Math.PI / 2), '#111418'], [w, M4(1.35, 0.33, -0.85, Math.PI / 2), '#111418'], [w, M4(-1.35, 0.33, -0.85, Math.PI / 2), '#111418'],
    [new THREE.BoxGeometry(0.06, 0.18, 0.4), M4(2.11, 0.7, 0.55), '#fff3c4'], [new THREE.BoxGeometry(0.06, 0.18, 0.4), M4(2.11, 0.7, -0.55), '#fff3c4'],
  ]);
}
export function treeGeometry() {
  return merge([[new THREE.CylinderGeometry(0.12, 0.16, 1.2, 8), M4(0, 0.6), '#6b4a31'], [new THREE.ConeGeometry(0.8, 1.6, 10), M4(0, 1.6), '#2f7a4a'], [new THREE.ConeGeometry(0.6, 1.2, 10), M4(0, 2.3), '#3c9058']]);
}
export function rocketGeometry() {
  const fin = new THREE.BoxGeometry(0.04, 0.5, 0.35);
  return merge([
    [new THREE.CylinderGeometry(0.22, 0.22, 2.4, 20), M4(0, 1.2), '#eef1f6'], [new THREE.ConeGeometry(0.22, 0.6, 20), M4(0, 2.7), '#d84a4a'],
    [new THREE.CylinderGeometry(0.225, 0.225, 0.08, 20), M4(0, 1.4), '#1b2433'], [new THREE.CylinderGeometry(0.14, 0.2, 0.25, 16), M4(0, -0.1), '#5b6477'],
    [fin, M4(0.25, 0.2), '#d84a4a'], [fin, M4(-0.25, 0.2), '#d84a4a'], [fin, M4(0, 0.2, 0.25, 0, Math.PI / 2), '#d84a4a'], [fin, M4(0, 0.2, -0.25, 0, Math.PI / 2), '#d84a4a'],
  ]);
}
function windowTexture(floors, cols, lit = 0.55, seed = 3) {
  const c = document.createElement('canvas'); c.width = cols * 16; c.height = floors * 16; const g = c.getContext('2d'); let s = seed;
  g.fillStyle = '#2a3142'; g.fillRect(0, 0, c.width, c.height);
  for (let y = 0; y < floors; y++) for (let x = 0; x < cols; x++) { s = (s * 9301 + 49297) % 233280; g.fillStyle = s / 233280 < lit ? '#ffd98a' : '#3a465e'; g.fillRect(x * 16 + 3, y * 16 + 4, 10, 9); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; return t;
}

export function run(def) {
  const idx = SITES.findIndex(s => s.id === def.id);
  const meta = SITES[idx] || { title: def.title, cat: 'math' };
  const cat = CATS[meta.cat] || { name: '', color: '#7cf0c5' };
  document.documentElement.style.setProperty('--acc', cat.color);
  const prev = SITES[(idx - 1 + SITES.length) % SITES.length], next = SITES[(idx + 1) % SITES.length];

  const P = {};
  for (const p of def.params) P[p.key] = p.value;
  const app = document.getElementById('app');
  app.className = 'site';
  app.innerHTML = `
  <div class="top"><a class="home" href="../" aria-label="Axis gallery"><img src="../mark.svg" alt="">Axis</a>
   <div class="ttl"><b>${esc(meta.title)}</b> · ${esc(cat.name)}</div>
   <nav><button class="btn on" id="auto" aria-pressed="true">Autopilot</button><button class="btn" id="play">Pause</button><button class="btn" id="spd">1×</button></nav></div>
  <div class="stage"><canvas aria-label="${esc(meta.title)} 3D view"></canvas>
   <div class="hud"><div class="kick">${String(idx + 1).padStart(2, '0')} · ${esc(cat.name)}</div><h1>${esc(meta.title)}</h1><p>${esc(def.intro)}</p></div>
   <div class="status"><span class="chip live" id="scn">Scenario <b></b></span><span class="chip" id="clk">t <b>0.0</b></span><span class="chip">Drag to orbit · scroll to zoom · double-click to reset</span></div></div>
  <aside class="side">
   <section><h2>Scenarios</h2><div class="row scen" id="scen"></div><p class="fine" id="scdesc"></p></section>
   <section><h2>Controls</h2><div class="ctrl" id="ctrl"></div></section>
   <section><h2>Live readout</h2><div class="metrics" id="met"></div></section>
   <section><h2>Over time</h2><canvas class="chart" id="chart" width="640" height="240"></canvas><div class="chartlbl" id="chl"></div></section>
   <section class="row"><button class="btn" id="csv">Download CSV</button><button class="btn" id="reset">Reset model</button></section>
   <section><h2>How it works</h2><div class="notes">${def.notes.map(([h, t]) => `<div><h3>${esc(h)}</h3><p>${t}</p></div>`).join('')}</div>
    <p class="fine" style="margin-top:.8rem">${esc(def.fine || 'An educational model with simplified assumptions. Not advice and not live data.')}</p></section>
   <nav class="pager"><a href="../${prev.id}/">← ${esc(prev.title)}</a><a href="../${next.id}/">${esc(next.title)} →</a></nav>
  </aside>`;

  const canvas = app.querySelector('canvas'), stage = app.querySelector('.stage');
  let renderer = null;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: false });
    renderer.setPixelRatio(Math.min(2, devicePixelRatio));
    renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
  } catch (e) {
    stage.insertAdjacentHTML('beforeend', '<div class="nogl">This browser could not start WebGL, so the 3D view is hidden. The model, readout and chart below still run.</div>');
  }
  const scene = new THREE.Scene();
  scene.background = skyTexture(def.sky || ['#16203a', '#080a10']);
  scene.fog = def.fog === false ? null : new THREE.Fog((def.sky || [])[1] || def.bg || '#080a10', 40, 120);
  const camera = new THREE.PerspectiveCamera(def.fov || 45, 1, 0.05, 500);
  const cam = def.camera || { pos: [12, 9, 14], target: [0, 1, 0] };
  camera.position.set(...cam.pos);
  const target = new THREE.Vector3(...cam.target);
  scene.add(new THREE.HemisphereLight('#dfe8ff', '#3a4256', 2.0));
  const sun = new THREE.DirectionalLight('#ffffff', 2.2); sun.position.set(8, 14, 6); scene.add(sun);

  // ------- helpers exposed to sites -------
  const acc = new THREE.Color(cat.color);
  const ctx = {
    THREE, scene, camera, P, acc, ramp, rng, clamp, lerp, rot4, proj4, fmt, t: 0,
    mat: (color = acc, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.1, ...o }),
    mesh(geom, color, o = {}, parent = scene) { const m = new THREE.Mesh(geom, ctx.mat(color, o)); parent.add(m); return m; },
    box(w, h, d, color, parent) { return ctx.mesh(new THREE.BoxGeometry(w, h, d), color, {}, parent); },
    ball(r, color, parent, o) { return ctx.mesh(new THREE.SphereGeometry(r, 24, 16), color, o, parent); },
    line(pts = [], color = acc, parent = scene, o = {}) {
      const g = new THREE.BufferGeometry();
      const l = new (o.segments ? THREE.LineSegments : THREE.Line)(g, new THREE.LineBasicMaterial({ color, transparent: o.opacity != null, opacity: o.opacity ?? 1 }));
      parent.add(l); ctx.setLine(l, pts); return l;
    },
    setLine(l, pts) {
      const n = pts.length, attr = l.geometry.getAttribute('position');
      if (!attr || attr.count < n) l.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(Math.max(n, 2) * 3), 3));
      const a = l.geometry.getAttribute('position').array;
      for (let i = 0; i < n; i++) { const p = pts[i]; a[i * 3] = p[0] ?? p.x; a[i * 3 + 1] = p[1] ?? p.y; a[i * 3 + 2] = p[2] ?? p.z; }
      l.geometry.setDrawRange(0, n); l.geometry.getAttribute('position').needsUpdate = true; l.geometry.computeBoundingSphere();
    },
    label(text, color = '#e9edf5', size = 0.6, parent = scene) {
      const c = document.createElement('canvas'); c.width = 512; c.height = 96;
      const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
      s.userData = { c, tex, color, size }; s.renderOrder = 10; parent.add(s); ctx.setLabel(s, text); return s;
    },
    setLabel(s, text) {
      if (s.userData.text === text) return; s.userData.text = text;
      const { c, tex, color, size } = s.userData, g = c.getContext('2d');
      g.clearRect(0, 0, c.width, c.height); g.font = '600 44px "Space Grotesk", sans-serif';
      const w = Math.min(c.width - 8, g.measureText(text).width + 28);
      g.fillStyle = 'rgba(8,10,16,.72)'; g.beginPath(); g.roundRect((c.width - w) / 2, 14, w, 68, 34); g.fill();
      g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, c.width / 2, 50, c.width - 30);
      tex.needsUpdate = true; s.scale.set(size * 5.33, size, 1);
    },
    surface(nx, nz, w, d, parent = scene, o = {}) {
      const g = new THREE.PlaneGeometry(w, d, nx, nz); g.rotateX(-Math.PI / 2);
      g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3));
      const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.6, transparent: o.opacity != null, opacity: o.opacity ?? 1, wireframe: !!o.wire }));
      m.userData = { nx, nz, w, d }; parent.add(m); return m;
    },
    // fn(u,v) with u,v in [0,1] returns [height, colourT]
    // parametric surface: fn(u, v) → [x, y, z, t] with u, v in 0..1; t as in setSurface
    param(nu, nv, fn, parent = scene, o = {}) {
      const g = new THREE.PlaneGeometry(1, 1, nu, nv);
      g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3));
      const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: o.roughness ?? 0.45, metalness: o.metalness ?? 0.05, transparent: o.opacity != null, opacity: o.opacity ?? 1, wireframe: !!o.wire, flatShading: !!o.flat }));
      m.userData = { nx: nu, nz: nv, param: true }; parent.add(m); if (fn) ctx.setParam(m, fn); return m;
    },
    setParam(m, fn) {
      const { nx, nz } = m.userData, pos = m.geometry.attributes.position, col = m.geometry.attributes.color;
      for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
        const k = j * (nx + 1) + i, r = fn(i / nx, j / nz), t = r[3];
        pos.setXYZ(k, Number.isFinite(r[0]) ? r[0] : 0, Number.isFinite(r[1]) ? r[1] : 0, Number.isFinite(r[2]) ? r[2] : 0);
        const c = t === null ? BGC : t?.isColor ? t : ramp(t ?? 0.5); col.setXYZ(k, c.r, c.g, c.b);
      }
      pos.needsUpdate = col.needsUpdate = true; m.geometry.computeVertexNormals(); m.geometry.computeBoundingSphere();
    },
    setSurface(m, fn) {
      const { nx, nz } = m.userData, pos = m.geometry.attributes.position, col = m.geometry.attributes.color;
      for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
        const k = j * (nx + 1) + i, [h, t] = fn(i / nx, j / nz);
        pos.setY(k, Number.isFinite(h) ? h : 0); const c = t === null ? BGC : t?.isColor ? t : ramp(t ?? 0.5); col.setXYZ(k, c.r, c.g, c.b);
      }
      pos.needsUpdate = col.needsUpdate = true; m.geometry.computeVertexNormals(); m.geometry.computeBoundingSphere();
    },
    points(n, size = 0.12, parent = scene) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
      g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3));
      const p = new THREE.Points(g, new THREE.PointsMaterial({ size, vertexColors: true, sizeAttenuation: true }));
      parent.add(p); return p;
    },
    setPoint(p, i, x, y, z, color) {
      const a = p.geometry.attributes.position; a.setXYZ(i, x, y, z); a.needsUpdate = true;
      if (color) { const c = color.isColor ? color : new THREE.Color(color); p.geometry.attributes.color.setXYZ(i, c.r, c.g, c.b); p.geometry.attributes.color.needsUpdate = true; }
    },
    inst(geom, n, color = acc, parent = scene, o = {}) {
      const m = new THREE.InstancedMesh(geom, ctx.mat('#ffffff', o), n);
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); parent.add(m);
      const c = new THREE.Color(color); for (let i = 0; i < n; i++) m.setColorAt(i, c);
      m.count = n; return m;
    },
    setInst(m, i, x, y, z, sx = 1, sy = 1, sz = 1, color, q) {
      _o.position.set(x, y, z); _o.scale.set(sx || 1e-4, sy || 1e-4, sz || 1e-4);
      if (q) _o.quaternion.copy(q); else _o.quaternion.identity();
      _o.updateMatrix(); m.setMatrixAt(i, _o.matrix); m.instanceMatrix.needsUpdate = true;
      if (color) { m.setColorAt(i, color.isColor ? color : _c.set(color)); m.instanceColor.needsUpdate = true; }
    },
    floor(size = 20, div = 20, y = 0) { const g = new THREE.GridHelper(size, div, '#2c3650', '#1a2133'); g.position.y = y; scene.add(g); return g; },
    group(parent = scene) { const g = new THREE.Group(); parent.add(g); return g; },
    clear(g) { for (const c of [...g.children]) { g.remove(c); c.geometry?.dispose?.(); } },
    vmat: (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, ...o }),
    person(shirt, parent = scene, pants, skin) { const m = new THREE.Mesh(personGeometry(shirt, pants, skin), ctx.vmat()); parent.add(m); return m; },
    car(color, parent = scene) { const m = new THREE.Mesh(carGeometry(color), ctx.vmat({ metalness: 0.3, roughness: 0.4 })); parent.add(m); return m; },
    tree(parent = scene) { const m = new THREE.Mesh(treeGeometry(), ctx.vmat()); parent.add(m); return m; },
    rocket(parent = scene) { const m = new THREE.Mesh(rocketGeometry(), ctx.vmat({ metalness: 0.2, roughness: 0.35 })); parent.add(m); return m; },
    building(w, h, d, parent = scene, seed = 3) {
      const tex = windowTexture(Math.max(2, Math.round(h * 1.2)), Math.max(2, Math.round(w * 1.5)), 0.5, seed), side = new THREE.MeshStandardMaterial({ map: tex, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.35, roughness: 0.8 });
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [side, side, new THREE.MeshStandardMaterial({ color: '#30384a' }), side, side, side]); m.position.y = h / 2; parent.add(m); return m;
    },
    instProps(geom, n, parent = scene) { const m = new THREE.InstancedMesh(geom, ctx.vmat(), n); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); parent.add(m); return m; },
    personGeometry, carGeometry, treeGeometry, rocketGeometry, merge, M4,
    tube(pts, r, color, parent = scene) {
      const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)));
      return ctx.mesh(new THREE.TubeGeometry(curve, Math.max(8, pts.length * 2), r, 8, false), color, {}, parent);
    },
  };
  const _o = new THREE.Object3D(), _c = new THREE.Color(), BGC = new THREE.Color(def.bg || '#080a10');

  // ------- UI -------
  const ctrl = app.querySelector('#ctrl'), inputs = {};
  for (const p of def.params) {
    const lab = $('label');
    lab.innerHTML = `<span class="lv"><span>${esc(p.label)}</span><output></output></span>`;
    const inp = $('input', { type: 'range', min: p.min, max: p.max, step: p.step ?? (p.max - p.min) / 100 });
    inp.value = P[p.key];
    inp.addEventListener('input', () => { P[p.key] = +inp.value; show(p); touched(); changed(); });
    lab.append(inp); ctrl.append(lab); inputs[p.key] = { inp, out: lab.querySelector('output') };
  }
  const show = p => { inputs[p.key].out.textContent = fmt(P[p.key], p.dp ?? 2, p.unit || ''); };
  const syncUI = () => def.params.forEach(p => { inputs[p.key].inp.value = P[p.key]; show(p); });
  syncUI();

  const met = app.querySelector('#met'), mEls = {};
  for (const m of def.metrics) { const d = $('div', { class: 'metric' }, `<span>${esc(m.label)}</span><b>—</b>`); met.append(d); mEls[m.key] = d.querySelector('b'); }

  const scen = app.querySelector('#scen'), scDesc = app.querySelector('#scdesc'), scChip = app.querySelector('#scn b');
  let si = 0;
  const sBtns = def.scenarios.map((s, i) => { const b = $('button', { class: 'btn' }, esc(s.name)); b.onclick = () => { touched(); go(i); }; scen.append(b); return b; });

  // tween params toward a scenario
  let tween = null;
  function go(i, smooth = true) {
    si = i; const s = def.scenarios[i];
    sBtns.forEach((b, k) => b.classList.toggle('on', k === i));
    scChip.textContent = s.name; scDesc.textContent = s.desc || '';
    const from = { ...P }, to = { ...P, ...s.values };
    if (!smooth) { Object.assign(P, to); syncUI(); changed(true); return; }
    tween = { from, to, t0: performance.now(), dur: 1400 };
  }

  let autopilot = true, lastTouch = 0, playing = true, speed = 1, nextSwitch = 0;
  const autoBtn = app.querySelector('#auto');
  function setAuto(on) { autopilot = on; autoBtn.classList.toggle('on', on); autoBtn.setAttribute('aria-pressed', on); autoBtn.textContent = on ? 'Autopilot' : 'Autopilot off'; nextSwitch = performance.now() + (def.dwell || 11000); }
  function touched() { if (autopilot) setAuto(false); lastTouch = performance.now(); }
  autoBtn.onclick = () => setAuto(!autopilot);
  const playBtn = app.querySelector('#play');
  playBtn.onclick = () => { playing = !playing; playBtn.textContent = playing ? 'Pause' : 'Play'; };
  const spdBtn = app.querySelector('#spd'), SPEEDS = [1, 2, 4, 0.5];
  spdBtn.onclick = () => { speed = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length]; spdBtn.textContent = speed + '×'; };

  // CSV log
  const log = [];
  app.querySelector('#csv').onclick = () => {
    const keys = def.params.map(p => p.key), mk = def.metrics.map(m => m.key);
    const head = ['time', 'scenario', ...def.params.map(p => p.label), ...def.metrics.map(m => m.label)];
    const rows = [head, ...log.map(r => [r.t.toFixed(2), r.s, ...keys.map(k => r.p[k]), ...mk.map(k => r.m[k])])];
    const csv = rows.map(r => r.map(v => typeof v === 'string' && /[",]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v).join(',')).join('\n');
    const a = $('a', { href: URL.createObjectURL(new Blob([csv], { type: 'text/csv' })), download: def.id + '.csv' }); a.click();
  };

  // chart
  const chart = app.querySelector('#chart'), cg = chart.getContext('2d'), series = [];
  const ch = def.chart || { key: def.metrics[0].key };
  const chMeta = def.metrics.find(m => m.key === ch.key) || def.metrics[0];
  app.querySelector('#chl').textContent = ch.label || chMeta.label;
  function drawChart() {
    const W = chart.width, H = chart.height; cg.clearRect(0, 0, W, H);
    const v = series.filter(Number.isFinite); if (v.length < 2) return;
    let lo = Math.min(...v), hi = Math.max(...v); if (hi - lo < 1e-9) { hi += 1; lo -= 1; }
    cg.strokeStyle = '#263044'; cg.lineWidth = 1;
    for (let i = 1; i < 4; i++) { cg.beginPath(); cg.moveTo(0, H * i / 4); cg.lineTo(W, H * i / 4); cg.stroke(); }
    cg.strokeStyle = cat.color; cg.lineWidth = 3; cg.beginPath();
    series.forEach((y, i) => { const X = i / (series.length - 1) * W, Y = H - 12 - (y - lo) / (hi - lo) * (H - 24); i ? cg.lineTo(X, Y) : cg.moveTo(X, Y); });
    cg.stroke(); cg.fillStyle = '#8d97ab'; cg.font = '22px Manrope';
    cg.fillText(fmt(hi, chMeta.dp ?? 2, chMeta.unit || ''), 8, 24); cg.fillText(fmt(lo, chMeta.dp ?? 2, chMeta.unit || ''), 8, H - 8);
  }

  // rebuild handling
  let dirty = true, lastBuild = 0;
  function changed(now) { dirty = true; if (now) lastBuild = 0; }
  app.querySelector('#reset').onclick = () => { ctx.t = 0; series.length = 0; def.reset?.(ctx); changed(true); };

  // ------- start -------
  def.setup(ctx);
  const qs = new URLSearchParams(location.search), shot = qs.has('shot');
  go(+qs.get('scn') || 0, false);
  setAuto(!shot);
  if (shot) { app.querySelector('.hud').style.display = 'none'; app.querySelector('.status').style.display = 'none'; }
  const warm = Math.min(3000, +qs.get('warm') || 0);
  if (warm) { def.rebuild?.(ctx); dirty = false; for (let i = 0; i < warm; i++) { ctx.t += 1 / 30; def.update(ctx, 1 / 30); } }
  const ob = orbit(camera, canvas, target, { touched });
  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight;
    camera.aspect = w / Math.max(1, h); camera.updateProjectionMatrix();
    renderer?.setSize(w, h, false);
  }
  new ResizeObserver(resize).observe(stage); resize();

  const clk = app.querySelector('#clk b');
  let last = performance.now(), logAcc = 0, uiAcc = 0, metrics = {};
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function frame(now) {
    const realDt = clamp((now - last) / 1000, 0, 0.05); last = now;
    if (tween) {
      const k = clamp((now - tween.t0) / tween.dur, 0, 1), e = k < .5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
      for (const p of def.params) P[p.key] = lerp(tween.from[p.key], tween.to[p.key], e);
      syncUI(); changed(); if (k >= 1) { tween = null; changed(true); }
    }
    if (autopilot && now > nextSwitch) { go((si + 1) % def.scenarios.length); nextSwitch = now + (def.dwell || 11000); }
    if (!autopilot && now - lastTouch > 45000 && lastTouch) { setAuto(true); }
    if (dirty && def.rebuild && now - lastBuild > (tween ? 90 : 0)) { def.rebuild(ctx); lastBuild = now; dirty = false; }
    else if (dirty && !def.rebuild) dirty = false;
    const dt = playing ? realDt * speed : 0;
    ctx.t += dt;
    metrics = def.update(ctx, dt) || metrics;
    if (autopilot && !reduce) ob.spin(realDt * (def.spin ?? 0.08));
    uiAcc += realDt;
    if (uiAcc > 0.2) {
      uiAcc = 0; clk.textContent = ctx.t.toFixed(1) + (def.clock ? ' ' + def.clock : ' s');
      for (const m of def.metrics) mEls[m.key].textContent = fmt(metrics[m.key], m.dp ?? 2, m.unit || '');
      if (playing) { series.push(metrics[ch.key]); if (series.length > 240) series.shift(); drawChart(); }
    }
    logAcc += dt;
    if (logAcc >= 1 && log.length < 3000) { logAcc = 0; log.push({ t: ctx.t, s: def.scenarios[si].name, p: { ...P }, m: { ...metrics } }); }
    if (renderer) renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }
  // Guided tour: ?tour=1 moves on to the next site every 30 seconds until the visitor takes control.
  if (new URLSearchParams(location.search).has('tour')) {
    const chip = $('span', { class: 'chip live' }); app.querySelector('.status').prepend(chip);
    const stop = $('button', { class: 'btn' }, 'Stop tour'); app.querySelector('.top nav').prepend(stop);
    let left = 30, on = true;
    const end = () => { on = false; chip.remove(); stop.remove(); };
    stop.onclick = end; canvas.addEventListener('pointerdown', end); app.querySelector('#ctrl').addEventListener('input', end);
    app.querySelectorAll('.pager a').forEach(a => a.href += '?tour=1');
    const iv = setInterval(() => { if (!on) return clearInterval(iv); left--; chip.innerHTML = `Tour · next: <b>${esc(next.title)}</b> in ${left}s`; if (left <= 0) location.href = `../${next.id}/?tour=1`; }, 1000);
  }
  requestAnimationFrame(frame);
  window.__axis = { ready: true, ctx, P, get metrics() { return metrics; }, def };
}
