// LED — electrons fall across a semiconductor's band gap and each drop releases one photon. The colour is set by the
// gap: λ (nm) ≈ 1240 / E_g (eV). Gallium arsenide glows infrared, gallium phosphide green, indium gallium nitride blue,
// the 2014 Nobel-winning breakthrough that made white LED lighting possible.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { label } from '../kit/chart.js';
const MAT = [['GaAs (infrared)', 1.42], ['AlGaAs (red)', 1.9], ['GaAsP (orange)', 2.05], ['GaP (green)', 2.26], ['InGaN (blue)', 2.75], ['AlGaN (UV)', 3.6]];
function wl2rgb(nm) { let r = 0, g = 0, b = 0; if (nm < 440) { r = (440 - nm) / 60; b = 1; } else if (nm < 490) { g = (nm - 440) / 50; b = 1; } else if (nm < 510) { g = 1; b = (510 - nm) / 20; } else if (nm < 580) { r = (nm - 510) / 70; g = 1; } else if (nm < 645) { r = 1; g = (645 - nm) / 65; } else r = 1; const f = nm < 380 || nm > 750 ? 0.25 : nm < 420 ? 0.3 + 0.7 * (nm - 380) / 40 : nm > 700 ? 0.3 + 0.7 * (750 - nm) / 50 : 1; return new THREE.Color(r * f, g * f, b * f); }
export async function create(canvas, { params, mode }) {
  const P = { gap: 2.75, current: 0.6, ...params };
  const st = stage(canvas, mode, { clear: 0x050509, cam: { radius: 18, posterRadius: 15, phi: 1.25, theta: 0.3, target: [0, 0.5, 0], auto: 0.008 }, hemi: [0xffffff, 0x202030, 0.6], sun: [0xffffff, 0.6, 10, 20, 10] });
  const { scene } = st;
  const cb = new THREE.Mesh(new THREE.BoxGeometry(14, 0.4, 3), new THREE.MeshStandardMaterial({ color: 0x3a5aff, transparent: true, opacity: 0.5 })); scene.add(cb);
  const vb = new THREE.Mesh(new THREE.BoxGeometry(14, 0.4, 3), new THREE.MeshStandardMaterial({ color: 0xff5a3a, transparent: true, opacity: 0.5 })); scene.add(vb);
  const l1 = label('Conduction band (electrons)', { size: 0.45, color: '#9ab8ff' }), l2 = label('Valence band (holes)', { size: 0.45, color: '#ffb09a' }), l3 = label('', { size: 0.5, color: '#ffffff', bg: 'rgba(0,0,0,0.5)' }); scene.add(l1, l2, l3);
  const NE = 160, el = new THREE.InstancedMesh(new THREE.SphereGeometry(0.11, 10, 8), new THREE.MeshBasicMaterial({ color: 0x8ab8ff }), NE), ho = new THREE.InstancedMesh(new THREE.SphereGeometry(0.11, 10, 8), new THREE.MeshBasicMaterial({ color: 0xff8a6a }), NE); [el, ho].forEach((m) => { m.frustumCulled = false; scene.add(m); });
  const NPH = 120, ph = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.16), new THREE.MeshBasicMaterial({ color: 0xffffff }), NPH); ph.frustumCulled = false; scene.add(ph);
  const glow = new THREE.PointLight(0xffffff, 0, 30); glow.position.set(0, 2, 3); scene.add(glow); const dome = new THREE.Mesh(new THREE.SphereGeometry(2.2, 32, 20, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.18, emissive: 0x000000 })); dome.visible = false;
  const es = [], hs = [], phs = []; for (let i = 0; i < NE; i++) { es.push({ x: -7 + Math.random() * 6, z: (Math.random() - 0.5) * 2.6 }); hs.push({ x: 1 + Math.random() * 6, z: (Math.random() - 0.5) * 2.6 }); }
  let gapY = 0, made = 0, t = 0; const m4 = new THREE.Matrix4();
  function layout() { gapY = P.gap * 1.2; cb.position.y = gapY / 2; vb.position.y = -gapY / 2; l1.position.set(-4, gapY / 2 + 0.7, 1.6); l2.position.set(4, -gapY / 2 - 0.7, 1.6); const nm = 1240 / P.gap; const c = wl2rgb(nm); ph.material.color.copy(c); glow.color.copy(c); dome.material.emissive.copy(c).multiplyScalar(0.5); l3.set('Gap ' + fmt(P.gap, 2) + ' eV → ' + fmt(nm, 0) + ' nm'); l3.position.set(0, 0, 2); }
  layout();
  return sim({ st, P, set() { layout(); },
    step(dt) { t += dt; const drift = P.current * 3 * dt * (mode === 'poster' ? 0 : 1); es.forEach((e, i) => { e.x += drift * (0.6 + Math.random()); if (e.x > Math.random() * 2 - 1 + 1 && Math.random() < P.current * dt * 8 + (mode === 'poster' ? 0.02 : 0)) { if (phs.length < NPH) phs.push({ x: e.x, y: 0, z: e.z, vy: (Math.random() - 0.5) * 2, vx: (Math.random() - 0.5) * 2, vz: 2 + Math.random() * 2, life: 0 }); made++; e.x = -7; } if (e.x > 7) e.x = -7; m4.makeTranslation(e.x, gapY / 2 + 0.3, e.z); el.setMatrixAt(i, m4); });
      hs.forEach((h, i) => { h.x -= drift * (0.6 + Math.random()); if (h.x < -1 + Math.random() * 2) h.x = 7; m4.makeTranslation(h.x, -gapY / 2 - 0.3, h.z); ho.setMatrixAt(i, m4); }); el.instanceMatrix.needsUpdate = ho.instanceMatrix.needsUpdate = true;
      for (let i = phs.length - 1; i >= 0; i--) { const p = phs[i]; p.life += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.life > 2) phs.splice(i, 1); } phs.forEach((p, i) => { m4.makeTranslation(p.x, p.y, p.z); ph.setMatrixAt(i, m4); }); ph.count = phs.length; ph.instanceMatrix.needsUpdate = true; glow.intensity = 20 * P.current; },
    action(a) { const m = { ir: 0, red: 1, orange: 2, green: 3, blue: 4, uv: 5 }[a]; if (m !== undefined) { P.gap = MAT[m][1]; layout(); } if (a === 'bright') P.current = 1.5; if (a === 'dim') P.current = 0.15; },
    readouts: () => { const nm = 1240 / P.gap; const best = MAT.reduce((a, b) => (Math.abs(b[1] - P.gap) < Math.abs(a[1] - P.gap) ? b : a)); return [['Band gap', fmt(P.gap, 2) + ' eV'], ['Photon wavelength', fmt(nm, 0) + ' nm'], ['Colour', nm < 400 ? 'ultraviolet' : nm > 700 ? 'infrared (invisible)' : 'visible'], ['Closest material', best[0]], ['Photons emitted', fmt(made, 0)]]; } });
}
