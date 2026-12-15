// Immersive kit: one full-screen WebGL canvas, a pointer model, a frame loop and poster mode for covers.
import * as THREE from 'three';
import { orbit } from '../../sites/kit/orbit.js';
export { THREE };
export const Q = new URLSearchParams(location.search);
export const POSTER = Q.has('poster');
export function world(o = {}) {
  const canvas = document.getElementById('c');
  const R = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true, alpha: !!o.alpha });
  R.setPixelRatio(Math.min(2, devicePixelRatio || 1)); R.outputColorSpace = THREE.SRGBColorSpace;
  if (o.tone !== false) { R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = o.exposure ?? 1; }
  R.setClearColor(o.clear ?? 0x000000, o.alpha ? 0 : 1);
  const scene = new THREE.Scene(); if (o.fog) scene.fog = new THREE.FogExp2(o.fog[0], o.fog[1]);
  const cam = o.ortho ? new THREE.OrthographicCamera(-1, 1, 1, -1, -100, 100) : new THREE.PerspectiveCamera(o.fov ?? 50, 1, 0.05, 2000);
  if (o.cam) cam.position.set(...o.cam); if (o.look) cam.lookAt(...o.look);
  const ctl = o.orbit ? orbit(cam, o.orbit) : null;
  const ptr = { x: 0, y: 0, down: false, px: 0, py: 0, dx: 0, dy: 0, moved: 0 };
  const W = { THREE, R, scene, cam, canvas, ptr, ctl, t: 0, frames: [], handlers: {} };
  const on = (k, f) => ((W.handlers[k] ||= []).push(f)); W.on = on; const fire = (k, ...a) => (W.handlers[k] || []).forEach((f) => f(...a));
  const resize = () => { const w = innerWidth, h = innerHeight; R.setSize(w, h, false); W.w = w; W.h = h; W.aspect = w / h; if (cam.isPerspectiveCamera) { cam.aspect = w / h; cam.updateProjectionMatrix(); } else { const a = w / h, s = o.orthoSize ?? 1; cam.left = -a * s; cam.right = a * s; cam.top = s; cam.bottom = -s; cam.updateProjectionMatrix(); } fire('resize', w, h); };
  addEventListener('resize', resize); resize();
  const pos = (e) => { ptr.px = ptr.x; ptr.py = ptr.y; ptr.x = (e.clientX / innerWidth) * 2 - 1; ptr.y = -(e.clientY / innerHeight) * 2 + 1; ptr.cx = e.clientX; ptr.cy = e.clientY; };
  canvas.addEventListener('pointerdown', (e) => { pos(e); ptr.down = true; ptr.moved = 0; canvas.setPointerCapture(e.pointerId); ctl?.pointer(e.clientX / innerWidth, e.clientY / innerHeight, true, 'down'); fire('down', ptr, e); });
  canvas.addEventListener('pointermove', (e) => { pos(e); ptr.dx = ptr.x - ptr.px; ptr.dy = ptr.y - ptr.py; ptr.moved += Math.abs(ptr.dx) + Math.abs(ptr.dy); ctl?.pointer(e.clientX / innerWidth, e.clientY / innerHeight, ptr.down, 'move'); fire('move', ptr, e); });
  addEventListener('pointerup', (e) => { if (!ptr.down) return; ptr.down = false; ctl?.pointer(0, 0, false, 'up'); fire('up', ptr, e); if (ptr.moved < 0.02) fire('tap', ptr, e); });
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); ctl?.wheel(e.deltaY); fire('wheel', e.deltaY, e); }, { passive: false });
  addEventListener('keydown', (e) => fire('key', e.key, e));
  W.ray = (objs) => { const rc = new THREE.Raycaster(); rc.setFromCamera(new THREE.Vector2(ptr.x, ptr.y), cam); return rc.intersectObjects(objs, true)[0]; };
  W.rayPlane = (plane) => { const rc = new THREE.Raycaster(); rc.setFromCamera(new THREE.Vector2(ptr.x, ptr.y), cam); const v = new THREE.Vector3(); return rc.ray.intersectPlane(plane, v) ? v : null; };
  W.loop = (fn, posterSec = 4, posterDt = 1 / 60) => {
    if (POSTER) { document.body.classList.add('poster'); let t = 0; const n = Math.round(posterSec / posterDt); for (let i = 0; i < n; i++) { t += posterDt; W.t = t; fn(posterDt, t, i === n - 1); } ctl?.update(0); R.render(scene, cam); window.__ready = true; return; }
    let last = performance.now(); const tick = (now) => { const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)); last = now; W.t += dt; ctl?.update(dt); fn(dt, W.t, true); R.render(scene, cam); requestAnimationFrame(tick); }; requestAnimationFrame(tick);
  };
  return W;
}
export function say(text) { const e = document.getElementById('say'); if (e && e.textContent !== text) e.textContent = text; }
export function stat(html) { const e = document.getElementById('stat'); if (e && e.innerHTML !== html) e.innerHTML = html; }
// Full-screen fragment shader helper (Shadertoy-style): returns uniforms; iTime, iRes, iMouse, plus extra.
export function fullscreenShader(W, frag, extra = {}) {
  const u = { iTime: { value: 0 }, iRes: { value: new THREE.Vector2(W.w, W.h) }, iMouse: { value: new THREE.Vector4() }, ...extra };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: u, vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: 'precision highp float; uniform float iTime; uniform vec2 iRes; uniform vec4 iMouse; varying vec2 vUv;\n' + frag, depthTest: false, depthWrite: false }));
  m.frustumCulled = false; W.scene.add(m); W.on('resize', (w, h) => u.iRes.value.set(w * W.R.getPixelRatio(), h * W.R.getPixelRatio())); u.iRes.value.set(W.w * W.R.getPixelRatio(), W.h * W.R.getPixelRatio());
  W.on('move', (p) => u.iMouse.value.set((p.x * 0.5 + 0.5) * u.iRes.value.x, (p.y * 0.5 + 0.5) * u.iRes.value.y, p.down ? 1 : 0, 0)); return u;
}
// 4D helpers
export function rot4(p, plane, a) { const [i, j] = plane, c = Math.cos(a), s = Math.sin(a), x = p[i], y = p[j]; p[i] = x * c - y * s; p[j] = x * s + y * c; return p; }
export function proj4(p, d = 3) { const k = d / (d - p[3]); return [p[0] * k, p[1] * k, p[2] * k, k]; }
