// Shadow Clock — a horizontal sundial lit by the Sun's real position (NOAA solar equations).
import * as THREE from 'three';
import { orbit, renderer } from '../kit/orbit.js';

const R2D = 180 / Math.PI, D2R = Math.PI / 180;
export function solar(date, lat, lon) {
  const jd = date.getTime() / 86400000 + 2440587.5, T = (jd - 2451545) / 36525;
  const L0 = ((280.46646 + T * (36000.76983 + T * 0.0003032)) % 360 + 360) % 360;
  const M = 357.52911 + T * (35999.05029 - 0.0001537 * T);
  const e = 0.016708634 - T * (0.000042037 + 0.0000001267 * T);
  const C = Math.sin(M * D2R) * (1.914602 - T * (0.004817 + 0.000014 * T)) + Math.sin(2 * M * D2R) * (0.019993 - 0.000101 * T) + Math.sin(3 * M * D2R) * 0.000289;
  const om = 125.04 - 1934.136 * T, lam = L0 + C - 0.00569 - 0.00478 * Math.sin(om * D2R);
  const eps0 = 23 + (26 + (21.448 - T * (46.815 + T * (0.00059 - T * 0.001813))) / 60) / 60, eps = eps0 + 0.00256 * Math.cos(om * D2R);
  const decl = Math.asin(Math.sin(eps * D2R) * Math.sin(lam * D2R)) * R2D;
  const y = Math.tan(eps * D2R / 2) ** 2;
  const eot = 4 * R2D * (y * Math.sin(2 * L0 * D2R) - 2 * e * Math.sin(M * D2R) + 4 * e * y * Math.sin(M * D2R) * Math.cos(2 * L0 * D2R) - 0.5 * y * y * Math.sin(4 * L0 * D2R) - 1.25 * e * e * Math.sin(2 * M * D2R));
  const utcMin = date.getUTCHours() * 60 + date.getUTCMinutes() + date.getUTCSeconds() / 60;
  const tst = ((utcMin + eot + 4 * lon) % 1440 + 1440) % 1440;
  const ha = tst / 4 - 180;
  const cz = Math.sin(lat * D2R) * Math.sin(decl * D2R) + Math.cos(lat * D2R) * Math.cos(decl * D2R) * Math.cos(ha * D2R);
  const alt = 90 - Math.acos(Math.max(-1, Math.min(1, cz))) * R2D;
  let az = Math.atan2(Math.sin(ha * D2R), Math.cos(ha * D2R) * Math.sin(lat * D2R) - Math.tan(decl * D2R) * Math.cos(lat * D2R)) * R2D + 180;
  az = (az + 360) % 360;
  const cosH0 = Math.cos(90.833 * D2R) / (Math.cos(lat * D2R) * Math.cos(decl * D2R)) - Math.tan(lat * D2R) * Math.tan(decl * D2R);
  const noonUtc = 720 - 4 * lon - eot;
  const day0 = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
  const h0 = Math.abs(cosH0) <= 1 ? Math.acos(cosH0) * R2D : null;
  return { alt, az, decl, eot, tst, noon: new Date(day0 + noonUtc * 60000), rise: h0 === null ? null : new Date(day0 + (noonUtc - 4 * h0) * 60000), set: h0 === null ? null : new Date(day0 + (noonUtc + 4 * h0) * 60000), dayLen: h0 === null ? (cosH0 < -1 ? 24 : 0) : (8 * h0) / 60 };
}

function label(text, color = '#3b2a17') {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const x = c.getContext('2d');
  x.font = '600 64px Georgia, serif'; x.fillStyle = color; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false })); s.scale.setScalar(0.5); return s;
}

export async function create(canvas, { params, mode }) {
  const R = renderer(THREE, canvas);
  R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
  R.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(40, 1, 0.1, 200);
  const ctl = orbit(cam, { radius: mode === 'embed' ? 12 : 11, phi: 0.72, theta: 0.15, target: [0, 0.6, -0.3], auto: 0.04 });
  const P = { ...params };
  // ground
  const ground = new THREE.Mesh(new THREE.CircleGeometry(40, 64), new THREE.MeshStandardMaterial({ color: 0x8aa06a, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  // pedestal + dial
  const stone = new THREE.MeshStandardMaterial({ color: 0xd9ccb4, roughness: 0.85 });
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.6, 0.9, 64), stone); ped.position.y = 0.45; ped.castShadow = ped.receiveShadow = true; scene.add(ped);
  const dial = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.5, 0.12, 96), new THREE.MeshStandardMaterial({ color: 0xe0bd78, roughness: 0.45, metalness: 0.18 }));
  dial.position.y = 0.96; dial.receiveShadow = true; scene.add(dial);
  const dialTop = 1.025;
  const lines = new THREE.Group(); scene.add(lines);
  const gnomonMat = new THREE.MeshStandardMaterial({ color: 0x7a5426, roughness: 0.4, metalness: 0.3, side: THREE.DoubleSide });
  let gnomon;
  function buildDial(lat) {
    lines.clear(); if (gnomon) scene.remove(gnomon);
    const pts = []; const L = Math.abs(lat) * D2R, hemi = lat >= 0 ? 1 : -1;
    for (let h = 6; h <= 18; h++) {
      const th = Math.atan2(Math.sin(L) * Math.tan((h - 12) * 15 * D2R), 1) * (h < 6 || h > 18 ? 1 : 1);
      let ang = Math.abs(h - 12) === 6 ? Math.sign(h - 12) * Math.PI / 2 : th;
      const dir = [Math.sin(ang), -Math.cos(ang) * hemi]; // afternoon shadows fall east; noon shadow points poleward
      pts.push(0, dialTop, 0, dir[0] * 2.2, dialTop, dir[1] * 2.2);
      const lab = label(String(h > 12 ? h - 12 : h)); lab.position.set(dir[0] * 2.38, dialTop + 0.05, dir[1] * 2.38); lines.add(lab);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    lines.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0x3b2a17 })));
    const n = label(lat >= 0 ? 'N' : 'S', '#7a1f12'); n.position.set(0, dialTop + 0.05, -2.75 * hemi); lines.add(n);
    // gnomon: right triangle, style angle = latitude, pointing to the celestial pole
    const len = 1.9, hgt = Math.tan(L) * len;
    const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(len, 0); sh.lineTo(0, Math.min(hgt, 3)); sh.closePath();
    gnomon = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.06, bevelEnabled: false }), gnomonMat);
    // low end at the dial centre, rising toward the pole: shape +x → world toward the equator
    gnomon.rotation.y = hemi > 0 ? -Math.PI / 2 : Math.PI / 2;
    gnomon.position.set(0.03 * hemi, dialTop, -len * hemi);
    gnomon.castShadow = true; scene.add(gnomon);
  }
  buildDial(P.lat);
  // sun & sky
  const sunLight = new THREE.DirectionalLight(0xfff1d6, 4); sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048); Object.assign(sunLight.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 60 }); sunLight.shadow.bias = -0.0002; sunLight.shadow.normalBias = 0.02;
  scene.add(sunLight, sunLight.target);
  const hemi = new THREE.HemisphereLight(0xbfd8ff, 0x5a6a3a, 0.45); scene.add(hemi);
  const sunBall = new THREE.Mesh(new THREE.SphereGeometry(1.2, 32, 16), new THREE.MeshBasicMaterial({ color: 0xfff3c4 })); scene.add(sunBall);
  // trees / markers on horizon for depth
  for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2, r = 16 + Math.random() * 10; const t = new THREE.Mesh(new THREE.ConeGeometry(0.8 + Math.random() * 0.6, 2.5 + Math.random() * 2.5, 8), new THREE.MeshStandardMaterial({ color: 0x3f5a2e, roughness: 1 })); t.position.set(Math.cos(a) * r, 1.4, Math.sin(a) * r); t.castShadow = true; scene.add(t); }
  const skyDay = new THREE.Color(0x8ec5ff), skyDusk = new THREE.Color(0xff9a62), skyNight = new THREE.Color(0x0a1022), sky = new THREE.Color();
  let simTime = Date.now() + P.days * 86400000;
  if (mode === 'poster') { const d = new Date(); d.setHours(15, 20, 0, 0); simTime = d.getTime() + 0; }
  let sp = solar(new Date(simTime), P.lat, P.lon);
  return {
    resize(w, h, dpr) { R.setPixelRatio(dpr); R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); },
    set(k, v) { P[k] = v; if (k === 'lat') buildDial(v); if (k === 'days') simTime = Date.now() + v * 86400000; },
    action(a) { if (a === 'now') { simTime = Date.now(); P.lapse = 0; } if (a === 'noon') { simTime = sp.noon.getTime(); P.lapse = 0; } if (a === 'solstice') { const y = new Date(simTime).getFullYear(); simTime = Date.UTC(y, 5, 21, 17, 0); } },
    pointer: (x, y, d, k) => ctl.pointer(x, y, d, k), wheel: (dy) => ctl.wheel(dy),
    frame(t, dt) {
      simTime += dt * 1000 * (1 + P.lapse * 3600);
      sp = solar(new Date(simTime), P.lat, P.lon);
      const alt = sp.alt * D2R, az = sp.az * D2R;
      const dir = new THREE.Vector3(Math.sin(az) * Math.cos(alt), Math.sin(alt), -Math.cos(az) * Math.cos(alt));
      sunLight.position.copy(dir).multiplyScalar(30); sunBall.position.copy(dir).multiplyScalar(60);
      sunBall.visible = sp.alt > -2;
      const day = Math.max(0, Math.min(1, (sp.alt + 4) / 14));
      sunLight.intensity = Math.max(0, Math.min(4.2, (sp.alt + 1) / 8 * 4.2));
      sky.copy(skyNight).lerp(skyDusk, Math.min(1, day * 1.6)).lerp(skyDay, Math.max(0, (sp.alt - 6) / 20));
      scene.background = sky; hemi.intensity = 0.15 + day * 0.55;
      ctl.update(dt); R.render(scene, cam);
    },
    readouts: () => {
      const tf = (d) => d ? d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }) : '—';
      const sundial = Math.floor(sp.tst / 60) + ':' + String(Math.floor(sp.tst % 60)).padStart(2, '0');
      return [
        ['Clock time', new Date(simTime).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })], ['Sundial time', sp.alt > 0 ? sundial : 'Night'],
        ['Sun altitude', sp.alt.toFixed(1) + '°'], ['Azimuth', sp.az.toFixed(1) + '°'],
        ['Sunrise', tf(sp.rise)], ['Sunset', tf(sp.set)],
        ['Day length', Math.floor(sp.dayLen) + 'h ' + Math.round((sp.dayLen % 1) * 60) + 'm'], ['Equation of time', (sp.eot >= 0 ? '+' : '') + sp.eot.toFixed(1) + ' min'],
      ];
    },
  };
}
