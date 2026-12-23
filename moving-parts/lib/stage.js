// Moving Parts: shared stage. Renderer, studio light, camera rig, guided tour, controls and part makers.
import * as THREE from 'three';
export { THREE };
export const TAU = Math.PI * 2, D2R = Math.PI / 180;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
export const $ = (s, r = document) => r.querySelector(s);
export const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
if (new URLSearchParams(location.search).has('cover')) document.documentElement.classList.add('cover');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const params = new URLSearchParams(location.search);

/* ---------- materials ---------- */
export const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .4, metalness: 0, ...o });
export const metal = (color, rough = .28, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 1, ...o });
export const glass = (color = '#ffffff', opacity = .16, o = {}) => new THREE.MeshPhysicalMaterial({ color, transparent: true, opacity, roughness: .06, metalness: 0, clearcoat: 1, depthWrite: false, side: THREE.DoubleSide, ...o });

/* ---------- geometry ---------- */
export function gearShape(n, m, { hole = 0, spokes = 0, rim = .16, hub = .2, add = .9, ded = 1.15 } = {}) {
  const R = n * m / 2, Ro = R + m * add, Rr = R - m * ded, p = TAU / n, s = new THREE.Shape();
  const at = (r, a) => [r * Math.cos(a), r * Math.sin(a)];
  for (let i = 0; i < n; i++) {
    const a = i * p;
    [[Rr, -.29], [R, -.225], [R + m * add * .62, -.15], [Ro, -.07], [Ro, .07], [R + m * add * .62, .15], [R, .225], [Rr, .29]]
      .forEach(([r, f], k) => { const q = at(r, a + f * p); (i || k) ? s.lineTo(...q) : s.moveTo(...q); });
  }
  s.closePath();
  if (hole) s.holes.push(new THREE.Path().absarc(0, 0, hole, 0, TAU, true));
  if (spokes) {
    const r1 = Rr - R * rim, r0 = R * hub, w = R * .055;
    for (let i = 0; i < spokes; i++) {
      const a0 = i / spokes * TAU, a1 = (i + 1) / spokes * TAU, h = new THREE.Path();
      const g1 = Math.asin(clamp(w / r1)), g0 = Math.asin(clamp(w / r0, 0, .9));
      h.absarc(0, 0, r1, a0 + g1, a1 - g1, false);
      h.absarc(0, 0, r0, a1 - g0, a0 + g0, true);
      h.closePath(); s.holes.push(h);
    }
  }
  return s;
}
export function extrude(shape, depth, bevel = 0, seg = 8) {
  const g = new THREE.ExtrudeGeometry(shape, { depth: depth - 2 * bevel, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: seg, bevelOffset: -bevel });
  g.translate(0, 0, -(depth - 2 * bevel) / 2); return g;
}
export const gear = (n, m, depth, material, o = {}) => cast(new THREE.Mesh(extrude(gearShape(n, m, o), depth, o.bevel || 0, o.seg || 20), material));
// Angle of gear B so its teeth fall in the gaps of gear A. alpha: direction from A to B.
export const meshAngle = (thA, nA, nB, alpha) => alpha + Math.PI + Math.PI / nB - (thA - alpha) * nA / nB;
export const cast = (m, c = true, r = true) => { m.castShadow = c; m.receiveShadow = r; return m; };
export const cyl = (r, h, material, seg = 40, r2 = r) => cast(new THREE.Mesh(new THREE.CylinderGeometry(r2, r, h, seg), material));
export const cylZ = (r, h, material, seg = 40, r2 = r) => { const g = new THREE.CylinderGeometry(r2, r, h, seg); g.rotateX(Math.PI / 2); return cast(new THREE.Mesh(g, material)); };
export const cylX = (r, h, material, seg = 40, r2 = r) => { const g = new THREE.CylinderGeometry(r2, r, h, seg); g.rotateZ(-Math.PI / 2); return cast(new THREE.Mesh(g, material)); };
export const box = (w, h, d, material) => cast(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material));
export function roundRect(w, h, r) { const s = new THREE.Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0); s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2); s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI); s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5); return s; }
export const rbox = (w, h, d, r, material, bevel = .02) => cast(new THREE.Mesh(extrude(roundRect(w, h, r), d, bevel, 10), material));
export const tube = (pts, r, material, closed = false, seg = 120, rs = 10) => cast(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => p.isVector3 ? p : new THREE.Vector3(...p)), closed), seg, r, rs, closed), material));
// A flat link with eyes at both ends, drawn from (0,0) to (len,0). Place it with setLink().
export function link(len, w, depth, material, { eye = w * .95, hole = w * .42, bevel = depth * .12 } = {}) {
  const s = new THREE.Shape(), a = Math.asin(clamp(w / 2 / eye, 0, .98));
  s.absarc(0, 0, eye, a, TAU - a, false); s.absarc(len, 0, eye, Math.PI + a, Math.PI * 3 - a, false); s.closePath();
  if (hole) [0, len].forEach(x => s.holes.push(new THREE.Path().absarc(x, 0, hole, 0, TAU, true)));
  return cast(new THREE.Mesh(extrude(s, depth, bevel, 14), material));
}
export const setLink = (mesh, a, b, z = mesh.position.z) => { mesh.position.set(a.x, a.y, z); mesh.rotation.z = Math.atan2(b.y - a.y, b.x - a.x); };
export function circleCircle(a, ra, b, rb, side = 1) { // intersection of two circles in 2D
  const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), x = (d * d + ra * ra - rb * rb) / (2 * d), h = Math.sqrt(Math.max(0, ra * ra - x * x)) * side;
  return { x: a.x + (x * dx - h * dy) / d, y: a.y + (x * dy + h * dx) / d };
}
export function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.ctx = g; t.canvas = c; return t; }
export const rng = (s) => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// Closed belt around circles in the xy plane (convex hull of the circles).
export function beltPath(circles, step = 6) {
  const p = []; circles.forEach(c => { for (let a = 0; a < 360; a += step) p.push([c.x + c.r * Math.cos(a * D2R), c.y + c.r * Math.sin(a * D2R)]); }); p.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), half = q => { const h = []; for (const x of q) { while (h.length > 1 && cr(h[h.length - 2], h[h.length - 1], x) <= 0) h.pop(); h.push(x); } h.pop(); return h; };
  return [...half(p), ...half([...p].reverse())];
}
/* ---------- controls: used by the stage and by the lab below it ---------- */
export const makeUI = (ctl, rd) => {
  const ui = {
    slider(label, min, max, step, value, fmt, on) { const w = el('label', 'c-slide'), t = el('span', 'l', label), out = el('output', '', fmt(value)), i = el('input'); Object.assign(i, { type: 'range', min, max, step, value }); i.value = value; w.append(t, out, i); ctl.append(w); const fill = () => i.style.setProperty('--f', ((i.value - min) / (max - min) * 100) + '%'); fill(); i.oninput = () => { out.textContent = fmt(+i.value); fill(); on(+i.value, true); }; return { set(x, fire = true) { i.value = x; out.textContent = fmt(+i.value); fill(); fire && on(+i.value); }, get value() { return +i.value; } }; },
    seg(label, opts, value, on) { const w = el('div', 'c-seg'); w.setAttribute('role', 'group'); w.setAttribute('aria-label', label); w.append(el('span', 'l', label)); const r = el('div', 'r'); w.append(r); ctl.append(w); const bs = opts.map(([v, t]) => { const b = el('button', '', t); b.onclick = () => { set(v); }; r.append(b); return [v, b]; }); const set = (x, fire = true) => { bs.forEach(([v, b]) => b.setAttribute('aria-pressed', v === x)); fire && on(x); }; set(value, false); return { set }; },
    button(label, on) { const b = el('button', 'c-btn', label); b.onclick = () => on(b); ctl.append(b); return b; },
    text(label, value, on, max = 24) { const w = el('label', 'c-text'), i = el('input'); i.type = 'text'; i.maxLength = max; i.value = value; w.append(el('span', 'l', label), i); ctl.append(w); i.oninput = () => on(i.value); return i; },
    date(label, value, min, max, on) { const w = el('label', 'c-date'), i = el('input'); Object.assign(i, { type: 'date', min, max }); i.value = value; w.append(el('span', 'l', label), i); ctl.append(w); i.onchange = () => { if (i.value && i.value >= min && i.value <= max) on(i.value); }; return i; },
    read(key, label) { const d = el('div', 'rd'); d.append(el('dt', '', label), el('dd', '', '')); rd.append(d); const dd = d.lastChild; let last; return x => { if (x !== last) { dd.textContent = x; last = x; } }; },
    canvas(label, w, h, cls = '') { const f = el('figure', 'plot ' + cls), c = el('canvas'); const k = Math.min(2, devicePixelRatio || 1); c.width = w * k; c.height = h * k; c.style.aspectRatio = `${w}/${h}`; f.append(c, el('figcaption', '', label)); rd.append(f); const g = c.getContext('2d'); g.scale(k, k); return { g, w, h, f }; }
  };
  return ui;
};
/* ---------- stage ---------- */
export function createStage(o = {}) {
  const view = $('#view'), small = () => innerWidth < 860;
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }); }
  catch (e) { document.documentElement.classList.add('flat'); view.innerHTML = '<p class="nogl">This machine needs WebGL to run in 3D. Try a current version of Chrome, Safari, Edge or Firefox. The full explanation is below.</p>'; throw e; }
  let dpr = Math.min(devicePixelRatio || 1, small() ? 1.75 : 2);
  renderer.setPixelRatio(dpr); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = o.tone ?? THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = o.exposure ?? 1;
  view.appendChild(renderer.domElement); renderer.domElement.setAttribute('role', 'img'); renderer.domElement.setAttribute('aria-label', o.alt || document.title);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(o.fov ?? 32, 1, o.near ?? .1, o.far ?? 2000);
  if (o.fog) scene.fog = new THREE.Fog(o.fog[0], o.fog[1], o.fog[2]);

  // Studio environment: soft boxes around the subject, so metal has something to reflect.
  const env = new THREE.Scene(), e = o.env || {};
  env.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { a: { value: new THREE.Color(e.top || '#aeb7c0') }, b: { value: new THREE.Color(e.bottom || '#3a3d42') } }, vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 p;uniform vec3 a,b;void main(){gl_FragColor=vec4(mix(b,a,smoothstep(-.6,.7,p.y)),1.);}' })));
  (e.panels || [[0, 30, 0, 26, 26, 5], [-30, 10, 14, 10, 30, 5], [30, 8, 6, 6, 34, 4], [4, 6, 34, 22, 6, 3], [0, 12, -34, 34, 8, 2.4]]).forEach(([x, y, z, w, h, k, c]) => {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c || e.panel || '#ffffff').multiplyScalar(k), side: THREE.DoubleSide })); p.position.set(x, y, z); p.lookAt(0, 0, 0); env.add(p);
  });
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(env, .03).texture; scene.environmentIntensity = e.intensity ?? .8;

  const L = o.light || {}, S = o.span || 20;
  const key = new THREE.DirectionalLight(L.color || '#fff4e4', L.power ?? 2.4); key.position.set(...(L.pos || [S * .8, S * 1.6, S * 1.1])); key.castShadow = true;
  key.shadow.mapSize.set(small() ? 1024 : 2048, small() ? 1024 : 2048); Object.assign(key.shadow.camera, { left: -S, right: S, top: S, bottom: -S, near: .1, far: S * 6 }); key.shadow.bias = -.0004; key.shadow.normalBias = S * .0016; key.shadow.radius = 5;
  scene.add(key, key.target); if (L.target) key.target.position.set(...L.target);
  if (o.floor != null) { const f = new THREE.Mesh(new THREE.PlaneGeometry(S * 14, S * 14), new THREE.ShadowMaterial({ opacity: o.floorOpacity ?? .28, color: o.floorColor || '#000' })); f.rotation.x = -Math.PI / 2; f.position.y = o.floor; f.receiveShadow = true; scene.add(f); }

  /* camera rig: spherical, spring-followed */
  const cur = { a: 0, e: 20, r: 40, t: new THREE.Vector3() }, goal = { a: 0, e: 20, r: 40, t: new THREE.Vector3() };
  const setShot = (s, snap) => { goal.a = s[0]; goal.e = s[1]; goal.r = s[2]; goal.t.set(...(s[3] || [0, 0, 0])); let d = (goal.a - cur.a) % 360; if (d > 180) d -= 360; if (d < -180) d += 360; goal.a = cur.a + d; if (snap || reduced) { Object.assign(cur, { a: goal.a, e: goal.e, r: goal.r }); cur.t.copy(goal.t); snapOff = true; } };
  let snapOff = true; const limits = o.limits || { e: [-20, 85], r: [.3, 2.6] }; let baseR = 40, zoom = 1, rate = 2.2;
  const pts = new Map(); let pinch = 0;
  const cv = renderer.domElement; cv.style.touchAction = 'pan-y';
  cv.addEventListener('pointerdown', ev => { pts.set(ev.pointerId, { x: ev.clientX, y: ev.clientY }); if (ev.pointerType === 'mouse') cv.setPointerCapture(ev.pointerId); });
  cv.addEventListener('pointermove', ev => {
    const p = pts.get(ev.pointerId); if (!p) return; const dx = ev.clientX - p.x, dy = ev.clientY - p.y; p.x = ev.clientX; p.y = ev.clientY;
    if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch) setZoom(zoom * pinch / d); pinch = d; return; }
    if (Math.abs(dx) + Math.abs(dy) > 1) tour.pause(); rate = 9;
    goal.a -= dx * .32; if (ev.pointerType === 'mouse' || Math.abs(dy) > 0) goal.e = clamp(goal.e + dy * .25, ...limits.e);
  });
  const up = ev => { pts.delete(ev.pointerId); if (pts.size < 2) pinch = 0; };
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(n => cv.addEventListener(n, up));
  const setZoom = z => { zoom = clamp(z, ...limits.r); rate = 6; };
  cv.addEventListener('wheel', ev => { if (!ev.ctrlKey && !ev.metaKey) return; ev.preventDefault(); setZoom(zoom * Math.exp(ev.deltaY * .01)); }, { passive: false });

  const side = document.body.classList.contains('lay-right') ? -1 : document.body.classList.contains('lay-center') ? 0 : 1; let vw = 1, vh = 1; const off = { x: 0, y: 0, k: 0 };
  const stacked = matchMedia('(min-width:860px) and (max-aspect-ratio:3/2)'); // panels sit below the machine
  function shift(k) { // on wide screens, slide the machine out from under the text
    const g = small() ? [0, 0] : document.body.classList.contains('first') ? (o.offset0 || [side * .13, side ? .01 : .06]) : (o.offset || [0, -.05]); const gy = stacked.matches ? .035 : g[1]; off.x += (g[0] - off.x) * k; off.y += (gy - off.y) * k; camera.setViewOffset(vw, vh, -off.x * vw, -off.y * vh, vw, vh);
  }
  function size() {
    const w = view.clientWidth, h = view.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h;
    vw = w; vh = h; camera.updateProjectionMatrix();
  }
  new ResizeObserver(size).observe(view);

  /* labels pinned to parts */
  const tagBox = $('#tags'), tags = {}; const v = new THREE.Vector3();
  const tag = (id, text, target, off = [0, 0, 0]) => { const d = el('span', 'tag', text); tagBox.appendChild(d); tags[id] = { d, target, off: new THREE.Vector3(...off), on: false }; };
  function drawTags() {
    const w = view.clientWidth, h = view.clientHeight, used = [];
    for (const k in tags) { const t = tags[k]; if (!t.on || !showTags) { t.d.style.opacity = 0; continue; }
      if (t.target.isObject3D) t.target.localToWorld(v.copy(t.off)); else v.copy(t.target).add(t.off);
      v.project(camera); let x = (v.x * .5 + .5) * w, y = (-v.y * .5 + .5) * h; const ok = v.z < 1 && x > 4 && x < w - 4 && y > 4 && y < h - 4;
      const tw = t.d.offsetWidth || 80; let ly = y - 34; const lx = clamp(x, tw / 2 + 8, w - tw / 2 - 8);
      for (const u of used) if (Math.abs(u[0] - lx) < (tw + u[2]) / 2 + 6 && Math.abs(u[1] - ly) < 25) ly = u[1] - 26;
      used.push([lx, ly, tw]); t.d.style.transform = `translate(${lx.toFixed(1)}px,${ly.toFixed(1)}px) translate(-50%,-50%)`; t.d.style.setProperty('--stem', Math.max(0, y - ly - 11).toFixed(0) + 'px'); t.d.style.setProperty('--sx', (x - lx).toFixed(0) + 'px'); t.d.style.opacity = ok ? 1 : 0; }
  }
  let showTags = true;

  /* guided tour */
  let chapters = [], idx = 0, clock = 0, playing = !reduced; const cap = $('#cap');
  const tour = {
    set(list) { chapters = list; const nav = $('.steps', cap); nav.innerHTML = ''; list.forEach((c, i) => { const b = el('button', 'step', '<i></i>'); b.setAttribute('aria-label', `Go to: ${c.t}`); b.onclick = () => tour.go(i); nav.appendChild(b); }); tour.go(+(params.get('c') || 0), true); if (params.has('hold')) tour.pause(); },
    go(i, snap) { idx = (i + chapters.length) % chapters.length; const c = chapters[idx]; clock = 0; document.body.classList.toggle('first', idx === 0); zoom = 1; rate = 2.2; $('h2', cap).textContent = c.t; $('.txt', cap).innerHTML = c.p; for (const k in tags) tags[k].on = (c.tags || []).includes(k); setShot(c.shot, snap); c.on && c.on(); cap.classList.remove('in'); void cap.offsetWidth; cap.classList.add('in'); [...$('.steps', cap).children].forEach((b, j) => { b.classList.toggle('on', j === idx); b.classList.toggle('done', j < idx); b.firstChild.style.transform = ''; if (j === idx) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); }); },
    pause() { if (playing) { playing = false; sync(); } }, play() { playing = true; clock = 0; setShot(chapters[idx].shot); zoom = 1; rate = 2.2; sync(); }, get index() { return idx; }
  };
  const pb = $('.play', cap); const sync = () => { pb.textContent = playing ? 'Pause tour' : 'Play tour'; document.body.classList.toggle('touring', playing); };
  pb.onclick = () => playing ? tour.pause() : tour.play(); $('.prev', cap).onclick = () => tour.go(idx - 1); $('.next', cap).onclick = () => tour.go(idx + 1); sync();
  addEventListener('keydown', ev => { if (/INPUT|SELECT|TEXTAREA|BUTTON/.test(ev.target.tagName)) return; if (ev.key === 'ArrowRight') tour.go(idx + 1); if (ev.key === 'ArrowLeft') tour.go(idx - 1); if (ev.key === ' ' && scrollY < innerHeight * .4) { ev.preventDefault(); playing ? tour.pause() : tour.play(); } });

  /* controls and readouts */
  const ui = makeUI($('#ctl'), $('#read'));
  const zi = el('div', 'zoom'); const zb = (t, l, f) => { const b = el('button', '', t); b.setAttribute('aria-label', l); b.onclick = f; zi.append(b); };
  zb('+', 'Zoom in', () => setZoom(zoom * .8)); zb('−', 'Zoom out', () => setZoom(zoom * 1.25)); view.appendChild(zi);

  /* loop */
  let update = () => { }, time = 0, last = 0, slow = 0, n = 0, visible = true;
  new IntersectionObserver(([x]) => { visible = x.isIntersecting; last = 0; }).observe(view);
  function frame(dt, render = true) {
    time += dt;
    if (playing && chapters.length) { clock += dt; const dur = chapters[idx].dur || o.dur || 11; const b = $('.steps', cap).children[idx]; b.firstChild.style.transform = `scaleX(${clamp(clock / dur)})`; if (clock > dur) tour.go(idx + 1); if (!reduced) goal.a += dt * (o.drift ?? 1.1); }
    const k = 1 - Math.exp(-dt * rate); cur.a += (goal.a - cur.a) * k; cur.e += (goal.e - cur.e) * k; cur.r += (goal.r * zoom - cur.r) * k; cur.t.lerp(goal.t, k);
    const fit = Math.max(1, Math.pow((o.fitAspect ?? 1.45) / camera.aspect, .82)) * (small() ? .8 : 1), r = cur.r * fit, a = cur.a * D2R, el_ = cur.e * D2R;
    camera.position.set(cur.t.x + r * Math.cos(el_) * Math.sin(a), cur.t.y + r * Math.sin(el_), cur.t.z + r * Math.cos(el_) * Math.cos(a)); camera.lookAt(cur.t); shift(snapOff ? 1 : k); snapOff = false; camera.updateMatrixWorld();
    update(dt, time); if (render) { renderer.render(scene, camera); drawTags(); }
  }
  function loop(now) {
    requestAnimationFrame(loop); if (!visible || document.hidden || stopped) { last = 0; return; } const dt = last ? Math.min(.05, (now - last) / 1000) : 1 / 60; const real = last ? now - last : 16; last = now; frame(dt);
    if (++n > 40) { slow = slow * .96 + real * .04; if (slow > 30 && dpr > 1) { dpr = Math.max(1, dpr - .35); renderer.setPixelRatio(dpr); size(); slow = 16; n = 0; } else if (slow > 38 && renderer.shadowMap.enabled && dpr <= 1) { renderer.shadowMap.enabled = false; key.castShadow = false; slow = 16; n = 0; } }
  }
  let stopped = params.has('test');
  const api = { zoomTo: setZoom, THREE, scene, camera, renderer, key, ui, tour, tag, cap, setShot, small, onUpdate: f => update = f, start() { size(); document.body.classList.add('ready'); requestAnimationFrame(loop); window.__mp = { frame, tour, api, state: api.state, go: (c, snap = true) => { tour.go(c, snap); } }; }, state: {}, sound: null };
  return api;
}

/* ---------- sound (off until asked) ---------- */
export function makeSound(stage, label = 'Sound') {
  let ctx, out, noise; const s = { on: false, get ctx() { return ctx; }, get out() { return out; }, now: () => ctx ? ctx.currentTime : 0 };
  const b = stage.ui.button(label + ' off', () => { if (!ctx) { ctx = new (window.AudioContext || webkitAudioContext)(); out = ctx.createGain(); out.gain.value = .5; out.connect(ctx.destination); noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; s.init && s.init(ctx, out); } s.on = !s.on; ctx.resume(); out.gain.setTargetAtTime(s.on ? .5 : 0, ctx.currentTime, .03); b.textContent = `${label} ${s.on ? 'on' : 'off'}`; b.setAttribute('aria-pressed', s.on); }); b.setAttribute('aria-pressed', false); s.turnOn = () => { if (!s.on) b.onclick(); };
  s.click = (freq = 3000, dur = .02, vol = .5, q = 3) => { if (!s.on) return; const n = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), t = ctx.currentTime; n.buffer = noise; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur); n.connect(f).connect(g).connect(out); n.start(t, Math.random() * .8, dur + .02); };
  return s;
}
