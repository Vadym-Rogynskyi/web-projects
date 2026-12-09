// Seismic Waves — an earthquake sends P (push) and S (shake) waves through Earth. S waves cannot cross the liquid
// outer core, and P waves bend sharply at it, leaving shadow zones on the far side. That is how Inge Lehmann and
// others mapped the core. Mantle rays here are straight lines (real ones curve), so the shadow edge lands near
// 114° instead of the observed ~104°.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
export async function create(canvas, { params, mode }) {
  const P = { show: 2, rays: 40, speed: 1, ...params }; // show: 0 P, 1 S, 2 both
  const st = stage(canvas, mode, { clear: 0x05060c, cam: { radius: 26, posterRadius: 20, phi: 1.5707, theta: 0, auto: 0 }, hemi: [0xffffff, 0x202030, 1], sun: false, starsN: 1200, starsR: 120 });
  const { scene } = st; const R = 8, RC = R * 3480 / 6371, RI = R * 1220 / 6371;
  const disc = (r, col) => { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 128), new THREE.MeshBasicMaterial({ color: col })); scene.add(m); return m; };
  disc(R, 0x7a3a22).position.z = -0.03; disc(RC, 0xd88a2a).position.z = -0.02; disc(RI, 0xffe08a).position.z = -0.01;
  const rim = new THREE.Mesh(new THREE.RingGeometry(R, R + 0.15, 128), new THREE.MeshBasicMaterial({ color: 0x3a8a4a })); scene.add(rim);
  const VP = [13, 9, 11], VS = [7, 0, 3.5]; // km/s (mantle, outer core, inner core), simplified
  const quake = new THREE.Vector2(0, R);
  const star = new THREE.Mesh(new THREE.CircleGeometry(0.35, 5), new THREE.MeshBasicMaterial({ color: 0xffffff })); star.position.set(0, R, 0.05); scene.add(star);
  let rays = [], shP = 0, shS = 0;
  function trace(dir, wave) { // returns polyline + speeds per segment
    const pts = [quake.clone()], spd = []; let p = quake.clone(), d = dir.clone(), layer = 0, v = wave === 'P' ? VP : VS;
    for (let k = 0; k < 6; k++) { const rad = [R, RC, RI][layer], inner = layer < 2 ? [RC, RI][layer] : 0;
      const hit = (rr, inside) => { const b = p.dot(d), c = p.lengthSq() - rr * rr, disc2 = b * b - c; if (disc2 < 0) return null; const t1 = -b - Math.sqrt(disc2), t2 = -b + Math.sqrt(disc2); const t = inside ? (t1 > 1e-4 ? t1 : null) : (t2 > 1e-4 ? t2 : null); return t; };
      const tIn = inner ? hit(inner, true) : null, tOut = hit(rad, false);
      if (tIn !== null && (tOut === null || tIn < tOut)) { p = p.clone().addScaledVector(d, tIn); pts.push(p.clone()); spd.push(v[layer]); if (wave === 'S' && layer === 0) return { pts, spd, stopped: true }; const n = p.clone().normalize(), ci = -d.dot(n), ratio = v[layer + 1] / v[layer], s2 = ratio * Math.sqrt(1 - ci * ci); if (s2 >= 1) { d.addScaledVector(n, 2 * ci); continue; } const ct = Math.sqrt(1 - s2 * s2); d = d.clone().multiplyScalar(ratio).addScaledVector(n, ratio * ci - ct).normalize(); layer++; }
      else { p = p.clone().addScaledVector(d, tOut); pts.push(p.clone()); spd.push(v[layer]); if (layer === 0) return { pts, spd, stopped: false }; const n = p.clone().normalize().negate(), ci = -d.dot(n), ratio = v[layer - 1] / v[layer], s2 = ratio * Math.sqrt(1 - ci * ci); if (s2 >= 1) { d.addScaledVector(n, 2 * ci); continue; } const ct = Math.sqrt(1 - s2 * s2); d = d.clone().multiplyScalar(ratio).addScaledVector(n, ratio * ci - ct).normalize(); layer--; } }
    return { pts, spd, stopped: true };
  }
  function build() {
    rays.forEach((r) => { scene.remove(r.line, r.dot); }); rays = []; const n = Math.round(P.rays); let landP = [], landS = [];
    for (const wave of ['P', 'S']) { if (P.show === 0 && wave === 'S' || P.show === 1 && wave === 'P') continue;
      for (let i = 1; i < n; i++) { const a = -Math.PI / 2 + (i / n - 0.5) * Math.PI * 0.98, d = new THREE.Vector2(Math.cos(a), Math.sin(a)); const r = trace(d, wave); const end = r.pts[r.pts.length - 1]; if (!r.stopped) { const ang = Math.acos(Math.max(-1, Math.min(1, end.y / R))) * 180 / Math.PI; (wave === 'P' ? landP : landS).push(ang); }
        const pts3 = r.pts.map((q) => new THREE.Vector3(q.x, q.y, 0.02)); const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts3), new THREE.LineBasicMaterial({ color: wave === 'P' ? 0x5fd0ff : 0xff5c5c, transparent: true, opacity: 0.25 })); scene.add(line);
        const dot = new THREE.Mesh(new THREE.CircleGeometry(0.12, 8), new THREE.MeshBasicMaterial({ color: wave === 'P' ? 0x9fe8ff : 0xff9a9a })); scene.add(dot);
        const cum = [0]; for (let k = 0; k < r.spd.length; k++) cum.push(cum[k] + r.pts[k].distanceTo(r.pts[k + 1]) / R * 6371 / r.spd[k] / 60); rays.push({ line, dot, r, cum }); } }
    const gap = (arr) => { arr.sort((a, b) => a - b); let best = [0, 0]; for (let i = 1; i < arr.length; i++) if (arr[i] - arr[i - 1] > best[1] - best[0]) best = [arr[i - 1], arr[i]]; return best; };
    shP = landP.length ? gap(landP) : [0, 0]; shS = landS.length ? Math.max(...landS) : 0;
  }
  build(); let t = mode === 'poster' ? 12 : 0;
  function place() { const T = Math.max(...rays.map((r) => r.cum[r.cum.length - 1])); rays.forEach(({ dot, r, cum }) => { let k = cum.findIndex((c) => c > t); if (k < 0) { dot.visible = false; return; } dot.visible = true; k = Math.max(1, k); const f = (t - cum[k - 1]) / (cum[k] - cum[k - 1]); const a = r.pts[k - 1], b = r.pts[k]; dot.position.set(a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f, 0.05); }); if (t > T + 2) t = 0; }
  place();
  return sim({ st, P, set(k) { if (k !== 'speed') { build(); t = 0; } },
    action(a) { if (a === 'p') P.show = 0; if (a === 's') P.show = 1; if (a === 'both') P.show = 2; build(); t = 0; },
    step(dt) { if (mode === 'poster') return; t += dt * 1.2 * P.speed; place(); },
    readouts: () => [['Showing', ['P waves', 'S waves', 'P and S waves'][Math.round(P.show)]], ['Minutes since the quake', fmt(t, 1)], ['P-wave shadow (model)', P.show !== 1 ? fmt(shP[0], 0) + '° – ' + fmt(shP[1], 0) + '°' : '—'], ['S waves reach out to', P.show !== 0 ? fmt(shS, 0) + '° (blocked by liquid core)' : '—'], ['Observed shadows', 'P: 104°–140°, S: beyond ~104°']] });
}
