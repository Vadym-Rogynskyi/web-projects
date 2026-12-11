// Huffman Coding — common letters get short codes, rare ones long codes. The algorithm repeatedly merges the two
// least frequent symbols into a node until one tree remains; the path to each leaf (left 0, right 1) is its code.
// It's inside ZIP, PNG, JPEG and MP3. The tree is built live from the text you pick.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { label } from '../kit/chart.js';
const TEXTS = ['she sells sea shells by the sea shore', 'to be or not to be that is the question', 'abracadabra alakazam', 'mississippi river banks', 'the quick brown fox jumps over the lazy dog'];
export async function create(canvas, { params, mode }) {
  const P = { text: 0, speed: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x08070c, cam: { radius: 40, posterRadius: 33, phi: 1.3, theta: 0.0, target: [0, 4, 0], auto: 0.006 }, hemi: [0xffffff, 0x202030, 1.1], sun: [0xffffff, 1.3, 10, 30, 20] });
  const { scene } = st; const grp = new THREE.Group(); scene.add(grp); let nodes, queue, steps, t, codes = {}, txt;
  function init() { grp.clear(); txt = TEXTS[Math.round(P.text)]; const f = {}; for (const c of txt) f[c] = (f[c] || 0) + 1; nodes = Object.entries(f).map(([c, n]) => ({ c, n, leaf: true })).sort((a, b) => a.n - b.n); queue = nodes.slice(); steps = 0; t = 0; codes = {}; layout(); }
  function merge() { if (queue.length < 2) return false; queue.sort((a, b) => a.n - b.n); const a = queue.shift(), b = queue.shift(); const p = { n: a.n + b.n, l: a, r: b }; queue.push(p); steps++; layout(); if (queue.length === 1) assign(queue[0], ''); return true; }
  function assign(n, code) { if (n.leaf) { codes[n.c] = code || '0'; return; } assign(n.l, code + '0'); assign(n.r, code + '1'); }
  function layout() { grp.clear(); let x = 0; const W = 1.6; const place = (n, depth) => { if (n.leaf) { n.x = x++ * W; n.y = 0; return; } place(n.l, depth + 1); place(n.r, depth + 1); n.x = (n.l.x + n.r.x) / 2; n.y = Math.max(n.l.y, n.r.y) + 2.2; };
    queue.slice().sort((a, b) => a.n - b.n).forEach((r) => { place(r, 0); x += 0.6; }); const off = (x * W) / 2;
    const draw = (n) => { const big = 0.3 + Math.sqrt(n.n) * 0.18; const m = new THREE.Mesh(new THREE.SphereGeometry(big, 20, 14), new THREE.MeshStandardMaterial({ color: n.leaf ? 0x4ad0ff : 0xffb03a, emissive: n.leaf ? 0x0a3040 : 0x402808, roughness: 0.3 })); m.position.set(n.x - off, n.y, 0); grp.add(m);
      const lb = label(n.leaf ? (n.c === ' ' ? '␣' : n.c) + ' ' + n.n + (codes[n.c] ? ' → ' + codes[n.c] : '') : String(n.n), { size: n.leaf ? 0.42 : 0.36, color: '#fff', bg: 'rgba(0,0,0,0.5)' }); lb.position.set(n.x - off, n.y - big - 0.45, 0.3); grp.add(lb);
      if (!n.leaf) [n.l, n.r].forEach((c, k) => { const a = new THREE.Vector3(n.x - off, n.y, 0), b = new THREE.Vector3(c.x - off, c.y, 0); const l = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, a.distanceTo(b), 6), new THREE.MeshBasicMaterial({ color: k ? 0xff6a9a : 0x5affb0 })); l.position.copy(a.clone().add(b).multiplyScalar(0.5)); l.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); grp.add(l); draw(c); }); };
    queue.forEach(draw); }
  init(); if (mode === 'poster') { while (merge()); layout(); }
  const bits = () => [...txt].reduce((s, c) => s + (codes[c] ? codes[c].length : 0), 0);
  return sim({ st, P, set(k) { if (k === 'text') init(); },
    step(dt) { if (mode === 'poster') return; t += dt * P.speed; if (t > 1.2) { t = 0; if (!merge()) { if (queue.length === 1 && Object.keys(codes).length) { layout(); t = -4; P._done = (P._done || 0) + 1; if (P._done > 1) { P._done = 0; P.text = (Math.round(P.text) + 1) % TEXTS.length; init(); } } } } },
    action(a) { if (a === 'next') { P.text = (Math.round(P.text) + 1) % TEXTS.length; init(); } if (a === 'build') { while (merge()); layout(); } if (a === 'restart') init(); },
    readouts: () => { const done = Object.keys(codes).length > 0, B = done ? bits() : 0; return [['Text', '"' + txt + '"'], ['Distinct symbols', String(nodes.length)], ['Merges done', steps + ' / ' + (nodes.length - 1)], ['Huffman size', done ? B + ' bits (' + fmt(B / txt.length, 2) + ' bits/char)' : 'building…'], ['vs 8-bit ASCII', done ? txt.length * 8 + ' bits → saves ' + fmt((1 - B / (txt.length * 8)) * 100, 0) + '%' : '—']]; } });
}
