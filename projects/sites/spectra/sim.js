// Spectra — light from a lamp passes through a glass prism and spreads into its colours. Glowing gases
// give bright lines at exact wavelengths, each element its own barcode; sunlight shows dark lines where
// gases in the Sun's atmosphere absorb.
import { stage, sim, THREE, glowTexture, fmt } from '../kit/stage.js';

const LAMPS = [
  ['Sunlight (with Fraunhofer lines)', 'abs', [393.4, 396.8, 430.8, 486.1, 517.3, 527.0, 589.0, 589.6, 656.3, 686.7, 759.4]],
  ['Hydrogen', 'emit', [410.2, 434.0, 486.1, 656.3]],
  ['Helium', 'emit', [447.1, 471.3, 492.2, 501.6, 587.6, 667.8, 706.5]],
  ['Sodium', 'emit', [589.0, 589.6]],
  ['Neon', 'emit', [585.2, 588.2, 594.5, 607.4, 614.3, 616.4, 621.7, 626.6, 633.4, 638.3, 640.2, 650.7, 659.9, 692.9, 703.2]],
  ['Mercury', 'emit', [404.7, 435.8, 546.1, 577.0, 579.1]],
];
function wl2rgb(w) { let r = 0, g = 0, b = 0; if (w < 440) { r = -(w - 440) / 60; b = 1; } else if (w < 490) { g = (w - 440) / 50; b = 1; } else if (w < 510) { g = 1; b = -(w - 510) / 20; } else if (w < 580) { r = (w - 510) / 70; g = 1; } else if (w < 645) { r = 1; g = -(w - 645) / 65; } else { r = 1; } const f = w < 420 ? 0.3 + 0.7 * (w - 380) / 40 : w > 700 ? 0.3 + 0.7 * (780 - w) / 80 : 1; return new THREE.Color(r * f, g * f, b * f); }
const n = (w) => 1.5046 + 4200 / (w * w); // glass (Cauchy's formula, BK7-like)

export async function create(canvas, { params, mode }) {
  const P = { lamp: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x07080c, cam: { radius: 34, posterRadius: 28, phi: 1.2, theta: 0.1, target: [8, -1, 0], auto: 0.02 }, hemi: [0x9fb0c8, 0x080810, 0.5], sun: [0xffffff, 0.8, -5, 10, 8], fog: [0x07080c, 30, 70] });
  const { scene } = st;
  const prismShape = new THREE.Shape(); prismShape.moveTo(-2.3, -2); prismShape.lineTo(2.3, -2); prismShape.lineTo(0, 2); prismShape.lineTo(-2.3, -2);
  const prism = new THREE.Mesh(new THREE.ExtrudeGeometry(prismShape, { depth: 3, bevelEnabled: false }), new THREE.MeshPhysicalMaterial({ color: 0xffffff, transmission: 0.95, roughness: 0.02, thickness: 2, ior: 1.52, transparent: true, opacity: 0.55, emissive: 0x223044 })); prism.position.z = -1.5; scene.add(prism);
  const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 2.2, 24), new THREE.MeshStandardMaterial({ color: 0x30343c, metalness: 0.6 })); lamp.rotation.z = Math.PI / 2; lamp.position.set(-12, 0.2, 0); scene.add(lamp);
  const lampGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(THREE, 'rgba(255,255,255,1)', 'rgba(255,255,255,0)'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); lampGlow.scale.setScalar(3.2); lampGlow.position.set(-10.7, 0.2, 0); scene.add(lampGlow);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(4, 16), new THREE.MeshBasicMaterial({ color: 0x0b0c10 })); screen.position.set(26, -10, 0); screen.rotation.y = -Math.PI / 2 + 0.35; scene.add(screen);
  const rays = new THREE.Group(); scene.add(rays); const bands = new THREE.Group(); scene.add(bands);
  // 2D refraction through the prism faces (in the xy plane)
  const faces = [[new THREE.Vector2(-2.3, -2), new THREE.Vector2(0, 2)], [new THREE.Vector2(0, 2), new THREE.Vector2(2.3, -2)]];
  const refr = (d, nr, eta) => { const c = -d.dot(nr), k = 1 - eta * eta * (1 - c * c); if (k < 0) return null; return d.clone().multiplyScalar(eta).add(nr.clone().multiplyScalar(eta * c - Math.sqrt(k))); };
  const isect = (p, d, a, b) => { const e = b.clone().sub(a), den = d.x * e.y - d.y * e.x; if (Math.abs(den) < 1e-9) return null; const t = ((a.x - p.x) * e.y - (a.y - p.y) * e.x) / den, u = ((a.x - p.x) * d.y - (a.y - p.y) * d.x) / den; return t > 1e-6 && u >= 0 && u <= 1 ? p.clone().add(d.clone().multiplyScalar(t)) : null; };
  const SPREAD = 8; let refAng = null;
  function path(w) {
    const p0 = new THREE.Vector2(-10.6, 0.2), d0 = new THREE.Vector2(1, -0.03).normalize();
    const h1 = isect(p0, d0, ...faces[0]); if (!h1) return null; const n1 = new THREE.Vector2(-4, 2.3).normalize(); // outward normal of the left face
    const d1 = refr(d0, n1, 1 / n(w)); if (!d1) return null;
    const h2 = isect(h1, d1, ...faces[1]); if (!h2) return null; const n2 = new THREE.Vector2(-4, -2.3).normalize(); // inward-facing normal of the right face, for exiting
    const d2 = refr(d1, n2, n(w)); let out = d2 ?? d1;
    if (w !== 550 && refAng !== null) { const a = Math.atan2(out.y, out.x); const na = refAng + (a - refAng) * SPREAD; out = new THREE.Vector2(Math.cos(na), Math.sin(na)); } // widen the fan so it can be seen
    return [p0, h1, h2, h2.clone().add(out.clone().multiplyScalar(30))];
  }
  function build() {
    refAng = null; { const p = path(550); if (p) { const d = p[3].clone().sub(p[2]); refAng = Math.atan2(d.y, d.x); } }
    rays.clear(); bands.clear();
    const [name, kind, lines] = LAMPS[Math.round(P.lamp) % LAMPS.length];
    const wls = kind === 'abs' ? Array.from({ length: 64 }, (_, i) => 390 + i * 5.5) : lines;
    const white = new THREE.LineBasicMaterial({ color: kind === 'abs' ? 0xfff6e0 : wl2rgb(lines[0]).lerp(new THREE.Color(1, 1, 1), 0.4) });
    const first = path(550); if (first) rays.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([first[0], first[1]].map((v) => new THREE.Vector3(v.x, v.y, 0))), white));
    for (const w of wls) {
      const p = path(w); if (!p) continue; const col = wl2rgb(w);
      rays.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(p.slice(1).map((v) => new THREE.Vector3(v.x, v.y, 0))), new THREE.LineBasicMaterial({ color: col, transparent: true, opacity: kind === 'abs' ? 0.35 : 1, blending: THREE.AdditiveBlending })));
    }
    // the spectrum strip on the screen: continuum (sun) with dark lines, or bright lines on black
    const strip = document.createElement('canvas'); strip.width = 1024; strip.height = 64; const x = strip.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 1024, 64);
    const X = (w) => (w - 380) / 400 * 1024;
    if (kind === 'abs') { for (let w = 380; w < 780; w += 0.5) { x.fillStyle = '#' + wl2rgb(w).getHexString(); x.fillRect(X(w), 0, 2, 64); } x.fillStyle = '#000'; for (const w of lines) x.fillRect(X(w) - 1.5, 0, 3, 64); }
    else for (const w of lines) { x.fillStyle = '#' + wl2rgb(w).getHexString(); x.shadowColor = x.fillStyle; x.shadowBlur = 8; x.fillRect(X(w) - 2, 0, 4, 64); }
    const t = new THREE.CanvasTexture(strip); t.colorSpace = THREE.SRGBColorSpace;
    const band = new THREE.Mesh(new THREE.PlaneGeometry(18, 1.6), new THREE.MeshBasicMaterial({ map: t })); band.position.set(4, 7, -4); bands.add(band);
    for (let w = 400; w <= 700; w += 100) { const c2 = document.createElement('canvas'); c2.width = 128; c2.height = 48; const y = c2.getContext('2d'); y.fillStyle = '#c8d0dc'; y.font = '28px system-ui'; y.fillText(w + ' nm', 6, 34); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c2), transparent: true })); s.scale.set(2, 0.75, 1); s.position.set(4 - 9 + (w - 380) / 400 * 18, 5.6, -4); bands.add(s); }
    lampGlow.material.color = kind === 'abs' ? new THREE.Color(0xfff6e0) : wl2rgb(lines[Math.floor(lines.length / 2)]).lerp(new THREE.Color(1, 1, 1), 0.3);
  }
  build();
  return sim({
    st, P,
    set() { build(); },
    action(a) { if (a === 'next') { P.lamp = (Math.round(P.lamp) + 1) % LAMPS.length; build(); } },
    step(dt) { bands.lookAt(st.cam.position.x, 7, st.cam.position.z); },
    readouts: () => { const [name, kind, lines] = LAMPS[Math.round(P.lamp) % LAMPS.length]; return [
      ['Light source', name],
      ['Type', kind === 'abs' ? 'Continuous spectrum with absorption lines' : 'Emission lines'],
      ['Lines', `${lines.length}`],
      ['Brightest / key lines', lines.slice(0, 5).map((w) => fmt(w, 1)).join(', ') + ' nm'],
      ['Glass index (red → violet)', `${fmt(n(700), 4)} → ${fmt(n(400), 4)}`],
    ]; },
  });
}
