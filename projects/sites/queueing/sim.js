// Queueing — why lines explode near full capacity. Customers arrive at random (Poisson) and checkout takes a random
// time (exponential): the M/M/c queue. As utilisation ρ = λ/(cμ) nears 100%, waits grow without limit. Theory from
// the Erlang C formula is shown beside the simulation.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
export async function create(canvas, { params, mode }) {
  const P = { lambda: 3, mu: 1, servers: 4, speed: 2, ...params }; // per minute
  const st = stage(canvas, mode, { clear: 0x0c0c12, cam: { radius: 22, posterRadius: 19, phi: 0.95, theta: 0.35, target: [-1, 0, -1], auto: 0.015 }, hemi: [0xffffff, 0x303040, 1.1], sun: [0xffffff, 1.2, 10, 30, 10] });
  const { scene } = st; const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 30), new THREE.MeshStandardMaterial({ color: 0xd8d4c8, roughness: 0.9 })); floor.rotation.x = -Math.PI / 2; scene.add(floor);
  const MAX = 400, ppl = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.3, 0.7, 3, 8).translate(0, 0.65, 0), new THREE.MeshStandardMaterial({ roughness: 0.5 }), MAX); ppl.frustumCulled = false; scene.add(ppl);
  let tills = [], queue = [], busy = [], t = 0, nextA = 0, served = 0, waitSum = 0, qhist = [];
  const exp = (r) => -Math.log(1 - Math.random()) / r;
  function build() { tills.forEach((m) => scene.remove(m)); tills = []; const c = Math.round(P.servers); busy = new Array(c).fill(null); for (let i = 0; i < c; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1, 0.8), new THREE.MeshStandardMaterial({ color: 0x3a6aff })); m.position.set((i - (c - 1) / 2) * 2.4, 0.5, -6); scene.add(m); tills.push(m); } }
  function reset() { queue = []; t = 0; nextA = 0; served = 0; waitSum = 0; qhist = []; build(); }
  function simStep(dt) { t += dt; while (nextA <= t) { queue.push({ arr: nextA, col: new THREE.Color().setHSL(Math.random(), 0.6, 0.55) }); nextA += exp(P.lambda); }
    busy.forEach((b, i) => { if (b && b.done <= t) { busy[i] = null; served++; } if (!busy[i] && queue.length) { const c = queue.shift(); waitSum += t - c.arr; busy[i] = { ...c, done: t + exp(P.mu) }; } }); qhist.push(queue.length); if (qhist.length > 600) qhist.shift(); }
  const m4 = new THREE.Matrix4();
  function draw() { let k = 0; busy.forEach((b, i) => { if (b && k < MAX) { m4.makeTranslation(tills[i].position.x, 0, -4.8); ppl.setMatrixAt(k, m4); ppl.setColorAt(k, b.col); k++; } tills[i].material.color.set(b ? 0x3a6aff : 0x8a9ab0); }); queue.slice(0, MAX - k).forEach((c, j) => { const row = j % 30, lane = Math.floor(j / 30); m4.makeTranslation(-6 + lane * 1.2 + (row % 2) * 0.3, 0, -3 + row * 0.85); ppl.setMatrixAt(k, m4); ppl.setColorAt(k, c.col); k++; }); ppl.count = k; ppl.instanceMatrix.needsUpdate = true; if (ppl.instanceColor) ppl.instanceColor.needsUpdate = true; }
  const theory = () => { const c = Math.round(P.servers), a = P.lambda / P.mu, rho = a / c; if (rho >= 1) return { rho, wq: Infinity, lq: Infinity }; let s = 0, f = 1; for (let n = 0; n < c; n++) { if (n > 0) f *= n; s += Math.pow(a, n) / f; } const fc = f * c, last = Math.pow(a, c) / fc / (1 - rho), Pw = last / (s + last), wq = Pw / (c * P.mu - P.lambda); return { rho, wq, lq: P.lambda * wq, Pw }; };
  reset(); if (mode === 'poster') { P.lambda = 3.7; for (let i = 0; i < 3000; i++) simStep(0.05); } draw();
  return sim({ st, P, set(k) { if (k === 'servers') build(); },
    action(a) { if (a === 'reset') reset(); if (a === 'rush') P.lambda = 3.9; if (a === 'open') { P.servers = Math.min(8, Math.round(P.servers) + 1); build(); } if (a === 'quiet') P.lambda = 2; },
    step(dt) { if (mode === 'poster') return; const n = 10; for (let i = 0; i < n; i++) simStep(dt * P.speed / n); draw(); },
    readouts: () => { const th = theory(), avgQ = qhist.reduce((s, x) => s + x, 0) / Math.max(1, qhist.length); return [['Utilisation ρ', fmt(th.rho * 100, 0) + '%' + (th.rho >= 1 ? ' — overloaded, queue grows forever' : '')], ['Average wait (simulated)', fmt(served ? waitSum / served : 0, 2) + ' min'], ['Average wait (Erlang C theory)', isFinite(th.wq) ? fmt(th.wq, 2) + ' min' : '∞'], ['People in line now / average', queue.length + ' / ' + fmt(avgQ, 1)], ['Served', served.toLocaleString('en-US')]]; } });
}
