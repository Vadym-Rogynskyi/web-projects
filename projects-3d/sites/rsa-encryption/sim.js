// RSA public-key encryption on a clock of n numbers. Alice locks each letter with Bob's public key (e, n): the value
// hops around the modular clock by repeated squaring until it lands on the ciphertext c = m^e mod n. Only Bob's private
// d undoes it. Eve sees every ciphertext; to read them she must factor n — easy here, impossible for 2048-bit n.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { label, tube } from '../kit/chart.js';
export async function create(canvas, { params, mode }) {
  const P = { keys: 2, speed: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x05060c, cam: { radius: 42, posterRadius: 36, phi: 0.95, theta: 0, auto: 0.0, target: [0, 1, 0] }, hemi: [0xffffff, 0x223, 1.1], sun: [0xffffff, 1, 5, 12, 8] });
  const { scene } = st; const PR = [[11, 13], [17, 19], [23, 29], [31, 37], [53, 61]]; const R = 8;
  const gcd = (a, b) => (b ? gcd(b, a % b) : a); const inv = (e, m) => { let [a, b, x, y] = [e, m, 1, 0]; while (b) { const q = Math.floor(a / b); [a, b] = [b, a - q * b]; [x, y] = [y, x - q * y]; } return ((x % m) + m) % m; };
  const pw = (m, e, n) => { const seq = []; let r = 1; for (const bit of e.toString(2)) { r = (r * r) % n; seq.push(r); if (bit === '1') { r = (r * m) % n; seq.push(r); } } return seq; };
  let p, q, n, phi, e, d; const ring = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ color: 0x5a6aa8, size: 0.12 })); scene.add(ring);
  const ang = (v) => (v / n) * Math.PI * 2 - Math.PI / 2; const at = (v, y = 0) => new THREE.Vector3(Math.cos(ang(v)) * R, y, Math.sin(ang(v)) * R);
  const pillar = (x, c) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.3, 3, 24), new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.25 })); m.position.set(x, 1.5, 0); scene.add(m); return m; };
  pillar(-15, 0xff8a5a); pillar(15, 0x5ad0ff); const eve = pillar(0, 0x9a5aff); eve.position.set(0, 1.5, -13); eve.scale.set(0.7, 0.7, 0.7);
  const L = (t, x, y, z, s = 0.9, c = '#e6ecff') => { const l = label(t, { size: s, color: c }); l.position.set(x, y, z); scene.add(l); return l; };
  L('Alice', -15, 4, 0, 1.1, '#ffb08a'); L('Bob', 15, 4, 0, 1.1, '#8ae0ff'); L('Eve', 0, 3.3, -13, 1, '#c8a0ff');
  const keyA = L('', -15, 5.4, 0, 0.7), keyB = L('', 15, 5.4, 0, 0.7), msgA = L('', -15, -1, 0, 1.1, '#ffd0b0'), msgB = L('', 15, -1, 0, 1.1, '#b0ecff'), eveL = L('', 0, 4.6, -13, 0.7, '#d8c0ff'), mid = L('', 0, 0.6, 0, 1.3, '#ffffff');
  const marker = new THREE.Mesh(new THREE.SphereGeometry(0.45, 20, 14), new THREE.MeshBasicMaterial({ color: 0xffe08a })); scene.add(marker); let arcs = [];
  const packet = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.9), new THREE.MeshStandardMaterial({ color: 0xffe08a, emissive: 0x806020 })); scene.add(packet);
  const MSGS = ['HELLO', 'RSA', 'SECRET', 'PRIME', 'KEYS']; let msg = '', mi = 0, li = 0, phase = 0, tt = 0, seq = [], si = 0, cipher = [], got = '', cracking = 0, crackK = 2, cracked = '';
  function keys() { [p, q] = PR[Math.round(P.keys) % PR.length]; n = p * q; phi = (p - 1) * (q - 1); e = 3; while (gcd(e, phi) !== 1) e += 2; if (e < 17 && gcd(17, phi) === 1) e = 17; d = inv(e, phi); const a = new Float32Array(n * 3); for (let v = 0; v < n; v++) { const s = at(v); a.set([s.x, 0, s.z], v * 3); } ring.geometry.setAttribute('position', new THREE.BufferAttribute(a, 3)); ring.geometry.computeBoundingSphere(); keyA.set(`public key (e=${e}, n=${n})`); keyB.set(`private d=${d}`); cracked = ''; crackK = 2; cracking = 0; eveL.set('sees only ciphertext'); newMsg(); }
  function clearArcs() { arcs.forEach((a) => { scene.remove(a); a.geometry.dispose(); }); arcs = []; }
  function newMsg() { msg = MSGS[mi++ % MSGS.length]; li = 0; cipher = []; got = ''; msgA.set(msg); msgB.set(''); startLetter(); }
  function startLetter() { clearArcs(); const m = msg.charCodeAt(li); seq = pw(m, e, n); si = 0; phase = 0; tt = 0; marker.position.copy(at(m, 0.5)); mid.set(`m = ${m} ('${msg[li]}')`); }
  function hop(a, b) { const A = at(a, 0.5), B = at(b, 0.5), M = A.clone().add(B).multiplyScalar(0.5).setY(2.5 + A.distanceTo(B) * 0.15); const t = tube(new THREE.QuadraticBezierCurve3(A, M, B).getPoints(20), phase === 0 ? 0xffa040 : 0x40c8ff, 0.06); scene.add(t); arcs.push(t); if (arcs.length > 14) { const o = arcs.shift(); scene.remove(o); } }
  function step(dt) { tt += dt; const hopT = 0.35;
    if (phase === 0 || phase === 2) { if (tt > hopT) { tt = 0; const prev = si ? seq[si - 1] : phase === 0 ? msg.charCodeAt(li) : cipher[li]; if (si < seq.length) { hop(prev, seq[si]); marker.position.copy(at(seq[si], 0.5)); si++; } else if (phase === 0) { const c = seq[seq.length - 1]; cipher.push(c); mid.set(`c = ${msg.charCodeAt(li)}^${e} mod ${n} = ${c}`); phase = 1; tt = 0; eveL.set('intercepted: ' + cipher.join(' ')); } else { const m = seq[seq.length - 1]; got += String.fromCharCode(m); msgB.set(got); mid.set(`m = ${cipher[li]}^${d} mod ${n} = ${m} → '${String.fromCharCode(m)}'`); phase = 3; tt = 0; } } }
    else if (phase === 1) { const u = Math.min(1, tt / 1.4); packet.visible = true; packet.position.set(-15 + 30 * u, 3 + Math.sin(u * Math.PI) * 3, Math.sin(u * Math.PI) * -4); packet.rotation.set(tt * 3, tt * 2, 0); if (u >= 1) { packet.visible = false; clearArcs(); seq = pw(cipher[li], d, n); si = 0; phase = 2; tt = 0; marker.position.copy(at(cipher[li], 0.5)); } }
    else if (phase === 3 && tt > 1.2) { li++; if (li < msg.length) startLetter(); else { phase = 4; tt = 0; } } else if (phase === 4 && tt > 2.5) newMsg();
    if (cracking) { for (let k = 0; k < 3 && !cracked; k++) { if (n % crackK === 0) { const pp = crackK, qq = n / crackK, dd = inv(e, (pp - 1) * (qq - 1)); cracked = cipher.map((c) => String.fromCharCode(pw(c, dd, n).pop())).join(''); eveL.set(`n = ${pp} × ${qq} → d = ${dd} → reads "${cracked}"`); cracking = 0; } else { eveL.set(`trying divisor ${crackK}…`); crackK++; } } } }
  keys(); packet.visible = false; if (mode === 'poster') for (let k = 0; k < 80; k++) step(0.1); let key = P.keys;
  return sim({ st, P, step(dt) { if (Math.round(P.keys) !== Math.round(key)) { key = P.keys; keys(); } if (mode === 'poster') return; step(Math.min(dt, 0.05) * P.speed); },
    action(a) { if (a === 'newkeys') { P.keys = (Math.round(P.keys) + 1) % PR.length; } if (a === 'message') newMsg(); if (a === 'crack') { cracking = 1; crackK = 2; cracked = ''; } if (a === 'fast') P.speed = 3; },
    readouts: () => [['Primes p, q', p + ', ' + q], ['Modulus n = p·q', String(n)], ['φ(n)', String(phi)], ['Public e / private d', e + ' / ' + d], ['Ciphertext so far', cipher.join(' ') || '—'], ['Real-world n', '~617 decimal digits']] });
}
