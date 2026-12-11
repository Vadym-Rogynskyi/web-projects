// The 3-sphere, seen the way Flatlanders would see a ball: one slice at a time. A hyperplane w = h cuts the unit
// 3-sphere in an ordinary sphere of radius √(1−h²). The panel plots the volume of the unit n-ball,
// V_n = π^{n/2} / Γ(n/2+1), which peaks at n = 5 and then shrinks toward zero.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { panel } from '../kit/chart.js';
const gammaHalf = (n) => { // Γ(n/2 + 1)
  let k = n / 2 + 1, r = 1; if (Number.isInteger(k)) { for (let i = 2; i < k; i++) r *= i; return r; } r = Math.sqrt(Math.PI); for (let x = 0.5; x < k - 0.01; x += 1) r *= x; return r;
};
const Vn = (n) => Math.pow(Math.PI, n / 2) / gammaHalf(n), Sn = (n) => n * Vn(n);
export async function create(canvas, { params, mode }) {
  const P = { h: 0, speed: 0.35, dim: 4, ...params };
  const st = stage(canvas, mode, { clear: 0x05070d, starsN: 700, starsR: 220, cam: { radius: 17, posterRadius: 14, phi: 1.2, theta: 0.3, auto: 0.03 }, hemi: [0xdfe8ff, 0x202040, 1.0], sun: [0xffffff, 1.6, 10, 14, 10] });
  const { scene } = st; const R = 4;
  const ball = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 40), new THREE.MeshStandardMaterial({ color: 0x5ac8ff, roughness: 0.25, metalness: 0.1, transparent: true, opacity: 0.85 })); scene.add(ball);
  const wire = new THREE.LineSegments(new THREE.WireframeGeometry(new THREE.SphereGeometry(1.002, 24, 14)), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.18 })); ball.add(wire);
  const ghosts = []; for (let i = -4; i <= 4; i++) { const hh = i / 5, r = Math.sqrt(1 - hh * hh) * R; const g = new THREE.Mesh(new THREE.TorusGeometry(r, 0.025, 6, 96), new THREE.MeshBasicMaterial({ color: new THREE.Color().setHSL(0.6 - 0.1 * hh, 0.7, 0.6), transparent: true, opacity: 0.35 })); g.rotation.x = Math.PI / 2; g.position.y = -6.2; g.position.x = hh * 5; g.rotation.y = 0; ghosts.push(g); scene.add(g); }
  const marker = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.6, 12), new THREE.MeshBasicMaterial({ color: 0xffd23a })); marker.rotation.z = Math.PI; scene.add(marker);
  const axis = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.04, 0.04), new THREE.MeshBasicMaterial({ color: 0x8090b0 })); axis.position.y = -6.2; scene.add(axis);
  const pn = panel(3.0, 1.85, 640); scene.add(st.cam); st.cam.add(pn); pn.position.set(2.9, 1.75, -7.5);
  function chart() {
    const g = pn.ctx, W = pn.cw, H = pn.ch; g.clearRect(0, 0, W, H); g.fillStyle = 'rgba(8,12,24,0.78)'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#dfe6ff'; g.font = '600 26px Inter, sans-serif'; g.fillText('Volume of the unit n-ball', 22, 38);
    const mx = 5.4, n0 = 1, n1 = 15, bw = (W - 60) / (n1 - n0 + 1); const d = Math.round(P.dim);
    for (let n = n0; n <= n1; n++) { const v = Vn(n), h = v / mx * (H - 110), x = 40 + (n - n0) * bw; g.fillStyle = n === d ? '#ffd23a' : n === 5 ? '#ff8a5a' : '#5ac8ff'; g.fillRect(x, H - 50 - h, bw - 6, h); g.fillStyle = '#9aa6c8'; g.font = '500 17px Inter, sans-serif'; g.fillText(String(n), x + bw / 2 - 8, H - 24); }
    g.fillStyle = '#ffd23a'; g.font = '600 20px Inter, sans-serif'; g.fillText(`n = ${d}:  V = ${Vn(d).toFixed(3)}`, 22, 68); pn.refresh();
  }
  let T = mode === 'poster' ? 0.6 : 0, lastD = -1;
  function draw() { const r = Math.sqrt(Math.max(0, 1 - P.h * P.h)) * R; ball.scale.setScalar(Math.max(0.001, r)); ball.visible = r > 0.01; ball.material.color.setHSL(0.6 - 0.1 * P.h, 0.75, 0.6); marker.position.set(P.h * 5, -5.5, 0); if (Math.round(P.dim) !== lastD) { lastD = Math.round(P.dim); chart(); } }
  if (mode === 'poster') P.h = 0.35; draw();
  return sim({ st, P, step(dt) { if (mode !== 'poster' && P.speed > 0) { T += dt * P.speed; P.h = Math.sin(T); } draw(); },
    action(a) { if (a === 'play') P.speed = 0.35; if (a === 'pause') P.speed = 0; if (a === 'equator') { P.speed = 0; P.h = 0; } if (a === 'peak') P.dim = 5; if (a === 'high') P.dim = 12; },
    readouts: () => { const r = Math.sqrt(Math.max(0, 1 - P.h * P.h)); return [['Slice at w', fmt(P.h, 2)], ['Slice radius √(1−w²)', fmt(r, 3)], ['Slice volume (4/3)πr³', fmt(4 / 3 * Math.PI * r ** 3, 3)], ['3-sphere surface 2π²', fmt(2 * Math.PI ** 2, 3)], ['4-ball volume π²/2', fmt(Math.PI ** 2 / 2, 3)], [`Unit ${Math.round(P.dim)}-ball volume`, fmt(Vn(Math.round(P.dim)), 4)]]; } });
}
