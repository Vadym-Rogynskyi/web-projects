// Blackbody radiation: everything glows according to its temperature. Planck's law gives the spectrum; its peak moves
// to shorter wavelengths as T rises (Wien: λ_max = 2898 µm·K / T) and the total power grows as T⁴ (Stefan–Boltzmann).
// A sphere glows in the colour the curve predicts, from dull red embers to blue-white stars.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { axes, polyline, label } from '../kit/chart.js';
const h = 6.626e-34, cc = 2.998e8, kB = 1.381e-23;
const planck = (l, T) => 2 * h * cc * cc / Math.pow(l, 5) / (Math.exp(h * cc / (l * kB * T)) - 1);
function rgb(T) { // approximate colour of a blackbody (Tanner Helland fit), normalised
  const t = T / 100; let r, g, b; r = t <= 66 ? 255 : 329.7 * Math.pow(t - 60, -0.1332); g = t <= 66 ? 99.47 * Math.log(t) - 161.1 : 288.1 * Math.pow(t - 60, -0.0755); b = t >= 66 ? 255 : t <= 19 ? 0 : 138.5 * Math.log(t - 10) - 305; return [r, g, b].map((v) => Math.max(0, Math.min(255, v)) / 255); }
export async function create(canvas, { params, mode }) {
  const P = { T: 3000, auto: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x07070b, cam: { radius: 32, posterRadius: 27, phi: 1.3, theta: 0.1, target: [-1, 4, 0], auto: 0.005 }, hemi: [0xffffff, 0x222, 0.8], sun: [0xffffff, 0.8, 5, 10, 10] });
  const { scene } = st; const ball = new THREE.Mesh(new THREE.SphereGeometry(2.6, 48, 32), new THREE.MeshBasicMaterial({ color: 0xff4400 })); ball.position.set(-15, 4.5, 0); scene.add(ball); const halo = new THREE.Mesh(new THREE.SphereGeometry(3.6, 32, 20), new THREE.MeshBasicMaterial({ color: 0xff4400, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false })); ball.add(halo); const lt = new THREE.PointLight(0xff4400, 30, 20); ball.add(lt);
  const ax = axes({ x: [0, 3000, 'wavelength (nm)'], y: [0, 1, 'relative brightness'], size: [16, 9, 0], ticksY: 4, fmtX: (v) => v.toFixed(0) }); ax.group.position.set(-2, 0, 0); scene.add(ax.group);
  const band = new THREE.Mesh(new THREE.PlaneGeometry(1, 9), new THREE.MeshBasicMaterial({ map: (() => { const cv = document.createElement('canvas'); cv.width = 256; cv.height = 1; const g = cv.getContext('2d'); for (let i = 0; i < 256; i++) { const l = 380 + i / 255 * 320; g.fillStyle = `hsl(${(1 - (l - 380) / 320) * 270},100%,50%)`; g.fillRect(i, 0, 1, 1); } const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; })(), transparent: true, opacity: 0.25 })); scene.add(band);
  const curves = [0, 1, 2, 3].map((i) => { const l = polyline(300, i === 0 ? 0xffffff : 0x667088, { opacity: i === 0 ? 1 : 0.5 }); scene.add(l); return l; }); const peak = label('', { size: 0.5, color: '#ffd23a' }); scene.add(peak);
  let T = 0, key = '';
  function draw() { const Tk = P.T, refs = [Tk, 3000, 5800, 9000]; const norm = planck(2898e-6 / Math.max(...refs.slice(0, 1)), Math.max(...refs.slice(0, 1))); const scale = Math.max(planck(2898e-6 / 9000, 9000), planck(2898e-6 / Tk, Tk));
    curves.forEach((l, i) => { const TT = refs[i]; l.visible = i === 0 || Math.abs(TT - Tk) > 300; const pts = []; for (let k = 0; k < 300; k++) { const lam = 30 + k * 10; const y = planck(lam * 1e-9, TT) / norm; pts.push(new THREE.Vector3(ax.sx(lam) - 2, ax.sy(Math.min(1.05, i === 0 ? y : y * (scale / scale))), i === 0 ? 0.05 : 0)); } l.setPoints(pts); });
    const x0 = ax.sx(380) - 2, x1 = ax.sx(700) - 2; band.scale.x = x1 - x0; band.position.set((x0 + x1) / 2, 4.5, -0.05);
    const lm = 2898e3 / Tk; peak.set('peak ' + lm.toFixed(0) + ' nm'); peak.position.set(Math.min(ax.sx(Math.min(lm, 2900)) - 2, 13), 9.8, 0);
    const [r, g, b] = rgb(Tk); const bright = Math.min(1, Math.pow(Tk / 6000, 4) * 0.8 + 0.08); ball.material.color.setRGB(r * bright, g * bright, b * bright); halo.material.color.setRGB(r, g, b); lt.color.setRGB(r, g, b); lt.intensity = 10 + 40 * bright; }
  draw();
  return sim({ st, P, set(k) { if (k === 'T') P.auto = 0; }, step(dt) { if (mode !== 'poster' && P.auto) { T += dt; P.T = 4500 + 3500 * Math.sin(T * 0.25); } const k = Math.round(P.T); if (k !== key) { key = k; draw(); } },
    action(a) { if (a === 'ember') { P.auto = 0; P.T = 1000; } if (a === 'bulb') { P.auto = 0; P.T = 2700; } if (a === 'sun') { P.auto = 0; P.T = 5800; } if (a === 'rigel') { P.auto = 0; P.T = 12000; } if (a === 'sweep') P.auto = 1; },
    readouts: () => [['Temperature', fmt(P.T, 0) + ' K'], ['Peak wavelength (Wien)', fmt(2898e3 / P.T, 0) + ' nm'], ['Power vs the Sun (T⁴)', fmt(Math.pow(P.T / 5772, 4), 3) + '×'], ['Looks like', P.T < 1500 ? 'dull red ember' : P.T < 3500 ? 'orange lamp' : P.T < 6500 ? 'sunlight white' : 'blue-white star'], ['Grey curves', '3000 K, 5800 K, 9000 K for reference']] });
}
