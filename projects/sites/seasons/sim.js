// Seasons — Earth's tilted axis keeps pointing the same way as it orbits, so each hemisphere
// leans toward the Sun for half the year. Day length and noon Sun height come from the real date.
import { stage, sim, THREE, glowTexture, fmt } from '../kit/stage.js';

const rad = Math.PI / 180;
function sunLon(ms) { const d = ms / 86400000 + 2440587.5 - 2451545; const g = (357.529 + 0.98560028 * d) * rad; return { lon: (280.459 + 0.98564736 * d + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)), r: 1.00014 - 0.01671 * Math.cos(g) - 0.00014 * Math.cos(2 * g) }; }

export async function create(canvas, { params, mode }) {
  const P = { speed: 6, lat: 35.7, tilt: 23.44, ...params };
  const st = stage(canvas, mode, { clear: 0x03040b, starsN: 2500, starsR: 400, sun: false, hemi: [0x5566aa, 0x000000, 0.25], cam: { radius: 11, posterRadius: 8.5, phi: 0.9, theta: 0.5, auto: 0.02 } });
  const { scene } = st;
  scene.add(new THREE.PointLight(0xfff2dc, 3.2, 0, 0));
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(2.2, 48, 24), new THREE.MeshBasicMaterial({ color: 0xffe6a0 })));
  const g = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(THREE, 'rgba(255,220,140,1)', 'rgba(255,150,40,0)'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); g.scale.setScalar(14); scene.add(g);
  const R0 = 14;
  const orbitPts = []; for (let i = 0; i <= 256; i++) { const a = i / 256 * Math.PI * 2; orbitPts.push(new THREE.Vector3(Math.cos(a) * R0, 0, -Math.sin(a) * R0)); }
  scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(orbitPts), new THREE.LineBasicMaterial({ color: 0x40507a, transparent: true, opacity: 0.6 })));
  // month ticks
  const earthG = new THREE.Group(); scene.add(earthG);
  const tilt = new THREE.Group(); earthG.add(tilt);
  const spin = new THREE.Group(); tilt.add(spin);
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const x = c.getContext('2d');
  const gr = x.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, '#e9f1f6'); gr.addColorStop(0.08, '#1d5b8f'); gr.addColorStop(0.5, '#1a6fa8'); gr.addColorStop(0.92, '#1d5b8f'); gr.addColorStop(1, '#e9f1f6'); x.fillStyle = gr; x.fillRect(0, 0, 1024, 512);
  x.fillStyle = '#4f8a3c'; [[180, 120, 160, 120], [250, 300, 80, 140], [500, 170, 120, 170], [520, 100, 300, 90], [800, 330, 90, 60]].forEach(([a, b, w, h]) => { x.beginPath(); x.ellipse(a, b, w / 2, h / 2, 0.3, 0, 7); x.fill(); });
  x.strokeStyle = 'rgba(255,255,255,.25)'; for (const la of [-66.5, -23.4, 0, 23.4, 66.5]) { const yy = (90 - la) / 180 * 512; x.beginPath(); x.moveTo(0, yy); x.lineTo(1024, yy); x.stroke(); }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const earth = new THREE.Mesh(new THREE.SphereGeometry(2.0, 64, 32), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 })); spin.add(earth);
  const axis = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 4.6, 8), new THREE.MeshBasicMaterial({ color: 0xff7a5c })); tilt.add(axis);
  const pin = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffd54a })); spin.add(pin);
  const latRing = new THREE.Mesh(new THREE.TorusGeometry(1, 0.012, 6, 96), new THREE.MeshBasicMaterial({ color: 0xffd54a, transparent: true, opacity: 0.8 })); latRing.rotation.x = Math.PI / 2; tilt.add(latRing);
  const ray = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), new THREE.LineDashedMaterial({ color: 0xffe08a, dashSize: 0.4, gapSize: 0.3 })); scene.add(ray);
  let simT = mode === 'poster' ? Date.UTC(2027, 5, 21, 12) : Date.now(), S = sunLon(simT);
  function place() {
    S = sunLon(simT); const el = (S.lon + 180) * rad, r = R0 * (0.94 + 0.06 * S.r / 1.0);
    earthG.position.set(Math.cos(el) * r, 0, -Math.sin(el) * r);
    tilt.rotation.set(0, 0, 0); tilt.rotateX(-P.tilt * rad); // north pole leans toward ecliptic longitude 90°(June solstice Sun direction)
    const day = (simT / 86400000) % 1; spin.rotation.y = day * Math.PI * 2 + el;
    const la = P.lat * rad; pin.position.set(Math.cos(la) * 2.02, Math.sin(la) * 2.02, 0);
    latRing.scale.setScalar(Math.cos(la) * 2.02); latRing.position.y = Math.sin(la) * 2.02;
    ray.geometry.attributes.position.setXYZ(1, earthG.position.x, 0, earthG.position.z); ray.geometry.attributes.position.needsUpdate = true; ray.computeLineDistances();
  }
  place();
  st.ctl.state.target = [earthG.position.x * 0.8, 0, earthG.position.z * 0.8]; st.ctl.state.theta = Math.atan2(earthG.position.x, earthG.position.z) + 1.25;
  const decl = () => Math.asin(Math.sin(P.tilt * rad) * Math.sin(S.lon * rad)) / rad;
  function dayLen() { const d = decl() * rad, l = P.lat * rad, ch = -Math.tan(l) * Math.tan(d); if (ch >= 1) return 0; if (ch <= -1) return 24; return 2 * Math.acos(ch) / rad / 15; }
  const jump = (lon) => { for (let i = 0; i < 400; i++) { simT += 86400000; const L = ((sunLon(simT).lon % 360) + 360) % 360; if (Math.abs(L - lon) < 1.1) break; } };
  return sim({
    st, P,
    action(a) { if (a === 'now') simT = Date.now(); if (a === 'june') jump(90); if (a === 'dec') jump(270); if (a === 'march') jump(0); if (a === 'sept') jump(180); },
    step(dt) { if (mode !== 'poster') simT += dt * P.speed * 86400000; place(); const tg = st.ctl.state.target; tg[0] += (earthG.position.x * 0.8 - tg[0]) * 0.1; tg[1] = 0; tg[2] += (earthG.position.z * 0.8 - tg[2]) * 0.1; },
    readouts() {
      const dl = dayLen(), noon = 90 - Math.abs(P.lat - decl());
      return [
        ['Date', new Date(simT).toISOString().slice(0, 10)],
        ['Sun overhead at latitude', fmt(decl(), 1) + '°'],
        [`Day length at ${fmt(P.lat, 1)}°`, `${Math.floor(dl)} h ${Math.round((dl % 1) * 60)} min`],
        ['Noon Sun height', fmt(Math.max(-90, noon), 1) + '°'],
        ['Earth–Sun distance', fmt(S.r * 149.6, 2) + ' million km'],
        ['Axis tilt', fmt(P.tilt, 1) + '°'],
      ];
    },
  });
}
