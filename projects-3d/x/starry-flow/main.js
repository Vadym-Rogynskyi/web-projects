// Swirling skies painted by a flow field. Thousands of short brush strokes follow invisible eddies and lay down paint
// stroke by stroke — an homage to post-impressionist night skies, entirely procedural. Drag to stir a new whirlpool;
// tap to start a fresh canvas with a new palette.
import { world, THREE, say, stat } from '../kit/imm.js';
const W = world({ clear: 0x0b1530, ortho: true, tone: false });
const cv = document.createElement('canvas'); const g = cv.getContext('2d'); const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: tex })); W.scene.add(quad);
const PALS = [['#0b1a4a', '#1f3f8a', '#3a6ad0', '#9ec2f0', '#f2d36a', '#f8f0c0'], ['#2a0f2e', '#5a1f5a', '#c04a6a', '#f09a6a', '#f8d8a0', '#fff4e0'], ['#04201c', '#0f4a3a', '#2a8a6a', '#8ad0a0', '#e8f0b0', '#ffffff']]; let pi = 0;
let VX = []; const parts = []; let Wd, Hd;
function fresh() { Wd = cv.width = Math.min(1600, innerWidth * 1.2); Hd = cv.height = Math.round(Wd * innerHeight / innerWidth); g.fillStyle = PALS[pi][0]; g.fillRect(0, 0, Wd, Hd); VX = [[0.3, 0.35, 1, 0.18], [0.62, 0.3, -1, 0.14], [0.8, 0.7, 1, 0.12], [0.2, 0.75, -1, 0.1], [0.5, 0.55, 1, 0.08]].map(([x, y, s, r]) => ({ x: x * Wd, y: y * Hd, s, r: r * Wd })); parts.length = 0; for (let i = 0; i < 2600; i++) parts.push(spawn()); quad.scale.set(W.aspect, 1, 1); }
const spawn = () => ({ x: Math.random() * Wd, y: Math.random() * Hd, life: 40 + Math.random() * 80 });
function field(x, y) { let fx = 1.2, fy = 0.15 * Math.sin(x * 0.006 + y * 0.004); for (const v of VX) { const dx = x - v.x, dy = y - v.y, d2 = dx * dx + dy * dy, k = Math.exp(-d2 / (2 * v.r * v.r)); fx += -dy / v.r * 4 * k * v.s; fy += dx / v.r * 4 * k * v.s; } const m = Math.hypot(fx, fy) || 1; return [fx / m, fy / m]; }
function colorAt(x, y) { const P = PALS[pi]; let best = 1e9; for (const v of VX) best = Math.min(best, Math.hypot(x - v.x, y - v.y) / v.r); const band = y / Hd; let idx = best < 0.6 ? 5 : best < 1.2 ? 4 : best < 2 ? 3 : band < 0.5 ? 2 : 1; if (Math.random() < 0.25) idx = Math.max(1, idx - 1); return P[idx]; }
fresh(); W.on('resize', () => quad.scale.set(W.aspect, 1, 1));
W.on('tap', () => { pi = (pi + 1) % PALS.length; fresh(); }); W.on('move', (p) => { if (p.down && Math.random() < 0.08) VX.push({ x: (p.x * 0.5 + 0.5) * Wd, y: (0.5 - p.y * 0.5) * Hd, s: Math.random() < 0.5 ? 1 : -1, r: Wd * 0.07 }); if (VX.length > 14) VX.splice(5, 1); });
let strokes = 0; g.lineCap = 'round';
W.loop((dt) => { for (let n = 0; n < 2; n++) for (const p of parts) { const [fx, fy] = field(p.x, p.y); const L = 9; g.strokeStyle = colorAt(p.x, p.y); g.globalAlpha = 0.55; g.lineWidth = 2.4 + Math.random() * 2.2; g.beginPath(); g.moveTo(p.x, p.y); p.x += fx * L; p.y += fy * L; g.lineTo(p.x, p.y); g.stroke(); strokes++; if (--p.life < 0 || p.x < -10 || p.x > Wd + 10 || p.y < -10 || p.y > Hd + 10) Object.assign(p, spawn()); }
  g.globalAlpha = 1; tex.needsUpdate = true; say(['midnight blue palette', 'rose dusk palette', 'aurora green palette'][pi]); stat(`${strokes.toLocaleString()} strokes · ${VX.length} eddies`); }, 5, 1 / 20);
