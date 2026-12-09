// Tide Engine — the equilibrium tide raised by the real Moon and Sun right now.
// The ocean shell is deformed by the tidal potential (degree-2 Legendre term) of both bodies,
// the solid Earth turns underneath with GMST, and a site marker reads its own tide.
import * as THREE from 'three';
import { orbit, renderer, stars, glowTexture } from '../kit/orbit.js';

const rad = Math.PI / 180;
// Low-precision positions (ecliptic longitude/latitude, Moon distance), same series as Moonwatch.
export function bodies(date) {
  const d = date.getTime() / 86400000 + 2440587.5 - 2451545.0;
  const L = 218.316 + 13.176396 * d, M = 134.963 + 13.064993 * d, F = 93.272 + 13.22935 * d, D = 297.850 + 12.190749 * d;
  const ms = 357.529 + 0.98560028 * d;
  const lonMoon = L + 6.289 * Math.sin(M * rad) + 1.274 * Math.sin((2 * D - M) * rad) + 0.658 * Math.sin(2 * D * rad) - 0.186 * Math.sin(ms * rad);
  const latMoon = 5.128 * Math.sin(F * rad);
  const dist = 385001 - 20905 * Math.cos(M * rad) - 3699 * Math.cos((2 * D - M) * rad) - 2956 * Math.cos(2 * D * rad);
  const lonSun = 280.459 + 0.98564736 * d + 1.915 * Math.sin(ms * rad) + 0.020 * Math.sin(2 * ms * rad);
  const sunDist = 1.00014 - 0.01671 * Math.cos(ms * rad) - 0.00014 * Math.cos(2 * ms * rad); // AU
  const gmst = 280.46061837 + 360.98564736629 * d;
  const elong = (((lonMoon - lonSun) % 360) + 360) % 360;
  return { lonMoon, latMoon, dist, lonSun, sunDist, gmst, elong };
}
// ecliptic lon/lat → scene vector (ecliptic plane = xz, north ecliptic pole = +y)
const eclVec = (lon, lat) => new THREE.Vector3(Math.cos(lat * rad) * Math.cos(lon * rad), Math.sin(lat * rad), -Math.cos(lat * rad) * Math.sin(lon * rad));
const P2 = (c) => 1.5 * c * c - 0.5;
const AMP_MOON = 0.358, AMP_SUN = 0.164; // metres: coefficient of P2 at mean distances
const SITES = [
  { name: 'Bay of Fundy', lat: 45.3, lon: -64.8 },
  { name: 'Wilmington, NC', lat: 34.2, lon: -77.9 },
  { name: 'Hong Kong', lat: 22.3, lon: 114.2 },
  { name: 'Equator, 0°', lat: 0, lon: 0 },
];
const LAND = [
  [[-168,66],[-156,71],[-125,70],[-95,72],[-80,73],[-62,60],[-56,52],[-66,45],[-70,42],[-76,35],[-81,31],[-80,26],[-82,29],[-90,30],[-97,27],[-97,21],[-87,21],[-83,10],[-79,8],[-92,15],[-105,20],[-112,30],[-118,34],[-124,40],[-124,48],[-135,58],[-150,60],[-165,60]],
  [[-55,60],[-45,60],[-20,70],[-20,82],[-60,82],[-70,77]],
  [[-79,8],[-60,10],[-50,0],[-35,-6],[-40,-22],[-48,-28],[-58,-38],[-65,-42],[-68,-55],[-74,-50],[-72,-30],[-70,-18],[-81,-5]],
  [[-17,21],[-10,30],[-5,36],[10,37],[20,32],[32,31],[35,25],[43,12],[51,12],[40,-5],[40,-15],[33,-26],[20,-35],[17,-28],[12,-15],[9,-1],[9,4],[-8,5],[-17,14]],
  [[-10,36],[-9,43],[-2,47],[-5,48],[2,51],[8,54],[10,58],[5,62],[15,69],[28,71],[45,68],[70,73],[100,77],[140,72],[170,70],[180,66],[160,60],[142,52],[135,43],[127,38],[122,30],[118,24],[108,21],[106,10],[100,13],[98,8],[100,2],[95,16],[90,22],[80,15],[77,8],[72,20],[66,25],[57,25],[56,27],[50,30],[48,29],[56,23],[59,22],[52,16],[43,13],[39,21],[34,28],[35,36],[28,37],[26,40],[22,37],[20,40],[13,45],[16,38],[12,44],[8,44],[3,43],[-1,37]],
  [[114,-22],[122,-18],[130,-12],[137,-12],[142,-11],[146,-19],[153,-26],[151,-34],[146,-39],[138,-35],[130,-32],[115,-34]],
  [[-5,50],[1,51],[-2,56],[-5,58],[-6,54]],
  [[44,-13],[50,-15],[47,-25],[43,-22]],
  [[130,31],[136,34],[141,38],[142,45],[140,41],[135,35]],
  [[95,5],[105,-6],[115,-8],[120,-9],[110,-3],[103,0]],
  [[110,0],[118,7],[119,1],[116,-4],[110,-3]],
  [[166,-46],[174,-41],[178,-37],[172,-41]],
];
function earthTexture() {
  const W = 2048, H = 1024, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0d2a4a'); g.addColorStop(0.5, '#0a3a66'); g.addColorStop(1, '#0d2a4a');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  const px = (lon, lat) => [(lon + 180) / 360 * W, (90 - lat) / 180 * H];
  x.fillStyle = '#3f6b3a'; x.strokeStyle = '#a9c48a'; x.lineWidth = 2;
  for (const poly of LAND) { x.beginPath(); poly.forEach(([lo, la], i) => { const [a, b] = px(lo, la); i ? x.lineTo(a, b) : x.moveTo(a, b); }); x.closePath(); x.fill(); x.stroke(); }
  x.fillStyle = '#e8eef2'; x.fillRect(0, px(0, -66)[1], W, H); x.fillRect(0, 0, W, px(0, 82)[1]);
  let s = 3; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 9000; i++) { x.fillStyle = `rgba(0,0,0,${rnd() * 0.08})`; x.fillRect(rnd() * W, rnd() * H, 3, 3); }
  x.strokeStyle = 'rgba(200,230,255,.13)'; x.lineWidth = 1.5;
  for (let lo = -180; lo <= 180; lo += 30) { x.beginPath(); x.moveTo(px(lo, 0)[0], 0); x.lineTo(px(lo, 0)[0], H); x.stroke(); }
  for (let la = -60; la <= 60; la += 30) { x.beginPath(); x.moveTo(0, px(0, la)[1]); x.lineTo(W, px(0, la)[1]); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

export async function create(canvas, { params, mode }) {
  const R = renderer(THREE, canvas, { clear: 0x01030a });
  R.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene(); scene.add(stars(THREE, 2200, 90, 0xffffff, 0.16));
  const cam = new THREE.PerspectiveCamera(40, 1, 0.05, 400);
  const ctl = orbit(cam, { radius: mode === 'poster' ? 8.2 : mode === 'embed' ? 10 : 9.2, phi: 1.05, theta: 0.5, auto: mode === 'lab' ? 0.03 : 0.05, min: 3, max: 30 });
  const P = { speed: 2, exag: 1, sun: 1, site: 0, ...params };
  let simT = Date.now();
  if (mode === 'poster') { // nearest spring tide (full Moon) ahead, for a strong bulge
    for (let i = 0; i < 40 * 24; i++) { const e = bodies(new Date(simT)).elong; if (Math.abs(e - 180) < 0.6) break; simT += 3600e3; }
  }
  scene.add(new THREE.AmbientLight(0x7799bb, 0.6));
  const sunL = new THREE.DirectionalLight(0xfff2dd, 3.0); scene.add(sunL);
  const sunGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(THREE, 'rgba(255,240,200,1)', 'rgba(255,190,90,0)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  sunGlow.scale.setScalar(9); scene.add(sunGlow);
  // solid Earth: tilt group (obliquity) → spin group (GMST)
  const tilt = new THREE.Group(); tilt.rotation.x = -23.44 * rad; scene.add(tilt);
  const spin = new THREE.Group(); tilt.add(spin);
  const earth = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 48), new THREE.MeshStandardMaterial({ map: earthTexture(), roughness: 0.9 }));
  spin.add(earth);
  const axis = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 2.7, 6), new THREE.MeshBasicMaterial({ color: 0x8fb3d9, transparent: true, opacity: 0.5 }));
  tilt.add(axis);
  const marker = new THREE.Group(); spin.add(marker);
  const pin = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.16, 12), new THREE.MeshBasicMaterial({ color: 0xffd54a }));
  pin.rotation.x = Math.PI; pin.position.y = 0.08; marker.add(pin);
  const pinGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(THREE, 'rgba(255,220,90,1)', 'rgba(255,200,60,0)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  pinGlow.scale.setScalar(0.35); pinGlow.position.y = 0.18; marker.add(pinGlow);
  function placeSite() {
    const s = SITES[((P.site | 0) % SITES.length + SITES.length) % SITES.length];
    const v = new THREE.Vector3(Math.cos(s.lat * rad) * Math.cos(s.lon * rad), Math.sin(s.lat * rad), -Math.cos(s.lat * rad) * Math.sin(s.lon * rad));
    marker.position.copy(v); marker.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v); return s;
  }
  let site = placeSite();
  // ocean shell (stays in the inertial frame; bulges follow Moon and Sun)
  const shellG = new THREE.SphereGeometry(1, 128, 64); const base = shellG.attributes.position.array.slice();
  const col = new Float32Array(base.length); shellG.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const shell = new THREE.Mesh(shellG, new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: 0.62, roughness: 0.25, metalness: 0.1, depthWrite: false }));
  scene.add(shell);
  // Moon
  const moon = new THREE.Mesh(new THREE.SphereGeometry(0.27, 48, 24), new THREE.MeshStandardMaterial({ color: 0xbdb7ae, roughness: 1 }));
  scene.add(moon);
  const ringPts = []; for (let i = 0; i <= 128; i++) { const a = i / 128 * Math.PI * 2; ringPts.push(new THREE.Vector3(Math.cos(a) * 6, 0, Math.sin(a) * 6)); }
  scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(ringPts), new THREE.LineBasicMaterial({ color: 0x3a5a80, transparent: true, opacity: 0.4 })));
  const tieG = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
  const tie = new THREE.Line(tieG, new THREE.LineDashedMaterial({ color: 0x9ec5ff, dashSize: 0.12, gapSize: 0.1, transparent: true, opacity: 0.5 })); scene.add(tie);

  let mHat = new THREE.Vector3(1, 0, 0), sHat = new THREE.Vector3(-1, 0, 0), kM = 1, kS = 1, B = null;
  function state(t) {
    const b = bodies(new Date(t));
    return { b, m: eclVec(b.lonMoon, b.latMoon), s: eclVec(b.lonSun, 0), kM: Math.pow(385001 / b.dist, 3), kS: Math.pow(1 / b.sunDist, 3) };
  }
  // equilibrium tide (metres) at a world-space unit vector
  const etaAt = (v, st) => AMP_MOON * st.kM * P2(v.dot(st.m)) + (P.sun ? AMP_SUN * st.kS * P2(v.dot(st.s)) : 0);
  function siteVec(t) { // marker direction in world space at time t
    const b = bodies(new Date(t)); const s = site;
    const v = new THREE.Vector3(Math.cos(s.lat * rad) * Math.cos(s.lon * rad), Math.sin(s.lat * rad), -Math.cos(s.lat * rad) * Math.sin(s.lon * rad));
    v.applyAxisAngle(new THREE.Vector3(0, 1, 0), b.gmst * rad).applyAxisAngle(new THREE.Vector3(1, 0, 0), -23.44 * rad); return v;
  }
  const tmp = new THREE.Vector3(), cLow = new THREE.Color(0x0b3d7a), cMid = new THREE.Color(0x2a8fd0), cHigh = new THREE.Color(0xbff6ff);
  function update() {
    const st = state(simT); B = st.b; mHat = st.m; sHat = st.s; kM = st.kM; kS = st.kS;
    spin.rotation.y = B.gmst * rad;
    moon.position.copy(mHat).multiplyScalar(6 * B.dist / 385001);
    sunL.position.copy(sHat).multiplyScalar(30); sunGlow.position.copy(sHat).multiplyScalar(60);
    tieG.attributes.position.setXYZ(1, moon.position.x, moon.position.y, moon.position.z); tieG.attributes.position.needsUpdate = true; tie.computeLineDistances();
    const p = shellG.attributes.position.array, k = 0.36 * P.exag / 0.54;
    for (let i = 0; i < p.length; i += 3) {
      tmp.set(base[i], base[i + 1], base[i + 2]);
      const h = etaAt(tmp, st), r = 1.012 + Math.max(-0.3, h * k);
      p[i] = base[i] * r; p[i + 1] = base[i + 1] * r; p[i + 2] = base[i + 2] * r;
      const u = Math.min(1, Math.max(0, (h + 0.27) / 0.8));
      const c = u < 0.5 ? cLow.clone().lerp(cMid, u * 2) : cMid.clone().lerp(cHigh, (u - 0.5) * 2);
      col[i] = c.r; col[i + 1] = c.g; col[i + 2] = c.b;
    }
    shellG.attributes.position.needsUpdate = true; shellG.attributes.color.needsUpdate = true; shellG.computeVertexNormals();
  }
  update();
  { // start with a side view of the bulges, leaning toward the sunlit side
    let c = new THREE.Vector3(-mHat.z, 0, mHat.x).normalize(); if (c.dot(sHat) < 0) c.negate();
    c.lerp(new THREE.Vector3(sHat.x, 0, sHat.z).normalize(), 0.5).normalize();
    ctl.state.theta = Math.atan2(c.x, c.z);
  }
  function siteEta(t) { const st = state(t); return etaAt(siteVec(t), st); }
  function nextHigh() {
    let prev = siteEta(simT), t = simT, rising = siteEta(simT + 6e5) > prev;
    for (let i = 1; i < 26 * 6; i++) {
      const tt = simT + i * 6e5, e = siteEta(tt);
      if (rising && e < prev) return (t - simT) / 3600e3;
      if (!rising && e > prev) rising = true;
      prev = e; t = tt;
    }
    return NaN;
  }
  function jumpTo(targetElong) {
    let t = simT + 6 * 3600e3;
    for (let i = 0; i < 35 * 24 * 2; i++) { const e = bodies(new Date(t)).elong; let d = ((targetElong - e) % 360 + 360) % 360; if (d < 0.3 || d > 359.7) break; t += 1800e3; }
    simT = t;
  }
  return {
    resize(w, h, dpr) { R.setPixelRatio(dpr); R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); },
    set(k, v) { P[k] = v; if (k === 'site') site = placeSite(); },
    action(a) {
      if (a === 'now') simT = Date.now();
      if (a === 'spring') { const e = bodies(new Date(simT)).elong; jumpTo(e < 180 ? 180 : 0); }
      if (a === 'neap') { const e = bodies(new Date(simT)).elong; jumpTo(e < 90 ? 90 : e < 270 ? 270 : 90); }
      if (a === 'site') { P.site = ((P.site | 0) + 1) % SITES.length; site = placeSite(); }
    },
    pointer: (x, y, d, k) => ctl.pointer(x, y, d, k), wheel: (dy) => ctl.wheel(dy),
    frame(t, dt) {
      if (mode !== 'poster') simT += dt * P.speed * 3600e3;
      update(); ctl.update(dt); R.render(scene, cam);
    },
    readouts() {
      const e = B.elong, q = Math.abs(Math.cos(e * rad));
      const kind = q > 0.85 ? 'Spring tides' : q < 0.3 ? 'Neap tides' : (Math.cos(2 * e * rad) > 0 ? 'Toward spring' : 'Toward neap');
      const ratio = Math.hypot(AMP_MOON * kM + (P.sun ? AMP_SUN * kS * Math.cos(2 * e * rad) : 0), P.sun ? AMP_SUN * kS * Math.sin(2 * e * rad) : 0) / (AMP_MOON * kM);
      const nh = nextHigh(), d = new Date(simT);
      const phase = e < 6 || e > 354 ? 'New Moon' : e < 84 ? 'Waxing crescent' : e < 96 ? 'First quarter' : e < 174 ? 'Waxing gibbous' : e < 186 ? 'Full Moon' : e < 264 ? 'Waning gibbous' : e < 276 ? 'Last quarter' : 'Waning crescent';
      return [
        ['Simulated time (UTC)', d.toISOString().slice(0, 16).replace('T', ' ')],
        ['Moon', phase],
        ['Tide strength', `${kind} · ×${ratio.toFixed(2)}`],
        ['Moon distance', Math.round(B.dist).toLocaleString('en-US') + ' km'],
        ['Site', site.name],
        ['Equilibrium tide here', `${(siteEta(simT) * 100).toFixed(1)} cm`],
        ['Next high water', isNaN(nh) ? '—' : `in ${nh.toFixed(1)} h`],
      ];
    },
  };
}
