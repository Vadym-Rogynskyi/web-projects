// Lens Optics — a thin converging lens. Three principal rays locate the image: 1/f = 1/dₒ + 1/dᵢ, m = −dᵢ/dₒ.
// Inside the focal length the rays diverge and the image is virtual, upright and magnified, as in a magnifying glass.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
export async function create(canvas, { params, mode }) {
  const P = { dist: 18, f: 7, h: 3, ...params };
  const st = stage(canvas, mode, { clear: 0x080a12, cam: { radius: 40, posterRadius: 34, phi: 1.45, theta: 0, auto: 0 }, hemi: [0xffffff, 0x202030, 1], sun: [0xffffff, 1, 5, 10, 20] });
  const { scene } = st;
  const axis = new THREE.Mesh(new THREE.BoxGeometry(80, 0.05, 0.05), new THREE.MeshBasicMaterial({ color: 0x3a4060 })); scene.add(axis);
  const lens = new THREE.Mesh(new THREE.SphereGeometry(6, 48, 24), new THREE.MeshPhysicalMaterial({ color: 0xbfe8ff, transmission: 0.6, transparent: true, opacity: 0.35, roughness: 0.05, depthWrite: false })); lens.scale.set(0.12, 1, 1); scene.add(lens);
  const foci = [new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffd27a })), null]; foci[1] = foci[0].clone(); scene.add(...foci);
  const arrow = (col) => { const g = new THREE.Group(); const s = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 1, 8).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.3 })); const c = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1, 12).translate(0, 0.5, 0), s.material); g.add(s, c); g.userData = { s, c }; scene.add(g); return g; };
  const obj = arrow(0x7fff9a), img = arrow(0xff7a9a);
  const setArrow = (a, x, h) => { a.position.set(x, 0, 0); const sgn = Math.sign(h) || 1, H = Math.abs(h); a.userData.s.scale.y = Math.max(0.01, H - 1); a.userData.c.position.y = Math.max(0, H - 1); a.rotation.z = sgn < 0 ? Math.PI : 0; };
  const rayM = [0xffe27a, 0x7fd0ff, 0xff9aff].map((c) => new THREE.LineBasicMaterial({ color: c })), dashM = rayM.map((m) => new THREE.LineDashedMaterial({ color: m.color, dashSize: 0.6, gapSize: 0.4, transparent: true, opacity: 0.6 }));
  let lines = [];
  const seg = (pts, m, dashed) => { const g = new THREE.BufferGeometry().setFromPoints(pts.map(([x, y]) => new THREE.Vector3(x, y, 0))); const l = new THREE.Line(g, m); if (dashed) l.computeLineDistances(); scene.add(l); lines.push(l); };
  let di = 0, mag = 0;
  function build() {
    lines.forEach((l) => { scene.remove(l); l.geometry.dispose(); }); lines = [];
    const d = P.dist, f = P.f, h = P.h; foci[0].position.x = -f; foci[1].position.x = f;
    di = Math.abs(d - f) < 1e-3 ? Infinity : 1 / (1 / f - 1 / d); mag = -di / d;
    setArrow(obj, -d, h); const X = 38;
    const out = (y0, slope) => [0, y0, X, y0 + slope * X];
    // ray 1: parallel then through F; ray 2: through centre; ray 3: through near focus then parallel
    const r = [[[-d, h], [0, h], -h / f], [[-d, h], [0, 0], -h / d], d !== f ? [[-d, h], [0, h * f / (f - d) * -1 * -1 * (f / (f - d)) / (f / (f - d))], 0] : null];
    // ray 3 hits lens at y = h·f/(f−d)? Line from (−d,h) through (−f,0): y(0) = h·(−f)/(d−f)·−1 → y = −h·f/(d − f)
    if (r[2]) r[2][1][1] = -h * f / (d - f);
    r.forEach((ray, k) => { if (!ray) return; const [[x0, y0], [x1, y1], s] = ray; const [, a, , b] = out(y1, s); seg([[x0, y0], [x1, y1], [X, b]], rayM[k]); if (di < 0 || !isFinite(di)) { if (isFinite(di)) seg([[x1, y1], [di, y1 + s * di]], dashM[k], true); } });
    img.visible = isFinite(di) && Math.abs(di) < 60; if (img.visible) setArrow(img, di, mag * h);
    img.children.forEach((c) => (c.material.opacity = di < 0 ? 0.5 : 1)); img.userData.s.material.transparent = di < 0;
  }
  build();
  return sim({ st, P, set() { build(); },
    action(a) { if (a === 'camera') { P.dist = 20; build(); } if (a === 'projector') { P.dist = 9; build(); } if (a === 'magnifier') { P.dist = 4.5; build(); } },
    readouts: () => [['Object distance', fmt(P.dist, 1)], ['Focal length', fmt(P.f, 1)], ['Image distance', isFinite(di) ? fmt(di, 1) + (di < 0 ? ' (same side: virtual)' : ' (real)') : 'at infinity'], ['Magnification', isFinite(mag) ? fmt(mag, 2) + '×' : '∞'], ['Image', !isFinite(di) ? 'none (rays parallel)' : di > 0 ? 'real, inverted' : 'virtual, upright']] });
}
