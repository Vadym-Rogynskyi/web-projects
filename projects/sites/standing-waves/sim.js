// Standing Waves — a string fixed at both ends can only vibrate in whole numbers of half-wavelengths.
// Each harmonic n has frequency n·f₁. A pluck is a sum of harmonics with Fourier weights 2h·L²/(n²π²a(L−a))·sin(nπa/L).
import { stage, sim, THREE, fmt } from '../kit/stage.js';
export async function create(canvas, { params, mode }) {
  const P = { n: 3, amp: 1, pluck: 0, at: 0.25, ...params };
  const st = stage(canvas, mode, { clear: 0x0d0a12, cam: { radius: 26, posterRadius: 20, phi: 1.35, theta: 0.25, auto: 0.02 }, hemi: [0xffffff, 0x302030, 0.9], sun: [0xffffff, 1.4, 5, 10, 10], fog: [0x0d0a12, 40, 90] });
  const { scene } = st; const L = 20, M = 300, F1 = 0.5;
  const wood = new THREE.MeshStandardMaterial({ color: 0x6a3e22, roughness: 0.7 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(L + 3, 0.8, 4), wood); body.position.y = -3; scene.add(body);
  [-L / 2, L / 2].forEach((x) => { const b = new THREE.Mesh(new THREE.BoxGeometry(0.3, 3, 0.6), new THREE.MeshStandardMaterial({ color: 0xe8dcc0 })); b.position.set(x, -1.5, 0); scene.add(b); });
  const pos = new Float32Array(M * 3), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const str = new THREE.Line(g, new THREE.LineBasicMaterial({ color: 0xffd27a })); str.frustumCulled = false; scene.add(str);
  const ghost = []; for (let k = 0; k < 2; k++) { const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(M * 3), 3)); const l = new THREE.Line(gg, new THREE.LineBasicMaterial({ color: k ? 0xff5c8a : 0x5fd0ff, transparent: true, opacity: 0.45 })); l.frustumCulled = false; scene.add(l); ghost.push(l); }
  const nodes = new THREE.Group(); scene.add(nodes);
  function mkNodes() { nodes.clear(); if (P.pluck >= 0.5) return; const n = Math.round(P.n); for (let j = 0; j <= n; j++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffffff })); s.position.set(-L / 2 + j * L / n, 0, 0); nodes.add(s); } }
  mkNodes(); let t = mode === 'poster' ? 0.37 : 0;
  function draw() {
    const n = Math.round(P.n), w = 2 * Math.PI * F1;
    for (let i = 0; i < M; i++) { const x = i / (M - 1) * L; let y = 0;
      if (P.pluck >= 0.5) { const a = P.at * L; for (let k = 1; k <= 30; k++) y += 2 * 2 * L * L / (k * k * Math.PI * Math.PI * a * (L - a)) * Math.sin(k * Math.PI * a / L) * Math.sin(k * Math.PI * x / L) * Math.cos(k * w * t) * 0.6; }
      else y = 2 * P.amp * Math.sin(n * Math.PI * x / L) * Math.cos(n * w * t);
      pos[i * 3] = x - L / 2; pos[i * 3 + 1] = y * P.amp; pos[i * 3 + 2] = 0;
      for (let k = 0; k < 2; k++) { const gp = ghost[k].geometry.attributes.position; const yy = P.pluck >= 0.5 ? 0 : P.amp * Math.sin(n * Math.PI * x / L + (k ? 1 : -1) * n * w * t); gp.setXYZ(i, x - L / 2, yy, k ? -1.2 : 1.2); }
    }
    g.attributes.position.needsUpdate = true; ghost.forEach((l) => { l.geometry.attributes.position.needsUpdate = true; l.visible = P.pluck < 0.5; });
  }
  draw();
  return sim({ st, P,
    set() { mkNodes(); },
    action(a) { if (a === 'pluck') { P.pluck = 1; mkNodes(); t = 0; } if (a === 'mode') { P.pluck = 0; mkNodes(); } if (a === 'next') { P.pluck = 0; P.n = Math.round(P.n) % 8 + 1; mkNodes(); } },
    step(dt) { if (mode === 'poster') return; t += dt * 0.5; draw(); },
    readouts: () => { const n = Math.round(P.n); return P.pluck >= 0.5 ? [['Shape', 'Pluck: sum of 30 harmonics'], ['Plucked at', fmt(P.at * 100, 0) + '% of the length'], ['Fundamental', fmt(F1 * 220 / 0.5, 0) + ' Hz (if tuned to A3)'], ['Missing harmonics', P.at === 0.5 ? 'all even ones' : 'those with a node at the pluck point']] : [['Harmonic', String(n)], ['Wavelength', fmt(2 / n, 3) + ' × string length'], ['Frequency', n + ' × fundamental (' + 220 * n + ' Hz for A3)'], ['Nodes (incl. ends)', String(n + 1)], ['Ghost lines', 'two travelling waves that add up']]; } });
}
