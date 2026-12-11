// Cache Memory — the processor checks small, fast caches before slow main memory. This lab runs a real LRU cache
// simulation on an address stream you choose: sequential scans and loops with good locality hit the cache; random
// access misses and pays the ~100 ns trip to RAM. Latencies are typical desktop values.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { text } from '../kit/chart.js';
const LV = [['L1 cache', 64, 1, 0x5affb0], ['L2 cache', 512, 4, 0x4ad0ff], ['L3 cache', 4096, 15, 0x8a7aff], ['Main memory (RAM)', Infinity, 100, 0xff7a5a]];
export async function create(canvas, { params, mode }) {
  const P = { pattern: 1, scale: 1, speed: 40, ...params };
  const st = stage(canvas, mode, { clear: 0x06070c, cam: { radius: 30, posterRadius: 25, phi: 1.15, theta: 0.5, target: [0, 5, 0], auto: 0.01 }, hemi: [0xffffff, 0x202030, 1.1], sun: [0xffffff, 1.4, 10, 30, 20] });
  const { scene } = st;
  const cpu = new THREE.Mesh(new THREE.BoxGeometry(3, 0.8, 3), new THREE.MeshStandardMaterial({ color: 0x2a2e3a, metalness: 0.8, roughness: 0.3, emissive: 0x102030 })); cpu.position.y = 13; scene.add(cpu); const ct = text('CPU core', { size: 0.7, color: '#fff' }); ct.position.set(0, 14.2, 0); scene.add(ct);
  const slabs = LV.map(([n, sz, lat, c], i) => { const w = 3 + Math.log2(Math.min(sz, 65536) / 32) * 1.4; const m = new THREE.Mesh(new THREE.BoxGeometry(w, 1, w * 0.6), new THREE.MeshStandardMaterial({ color: c, transparent: true, opacity: 0.4, roughness: 0.3, emissive: c, emissiveIntensity: 0.05 })); m.position.y = 10 - i * 3.2; scene.add(m); const t = text(n + ' · ' + lat + ' ns', { size: 0.6, color: '#e8ecff', align: 'left' }); t.position.set(w / 2 + 1, m.position.y, 0); scene.add(t); return m; });
  const NP = 40, pk = new THREE.InstancedMesh(new THREE.SphereGeometry(0.2, 10, 8), new THREE.MeshBasicMaterial(), NP); pk.frustumCulled = false; scene.add(pk); const flights = [];
  let caches, hits, total, time, addr, seq, flash = [0, 0, 0, 0];
  function reset() { caches = LV.slice(0, 3).map(([, sz]) => ({ cap: Math.round(sz * P.scale), map: new Map() })); hits = [0, 0, 0, 0]; total = 0; time = 0; addr = 0; seq = 0; }
  function next() { const k = Math.round(P.pattern); seq++; if (k === 0) return Math.floor(Math.random() * 1e6); if (k === 1) return (seq % 3000); if (k === 2) return seq; return Math.random() < 0.8 ? Math.floor(Math.random() * 200) : Math.floor(Math.random() * 1e6); }
  function access() { const a = Math.floor(next() / 8); total++; let lvl = 3; for (let i = 0; i < 3; i++) { const m = caches[i].map; if (m.has(a)) { m.delete(a); m.set(a, 1); lvl = i; break; } }
    for (let i = 0; i < Math.min(lvl, 3); i++) { const c = caches[i]; c.map.set(a, 1); if (c.map.size > c.cap) c.map.delete(c.map.keys().next().value); } if (lvl === 3) for (let i = 0; i < 3; i++) { const c = caches[i]; if (!c.map.has(a)) { c.map.set(a, 1); if (c.map.size > c.cap) c.map.delete(c.map.keys().next().value); } }
    hits[lvl]++; time += LV.slice(0, lvl + 1).reduce((s, l) => s + l[2], 0); flash[lvl] = 1; if (flights.length < NP) flights.push({ lvl, t: 0 }); }
  reset(); for (let i = 0; i < (mode === 'poster' ? 20000 : 2000); i++) access(); const m4 = new THREE.Matrix4(), col = new THREE.Color(); let acc = 0;
  return sim({ st, P, set(k) { if (k !== 'speed') { reset(); for (let i = 0; i < 2000; i++) access(); } },
    step(dt) { acc += dt * P.speed * (mode === 'poster' ? 0 : 1); while (acc > 1) { acc--; for (let k = 0; k < 20; k++) access(); } flash = flash.map((f) => f * Math.pow(0.02, dt)); slabs.forEach((s, i) => { s.material.emissiveIntensity = 0.05 + flash[i] * 0.8; s.material.opacity = 0.35 + flash[i] * 0.4; });
      let n = 0; for (let i = flights.length - 1; i >= 0; i--) { const f = flights[i]; f.t += dt * 1.8; if (f.t > 1) { flights.splice(i, 1); continue; } const y0 = 13, y1 = 10 - f.lvl * 3.2; const u = f.t < 0.5 ? f.t * 2 : 2 - f.t * 2; m4.makeTranslation(Math.sin(i) * 1.2, y0 + (y1 - y0) * u, Math.cos(i) * 0.6); pk.setMatrixAt(n, m4); col.setHex(LV[f.lvl][3]); pk.setColorAt(n++, col); } pk.count = n; pk.instanceMatrix.needsUpdate = true; if (pk.instanceColor) pk.instanceColor.needsUpdate = true; },
    action(a) { const m = { random: 0, loop: 1, scan: 2, hot: 3 }[a]; if (m !== undefined) { P.pattern = m; reset(); for (let i = 0; i < 2000; i++) access(); } },
    readouts: () => { const pct = (i) => fmt(hits[i] / Math.max(1, total) * 100, 1) + '%'; return [['Access pattern', ['random', 'loop over 3,000 words', 'streaming scan', '80% hot data'][Math.round(P.pattern)]], ['Served by L1 · L2 · L3', pct(0) + ' · ' + pct(1) + ' · ' + pct(2)], ['Went to RAM', pct(3)], ['Average access time', fmt(time / Math.max(1, total), 1) + ' ns'], ['Accesses simulated', fmt(total, 0)]]; } });
}
