// Knots — closed loops in 3D that can't be untangled without cutting. Torus knots wind p times
// around a doughnut's hole and q times through it; light pulses travel along each strand.
import { stage, sim, THREE, glowTexture, fmt } from '../kit/stage.js';

const gcd = (a, b) => (b ? gcd(b, a % b) : a);
const NAMED = { '2,3': 'Trefoil', '2,5': 'Cinquefoil', '3,4': '(3,4) torus knot', '2,7': 'Septafoil', '3,5': '(3,5) torus knot' };
export async function create(canvas, { params, mode }) {
  const P = { p: 2, q: 3, thick: 0.35, speed: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x05040a, cam: { radius: 13, posterRadius: 10.5, phi: 1.0, theta: 0.4, auto: 0.06 }, hemi: [0xf0e6ff, 0x100818, 0.8], sun: [0xffffff, 1.8, 5, 8, 6] });
  const { scene } = st;
  const rim = new THREE.PointLight(0xff5ea8, 30, 30, 2); rim.position.set(-6, -2, -4); scene.add(rim);
  const rim2 = new THREE.PointLight(0x5ef0d0, 30, 30, 2); rim2.position.set(6, 3, -3); scene.add(rim2);
  const group = new THREE.Group(); scene.add(group);
  let curves = [], beads = null, bp = null;
  class TorusKnot extends THREE.Curve { constructor(p, q, rot) { super(); this.p = p; this.q = q; this.rot = rot; } getPoint(t, v = new THREE.Vector3()) { const a = t * 2 * Math.PI, u = this.p * a + this.rot, w = this.q * a, r = 3 + 1.4 * Math.cos(w); return v.set(r * Math.cos(u), 1.4 * Math.sin(w), r * Math.sin(u)); } }
  function build() {
    group.clear(); curves = [];
    const p = Math.round(P.p), q = Math.round(P.q), comps = gcd(p, q); // gcd > 1 → a link of several loops
    for (let c = 0; c < comps; c++) {
      const curve = new TorusKnot(p / comps, q / comps, c * 2 * Math.PI / (comps * (p / comps))); curves.push(curve);
      const hue = comps > 1 ? c / comps : 0.78;
      const m = new THREE.Mesh(new THREE.TubeGeometry(curve, 600, P.thick, 20, true), new THREE.MeshPhysicalMaterial({ color: new THREE.Color().setHSL(hue, 0.65, 0.55), roughness: 0.25, metalness: 0.3, clearcoat: 1, iridescence: 0.6 }));
      group.add(m);
    }
    const NB = 90 * comps; bp = new Float32Array(NB * 3); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(bp, 3));
    beads = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.55, map: glowTexture(THREE, 'rgba(255,255,255,1)', 'rgba(255,220,255,0)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); beads.frustumCulled = false; group.add(beads);
  }
  build();
  let t = 0, v = new THREE.Vector3();
  return sim({
    st, P,
    set(k) { if (k !== 'speed') build(); },
    action(a) { const presets = { trefoil: [2, 3], cinquefoil: [2, 5], t34: [3, 4], link: [2, 4] }; if (presets[a]) { [P.p, P.q] = presets[a]; build(); } },
    step(dt) {
      t += dt * 0.05 * P.speed; const per = bp.length / 3 / curves.length;
      curves.forEach((c, ci) => { for (let i = 0; i < per; i++) { c.getPoint((t + i / per) % 1, v); const k = (ci * per + i) * 3; bp[k] = v.x * 1.0; bp[k + 1] = v.y; bp[k + 2] = v.z; } });
      beads.geometry.attributes.position.needsUpdate = true; group.rotation.y += dt * 0.1;
    },
    readouts: () => { const p = Math.round(P.p), q = Math.round(P.q), g = gcd(p, q); return [
      ['Type', g > 1 ? `Link of ${g} loops` : p === 1 || q === 1 ? 'Unknot (no real knot)' : (NAMED[`${Math.min(p, q)},${Math.max(p, q)}`] || `(${p},${q}) torus knot`)],
      ['Winds around the hole', `${p} times`],
      ['Passes through the hole', `${q} times`],
      ['Crossing number', g > 1 || p === 1 || q === 1 ? '—' : String(Math.min(p * (q - 1), q * (p - 1)))],
    ]; },
  });
}
