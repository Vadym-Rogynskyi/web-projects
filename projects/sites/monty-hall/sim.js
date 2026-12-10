// Monty Hall — three doors, one car, two goats. You pick a door; the host, who knows where the car is, opens another
// door with a goat and offers a switch. Switching wins 2/3 of the time. Run thousands of games and watch the two
// win rates settle at 33% and 67%; with more doors the advantage of switching grows.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { label, axes } from '../kit/chart.js';
export async function create(canvas, { params, mode }) {
  const P = { doors: 3, speed: 4, ...params };
  const st = stage(canvas, mode, { clear: 0x120a14, cam: { radius: 26, posterRadius: 22, phi: 1.35, theta: 0.2, target: [2, 3, 0], auto: 0.006 }, hemi: [0xffffff, 0x302030, 1.1], sun: [0xffffff, 1.5, 10, 20, 20] });
  const { scene } = st; let doors = [], game = null, phase = 0, tPh = 0, stats = { stay: [0, 0], sw: [0, 0] };
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 30), new THREE.MeshStandardMaterial({ color: 0x241a28 })); floor.rotation.x = -Math.PI / 2; scene.add(floor);
  const ax = axes({ x: [0, 2, ''], y: [0, 1, 'Win rate'], size: [6, 7, 0], ticksY: 4, fmtY: (v) => Math.round(v * 100) + '%' }); ax.group.position.set(9, 0.05, 0); scene.add(ax.group);
  const bars = [0xff6a8a, 0x5affb0].map((c, i) => { const b = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1, 1.2).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ color: c, roughness: 0.4 })); b.position.set(9 + ax.sx(i * 1 + 0.5) - 0, 0.05, 0); scene.add(b); const l = label(i ? 'Switch' : 'Stay', { size: 0.6, color: '#ffffff' }); l.position.set(b.position.x, -0.5, 0.8); scene.add(l); return b; });
  const tl = label('', { size: 0.6, color: '#ffd27a' }); scene.add(tl); const tl2 = label('', { size: 0.6, color: '#ffd27a' }); scene.add(tl2);
  function build() { doors.forEach((d) => scene.remove(d.g)); const n = Math.round(P.doors); doors = []; const W = Math.min(2.4, 16 / n); for (let i = 0; i < n; i++) { const g = new THREE.Group(); g.position.set(-4 + (i - (n - 1) / 2) * (W + 0.25), 0, 0); const frame = new THREE.Mesh(new THREE.BoxGeometry(W + 0.2, 4.2, 0.3), new THREE.MeshStandardMaterial({ color: 0x3a2a40 })); frame.position.y = 2.1; frame.position.z = -0.35; g.add(frame);
      const prize = new THREE.Mesh(new THREE.SphereGeometry(W * 0.3, 18, 12), new THREE.MeshStandardMaterial({ color: 0x8a8a8a })); prize.position.set(0, 1, -0.2); g.add(prize);
      const pivot = new THREE.Group(); pivot.position.set(-W / 2, 0, 0); const leaf = new THREE.Mesh(new THREE.BoxGeometry(W, 4, 0.15).translate(W / 2, 2, 0), new THREE.MeshStandardMaterial({ color: 0x8a4aff, roughness: 0.5 })); pivot.add(leaf); g.add(pivot); scene.add(g); doors.push({ g, prize, pivot, leaf, open: 0, tgt: 0 }); } newGame(); }
  function newGame() { const n = doors.length; const car = Math.floor(Math.random() * n), pick = Math.floor(Math.random() * n); let keep; if (pick !== car) keep = car; else { do keep = Math.floor(Math.random() * n); while (keep === pick); } game = { car, pick, keep }; doors.forEach((d, i) => { d.tgt = 0; d.prize.material.color.set(i === car ? 0xffd23a : 0x9a9a9a); d.prize.scale.setScalar(i === car ? 1.15 : 0.8); d.leaf.material.color.set(i === pick ? 0x3ab0ff : 0x8a4aff); }); phase = 0; tPh = 0; }
  function finish() { const sw = game.keep === game.car, stay = game.pick === game.car; stats.stay[1]++; stats.sw[1]++; if (stay) stats.stay[0]++; if (sw) stats.sw[0]++; }
  function batch(k) { const n = Math.round(P.doors); for (let i = 0; i < k; i++) { const car = Math.floor(Math.random() * n), pick = Math.floor(Math.random() * n); stats.stay[1]++; stats.sw[1]++; if (pick === car) stats.stay[0]++; else stats.sw[0]++; } }
  function upd() { const a = stats.stay[1] ? stats.stay[0] / stats.stay[1] : 0, b = stats.sw[1] ? stats.sw[0] / stats.sw[1] : 0; bars[0].scale.y = Math.max(0.01, a * 7); bars[1].scale.y = Math.max(0.01, b * 7); tl.set(fmt(a * 100, 1) + '%'); tl.position.set(bars[0].position.x, a * 7 + 0.7, 0.6); tl2.set(fmt(b * 100, 1) + '%'); tl2.position.set(bars[1].position.x, b * 7 + 0.7, 0.6); }
  build(); if (mode === 'poster') { batch(3000); doors.forEach((d, i) => { if (i !== game.pick && i !== game.keep) d.tgt = d.open = 1; }); } upd();
  return sim({ st, P, set(k) { if (k === 'doors') { stats = { stay: [0, 0], sw: [0, 0] }; build(); upd(); } },
    step(dt) { doors.forEach((d) => { d.open += (d.tgt - d.open) * Math.min(1, dt * 6); d.pivot.rotation.y = -d.open * 1.9; }); if (mode === 'poster') return; tPh += dt * P.speed;
      if (phase === 0 && tPh > 1) { phase = 1; doors.forEach((d, i) => { if (i !== game.pick && i !== game.keep) d.tgt = 1; }); }
      else if (phase === 1 && tPh > 2.2) { phase = 2; doors.forEach((d) => (d.tgt = 1)); finish(); upd(); }
      else if (phase === 2 && tPh > 3.6) newGame(); },
    action(a) { if (a === 'thousand') { batch(1000); upd(); } if (a === 'reset') { stats = { stay: [0, 0], sw: [0, 0] }; upd(); } if (a === 'three') { P.doors = 3; stats = { stay: [0, 0], sw: [0, 0] }; build(); upd(); } if (a === 'ten') { P.doors = 10; stats = { stay: [0, 0], sw: [0, 0] }; build(); upd(); } },
    readouts: () => { const n = Math.round(P.doors); return [['Doors', String(n)], ['Games played', fmt(stats.sw[1], 0)], ['Stay wins', stats.stay[1] ? fmt(stats.stay[0] / stats.stay[1] * 100, 1) + '% (theory ' + fmt(100 / n, 1) + '%)' : '—'], ['Switch wins', stats.sw[1] ? fmt(stats.sw[0] / stats.sw[1] * 100, 1) + '% (theory ' + fmt((n - 1) / n * 100, 1) + '%)' : '—'], ['Blue door', 'your first pick']]; } });
}
