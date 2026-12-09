// Tree Rings — each year a tree adds a ring of wood: wide in good years, narrow in drought. Wood made in spring is
// pale, in late summer dark, so every year shows as a band. Dendrochronology matches these patterns across trees to
// date wood and reconstruct past climate. Here a random climate record grows a trunk you can read.
import { stage, sim, THREE, rand, fmt } from '../kit/stage.js';
export async function create(canvas, { params, mode }) {
  const P = { years: 120, drought: 0.15, seed: 3, ...params };
  const st = stage(canvas, mode, { clear: 0x14110c, sky: [[0, '#28201a'], [1, '#0a0806']], cam: { radius: 26, posterRadius: 19, phi: 0.75, theta: 0.5, target: [0, 1, 0], auto: 0.02 }, hemi: [0xfff2dc, 0x302418, 1], sun: [0xfff2dc, 1.4, 10, 25, 10] });
  const { scene } = st; let objs = [], widths = [];
  const cv = document.createElement('canvas'); cv.width = cv.height = 1024; const g = cv.getContext('2d'); const tex = new THREE.CanvasTexture(cv);
  const gc = document.createElement('canvas'); gc.width = 512; gc.height = 140; const gx = gc.getContext('2d'); const gt = new THREE.CanvasTexture(gc);
  function build() {
    objs.forEach((o) => scene.remove(o)); objs = []; const r = rand(Math.round(P.seed) * 977 + 1), n = Math.round(P.years); widths = [];
    for (let y = 0; y < n; y++) { const juvenile = 1.6 * Math.exp(-y / 25) + 0.6, dr = r() < P.drought ? 0.3 : 1, wet = 0.75 + 0.5 * r(); widths.push(juvenile * dr * wet); }
    const tot = widths.reduce((s, w) => s + w, 0), R = 6, sc = R / tot; g.fillStyle = '#3a2416'; g.fillRect(0, 0, 1024, 1024);
    let rr = 0; const cx = 512, cy = 512, px = 500 / R; widths.forEach((w, y) => { const r0 = rr * sc, r1 = (rr + w) * sc; rr += w; const ow = (u) => 1 + 0.06 * Math.sin(u * 3 + y * 0.05) + 0.04 * Math.sin(u * 5); const ring = (rad, col) => { g.beginPath(); for (let k = 0; k <= 180; k++) { const u = k / 180 * Math.PI * 2, R2 = rad * px * ow(u); k ? g.lineTo(cx + Math.cos(u) * R2, cy + Math.sin(u) * R2) : g.moveTo(cx + Math.cos(u) * R2, cy + Math.sin(u) * R2); } g.fillStyle = col; g.fill(); };
      ring(r1, widths[y] < 0.5 ? '#7a4a28' : '#8a5a32'); ring(r0 + (r1 - r0) * 0.75, '#e8c890'); });
    for (let y = widths.length - 1; y >= 0; y--); // rings painted outer last—repaint from outside in
    g.globalCompositeOperation = 'destination-over'; g.globalCompositeOperation = 'source-over';
    // repaint in correct order (outer first)
    rr = tot; g.fillStyle = '#3a2416'; g.fillRect(0, 0, 1024, 1024); for (let y = widths.length - 1; y >= 0; y--) { const r1 = rr * sc, r0 = (rr - widths[y]) * sc; rr -= widths[y]; const ow = (u) => 1 + 0.06 * Math.sin(u * 3 + y * 0.05) + 0.04 * Math.sin(u * 5); const ring = (rad, col) => { g.beginPath(); for (let k = 0; k <= 180; k++) { const u = k / 180 * Math.PI * 2, R2 = Math.max(0.5, rad * px * ow(u)); k ? g.lineTo(cx + Math.cos(u) * R2, cy + Math.sin(u) * R2) : g.moveTo(cx + Math.cos(u) * R2, cy + Math.sin(u) * R2); } g.fillStyle = col; g.fill(); }; ring(r1, '#5a3018'); ring(r0 + (r1 - r0) * 0.55, '#e6c88e'); }
    g.fillStyle = '#5a341c'; g.beginPath(); g.arc(cx, cy, 6, 0, 7); g.fill(); tex.needsUpdate = true;
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(R * 1.08, R * 1.15, 3, 96, 1), [new THREE.MeshStandardMaterial({ color: 0x4a3222, roughness: 1 }), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 }), new THREE.MeshStandardMaterial({ color: 0x3a2416 })]); trunk.position.y = 0; scene.add(trunk); objs.push(trunk);
    const bark = new THREE.Mesh(new THREE.TorusGeometry(R * 1.09, 0.25, 8, 96), new THREE.MeshStandardMaterial({ color: 0x3a2418, roughness: 1 })); bark.rotation.x = Math.PI / 2; bark.position.y = 1.5; scene.add(bark); objs.push(bark);
    gx.fillStyle = 'rgba(20,14,10,0.9)'; gx.fillRect(0, 0, 512, 140); gx.fillStyle = '#e8c890'; gx.font = '18px sans-serif'; gx.fillText('Ring width by year (oldest → newest)', 10, 22); widths.forEach((w, y) => { const h = w / 2.2 * 100; gx.fillStyle = w < 0.5 ? '#ff7a4a' : '#e8c890'; gx.fillRect(10 + y / n * 492, 132 - h, Math.max(1, 492 / n - 1), h); }); gt.needsUpdate = true;
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(14, 3.8), new THREE.MeshBasicMaterial({ map: gt, transparent: true, side: THREE.DoubleSide })); panel.position.set(0, 7, -8); scene.add(panel); objs.push(panel);
  }
  build();
  return sim({ st, P, set() { build(); },
    action(a) { if (a === 'new') { P.seed = Math.floor(Math.random() * 1000); build(); } if (a === 'dry') { P.drought = 0.4; build(); } if (a === 'wet') { P.drought = 0.02; build(); } },
    readouts: () => { const dry = widths.filter((w) => w < 0.5).length; return [['Age', widths.length + ' years'], ['Drought years (narrow, orange)', String(dry)], ['Widest ring', 'year ' + (widths.indexOf(Math.max(...widths)) + 1)], ['Pale band', 'earlywood (spring)'], ['Dark band', 'latewood (late summer)']]; } });
}
