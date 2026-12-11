// TCP Congestion Control — senders on the internet probe for bandwidth: the congestion window doubles each round
// trip in slow start, then grows by one packet per round trip, and halves when a packet is lost (TCP Reno's AIMD).
// The result is the famous sawtooth. Several flows sharing a link converge toward a fair share.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { axes, polyline } from '../kit/chart.js';
const COLS = [0x4ab0ff, 0xff6a8a, 0x5affb0];
export async function create(canvas, { params, mode }) {
  const P = { cap: 60, flows: 2, algo: 1, speed: 6, ...params };
  const st = stage(canvas, mode, { clear: 0x07080d, cam: { radius: 38, posterRadius: 32, phi: 1.3, theta: 0.1, target: [0, 4, 0], auto: 0.006 }, hemi: [0xffffff, 0x202030, 1.1], sun: [0xffffff, 1.3, 10, 30, 20] });
  const { scene } = st; const TMAX = 120;
  const ax = axes({ x: [0, TMAX, 'Round trips'], y: [0, 100, 'Congestion window (packets)'], size: [24, 12, 0], ticksY: 5 }); ax.group.position.set(-12, 0, 0); scene.add(ax.group);
  const lines = COLS.map((c) => { const l = polyline(TMAX + 1, c); ax.group.add(l); return l; }); const capL = polyline(2, 0xffd23a, { opacity: 0.7 }); ax.group.add(capL);
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 22, 24, 1, true).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x8ab0ff, transparent: true, opacity: 0.15, side: THREE.DoubleSide, depthWrite: false })); pipe.position.set(0, -2.5, 2); scene.add(pipe);
  const pk = new THREE.InstancedMesh(new THREE.BoxGeometry(0.3, 0.3, 0.3), new THREE.MeshBasicMaterial(), 300); pk.frustumCulled = false; scene.add(pk);
  let flows, t, acc, losses;
  function reset() { flows = Array.from({ length: Math.round(P.flows) }, (_, i) => ({ cw: 1, ss: 64, hist: [[0, 1]], start: i * 15, on: false })); t = 0; acc = 0; losses = 0; capL.setPoints([ax.map(0, P.cap, 0), ax.map(TMAX, P.cap, 0)]); lines.forEach((l) => l.setPoints([])); }
  function rtt() { t++; if (t > TMAX) reset(); const active = flows.filter((f) => t >= f.start); const tot = active.reduce((a, f) => a + f.cw, 0); const over = tot > P.cap;
    active.forEach((f) => { if (over && Math.random() < f.cw / tot + 0.25) { losses++; f.ss = Math.max(2, f.cw / 2); f.cw = P.algo > 0.5 ? f.ss : 1; } else f.cw = f.cw < f.ss ? f.cw * 2 : f.cw + 1; f.cw = Math.min(f.cw, 120); f.hist.push([t, f.cw]); });
    flows.forEach((f, i) => lines[i].setPoints(f.hist.map(([x, y]) => ax.map(x, Math.min(100, y), 0.05 * i)))); }
  reset(); if (mode === 'poster') for (let k = 0; k < 110; k++) rtt();
  const m4 = new THREE.Matrix4(), col = new THREE.Color(); let ph = 0;
  return sim({ st, P, set(k) { if (k !== 'speed') reset(); },
    step(dt) { if (mode !== 'poster') { acc += dt * P.speed; while (acc > 1) { acc--; rtt(); } } ph += dt * 0.6; let n = 0; flows.forEach((f, i) => { const k = Math.min(100, Math.round(f.cw)); for (let j = 0; j < k && n < 300; j++) { const u = ((j / Math.max(1, k)) + ph) % 1; m4.makeTranslation(-11 + u * 22, -2.5 + (i - 1) * 0.35, 2 + Math.sin(j) * 0.3); pk.setMatrixAt(n, m4); col.setHex(COLS[i]); pk.setColorAt(n++, col); } }); pk.count = n; pk.instanceMatrix.needsUpdate = true; if (pk.instanceColor) pk.instanceColor.needsUpdate = true; },
    action(a) { if (a === 'reno') { P.algo = 1; reset(); } if (a === 'tahoe') { P.algo = 0; reset(); } if (a === 'one') { P.flows = 1; reset(); } if (a === 'three') { P.flows = 3; reset(); } },
    readouts: () => [['Algorithm', P.algo > 0.5 ? 'Reno (halve on loss)' : 'Tahoe (restart on loss)'], ['Link capacity', fmt(P.cap, 0) + ' packets per round trip'], ['Windows now', flows.map((f) => fmt(f.cw, 0)).join(' · ')], ['Losses', String(losses)], ['Round trip', String(t)]] });
}
