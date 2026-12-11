// Hard Drive — a spinning magnetic platter and a read/write head on a swinging arm. Every random read waits for the
// arm to seek to the right track and for the data to rotate under the head; that mechanical delay is why SSDs, with no
// moving parts, answer random reads about a thousand times faster.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
export async function create(canvas, { params, mode }) {
  const P = { rpm: 7200, seek: 8.5, queue: 1, speed: 0.05, ...params };
  const st = stage(canvas, mode, { clear: 0x08080c, cam: { radius: 18, posterRadius: 15, phi: 0.75, theta: 0.4, target: [1, 0, 0], auto: 0.006 }, hemi: [0xffffff, 0x202030, 1.1], sun: [0xffffff, 1.6, 6, 12, 8] });
  const { scene } = st;
  const caseM = new THREE.Mesh(new THREE.BoxGeometry(14, 0.6, 10), new THREE.MeshStandardMaterial({ color: 0x3a3e48, metalness: 0.7, roughness: 0.4 })); caseM.position.set(1, -0.5, 0); scene.add(caseM);
  const pc = document.createElement('canvas'); pc.width = pc.height = 512; const g = pc.getContext('2d'); const gr = g.createRadialGradient(256, 256, 40, 256, 256, 256); gr.addColorStop(0, '#d8dce8'); gr.addColorStop(1, '#9098b0'); g.fillStyle = gr; g.fillRect(0, 0, 512, 512); g.strokeStyle = 'rgba(40,50,70,0.25)'; for (let r = 60; r < 250; r += 6) { g.beginPath(); g.arc(256, 256, r, 0, 7); g.stroke(); }
  const tex = new THREE.CanvasTexture(pc); const plat = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.2, 0.1, 96), [new THREE.MeshStandardMaterial({ color: 0x999 }), new THREE.MeshStandardMaterial({ map: tex, metalness: 0.35, roughness: 0.25 }), new THREE.MeshStandardMaterial({ color: 0x777 })]); scene.add(plat);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.4, 32), new THREE.MeshStandardMaterial({ color: 0xb8bcc8, metalness: 0.9, roughness: 0.2 })); hub.position.y = 0.2; scene.add(hub);
  const pivot = new THREE.Group(); pivot.position.set(6, 0.25, 3.2); scene.add(pivot); const armL = Math.hypot(6, 3.2);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(armL, 0.08, 0.5).translate(-armL / 2, 0, 0), new THREE.MeshStandardMaterial({ color: 0xc8ccd8, metalness: 0.9, roughness: 0.25 })); pivot.add(arm); const head = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.12, 0.3), new THREE.MeshStandardMaterial({ color: 0xffd23a, emissive: 0x443300 })); head.position.set(-armL, -0.06, 0); pivot.add(head);
  pivot.add(new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.5, 20), new THREE.MeshStandardMaterial({ color: 0x555a66, metalness: 0.8 })));
  const req = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 8), new THREE.MeshBasicMaterial({ color: 0xff3a6a })); scene.add(req);
  let rot = 0, cur = null, phase = 0, wait = 0, simT = 0, served = 0, totLat = 0, armAng = 0;
  const angFor = (r) => { const d = Math.hypot(6, 3.2); const c = (armL * armL + d * d - r * r) / (2 * armL * d); return Math.acos(Math.max(-1, Math.min(1, c))); };
  const base = Math.atan2(-3.2, -6);
  function newReq() { const r = 1.3 + Math.random() * 2.7, a = Math.random() * Math.PI * 2; cur = { r, a, t0: simT }; phase = 0; }
  newReq();
  return sim({ st, P,
    step(dt) { const sdt = dt * P.speed; simT += sdt; const w = P.rpm / 60 * 2 * Math.PI; rot += w * sdt * (mode === 'poster' ? 0 : 1); plat.rotation.y = rot; hub.rotation.y = rot;
      const targetArm = angFor(cur.r) - 0.0; if (phase === 0) { const rate = 1 / (P.seek / 1000) * 0.6; armAng += Math.sign(targetArm - armAng) * Math.min(Math.abs(targetArm - armAng), rate * sdt); if (Math.abs(targetArm - armAng) < 1e-3) phase = 1; }
      pivot.rotation.y = -(base + armAng) + Math.PI; const hp = head.getWorldPosition(new THREE.Vector3()); const hang = Math.atan2(hp.z, hp.x);
      const ra = cur.a - rot; req.position.set(Math.cos(ra) * cur.r, 0.12, -Math.sin(ra) * cur.r);
      if (phase === 1) { const d = ((Math.atan2(req.position.z, req.position.x) - hang) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI; if (Math.abs(d) < 0.08) { served++; totLat += (simT - cur.t0) * 1000; newReq(); } } },
    action(a) { if (a === 'laptop') P.rpm = 5400; if (a === 'desktop') P.rpm = 7200; if (a === 'server') { P.rpm = 15000; P.seek = 3.5; } if (a === 'slowmo') P.speed = 0.01; if (a === 'real') P.speed = 1; served = 0; totLat = 0; },
    readouts: () => { const rotLat = 0.5 * 60 / P.rpm * 1000, avg = rotLat + P.seek; return [['Spindle speed', fmt(P.rpm, 0) + ' rpm'], ['Avg rotational wait', fmt(rotLat, 2) + ' ms'], ['Avg random read (seek + wait)', fmt(avg, 1) + ' ms → ≈ ' + fmt(1000 / avg, 0) + ' IOPS'], ['Measured here', served ? fmt(totLat / served, 1) + ' ms over ' + served + ' reads' : '—'], ['Typical NVMe SSD', '≈ 0.08 ms → ~100× to 1,000× more IOPS']]; } });
}
