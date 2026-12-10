// Map Projections — peel the globe flat. Every flat map must stretch something: Mercator keeps angles but
// blows up the poles (Greenland looks as big as Africa, which is 14 times larger), equal-area maps keep size but
// bend shapes. The red circles are identical on the globe (Tissot's indicatrix); watch how each map distorts them.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { mapCanvas } from '../kit/geo.js';
const NAMES = ['Equirectangular', 'Mercator', 'Lambert equal-area', 'Sinusoidal', 'Mollweide'];
function proj(k, lo, la) { const l = lo * Math.PI / 180, f = la * Math.PI / 180;
  if (k === 0) return [l, f]; if (k === 1) { const fc = Math.max(-1.45, Math.min(1.45, f)); return [l, Math.log(Math.tan(Math.PI / 4 + fc / 2))]; } if (k === 2) return [l, Math.sin(f)]; if (k === 3) return [l * Math.cos(f), f];
  let t = f; for (let i = 0; i < 12; i++) { const d = (2 * t + Math.sin(2 * t) - Math.PI * Math.sin(f)) / (2 + 2 * Math.cos(2 * t) + 1e-9); t -= d; } return [2 * Math.SQRT2 / Math.PI * l * Math.cos(t), Math.SQRT2 * Math.sin(t)]; }
export async function create(canvas, { params, mode }) {
  const P = { proj: 1, unroll: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x070a12, cam: { radius: 11.5, posterRadius: 9.5, phi: 1.45, theta: 0, auto: 0.0, min: 3 }, hemi: [0xffffff, 0x404050, 1.6], sun: [0xffffff, 0.6, 5, 5, 10] });
  const { scene } = st; const c = mapCanvas(2048, 1024, { ocean: '#123a5e', land: '#d8c48a', coast: '#5a4a2a', grid: 'rgba(255,255,255,0.25)' }); const g = c.getContext('2d');
  g.strokeStyle = '#ff3b4a'; g.fillStyle = 'rgba(255,59,74,0.22)'; g.lineWidth = 3; for (let la = -75; la <= 75; la += 30) for (let lo = -165; lo <= 165; lo += 30) { const r = 6; g.beginPath(); for (let a = 0; a <= 64; a++) { const th = a / 64 * Math.PI * 2; const y = la + r * Math.sin(th), x = lo + r * Math.cos(th) / Math.cos(la * Math.PI / 180); const X = (x + 180) / 360 * 2048, Y = (90 - y) / 180 * 1024; a ? g.lineTo(X, Y) : g.moveTo(X, Y); } g.fill(); g.stroke(); }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const SX = 180, SY = 90; const geo = new THREE.PlaneGeometry(1, 1, SX, SY); const pos = geo.attributes.position; const sph = new Float32Array(pos.count * 3), flat = new Float32Array(pos.count * 3), ll2 = [];
  for (let i = 0; i < pos.count; i++) { const u = (i % (SX + 1)) / SX, v = Math.floor(i / (SX + 1)) / SY; const lo = -180 + u * 360, la = 90 - v * 180; ll2.push([lo, la]); const p = (90 - la) * Math.PI / 180, t = (lo + 180) * Math.PI / 180; const R = 2.2; sph.set([-R * Math.sin(p) * Math.cos(t), R * Math.cos(p), R * Math.sin(p) * Math.sin(t)], i * 3); }
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide, roughness: 0.85 })); mesh.frustumCulled = false; scene.add(mesh);
  function setFlat() { const k = Math.round(P.proj); const S = k === 4 ? 1.15 : 1.25; for (let i = 0; i < pos.count; i++) { const [x, y] = proj(k, ll2[i][0], ll2[i][1]); flat.set([x * S, y * S, 0], i * 3); } }
  let u = P.unroll; setFlat();
  function apply() { const e = u * u * (3 - 2 * u); for (let i = 0; i < pos.count; i++) { const k = i * 3; const s = [sph[k], sph[k + 1], sph[k + 2]]; // rotate sphere so lon 0 faces camera (+z)
      const sx = -s[2] * 0 + s[0], sz = s[2]; const rx = -sz, rz = sx; // rotate 90° about y so lon 0 → +z
      pos.setXYZ(i, rx + (flat[k] - rx) * e, s[1] + (flat[k + 1] - s[1]) * e, rz + (flat[k + 2] + 0.0 - rz) * e); }
    pos.needsUpdate = true; geo.computeVertexNormals(); }
  apply();
  return sim({ st, P, set(k) { if (k === 'proj') setFlat(); apply(); },
    step(dt) { const tgt = P.unroll; if (Math.abs(u - tgt) > 1e-3) { u += Math.sign(tgt - u) * Math.min(Math.abs(tgt - u), dt * 0.6); apply(); } },
    action(a) { if (a === 'globe') P.unroll = 0; if (a === 'flat') P.unroll = 1; const m = { mercator: 1, equal: 2, mollweide: 4, plate: 0 }[a]; if (m !== undefined) { P.proj = m; P.unroll = 1; setFlat(); apply(); } },
    readouts: () => { const k = Math.round(P.proj), mer = k === 1; return [['Projection', NAMES[k]], ['Keeps', ['distances along meridians', 'angles and local shapes (conformal)', 'areas', 'areas', 'areas'][k]], ['Greenland vs Africa (real area)', '2.17 vs 30.4 million km² (1 : 14)'], ['Area stretch at 70°N', mer ? fmt(1 / Math.cos(70 * Math.PI / 180) ** 2, 1) + '×' : k === 0 ? fmt(1 / Math.cos(70 * Math.PI / 180), 1) + '×' : '1× (equal-area)'], ['View', u > 0.98 ? 'flat map' : u < 0.02 ? 'globe' : 'unrolling…']]; } });
}
