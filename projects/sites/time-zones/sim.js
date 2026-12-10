// Time Zones — the Earth right now: the day/night line is computed from today's date and time (the Sun's
// declination and the hour angle), and 24 one-hour bands slice the globe. City clocks show standard time
// (no daylight saving). Scrub hours, speed up the day, or jump to a solstice to see the polar day and night.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { label } from '../kit/chart.js';
import { mapTexture, ll } from '../kit/geo.js';
const CITIES = [['London', -0.13, 51.5, 0], ['New York', -74, 40.7, -5], ['Los Angeles', -118.2, 34, -8], ['São Paulo', -46.6, -23.5, -3], ['Lagos', 3.4, 6.5, 1], ['Kyiv', 30.5, 50.45, 2], ['Moscow', 37.6, 55.75, 3], ['Dubai', 55.3, 25.2, 4], ['Delhi', 77.2, 28.6, 5.5], ['Beijing', 116.4, 39.9, 8], ['Tokyo', 139.7, 35.7, 9], ['Sydney', 151.2, -33.9, 10], ['Honolulu', -157.9, 21.3, -10]];
export async function create(canvas, { params, mode }) {
  const P = { offset: 0, speed: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x02030a, starsN: 2500, starsR: 400, cam: { radius: 4.2, posterRadius: 3.4, phi: 1.2, theta: 0.6, auto: 0.0, min: 1.6 }, hemi: false, sun: false });
  const { scene } = st;
  const sunDir = new THREE.Vector3(1, 0, 0);
  const mat = new THREE.ShaderMaterial({ uniforms: { map: { value: mapTexture({ ocean: '#0d3b66', land: '#4f8a4a', coast: '#9fd0a0', grid: 'rgba(255,255,255,0.12)' }) }, sun: { value: sunDir } },
    vertexShader: 'varying vec2 vUv; varying vec3 vN; void main(){ vUv=uv; vN=normalize((modelMatrix*vec4(normal,0.)).xyz); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'uniform sampler2D map; uniform vec3 sun; varying vec2 vUv; varying vec3 vN; void main(){ vec3 c=texture2D(map,vUv).rgb; float d=dot(normalize(vN),normalize(sun)); float day=smoothstep(-0.08,0.08,d); vec3 night=c*0.12+vec3(0.0,0.01,0.04); vec3 col=mix(night,c*(0.55+0.55*max(d,0.)),day); float tw=exp(-pow(d/0.06,2.))*0.35; col+=vec3(1.,0.45,0.15)*tw; gl_FragColor=vec4(col,1.); }' });
  const earth = new THREE.Mesh(new THREE.SphereGeometry(1, 128, 64), mat); scene.add(earth);
  const atm = new THREE.Mesh(new THREE.SphereGeometry(1.04, 64, 32), new THREE.MeshBasicMaterial({ color: 0x4a9aff, transparent: true, opacity: 0.08, side: THREE.BackSide })); scene.add(atm);
  const bands = new THREE.Group(); scene.add(bands); for (let k = 0; k < 24; k++) { const lon = -172.5 + k * 15; const pts = []; for (let la = -85; la <= 85; la += 5) pts.push(ll(lon, la, 1.003)); const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.35 })); bands.add(l); }
  const zl = []; for (let k = -11; k <= 12; k++) { const lb = label('', { size: 0.07, color: '#ffd27a' }); lb.position.copy(ll(k * 15, 62, 1.06)); scene.add(lb); zl.push([k, lb]); }
  const pins = CITIES.map(([n, lo, la, off]) => { const d = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff })); d.position.copy(ll(lo, la, 1.005)); scene.add(d); const lb = label('', { size: 0.06, color: '#ffffff', bg: 'rgba(0,0,0,0.45)' }); lb.position.copy(ll(lo, la, 1.1)); scene.add(lb); return { n, off, lb }; });
  const sunMark = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffe14a })); scene.add(sunMark);
  let sim0 = Date.now(), simT = Date.now(), dateJump = null;
  const pad = (n) => String(n).padStart(2, '0');
  function sunAt(ms) { const d = new Date(ms); const start = Date.UTC(d.getUTCFullYear(), 0, 1); const N = (ms - start) / 864e5; const decl = -23.44 * Math.cos(2 * Math.PI * (N + 10) / 365); const h = d.getUTCHours() + d.getUTCMinutes() / 60 + d.getUTCSeconds() / 3600; return [-15 * (h - 12), decl, d]; }
  function update() { const ms = simT + P.offset * 3.6e6; const [lon, dec, d] = sunAt(ms); sunDir.copy(ll(lon, dec, 1)); sunMark.position.copy(ll(lon, dec, 1.02));
    const h = d.getUTCHours() * 60 + d.getUTCMinutes(); pins.forEach((c) => { let m = (h + c.off * 60) % 1440; if (m < 0) m += 1440; c.lb.set(c.n + '  ' + pad(Math.floor(m / 60)) + ':' + pad(Math.floor(m % 60))); });
    zl.forEach(([k, lb]) => lb.set('UTC' + (k >= 0 ? '+' : '−') + Math.abs(k))); return [lon, dec, d]; }
  let info = update();
  { const v = ll(info[0] - 25, 0); st.ctl.state.theta = Math.atan2(v.x, v.z); }
  return sim({ st, P, set() { info = update(); },
    step(dt) { const sp = P.speed; simT += dt * 1000 * (sp <= 1 ? 1 : sp); info = update(); },
    action(a) { const y = new Date().getUTCFullYear(); if (a === 'now') { simT = Date.now(); P.offset = 0; } if (a === 'june') simT = Date.UTC(y, 5, 21, 12); if (a === 'december') simT = Date.UTC(y, 11, 21, 12); if (a === 'march') simT = Date.UTC(y, 2, 20, 12); if (a === 'fast') P.speed = 3600; info = update(); },
    readouts: () => { const [lon, dec, d] = info; return [['UTC time', d.toISOString().slice(0, 16).replace('T', ' ')], ['Sun overhead at', fmt(dec, 1) + '° lat, ' + fmt(lon, 1) + '° lon'], ['Midnight sun', dec > 0.5 ? 'north of ' + fmt(90 - dec, 1) + '°N' : dec < -0.5 ? 'south of ' + fmt(90 + dec, 1) + '°S' : 'none (equinox)'], ['Speed', P.speed <= 1 ? 'real time' : '1 hour per second']]; } });
}
