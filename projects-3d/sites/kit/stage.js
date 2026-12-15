// Shared 3D stage for the full sites: renderer, camera, orbit controls, lights, sky and ground,
// plus a tiny helper that turns a few callbacks into the sim module contract kit.js expects.
import * as THREE from 'three';
import { orbit, renderer, stars, glowTexture } from './orbit.js';
export { THREE, glowTexture, stars };

export function gradientTexture(stops, h = 512) {
  const c = document.createElement('canvas'); c.width = 4; c.height = h; const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, h); stops.forEach(([o, col]) => g.addColorStop(o, col));
  x.fillStyle = g; x.fillRect(0, 0, 4, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/**
 * stage(canvas, mode, opts)
 * opts: clear, sky (array of gradient stops), starsN, fog [color, near, far], cam {fov, radius, posterRadius, embedRadius, phi, theta, target, auto, min, max},
 *       hemi [sky, ground, intensity], sun [color, intensity, x, y, z], ground {size, color, y}, exposure
 */
export function stage(canvas, mode, o = {}) {
  const R = renderer(THREE, canvas, { clear: o.clear ?? 0x05060a });
  R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = o.exposure ?? 1;
  const scene = new THREE.Scene();
  if (o.sky) scene.add(new THREE.Mesh(new THREE.SphereGeometry(o.skyR ?? 900, 32, 16), new THREE.MeshBasicMaterial({ map: gradientTexture(o.sky), side: THREE.BackSide, fog: false, depthWrite: false })));
  if (o.starsN) scene.add(stars(THREE, o.starsN, o.starsR ?? 300, 0xffffff, o.starsSize ?? 0.6));
  if (o.fog) scene.fog = new THREE.Fog(...o.fog);
  const c = o.cam ?? {};
  const cam = new THREE.PerspectiveCamera(c.fov ?? 45, 1, c.near ?? 0.1, c.far ?? 3000);
  const radius = mode === 'poster' ? (c.posterRadius ?? c.radius ?? 10) : mode === 'embed' ? (c.embedRadius ?? (c.radius ?? 10) * 1.12) : (c.radius ?? 10);
  const ctl = orbit(cam, { radius, phi: mode === 'poster' && c.posterPhi ? c.posterPhi : (c.phi ?? 1.1), theta: c.theta ?? 0.6, target: c.target ?? [0, 0, 0], auto: c.auto ?? 0.04, min: c.min ?? radius * 0.25, max: c.max ?? radius * 4 });
  if (o.hemi !== false) { const h = o.hemi ?? [0xdfe8ff, 0x202430, 0.9]; scene.add(new THREE.HemisphereLight(h[0], h[1], h[2])); }
  let sun = null;
  if (o.sun !== false) { const s = o.sun ?? [0xfff1dc, 1.8, 30, 50, 20]; sun = new THREE.DirectionalLight(s[0], s[1]); sun.position.set(s[2], s[3], s[4]); scene.add(sun); }
  let ground = null;
  if (o.ground) { const g = o.ground; ground = new THREE.Mesh(new THREE.PlaneGeometry(g.size ?? 200, g.size ?? 200), new THREE.MeshStandardMaterial({ color: g.color ?? 0x333333, roughness: g.rough ?? 1 })); ground.rotation.x = -Math.PI / 2; ground.position.y = g.y ?? 0; scene.add(ground); }
  return {
    THREE, R, scene, cam, ctl, sun, ground,
    resize(w, h, dpr) { R.setPixelRatio(dpr); R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); },
    render(dt) { ctl.update(dt); R.render(scene, cam); },
  };
}

/** sim({ st, P, step(dt, t), action(a), readouts(), set(k, v) }) → module instance for kit.js */
export function sim({ st, P, step, action, readouts, set, render }) {
  return {
    resize: (w, h, d) => st.resize(w, h, d),
    set(k, v) { P[k] = v; set && set(k, v); },
    action: (a) => action && action(a),
    pointer: (x, y, d, k) => st.ctl.pointer(x, y, d, k),
    wheel: (dy) => st.ctl.wheel(dy),
    frame(t, dt) { step && step(Math.min(Math.max(dt || 0, 0), 0.05), t); if (render) render(dt); else st.render(dt); },
    readouts: () => readouts(),
  };
}

export const rand = (s = 1) => { let x = s * 99991 % 2147483647 || 7; return () => (x = (x * 16807) % 2147483647) / 2147483647; };
export const fmt = (v, d = 1) => Number(v).toLocaleString('en-US', { maximumFractionDigits: d, minimumFractionDigits: d });
