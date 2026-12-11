// Markov chains: the next state depends only on the current one. A glowing token hops between states using the
// transition probabilities (arrow thickness). Bars compare how often it has visited each state with the exact stationary
// distribution π, found by repeated multiplication π ← πP. The long-run share is the same wherever it starts.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { label } from '../kit/chart.js';
const CH = [
  { n: 'Weather', s: ['Sunny', 'Cloudy', 'Rainy'], P: [[0.7, 0.2, 0.1], [0.3, 0.4, 0.3], [0.2, 0.4, 0.4]] },
  { n: 'Web surfer (PageRank)', s: ['Home', 'News', 'Shop', 'Blog', 'Help', 'About'], P: null },
  { n: 'Gambler (absorbing)', s: ['$0', '$1', '$2', '$3', '$4'], P: [[1, 0, 0, 0, 0], [0.5, 0, 0.5, 0, 0], [0, 0.5, 0, 0.5, 0], [0, 0, 0.5, 0, 0.5], [0, 0, 0, 0, 1]] },
  { n: 'Mood swings', s: ['Calm', 'Busy', 'Tired', 'Happy'], P: [[0.5, 0.3, 0.1, 0.1], [0.1, 0.4, 0.4, 0.1], [0.3, 0.1, 0.4, 0.2], [0.4, 0.2, 0.1, 0.3]] },
];
{ const links = [[1, 2, 3], [0, 2, 3], [0, 4], [1, 2], [0, 5], [0]], d = 0.85, n = 6; CH[1].P = links.map((L) => Array.from({ length: n }, (_, j) => (1 - d) / n + (L.includes(j) ? d / L.length : 0))); }
export async function create(canvas, { params, mode }) {
  const P = { chain: 0, speed: 3, ...params };
  const st = stage(canvas, mode, { clear: 0x09090f, cam: { radius: 20, posterRadius: 21, phi: 0.95, theta: 0.3, auto: 0.02 }, hemi: [0xffffff, 0x223, 1.1], sun: [0xffffff, 1.4, 10, 14, 8] });
  const { scene } = st; const grp = new THREE.Group(); scene.add(grp);
  const token = new THREE.Mesh(new THREE.SphereGeometry(0.32, 20, 14), new THREE.MeshBasicMaterial({ color: 0xffffff })); scene.add(token); const glow = new THREE.PointLight(0xffffff, 6, 6); token.add(glow);
  let ch, pos3, counts, steps, cur, nxt, ph, pi, key = -1, bars = [], absorbed = false;
  const COL = [0xffd23a, 0x5ab0ff, 0xff5a7a, 0x6aff9a, 0xc78af2, 0xff9a3a];
  function stationary(M) { let v = new Array(M.length).fill(1 / M.length); for (let k = 0; k < 2000; k++) v = v.map((_, j) => v.reduce((s, x, i) => s + x * M[i][j], 0)); return v; }
  function build() { while (grp.children.length) grp.remove(grp.children[0]); ch = CH[Math.round(P.chain)]; const n = ch.s.length; pos3 = ch.s.map((_, i) => { const a = i / n * Math.PI * 2 - Math.PI / 2; return new THREE.Vector3(Math.cos(a) * 5, 0, Math.sin(a) * 5); }); bars = [];
    ch.s.forEach((s, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.6, 24, 16), new THREE.MeshStandardMaterial({ color: COL[i % 6], roughness: 0.35, emissive: COL[i % 6], emissiveIntensity: 0.15 })); m.position.copy(pos3[i]); grp.add(m); const l = label(s, { size: 0.55, color: '#ffffff' }); l.position.copy(pos3[i]).add(new THREE.Vector3(0, 1.05, 0)); grp.add(l);
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1, 0.5), new THREE.MeshStandardMaterial({ color: COL[i % 6], transparent: true, opacity: 0.85 })), bt = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.05, 0.62), new THREE.MeshBasicMaterial({ color: 0xffffff })); const bp = pos3[i].clone().multiplyScalar(1.55); b.position.copy(bp); bt.position.copy(bp); grp.add(b, bt); bars.push({ b, bt, bp }); });
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const p = ch.P[i][j]; if (p < 0.02) continue; if (i === j) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.02 + p * 0.09, 8, 32), new THREE.MeshStandardMaterial({ color: COL[i % 6], transparent: true, opacity: 0.7 })); t.position.copy(pos3[i]).add(new THREE.Vector3(0, -0.2, 0)).add(pos3[i].clone().normalize().multiplyScalar(0.9)); t.rotation.x = Math.PI / 2; grp.add(t); continue; } const a = pos3[i], b = pos3[j], mid = a.clone().add(b).multiplyScalar(0.5).add(new THREE.Vector3(0, 1.4, 0)).add(b.clone().sub(a).cross(new THREE.Vector3(0, 1, 0)).normalize().multiplyScalar(0.5)); const curve = new THREE.QuadraticBezierCurve3(a, mid, b); const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.015 + p * 0.09, 6, false), new THREE.MeshStandardMaterial({ color: COL[i % 6], transparent: true, opacity: 0.55 })); grp.add(tube); }
    counts = new Array(n).fill(0); steps = 0; cur = Math.round(P.chain) === 2 ? 2 : 0; nxt = cur; ph = 1; pi = stationary(ch.P); counts[cur]++; absorbed = false; }
  function pick(i) { let r = Math.random(), j = 0; for (; j < ch.P[i].length - 1; j++) { r -= ch.P[i][j]; if (r < 0) break; } return j; }
  function hop() { cur = nxt; counts[cur]++; steps++; nxt = pick(cur); ph = 0; if (ch.P[cur][cur] === 1) { absorbed = true; } }
  function draw() { const n = ch.s.length, tot = counts.reduce((a, b) => a + b, 0) || 1; bars.forEach(({ b, bt, bp }, i) => { const h = Math.max(0.02, counts[i] / tot * 8); b.scale.y = h; b.position.y = h / 2; bt.position.y = pi[i] * 8; }); const a = pos3[cur], b = pos3[nxt], mid = a.clone().add(b).multiplyScalar(0.5).add(new THREE.Vector3(0, 1.4, 0)).add(b.clone().sub(a).cross(new THREE.Vector3(0, 1, 0)).normalize().multiplyScalar(0.5)); const s = Math.min(1, ph); token.position.copy(cur === nxt ? a.clone().add(new THREE.Vector3(0, 0.9 * Math.sin(s * Math.PI), 0)) : new THREE.QuadraticBezierCurve3(a, mid, b).getPoint(s)); }
  build(); key = Math.round(P.chain); if (mode === 'poster') { for (let k = 0; k < 3000; k++) { nxt = pick(cur); hop(); if (absorbed) { build(); } } ph = 0.5; } draw();
  return sim({ st, P, step(dt) { if (Math.round(P.chain) !== key) { key = Math.round(P.chain); build(); } if (mode !== 'poster') { ph += dt * P.speed; let c = 0; while (ph >= 1 && c++ < 50) { if (absorbed) { build(); break; } hop(); if (P.speed > 8) ph += 1 - 1e-9; } } draw(); },
    action(a) { const M = { weather: 0, web: 1, gambler: 2, mood: 3 }; if (a in M) P.chain = M[a]; if (a === 'fast') P.speed = 60; if (a === 'slow') P.speed = 2; if (a === 'restart') build(); },
    readouts: () => { const tot = counts.reduce((a, b) => a + b, 0) || 1; return [['Chain', ch.n], ['Steps', String(steps)], ['Now at', ch.s[cur] + (absorbed ? ' (absorbed)' : '')], ['Visits (share)', ch.s.map((s, i) => s + ' ' + fmt(counts[i] / tot * 100, 0) + '%').join(', ')], ['Stationary π (white caps)', ch.s.map((s, i) => fmt(pi[i] * 100, 0) + '%').join(', ')]]; } });
}
