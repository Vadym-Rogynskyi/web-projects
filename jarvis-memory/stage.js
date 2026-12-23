/* Jarvis Memory: the 3D stage (three.js). Camera, orbit, zoom, fly-through, labels, glow with trails, and two kinds of glasses 3D. */
{
const T = window.THREE; let ok = !!T;
if (T) try { const c = document.createElement('canvas'); ok = !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { ok = false; }
if (ok) {
const still = matchMedia('(prefers-reduced-motion:reduce)').matches, mix = (a, b, k) => a + (b - a) * k;

/* ---------- glow: the scene again at a third of the size, trailed, blurred twice, added on top ---------- */
function Glow(gl) {
  const tri = new T.BufferGeometry(); tri.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const quad = (frag, uni, add) => { const m = new T.ShaderMaterial({ uniforms: uni, depthTest: false, depthWrite: false, transparent: !!add, blending: add ? T.AdditiveBlending : T.NoBlending, vertexShader: 'varying vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 v;' + frag }), s = new T.Scene(), q = new T.Mesh(tri, m); q.frustumCulled = false; s.add(q); return { s, u: uni }; };
  const tex = () => ({ value: null }), cam = new T.Camera(), rt = () => new T.WebGLRenderTarget(4, 4, { depthBuffer: false }), low = new T.WebGLRenderTarget(4, 4), tr = [rt(), rt()], b = [rt(), rt(), rt(), rt()], eye = [new T.WebGLRenderTarget(4, 4), new T.WebGLRenderTarget(4, 4)];
  const trail = quad('uniform sampler2D a,p;uniform float k;void main(){gl_FragColor=vec4(max(texture2D(a,v).rgb,texture2D(p,v).rgb*k-.004),1.);}', { a: tex(), p: tex(), k: { value: 0 } });
  const blur = quad('uniform sampler2D a;uniform vec2 d;void main(){vec3 c=texture2D(a,v).rgb*.204;c+=(texture2D(a,v+d*1.41).rgb+texture2D(a,v-d*1.41).rgb)*.304;c+=(texture2D(a,v+d*3.29).rgb+texture2D(a,v-d*3.29).rgb)*.094;gl_FragColor=vec4(c,1.);}', { a: tex(), d: { value: new T.Vector2() } });
  const lay = quad('uniform sampler2D a,b;uniform float k;void main(){vec3 c=texture2D(a,v).rgb*.42+texture2D(b,v).rgb*.85;gl_FragColor=vec4(c*k,1.);}', { a: tex(), b: tex(), k: { value: 1 } }, true);
  /* red and cyan: each eye keeps its own light, weighted so colours stay calm behind the lenses */
  const ana = quad('uniform sampler2D a,b;void main(){vec3 l=texture2D(a,v).rgb,r=texture2D(b,v).rgb;gl_FragColor=vec4(dot(l,vec3(.45,.4,.25)),mix(dot(r,vec3(.3,.45,.25)),r.g,.35),mix(dot(r,vec3(.2,.4,.4)),r.b,.35),1.);}', { a: tex(), b: tex() });
  let W = 0, H = 0, k = 0; const pass = (p, to) => { gl.setRenderTarget(to); gl.render(p.s, cam); };
  return {
    fit(w, h) { if (w === W && h === H) return; W = w; H = h; const a = Math.max(2, w / 3 | 0), c = Math.max(2, h / 3 | 0); for (const t of [low, ...tr, b[0], b[1]]) t.setSize(a, c); b[2].setSize(Math.max(2, a / 3 | 0), Math.max(2, c / 3 | 0)); b[3].setSize(b[2].width, b[2].height); },
    run(draw, keep, power) {
      gl.setClearColor(0, 1); gl.setRenderTarget(low); gl.clear(); draw(low.height); k = 1 - k; trail.u.a.value = low.texture; trail.u.p.value = tr[1 - k].texture; trail.u.k.value = keep; pass(trail, tr[k]);
      const two = (src, x, y, s) => { blur.u.a.value = src.texture; blur.u.d.value.set(s / x.width, 0); pass(blur, x); blur.u.a.value = x.texture; blur.u.d.value.set(0, s / x.height); pass(blur, y); };
      two(tr[k], b[0], b[1], 1); two(b[1], b[2], b[3], 1.3); lay.u.a.value = b[1].texture; lay.u.b.value = b[3].texture; lay.u.k.value = power; gl.setRenderTarget(null);
      return () => { gl.autoClear = false; gl.render(lay.s, cam); gl.autoClear = true; };
    },
    glasses(w, h, draw) { eye.forEach((t, i) => { if (t.width !== w || t.height !== h) t.setSize(w, h); gl.setClearColor(0x050408, 1); gl.setRenderTarget(t); gl.clear(); draw(i * 2 - 1, h); }); ana.u.a.value = eye[0].texture; ana.u.b.value = eye[1].texture; gl.setRenderTarget(null); gl.render(ana.s, cam); }
  };
}

function Stage(el, o) {
  const gl = new T.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' }), scene = new T.Scene(), cam = new T.PerspectiveCamera(36, 1, 0.008, 90), top = Math.min(2, devicePixelRatio || 1);
  gl.setPixelRatio(top); gl.domElement.setAttribute('role', 'img'); gl.domElement.setAttribute('aria-label', o.label); el.prepend(gl.domElement);
  const lay = document.createElement('div'); lay.className = 'tags'; el.append(lay); let glow = null; try { glow = Glow(gl); } catch { glow = null; }
  /* quality 2: full. 1: fewer pixels. 0: no glow. Falls by itself when frames take too long. */
  const S = { el, scene, cam, gl, yaw: o.yaw || 0, pitch: o.pitch || 0.3, dist: 6, zoom: 1, half: [1.3, 1.2], look: new T.Vector3(), aim: new T.Vector3(), tags: [], drag: null, w: 0, h: 0, seen: true, frame: null, area: o.area || ((w, h) => [0, w, h]), ride: null, rideK: 0, stereo: 0, keep: 0.4, power: 1, focus: 5, q: 2, slow: 0 };
  S.tag = (html, at, group) => { const d = document.createElement('div'); d.innerHTML = html; lay.append(d); const t = { d, at, group }; S.tags.push(t); return t; };
  S.clear = g => { S.tags = S.tags.filter(t => t.group !== g || (t.d.remove(), false)); };
  const v = new T.Vector3(), P = new T.Vector3(), L = new T.Vector3(), side = new T.Vector3();
  S.project = p => { v.copy(p).project(cam); return [(v.x + 1) / 2 * S.w, (1 - v.y) / 2 * S.h, v.z]; };
  S.right = out => out.set(Math.cos(S.yaw), 0, -Math.sin(S.yaw));
  const place = (e, gap) => { side.copy(L).sub(P).cross(cam.up).normalize(); cam.position.copy(P); if (e) cam.position.addScaledVector(side, e * gap); cam.lookAt(L); cam.updateMatrixWorld(); };
  let raf = 0, last = 0;
  const draw = now => {
    raf = 0; const w = el.clientWidth, h = el.clientHeight; if (!w || !h || document.hidden || !S.seen) { last = 0; return; }
    const gone = last ? now - last : 16, dt = Math.min(0.05, gone / 1000 || 0.016); last = now;
    if (!still && gone < 400) { S.slow += ((gone > 30 ? 1 : 0) - S.slow) * 0.02; if (S.slow > 0.7 && S.q > 0) { S.q--; S.slow = 0; gl.setPixelRatio(Math.min(top, S.q ? 1.4 : 1)); S.w = 0; } }
    if (w !== S.w || h !== S.h) { S.w = w; S.h = h; gl.setSize(w, h, false); }
    S.frame && S.frame(dt, now / 1000);
    const pair = S.stereo === 2, vw = pair ? w / 2 : w, [x0, x1, bh, y0 = 0] = S.area(vw, h), tan = Math.tan(18 * Math.PI / 180), want = Math.max(S.half[1] / tan * h / bh, S.half[0] / tan * h / (x1 - x0));
    S.dist += (want / S.zoom - S.dist) * (still || S.dist === 6 ? 1 : 0.06); S.look.lerp(S.aim, still ? 1 : 0.07);
    const yw = S.yaw + (S.tx || 0), pt = Math.max(-1.4, Math.min(1.5, S.pitch + (S.ty || 0))); P.set(S.look.x + Math.sin(yw) * Math.cos(pt) * S.dist, S.look.y + Math.sin(pt) * S.dist, S.look.z + Math.cos(yw) * Math.cos(pt) * S.dist); L.copy(S.look);
    S.rideK += ((S.ride ? 1 : 0) - S.rideK) * (still ? 1 : 0.045); if (S.rideK < 0.002) S.rideK = 0; const k = S.rideK;
    if (k && S.path) { const r = S.path; for (const a of ['x', 'y', 'z']) { P[a] = mix(P[a], r.pos[a], k); L[a] = mix(L[a], r.look[a], k); } }
    S.focus = mix(P.distanceTo(L), 1.6, k); cam.fov = mix(36, S.wide || 74, k); cam.aspect = vw / h; cam.setViewOffset(vw, h, mix(vw / 2 - (x0 + x1) / 2, 0, k), mix((h - bh) / 2 - y0, h * -0.03, k), vw, h); cam.updateProjectionMatrix();
    const gap = P.distanceTo(L) * 0.028, pr = gl.getPixelRatio(), shot = (px, again) => { S.px && S.px(px); if (again !== true && S.pre) { const c = gl.getRenderTarget(), col = gl.getClearColor(new T.Color()), a = gl.getClearAlpha(); S.pre(gl, cam); gl.setRenderTarget(c); gl.setClearColor(col, a); } gl.render(scene, cam); };
    if (S.stereo === 1 && glow) { glow.glasses(Math.round(w * pr), Math.round(h * pr), (e, px) => { place(e, gap); shot(px); }); place(0); }
    else if (pair) { gl.setClearColor(0x050408, 1); gl.setScissorTest(true); for (const e of [-1, 1]) { const x = e < 0 ? 0 : w / 2; gl.setViewport(x, 0, w / 2, h); gl.setScissor(x, 0, w / 2, h); place(e, gap); shot(h * pr); } gl.setScissorTest(false); gl.setViewport(0, 0, w, h); }
    else { place(0); let over = null; if (glow && S.q) { glow.fit(Math.round(w * pr), Math.round(h * pr)); over = glow.run(px => shot(px), S.keep, S.power); } gl.setClearColor(0x08070a, 1); shot(h * pr, !!over); over && over(); }
    S.after && S.after();
    lay.style.display = pair ? 'none' : ''; if (!pair) labels(w, h); if (!still) S.kick();
  };
  function labels(w, h) {
    const placed = []; for (const t of S.tags) { const p = t.at(); if (!p) { t.d.style.opacity = 0; continue; } const q = S.project(p); if (q[2] > 1 || q[0] < -40 || q[0] > w + 40) { t.d.style.opacity = 0; continue; } placed.push({ t, x: q[0], y: q[1] }); }
    placed.sort((a, b) => a.y - b.y); for (const g of new Set(placed.map(p => p.t.group))) { const a = placed.filter(p => p.t.group === g && p.t.group[0] === '='); for (let i = 1; i < a.length; i++) a[i].y = Math.max(a[i].y, a[i - 1].y + 19); }
    /* first come, first shown: a label that would cover another one waits */
    const taken = [], rank = new Map(S.tags.map((t, i) => [t, i])); placed.sort((a, b) => (a.t.group[0] === '=' ? 0 : 1) - (b.t.group[0] === '=' ? 0 : 1) || rank.get(a.t) - rank.get(b.t));
    for (const p of placed) { const d = p.t.d, tw = d.offsetWidth; p.x -= d.classList.contains('left') ? tw : d.classList.contains('mid') ? tw / 2 : 0; const lx = Math.max(2, Math.min(w - tw - 2, p.x)), hit = taken.some(q => lx < q[0] + q[2] + 6 && lx + tw + 6 > q[0] && Math.abs(p.y - q[1]) < 16); d.style.opacity = hit ? 0 : 1; if (hit) continue; taken.push([lx, p.y, tw]); d.style.transform = 'translate(' + lx.toFixed(1) + 'px,' + (p.y - d.offsetHeight / 2).toFixed(1) + 'px)'; }
  }
  S.kick = () => { if (!raf) raf = requestAnimationFrame(draw); };
  new IntersectionObserver(e => { S.seen = e[0].isIntersecting; if (S.seen) S.kick(); }).observe(el);
  new ResizeObserver(() => S.kick()).observe(el); document.addEventListener('visibilitychange', S.kick);
  const c = gl.domElement; c.style.touchAction = 'none'; c.style.cursor = 'grab';
  const fingers = new Map(); let gap = 0; const spread = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); }, zoom = k => { S.zoom = Math.max(0.5, Math.min(8, S.zoom * k)); S.kick(); };
  c.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(-e.deltaY * 0.0012)); }, { passive: false });
  c.onpointerdown = e => { fingers.set(e.pointerId, [e.clientX, e.clientY]); if (fingers.size === 2) gap = spread(); S.drag = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, a: S.yaw, b: S.pitch, far: 0 }; c.setPointerCapture(e.pointerId); };
  c.onpointermove = e => {
    if (fingers.has(e.pointerId)) fingers.set(e.pointerId, [e.clientX, e.clientY]);
    if (fingers.size === 2) { const g = spread(); zoom(g / (gap || g)); gap = g; if (S.drag) S.drag.far = 99; S.touched = true; return; }
    const d = S.drag; if (!d) { o.hover && o.hover(e); return; } const x = e.clientX - d.x, y = e.clientY - d.y, was = d.far; d.far = Math.max(d.far, Math.hypot(x, y)); if (d.far <= 5) return;
    /* the page can take the drag for itself (turning through the fourth dimension) */
    if (o.turn && o.turn(was <= 5 ? 0 : e.clientX - d.lx, was <= 5 ? 0 : e.clientY - d.ly)) { d.a = S.yaw; d.b = S.pitch; d.x = e.clientX; d.y = e.clientY; } else { S.yaw = d.a - x * 0.007; S.pitch = Math.max(-1.3, Math.min(1.45, d.b + y * 0.006)); }
    d.lx = e.clientX; d.ly = e.clientY; S.touched = true; o.moved && o.moved(); S.kick();
  };
  c.onpointercancel = e => { fingers.delete(e.pointerId); S.drag = null; };
  c.onpointerup = e => { fingers.delete(e.pointerId); const d = S.drag; S.drag = null; if (d && d.far <= 5 && o.tap) { const b = c.getBoundingClientRect(); o.tap(e.clientX - b.left, e.clientY - b.top); } };
  return S;
}
window.Stage = Stage;
}
}
