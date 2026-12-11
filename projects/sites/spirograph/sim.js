// Spirograph: a gear of radius r rolls inside a ring of radius R; a pen at distance d from its centre draws a
// hypotrochoid x = (R−r)cos t + d cos((R−r)t/r), y = (R−r)sin t − d sin((R−r)t/r). The pattern closes after
// r/gcd(R, r) laps and has R/gcd(R, r) petals. Each lap is drawn a little higher, so the drawing grows into a tower.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { edgeSet } from '../kit/four.js';
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
export async function create(canvas, { params, mode }) {
  const P = { R: 96, r: 52, d: 40, speed: 1.2, rise: 1, outside: 0, ...params };
  const st = stage(canvas, mode, { clear: 0x0c0b09, cam: { radius: 26, posterRadius: 20, phi: 0.75, theta: 0.3, target: [0, 2, 0], auto: 0.02 }, hemi: [0xfff4e0, 0x302020, 1.1], sun: [0xffffff, 1.5, 10, 20, 8] });
  const { scene } = st; const MAXS = 16000, SC = 8 / 100; const pen = edgeSet(MAXS, 0.05, new THREE.MeshStandardMaterial({ roughness: 0.4, emissiveIntensity: 0.3 })); scene.add(pen.mesh);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.05, 8, 160), new THREE.MeshStandardMaterial({ color: 0xc0c8d8, metalness: 0.6, roughness: 0.3 })); ring.rotation.x = Math.PI / 2; scene.add(ring);
  const gear = new THREE.Group(); const gm = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.08, 64), new THREE.MeshStandardMaterial({ color: 0x5ab0ff, transparent: true, opacity: 0.35 })); gear.add(gm); const hole = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffffff })); gear.add(hole); scene.add(gear);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(1, 0.03, 0.03), new THREE.MeshBasicMaterial({ color: 0xffffff })); scene.add(arm);
  let t = 0, n = 0, prev = null, key = '', laps = 1, petals = 1; const c = new THREE.Color();
  function reset() { t = 0; n = 0; prev = null; pen.done(0); const R = Math.round(P.R), r = Math.round(P.r), g = gcd(R, r); laps = r / g; petals = R / g; ring.scale.setScalar(R * SC); gm.scale.set(r * SC, 1, r * SC); }
  function pos(tt) { const R = Math.round(P.R), r = Math.round(P.r), d = P.d, o = Math.round(P.outside); const k = o ? R + r : R - r, s = o ? -1 : 1; return { x: k * Math.cos(tt) + d * Math.cos(k * tt / r) * (o ? -1 : 1), y: k * Math.sin(tt) - s * d * Math.sin(k * tt / r), cx: k * Math.cos(tt), cy: k * Math.sin(tt), rot: -s * k * tt / r }; }
  function advance(dt) { const steps = Math.ceil(dt * 400); for (let i = 0; i < steps && n < MAXS; i++) { t += dt * P.speed * 2 / steps; if (t > laps * 2 * Math.PI + 0.01) return; const p = pos(t), h = P.rise * 6 * t / (laps * 2 * Math.PI); const q = [p.x * SC, h + 0.05, p.y * SC]; if (prev) pen.set(n++, prev, q, c.setHSL((t / (2 * Math.PI) / laps * 0.85 + 0.05) % 1, 0.8, 0.58).getHex()); prev = q; } pen.done(n); }
  function mech() { const p = pos(t), h = P.rise * 6 * t / (laps * 2 * Math.PI); gear.position.set(p.cx * SC, h, p.cy * SC); gear.rotation.y = -p.rot; hole.position.set(P.d * SC, 0.06, 0); ring.position.y = h; arm.visible = false; }
  reset(); key = [P.R, P.r, P.d, P.rise, P.outside].map((v) => Math.round(v * 10)).join(); if (mode === 'poster') { for (let k = 0; k < 400; k++) advance(0.05); } mech();
  return sim({ st, P, step(dt) { const k = [P.R, P.r, P.d, P.rise, P.outside].map((v) => Math.round(v * 10)).join(); if (k !== key) { key = k; reset(); } if (mode !== 'poster') { advance(dt); if (t > laps * 2 * Math.PI + 0.01) { t += 0; } } mech(); },
    action(a) { if (a === 'restart') reset(); if (a === 'rose') { P.R = 100; P.r = 30; P.d = 30; } if (a === 'star') { P.R = 105; P.r = 63; P.d = 55; } if (a === 'lace') { P.R = 96; P.r = 52; P.d = 40; } if (a === 'outside') P.outside = 1 - Math.round(P.outside); if (a === 'fast') P.speed = 6; if (a === 'finish') { for (let k = 0; k < 2000 && n < MAXS && t < laps * 2 * Math.PI; k++) advance(0.05); } },
    readouts: () => [['Ring R · gear r · pen d', Math.round(P.R) + ' · ' + Math.round(P.r) + ' · ' + fmt(P.d, 0)], ['Curve', Math.round(P.outside) ? 'epitrochoid (gear outside)' : 'hypotrochoid (gear inside)'], ['Petals', String(petals)], ['Laps to close', String(laps)], ['Progress', fmt(Math.min(100, t / (laps * 2 * Math.PI) * 100), 0) + '%']] });
}
