// Neuron — the Hodgkin–Huxley equations (1952) computed live: sodium rushes in, potassium rushes out,
// and a spike of voltage races down the axon, leaping between gaps in the myelin.
import { stage, sim, THREE, glowTexture, fmt } from '../kit/stage.js';

export async function create(canvas, { params, mode }) {
  const P = { stim: 10, myelin: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x070512, cam: { radius: 30, posterRadius: 24, phi: 1.2, theta: 0.3, target: [4, 0, 0], auto: 0.02 }, hemi: [0xd8c8ff, 0x100818, 0.8], sun: [0xffffff, 1.4, 5, 10, 8], fog: [0x070512, 30, 80] });
  const { scene } = st;
  const flesh = new THREE.MeshPhysicalMaterial({ color: 0xc77dff, roughness: 0.4, clearcoat: 0.4, emissive: 0x2a0a40 });
  const soma = new THREE.Mesh(new THREE.SphereGeometry(2.4, 48, 32), flesh); soma.position.x = -14; scene.add(soma);
  const branch = (p, d, len, r, depth) => { const end = p.clone().addScaledVector(d, len); const m = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.7, r, len, 8), flesh); m.position.copy(p).add(end).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); scene.add(m); if (depth > 0) for (let k = 0; k < 2; k++) branch(end, d.clone().add(new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(1.1)).normalize(), len * 0.72, r * 0.65, depth - 1); };
  for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2; branch(new THREE.Vector3(-14, 0, 0), new THREE.Vector3(-0.6 + Math.cos(a) * 0.5, Math.sin(a), Math.cos(a * 1.7) * 0.6).normalize(), 4, 0.45, 3); }
  // axon with myelin sheaths and nodes of Ranvier
  const AX0 = -11.6, AX1 = 22, NSEG = 12, sheaths = [];
  { const ax = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, AX1 - AX0, 12).rotateZ(Math.PI / 2), flesh); ax.position.x = (AX0 + AX1) / 2; scene.add(ax); }
  const myelinMat = new THREE.MeshPhysicalMaterial({ color: 0xf4e9d8, roughness: 0.5, transparent: true, opacity: 0.92 });
  for (let k = 0; k < NSEG; k++) { const len = (AX1 - AX0) / NSEG - 0.5, x = AX0 + 0.25 + k * (len + 0.5) + len / 2; const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.75, len - 1.4, 6, 16).rotateZ(Math.PI / 2), myelinMat); m.position.x = x; scene.add(m); sheaths.push(m); }
  for (let k = 0; k < 5; k++) { const a = (k - 2) * 0.5; branch(new THREE.Vector3(AX1, 0, 0), new THREE.Vector3(1, Math.sin(a), Math.cos(a * 2) * 0.4).normalize(), 2.5, 0.25, 1); }
  const pulse = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(THREE, 'rgba(255,240,140,1)', 'rgba(255,160,60,0)'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); pulse.scale.setScalar(3); scene.add(pulse); pulse.visible = false;
  // voltage trace panel
  const panel = new THREE.Group(); panel.position.set(4, 8.5, -4); scene.add(panel);
  panel.add(new THREE.Mesh(new THREE.PlaneGeometry(26, 6), new THREE.MeshBasicMaterial({ color: 0x0b0820, transparent: true, opacity: 0.8 })));
  const NT = 500, tr = new Float32Array(NT * 3), tgeo = new THREE.BufferGeometry(); tgeo.setAttribute('position', new THREE.BufferAttribute(tr, 3));
  const trace = new THREE.Line(tgeo, new THREE.LineBasicMaterial({ color: 0xffd36e })); trace.position.z = 0.05; panel.add(trace);
  // Hodgkin–Huxley (squid giant axon parameters, mV / ms)
  let V = -65, m = 0.053, h = 0.596, n = 0.318, t = 0, spikes = 0, above = false, stimLeft = 0; const hist = [];
  const am = (V) => 0.1 * (V + 40) / (1 - Math.exp(-(V + 40) / 10)), bm = (V) => 4 * Math.exp(-(V + 65) / 18), ah = (V) => 0.07 * Math.exp(-(V + 65) / 20), bh = (V) => 1 / (1 + Math.exp(-(V + 35) / 10)), an = (V) => 0.01 * (V + 55) / (1 - Math.exp(-(V + 55) / 10)), bn = (V) => 0.125 * Math.exp(-(V + 65) / 80);
  let pulseX = null; const speed = () => P.myelin >= 0.5 ? 60 : 1.5; // m/s, illustrative
  function hh(dt, I) { for (let k = 0; k < 10; k++) { const d = dt / 10, INa = 120 * m ** 3 * h * (V - 50), IK = 36 * n ** 4 * (V + 77), IL = 0.3 * (V + 54.387); V += d * (I - INa - IK - IL); m += d * (am(V) * (1 - m) - bm(V) * m); h += d * (ah(V) * (1 - h) - bh(V) * h); n += d * (an(V) * (1 - n) - bn(V) * n); } t += dt; }
  function update(dt) {
    const ms = dt * 1000 * 0.5; // run the cell at half speed so spikes are visible
    for (let k = 0; k < Math.ceil(ms / 0.05); k++) { const I = stimLeft > 0 ? P.stim : 0; stimLeft -= 0.05; hh(0.05, I); if (V > 0 && !above) { above = true; spikes++; pulseX = AX0; } if (V < -30) above = false; if (t % 0.25 < 0.05) { hist.push(V); if (hist.length > NT) hist.shift(); } }
    hist.forEach((v, i) => { tr[i * 3] = -12.5 + i / NT * 25; tr[i * 3 + 1] = (v + 65) / 120 * 5 - 2.3; }); tgeo.setDrawRange(0, hist.length); tgeo.attributes.position.needsUpdate = true;
    panel.lookAt(st.cam.position);
    if (pulseX !== null) { // saltatory conduction: jumps node to node when myelinated
      const step = speed() * dt * 0.18; pulseX += step; let x = pulseX; if (P.myelin >= 0.5) { const seg = (AX1 - AX0) / NSEG; x = AX0 + Math.round((pulseX - AX0) / seg) * seg; }
      pulse.visible = true; pulse.position.set(x, 0, 0); if (pulseX > AX1) pulseX = null;
    } else pulse.visible = false;
    sheaths.forEach((s) => (s.visible = P.myelin >= 0.5)); soma.material.emissive.setHSL(0.78, 0.6, Math.max(0.05, (V + 65) / 400));
  }
  let auto = 0;
  if (mode === 'poster') { stimLeft = 1; for (let k = 0; k < 40; k++) update(1 / 60); pulseX = 6; update(0); }
  return sim({
    st, P,
    action(a) { if (a === 'fire') stimLeft = 1; if (a === 'train') stimLeft = 60; },
    step(dt) { if (mode === 'poster') return; auto += dt; if (auto > 1.6) { auto = 0; stimLeft = 1; } update(dt); },
    readouts: () => [
      ['Membrane voltage', fmt(V, 1) + ' mV'],
      ['Sodium gates open (m³h)', fmt(m ** 3 * h * 100, 1) + '%'],
      ['Potassium gates open (n⁴)', fmt(n ** 4 * 100, 1) + '%'],
      ['Spikes fired', String(spikes)],
      ['Axon', P.myelin >= 0.5 ? 'Myelinated: ~60 m/s, jumps node to node' : 'Bare: ~1.5 m/s, smooth'],
    ],
  });
}
