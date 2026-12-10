// Rocket Equation — Tsiolkovsky's equation Δv = vₑ ln(m₀/m_f) says a rocket's speed change depends on exhaust
// speed and the ratio of full to empty mass, and only logarithmically. That "tyranny" is why orbital rockets are
// mostly fuel (about 9.4 km/s needed to reach low orbit including losses) and why staging helps so much.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { axes, polyline } from '../kit/chart.js';
export async function create(canvas, { params, mode }) {
  const P = { isp: 340, frac: 0.9, stages: 2, ...params };
  const st = stage(canvas, mode, { clear: 0x05060c, starsN: 2000, starsR: 300, cam: { radius: 34, posterRadius: 29, phi: 1.35, theta: 0.45, target: [4, 7, 0], auto: 0.006 }, hemi: [0xffffff, 0x202030, 1], sun: [0xffffff, 1.5, 10, 30, 20] });
  const { scene } = st; const g0 = 9.80665, NEED = 9400;
  const pad = new THREE.Mesh(new THREE.CylinderGeometry(4, 4.5, 0.6, 32), new THREE.MeshStandardMaterial({ color: 0x3a3e48 })); pad.position.y = -0.3; scene.add(pad);
  const rocket = new THREE.Group(); scene.add(rocket); const flame = new THREE.Mesh(new THREE.ConeGeometry(0.9, 4, 16).rotateX(Math.PI).translate(0, -2, 0), new THREE.MeshBasicMaterial({ color: 0xffa030, transparent: true, opacity: 0.85 }));
  const ax = axes({ x: [1, 30, 'Mass ratio m₀/m_f'], y: [0, 14, 'Δv (km/s)'], size: [16, 12, 0], ticksY: 7 }); ax.group.position.set(8, 2, -2); ax.group.rotation.y = -0.4; scene.add(ax.group);
  const cv = polyline(200, 0x5ad0ff); ax.group.add(cv); const need = polyline(2, 0xffd23a, { opacity: 0.8 }); ax.group.add(need); const dot = new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 10), new THREE.MeshBasicMaterial({ color: 0xff3a6a })); ax.group.add(dot);
  // two-stage design: each stage has payload fraction from the stage above; structural fraction s = 1 - frac
  function design() { const n = Math.round(P.stages), ve = P.isp * g0, s = 1 - P.frac; // equal Δv split, payload 1 t
    let m = 1, dv = 0; const st2 = []; const R = Math.exp(NEED / (n * ve)); if (s * R >= 1) return { ok: false }; for (let k = 0; k < n; k++) { const mp = m * (R - 1) * (1 - s) / (1 - s * R); if (mp <= 0) return { ok: false }; const ms = s / (1 - s) * mp; const m0 = m + mp + ms; dv += ve * Math.log(m0 / (m + ms)); st2.push({ mp, ms, m0 }); m = m0; } return { ok: true, stages: st2, total: m, dv }; }
  function single() { const ve = P.isp * g0, s = 1 - P.frac; const R = 1 / s; return ve * Math.log(R * 0.999); }
  function build() { rocket.clear(); const d = design(); const n = Math.round(P.stages); let y = 0; const cols = [0xf4f4f8, 0xdadde6, 0xc0c6d4, 0xaab0c0]; const stg = d.ok ? d.stages.slice().reverse() : [];
    stg.forEach((s, i) => { const h = Math.max(1.2, Math.cbrt(s.m0) * 1.6) * (i === 0 ? 1.4 : 1); const r = Math.max(0.6, Math.cbrt(s.m0) * 0.35); const m = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.95, r, h, 28), new THREE.MeshStandardMaterial({ color: cols[i % 4], roughness: 0.4, metalness: 0.2 })); m.position.y = y + h / 2; rocket.add(m); y += h; });
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.62, 1.6, 24), new THREE.MeshStandardMaterial({ color: 0xff4a3a })); nose.position.y = y + 0.8; rocket.add(nose); flame.position.y = 0; rocket.add(flame);
    const ve = P.isp * g0, pts = []; for (let i = 0; i <= 199; i++) { const R = 1 + i / 199 * 29; pts.push(ax.map(R, ve * Math.log(R) / 1000, 0)); } cv.setPoints(pts); need.setPoints([ax.map(1, NEED / 1000, 0), ax.map(30, NEED / 1000, 0)]); const R1 = 1 / (1 - P.frac); dot.position.copy(ax.map(Math.min(30, R1), Math.min(14, ve * Math.log(R1) / 1000), 0.1)); }
  build(); let t = 0;
  return sim({ st, P, set() { build(); },
    step(dt) { t += dt; flame.scale.set(1 + Math.sin(t * 40) * 0.08, 1 + Math.sin(t * 33) * 0.15, 1); },
    action(a) { if (a === 'kerosene') P.isp = 311; if (a === 'hydrogen') P.isp = 450; if (a === 'ion') P.isp = 3000; if (a === 'single') P.stages = 1; if (a === 'three') P.stages = 3; build(); },
    readouts: () => { const d = design(), s1 = single(); return [['Exhaust speed vₑ', fmt(P.isp * g0 / 1000, 2) + ' km/s (Isp ' + fmt(P.isp, 0) + ' s)'], ['Single stage, all propellant burned', fmt(s1 / 1000, 2) + ' km/s ' + (s1 >= NEED ? '✓ reaches orbit' : '✗ short of 9.4')], [Math.round(P.stages) + '-stage rocket to orbit', d.ok ? 'possible ✓ (each stage mass ratio ' + fmt(Math.exp(NEED / (Math.round(P.stages) * P.isp * g0)), 2) + ')' : 'impossible: tanks too heavy'], ['Lift-off mass per tonne of payload', d.ok ? fmt(d.total, 0) + ' t' : '—'], ['Needed for low Earth orbit', '≈ 9.4 km/s']]; } });
}
