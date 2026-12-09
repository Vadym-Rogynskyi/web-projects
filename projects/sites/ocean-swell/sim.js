// Ocean Swell — a fully developed sea built from a Pierson–Moskowitz wave spectrum: dozens of
// Gerstner waves, each obeying deep-water dispersion (ω² = g·k), add up to a living surface.
import * as THREE from 'three';
import { orbit, renderer } from '../kit/orbit.js';

const g = 9.81;
const beaufort = (u) => [0.5, 1.6, 3.4, 5.5, 8, 10.8, 13.9, 17.2, 20.8, 24.5, 28.5, 32.7].findIndex((x) => u < x) === -1 ? 12 : [0.5, 1.6, 3.4, 5.5, 8, 10.8, 13.9, 17.2, 20.8, 24.5, 28.5, 32.7].findIndex((x) => u < x);
const BNAME = ['Calm', 'Light air', 'Light breeze', 'Gentle breeze', 'Moderate breeze', 'Fresh breeze', 'Strong breeze', 'Near gale', 'Gale', 'Strong gale', 'Storm', 'Violent storm', 'Hurricane force'];

export async function create(canvas, { params, mode }) {
  const P = { wind: 12, chop: 0.6, speed: 1, ...params };
  const R = renderer(THREE, canvas, { clear: 0x9cc4e4 }); R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.05;
  const scene = new THREE.Scene();
  { const c = document.createElement('canvas'); c.width = 4; c.height = 256; const x = c.getContext('2d'); const gr = x.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, '#2f6fb5'); gr.addColorStop(0.45, '#8fc1e8'); gr.addColorStop(0.5, '#dcebf5'); gr.addColorStop(1, '#1d4a73'); x.fillStyle = gr; x.fillRect(0, 0, 4, 256);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; scene.add(new THREE.Mesh(new THREE.SphereGeometry(3000, 32, 16), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, fog: false }))); }
  scene.fog = new THREE.Fog(0xb8d4ea, 250, 900);
  const cam = new THREE.PerspectiveCamera(45, 1, 0.5, 6000);
  const ctl = orbit(cam, { radius: mode === 'poster' ? 70 : 95, phi: mode === 'poster' ? 1.38 : 1.3, theta: 0.6, target: [0, 2, 0], auto: 0.02, min: 20, max: 400 });
  scene.add(new THREE.HemisphereLight(0xcfe6ff, 0x0a2a44, 0.9));
  const sun = new THREE.DirectionalLight(0xfff1d6, 1.7); sun.position.set(-200, 120, -300); scene.add(sun);
  const SIZE = 700, NG = mode === 'embed' ? 150 : 220;
  const geo = new THREE.PlaneGeometry(SIZE, SIZE, NG, NG); geo.rotateX(-Math.PI / 2);
  const base = geo.attributes.position.array.slice(); const colors = new Float32Array(base.length); geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const sea = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.22, metalness: 0.0, clearcoat: 0.6, clearcoatRoughness: 0.3, sheen: 0.4, sheenColor: new THREE.Color(0x66aacc) }));
  sea.frustumCulled = false; scene.add(sea);
  const far = new THREE.Mesh(new THREE.RingGeometry(SIZE * 0.49, 5000, 64), new THREE.MeshStandardMaterial({ color: 0x0f3d63, roughness: 0.3 })); far.rotation.x = -Math.PI / 2; far.position.y = -0.3; scene.add(far);
  // buoy
  const buoy = new THREE.Group(); scene.add(buoy);
  buoy.add(new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.2, 1.6, 20), new THREE.MeshStandardMaterial({ color: 0xffc21a, roughness: 0.5 })));
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.2, 5, 8), new THREE.MeshStandardMaterial({ color: 0xd23b2b })); mast.position.y = 3; buoy.add(mast);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.4, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffe080 })); lamp.position.y = 5.6; buoy.add(lamp);
  // spectrum → wave components
  const NW = 30; let W = [], Hs = 0, Tp = 0, Lp = 0, seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function build() {
    const U = Math.max(2, P.wind), w0 = g / U, wp = 0.877 * g / U;
    Hs = 0.21 * U * U / g; Tp = 2 * Math.PI / wp; Lp = 2 * Math.PI * g / (wp * wp);
    W = []; const wmin = wp * 0.6, wmax = wp * 3.2, dw = (wmax - wmin) / NW; let m0 = 0;
    for (let i = 0; i < NW; i++) {
      const w = wmin + (i + rnd()) * dw, S = 8.1e-3 * g * g / Math.pow(w, 5) * Math.exp(-0.74 * Math.pow(w0 / w, 4));
      const amp = Math.sqrt(2 * S * dw), th = (rnd() - 0.5) * 1.3 * (0.6 + 0.4 * i / NW); // spread of directions around the wind
      W.push({ w, k: w * w / g, a: amp, dx: Math.cos(th), dz: Math.sin(th), ph: rnd() * 6.283 }); m0 += amp * amp / 2;
    }
    const scale = (Hs / 4) / Math.sqrt(m0 || 1); W.forEach((c) => (c.a *= scale)); // match Hs = 4√m0
  }
  build();
  let time = 0, heave = 0, maxH = 0;
  const deep = new THREE.Color(0x0b3a5e), mid = new THREE.Color(0x1f6f8f), foam = new THREE.Color(0xf2f7fa), c = new THREE.Color();
  function surface(t) {
    const p = geo.attributes.position.array, Q = P.chop;
    for (let i = 0; i < p.length; i += 3) {
      const x0 = base[i], z0 = base[i + 2]; let x = x0, y = 0, z = z0, slope = 0;
      for (const wv of W) {
        const f = wv.k * (wv.dx * x0 + wv.dz * z0) - wv.w * t + wv.ph, cs = Math.cos(f), sn = Math.sin(f);
        const qa = Math.min(wv.a * Q * 1.2, Q / (wv.k * NW)); // Gerstner sharpening, kept below the looping limit
        x -= wv.dx * qa * sn; z -= wv.dz * qa * sn; y += wv.a * cs; slope += wv.k * wv.a * cs;
      }
      p[i] = x; p[i + 1] = y; p[i + 2] = z;
      const hN = y / (Hs * 0.5 + 0.01), crest = Math.max(0, slope * Q * 3 - 0.25) + Math.max(0, hN - 0.9) * 0.6;
      c.copy(deep).lerp(mid, Math.min(1, Math.max(0, 0.5 + hN * 0.5))).lerp(foam, Math.min(0.85, crest));
      colors[i] = c.r; colors[i + 1] = c.g; colors[i + 2] = c.b;
    }
    geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true; geo.computeVertexNormals();
    heave = 0; let sx = 0, sz = 0; for (const wv of W) { const f = -wv.w * t + wv.ph; heave += wv.a * Math.cos(f); sx += wv.k * wv.a * wv.dx * Math.sin(f); sz += wv.k * wv.a * wv.dz * Math.sin(f); }
    buoy.position.y = heave + 0.3; buoy.rotation.z = -sx * 0.8; buoy.rotation.x = sz * 0.8;
    maxH = Math.max(maxH * 0.9995, Math.abs(heave));
  }
  if (mode === 'poster') time = 37;
  surface(time);
  return {
    resize(w, h, dpr) { R.setPixelRatio(dpr); R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); },
    set(k, v) { P[k] = v; if (k === 'wind') build(); },
    action(a) {
      if (a === 'calm') { P.wind = 6; build(); }
      if (a === 'storm') { P.wind = 22; build(); }
      if (a === 'reseed') { seed = (Math.random() * 1e9) | 0 || 3; build(); }
    },
    pointer: (x, y, d, k) => ctl.pointer(x, y, d, k), wheel: (dy) => ctl.wheel(dy),
    frame(t, dt) {
      if (mode !== 'poster') { time += dt * P.speed; surface(time); }
      ctl.state.target[1] = buoy.position.y * 0.3; ctl.update(dt); R.render(scene, cam);
    },
    readouts() {
      const b = beaufort(P.wind);
      return [
        ['Wind', `${P.wind.toFixed(0)} m/s · Force ${b} (${BNAME[b]})`],
        ['Significant wave height', `${Hs.toFixed(1)} m`],
        ['Peak period', `${Tp.toFixed(1)} s`],
        ['Peak wavelength', `${Lp.toFixed(0)} m`],
        ['Peak wave speed', `${(g * Tp / (2 * Math.PI)).toFixed(1)} m/s`],
        ['Buoy heave now', `${heave >= 0 ? '+' : ''}${heave.toFixed(2)} m`],
      ];
    },
  };
}
