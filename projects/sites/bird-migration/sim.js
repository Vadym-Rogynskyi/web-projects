// Bird Migration — the Arctic tern's yearly journey from Greenland to Antarctica and back, along the
// S-shaped Atlantic route that geolocator tags revealed in 2010. Distances are great-circle sums.
import { stage, sim, THREE, glowTexture, fmt } from '../kit/stage.js';

const rad = Math.PI / 180;
// [lat, lon, day-of-year] — southbound in autumn via a North Atlantic stopover and West Africa, northbound up the middle of the Atlantic
const ROUTE = [[72, -22, 220], [64, -22, 232], [50, -32, 250], [40, -30, 270], [22, -21, 288], [5, -18, 300], [-15, -10, 312], [-35, 5, 325], [-55, 10, 338], [-66, 25, 352], [-68, 0, 40], [-65, -30, 95], [-45, -25, 107], [-20, -28, 118], [5, -35, 128], [25, -45, 138], [45, -40, 148], [60, -32, 158], [72, -22, 170]];
const LAND = [[[-168, 66], [-125, 70], [-80, 73], [-62, 60], [-66, 45], [-81, 31], [-97, 27], [-87, 21], [-79, 8], [-105, 20], [-124, 40], [-135, 58], [-165, 60]], [[-55, 60], [-20, 70], [-20, 82], [-60, 82], [-70, 77]], [[-79, 8], [-50, 0], [-35, -6], [-48, -28], [-65, -42], [-68, -55], [-74, -50], [-70, -18], [-81, -5]], [[-17, 21], [-5, 36], [10, 37], [32, 31], [43, 12], [51, 12], [40, -15], [20, -35], [12, -15], [9, 4], [-8, 5], [-17, 14]], [[-10, 36], [-9, 43], [2, 51], [10, 58], [28, 71], [70, 73], [140, 72], [180, 66], [142, 52], [122, 30], [106, 10], [80, 15], [57, 25], [35, 36], [12, 44], [-1, 37]], [[114, -22], [142, -11], [153, -26], [146, -39], [115, -34]], [[-24, 63], [-13, 65], [-18, 67]]];
export async function create(canvas, { params, mode }) {
  const P = { speed: 20, ...params };
  const st = stage(canvas, mode, { clear: 0x02040c, starsN: 2000, starsR: 200, sun: [0xfff4e0, 2.2, -30, 20, 30], hemi: [0x6688bb, 0x000000, 0.5], cam: { radius: 18, posterRadius: 15, phi: 1.3, theta: -0.4, auto: 0.0 } });
  const { scene } = st; const R = 5;
  const c = document.createElement('canvas'); c.width = 2048; c.height = 1024; const x = c.getContext('2d');
  x.fillStyle = '#0d3b66'; x.fillRect(0, 0, 2048, 1024); x.fillStyle = '#5c7a4a';
  const px = (lo, la) => [(lo + 180) / 360 * 2048, (90 - la) / 180 * 1024];
  for (const poly of LAND) { x.beginPath(); poly.forEach(([lo, la], i) => { const [a, b] = px(lo, la); i ? x.lineTo(a, b) : x.moveTo(a, b); }); x.closePath(); x.fill(); }
  x.fillStyle = '#eef3f6'; x.fillRect(0, px(0, -66)[1], 2048, 1024); x.fillRect(0, 0, 2048, px(0, 80)[1]);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const globe = new THREE.Mesh(new THREE.SphereGeometry(R, 96, 48), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 })); scene.add(globe);
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(R * 1.03, 64, 32), new THREE.MeshBasicMaterial({ color: 0x5fa8ff, transparent: true, opacity: 0.08, side: THREE.BackSide })));
  const vec = (la, lo, h = 0) => new THREE.Vector3(Math.cos(la * rad) * Math.cos(lo * rad), Math.sin(la * rad), -Math.cos(la * rad) * Math.sin(lo * rad)).multiplyScalar(R + h);
  // smooth route: slerp between waypoints
  const pts = [], days = [];
  for (let i = 0; i < ROUTE.length - 1; i++) { const [a1, o1, d1] = ROUTE[i], [a2, o2, d2] = ROUTE[i + 1], v1 = vec(a1, o1).normalize(), v2 = vec(a2, o2).normalize(); const span = ((d2 - d1) + 365) % 365; for (let k = 0; k < 30; k++) { const t = k / 30; pts.push(v1.clone().lerp(v2, t).normalize()); days.push((d1 + span * t) % 365); } }
  pts.push(vec(...ROUTE[ROUTE.length - 1].slice(0, 2)).normalize()); days.push(ROUTE[ROUTE.length - 1][2]);
  const routeLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts.map((p) => p.clone().multiplyScalar(R * 1.012))), new THREE.LineDashedMaterial({ color: 0xffd36e, dashSize: 0.12, gapSize: 0.08, transparent: true, opacity: 0.7 })); routeLine.computeLineDistances(); scene.add(routeLine);
  const segKm = pts.slice(1).map((p, i) => Math.acos(Math.max(-1, Math.min(1, p.dot(pts[i])))) * 6371), total = segKm.reduce((a, b) => a + b, 0);
  const bird = new THREE.Group(); scene.add(bird);
  const body = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.22, 8).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xffffff })); bird.add(body);
  const wings = [1, -1].map((s) => { const w = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.07), new THREE.MeshStandardMaterial({ color: 0xf0f0f0, side: THREE.DoubleSide })); w.geometry.translate(0.14 * s, 0, 0); bird.add(w); return w; });
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(THREE, 'rgba(255,230,140,1)', 'rgba(255,200,80,0)'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); halo.scale.setScalar(0.7); bird.add(halo);
  const TR = 220, trail = [], tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(TR * 3), 3)); const tl = new THREE.Line(tg, new THREE.LineBasicMaterial({ color: 0xff8a5c })); tl.frustumCulled = false; scene.add(tl);
  let day = 205, years = 0, idx = 0, flown = 0, clock = 0;
  const findIdx = (d) => { let best = 0, bd = 999; for (let i = 0; i < days.length; i++) { const dd = ((d - days[i]) + 365) % 365; if (dd < bd) { bd = dd; best = i; } } return best; };
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function update(dt) {
    const prevDay = day; day = (day + dt * P.speed) % 365; if (day < prevDay) years++;
    const breeding = day > 170 && day < 220, antarctic = day > 352 || day < 95;
    const i = findIdx(day), p = pts[i], q = pts[Math.min(pts.length - 1, i + 1)];
    if (i !== idx) { flown += segKm[Math.min(segKm.length - 1, idx)] || 0; idx = i; }
    const pos = p.clone().multiplyScalar(R * 1.05 + (breeding ? 0.02 : 0.12)); bird.position.copy(pos); bird.lookAt(q.clone().multiplyScalar(R * 1.05)); bird.up.copy(p);
    wings.forEach((w, k) => { w.rotation.z = (k ? -1 : 1) * Math.sin(clock * 14) * 0.6; });
    trail.push(pos.clone()); if (trail.length > TR) trail.shift(); const a = tg.attributes.position.array; trail.forEach((v, k) => { a[k * 3] = v.x; a[k * 3 + 1] = v.y; a[k * 3 + 2] = v.z; }); tg.setDrawRange(0, trail.length); tg.attributes.position.needsUpdate = true;
    const tgt = pos.clone().normalize(); const want = Math.atan2(tgt.x, tgt.z); let th = st.ctl.state.theta; th += Math.atan2(Math.sin(want - th), Math.cos(want - th)) * 0.03; st.ctl.state.theta = th; st.ctl.state.phi += (Math.acos(tgt.y) - st.ctl.state.phi) * 0.03;
    return { breeding, antarctic };
  }
  if (mode === 'poster') { day = 300; for (let k = 0; k < 120; k++) { clock += 1 / 30; update(1 / 30); } } else update(0.01);
  st.ctl.update(0.016); st.sun.position.copy(st.cam.position).applyAxisAngle(new THREE.Vector3(0, 1, 0), 0.5);
  let state = { breeding: false, antarctic: false };
  return sim({
    st, P,
    action(a) { if (a === 'autumn') day = 220; if (a === 'antarctic') day = 0; if (a === 'spring') day = 100; },
    step(dt) { clock += dt; if (mode !== 'poster') state = update(dt); st.sun.position.copy(st.cam.position).applyAxisAngle(new THREE.Vector3(0, 1, 0), 0.5); },
    readouts: () => { const d = new Date(Date.UTC(2027, 0, 1) + day * 86400000); const la = Math.asin(bird.position.clone().normalize().y) / rad; return [
      ['Date', `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`],
      ['Where', state.breeding ? 'Breeding in Greenland' : state.antarctic ? 'Summer in the Weddell Sea' : day < 352 && day > 220 ? 'Flying south' : 'Flying north'],
      ['Latitude', `${fmt(Math.abs(la), 0)}° ${la >= 0 ? 'N' : 'S'}`],
      ['This route, one year', `${fmt(total, 0)} km`],
      ['Tracked average (2010 study)', '≈ 70,900 km a year'],
      ['Over a 30-year life', '≈ 2.4 million km'],
    ]; },
  });
}
