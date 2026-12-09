// Moonwatch — the Moon's phase computed from the clock (low-precision ephemeris), lit in 3D.
import * as THREE from 'three';
import { orbit, renderer, stars } from '../kit/orbit.js';

const rad = Math.PI / 180, SYN = 29.530588853;
const norm = (a) => ((a % 360) + 360) % 360;
export function ephem(date) {
  const d = date.getTime() / 86400000 + 2440587.5 - 2451545.0;
  const L = 218.316 + 13.176396 * d, M = 134.963 + 13.064993 * d, F = 93.272 + 13.22935 * d, D = 297.850 + 12.190749 * d;
  const ms = 357.529 + 0.98560028 * d;
  const lonMoon = L + 6.289 * Math.sin(M * rad) + 1.274 * Math.sin((2 * D - M) * rad) + 0.658 * Math.sin(2 * D * rad) - 0.186 * Math.sin(ms * rad);
  const latMoon = 5.128 * Math.sin(F * rad);
  const dist = 385001 - 20905 * Math.cos(M * rad) - 3699 * Math.cos((2 * D - M) * rad) - 2956 * Math.cos(2 * D * rad);
  const q = 280.459 + 0.98564736 * d;
  const lonSun = q + 1.915 * Math.sin(ms * rad) + 0.020 * Math.sin(2 * ms * rad);
  const elong = norm(lonMoon - lonSun);
  const illum = (1 - Math.cos(elong * rad) * Math.cos(latMoon * rad)) / 2;
  return { elong, illum, dist, latMoon, age: elong / 360 * SYN };
}
function nextEvent(from, target) { // find next time elongation crosses target (deg)
  let t = from.getTime();
  for (let i = 0; i < 60; i++) {
    const e = ephem(new Date(t)).elong; let diff = norm(target - e); if (diff > 359.9) diff = 0;
    if (diff < 0.002) break; t += (diff / 12.19) * 86400000 * (i === 0 ? 1 : 0.98);
  }
  return new Date(t);
}
const phaseName = (e) => e < 6 || e > 354 ? 'New Moon' : e < 84 ? 'Waxing crescent' : e < 96 ? 'First quarter' : e < 174 ? 'Waxing gibbous' : e < 186 ? 'Full Moon' : e < 264 ? 'Waning gibbous' : e < 276 ? 'Last quarter' : 'Waning crescent';

function moonTexture() {
  const W = 1024, H = 512, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d');
  x.fillStyle = '#8f8b86'; x.fillRect(0, 0, W, H);
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  // maria (dark plains), loosely placed like the near side
  for (const [u, v, r] of [[.45, .36, .11], [.52, .45, .08], [.38, .5, .1], [.58, .33, .07], [.3, .4, .07], [.6, .55, .05], [.47, .62, .06]]) {
    const g = x.createRadialGradient(u * W, v * H, 0, u * W, v * H, r * W);
    g.addColorStop(0, 'rgba(70,68,72,.85)'); g.addColorStop(1, 'rgba(70,68,72,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  }
  for (let i = 0; i < 1400; i++) {
    const u = rnd() * W, v = rnd() * H, r = Math.pow(rnd(), 3) * 26 + 1.5;
    x.beginPath(); x.arc(u, v, r, 0, 7); x.fillStyle = `rgba(40,38,40,${0.12 + rnd() * 0.18})`; x.fill();
    x.beginPath(); x.arc(u - r * 0.25, v - r * 0.25, r * 0.85, 0, 7); x.fillStyle = `rgba(200,196,190,${0.06 + rnd() * 0.1})`; x.fill();
  }
  const id = x.getImageData(0, 0, W, H); for (let i = 0; i < id.data.length; i += 4) { const n = (rnd() - 0.5) * 22; id.data[i] += n; id.data[i + 1] += n; id.data[i + 2] += n; }
  x.putImageData(id, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export async function create(canvas, { params, mode }) {
  const R = renderer(THREE, canvas, { clear: 0x03040a });
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 500);
  const ctl = orbit(cam, { radius: mode === 'embed' ? 9 : 7.5, phi: Math.PI / 2, theta: 0, auto: 0 });
  scene.add(stars(THREE, 2500, 120, 0xdfe6ff, 0.22));
  const tex = moonTexture();
  const moon = new THREE.Mesh(new THREE.SphereGeometry(1.6, 128, 96), new THREE.MeshStandardMaterial({ map: tex, bumpMap: tex, bumpScale: 2.5, roughness: 1, metalness: 0 }));
  moon.rotation.y = -Math.PI / 2; scene.add(moon);
  const sun = new THREE.DirectionalLight(0xfff6e8, 3.2); scene.add(sun, sun.target);
  scene.add(new THREE.AmbientLight(0x6f86c8, 0.55)); // earthshine
  const halo = new THREE.Mesh(new THREE.SphereGeometry(1.75, 64, 48), new THREE.MeshBasicMaterial({ color: 0x9fb4ff, transparent: true, opacity: 0.06, side: THREE.BackSide }));
  scene.add(halo);
  const P = { ...params };
  let simTime = Date.now() + P.offset * 86400000 + (mode === 'poster' ? 10.5 * 86400000 : 0);
  let info = ephem(new Date(simTime)), nf = null, nn = null, lastCalc = 0;
  return {
    resize(w, h, dpr) { R.setPixelRatio(dpr); R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); },
    set(k, v) { P[k] = v; if (k === 'offset') { simTime = Date.now() + v * 86400000; lastCalc = 0; } },
    action(a) { if (a === 'now') { P.offset = 0; P.lapse = 0; simTime = Date.now(); lastCalc = 0; } if (a === 'full') { simTime = nextEvent(new Date(simTime), 180).getTime(); P.lapse = 0; lastCalc = 0; } if (a === 'new') { simTime = nextEvent(new Date(simTime), 0).getTime(); P.lapse = 0; lastCalc = 0; } },
    pointer: (x, y, d, k) => ctl.pointer(x, y, d, k), wheel: (dy) => ctl.wheel(dy),
    frame(t, dt) {
      simTime += dt * 1000 + dt * P.lapse * 86400000 / 10; // lapse: days per 10 s
      info = ephem(new Date(simTime));
      if (t - lastCalc > 1.5 || lastCalc === 0) { nf = nextEvent(new Date(simTime), 180); nn = nextEvent(new Date(simTime), 0); lastCalc = t; }
      // Sun direction relative to Earth→Moon line: elongation e. Camera looks from Earth (+z) at Moon.
      const e = info.elong * rad;
      sun.position.set(-Math.sin(e) * 10, 0.4, Math.cos(e) * 10 * -1 + 0.0001);
      // e=0 (new): sun behind moon (−z) ; e=180 (full): sun behind viewer (+z)
      sun.position.set(Math.sin(e) * 10, 0.3, -Math.cos(e) * 10);
      moon.rotation.y = -Math.PI / 2 + Math.sin(simTime / 86400000 / 27.55 * Math.PI * 2) * 0.12; // libration wobble
      moon.rotation.x = info.latMoon * rad * 0.6;
      const scale = 384400 / info.dist; moon.scale.setScalar(scale); halo.scale.setScalar(scale);
      ctl.update(dt); R.render(scene, cam);
    },
    readouts: () => {
      const f = (d) => d ? d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) + ', ' + d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }) : '—';
      return [
        ['Phase', phaseName(info.elong)], ['Illuminated', (info.illum * 100).toFixed(1) + '%'],
        ['Moon age', info.age.toFixed(1) + ' days'], ['Distance', Math.round(info.dist).toLocaleString() + ' km'],
        ['Next full', f(nf)], ['Next new', f(nn)],
        ['Showing', new Date(simTime).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })], ['Apparent size', (2 * Math.atan(1737.4 / info.dist) / rad * 60).toFixed(1) + '′'],
      ];
    },
  };
}
