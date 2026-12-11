// Multi-Armed Bandit — five slot machines with hidden payout rates. Play to learn which is best, but every pull spent
// exploring is a pull not spent winning. Compare ε-greedy, UCB1 and Thompson sampling racing on the same machines:
// the explore-vs-exploit trade-off behind A/B testing, ad placement and clinical trials.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { label } from '../kit/chart.js';
const NAMES = ['ε-greedy', 'UCB1', 'Thompson'];
export async function create(canvas, { params, mode }) {
  const P = { eps: 0.1, speed: 20, gap: 0.1, ...params };
  const st = stage(canvas, mode, { clear: 0x0b070d, cam: { radius: 26, posterRadius: 22, phi: 1.2, theta: 0.2, target: [0, 3, 0], auto: 0.006 }, hemi: [0xffffff, 0x302030, 1.1], sun: [0xffffff, 1.4, 10, 20, 10] });
  const { scene } = st; const K = 5; let p = [], agents = [], pulls = 0;
  const mach = []; for (let k = 0; k < K; k++) { const g = new THREE.Group(); g.position.set((k - 2) * 4, 0, 0); const body = new THREE.Mesh(new THREE.BoxGeometry(2.6, 3.5, 1.6).translate(0, 1.75, 0), new THREE.MeshStandardMaterial({ color: 0x6a2a4a, metalness: 0.4, roughness: 0.4 })); g.add(body); const scr = new THREE.Mesh(new THREE.PlaneGeometry(2, 1.1), new THREE.MeshBasicMaterial({ color: 0x220a18 })); scr.position.set(0, 2.4, 0.81); g.add(scr); scene.add(g); const l = label('', { size: 0.42, color: '#ffd27a' }); l.position.set((k - 2) * 4, 4.1, 0); scene.add(l); mach.push({ g, scr, l }); }
  const bars = []; for (let a = 0; a < 3; a++) for (let k = 0; k < K; k++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1, 0.6).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ color: [0x4ab0ff, 0xffd23a, 0x5affb0][a] })); m.position.set((k - 2) * 4 + (a - 1) * 0.75, 0, 2.5); scene.add(m); bars.push(m); }
  const beta = (a, b) => { const ga = (k) => { let x = 0; for (let i = 0; i < Math.min(k, 60); i++) x -= Math.log(Math.random()); if (k > 60) x = k + Math.sqrt(k) * (Math.random() * 2 - 1) * 1.7; return x; }; const x = ga(a), y = ga(b); return x / (x + y); };
  function reset() { const best = Math.floor(Math.random() * K); p = Array.from({ length: K }, (_, k) => k === best ? 0.6 : 0.6 - P.gap - Math.random() * 0.25); agents = [0, 1, 2].map((t) => ({ t, n: new Array(K).fill(0), s: new Array(K).fill(0), reward: 0, regret: 0 })); pulls = 0; }
  function choose(ag) { const N = ag.n.reduce((a, b) => a + b, 0); if (ag.t === 0) { if (Math.random() < P.eps) return Math.floor(Math.random() * K); const m = ag.n.map((n, k) => n ? ag.s[k] / n : 1); return m.indexOf(Math.max(...m)); } if (ag.t === 1) { for (let k = 0; k < K; k++) if (!ag.n[k]) return k; const u = ag.n.map((n, k) => ag.s[k] / n + Math.sqrt(2 * Math.log(N) / n)); return u.indexOf(Math.max(...u)); } const th = ag.n.map((n, k) => beta(ag.s[k] + 1, n - ag.s[k] + 1)); return th.indexOf(Math.max(...th)); }
  const best = () => Math.max(...p);
  function pull() { pulls++; agents.forEach((ag) => { const k = choose(ag); const r = Math.random() < p[k] ? 1 : 0; ag.n[k]++; ag.s[k] += r; ag.reward += r; ag.regret += best() - p[k]; }); }
  reset(); if (mode === 'poster') for (let i = 0; i < 600; i++) pull(); let acc = 0;
  function draw() { agents.forEach((ag, a) => ag.n.forEach((n, k) => (bars[a * K + k].scale.y = Math.max(0.02, n / Math.max(1, pulls) * 8)))); mach.forEach((m, k) => { m.l.set('true rate ' + fmt(p[k] * 100, 0) + '%'); m.scr.material.color.setHSL(0.13, 1, 0.08 + 0.4 * Math.min(1, agents.reduce((s, ag) => s + ag.n[k], 0) / Math.max(1, pulls * 3) * 2)); }); }
  draw();
  return sim({ st, P, set(k) { if (k === 'gap') reset(); },
    step(dt) { if (mode !== 'poster') { acc += dt * P.speed; while (acc > 1) { acc--; pull(); } } draw(); },
    action(a) { if (a === 'reset') reset(); if (a === 'turbo') P.speed = 500; if (a === 'hard') { P.gap = 0.02; reset(); } if (a === 'easy') { P.gap = 0.25; reset(); } },
    readouts: () => [['Pulls each', String(pulls)], ...agents.map((ag) => [NAMES[ag.t] + ' (bars ' + ['blue', 'gold', 'green'][ag.t] + ')', 'reward ' + ag.reward + ' · regret ' + fmt(ag.regret, 1)])] });
}
