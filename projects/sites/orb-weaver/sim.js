// Orb Weaver — a garden spider builds an orb web in the order real Araneus spiders do:
// bridge line → frame → radii → hub → temporary (auxiliary) spiral → sticky capture spiral → wait.
import * as THREE from 'three';
import { orbit, renderer, glowTexture } from '../kit/orbit.js';

const PHASES = ['Bridge line', 'Frame', 'Radii', 'Hub', 'Temporary spiral', 'Capture spiral', 'Waiting at the hub'];
const DUR = [3, 4, 9, 2, 6, 16, 10]; // seconds at speed 1

export async function create(canvas, { params, mode }) {
  const R = renderer(THREE, canvas, { clear: 0x0d1410 });
  const scene = new THREE.Scene(); scene.fog = new THREE.FogExp2(0x0d1410, 0.035);
  const cam = new THREE.PerspectiveCamera(42, 1, 0.1, 200);
  const ctl = orbit(cam, { radius: mode === 'poster' ? 13.5 : mode === 'embed' ? 16 : 15, phi: 1.45, theta: 0.35, target: [0, 0.2, 0], auto: 0.05 });
  const P = { ...params };
  // morning backdrop: soft bokeh discs of a garden
  const bok = new THREE.Group(); scene.add(bok);
  const glow = glowTexture(THREE);
  for (let i = 0; i < 70; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: new THREE.Color().setHSL(0.18 + Math.random() * 0.2, 0.6, 0.35 + Math.random() * 0.3), transparent: true, opacity: 0.25 + Math.random() * 0.35, depthWrite: false }));
    s.position.set((Math.random() - 0.5) * 40, (Math.random() - 0.5) * 24, -14 - Math.random() * 16); s.scale.setScalar(2 + Math.random() * 5); bok.add(s);
  }
  // twigs the web hangs from
  const twigMat = new THREE.MeshStandardMaterial({ color: 0x3b2c1c, roughness: 1 });
  scene.add(new THREE.HemisphereLight(0xfff2d8, 0x1d2a18, 1.2));
  const sun = new THREE.DirectionalLight(0xffe2b0, 2.2); sun.position.set(-6, 5, 8); scene.add(sun);
  const anchors = [[-4.6, 4.2], [0.6, 5.0], [4.9, 3.4], [5.2, -3.6], [-0.4, -5.2], [-5.0, -2.9]];
  for (const [x, y] of anchors) { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.12, 6, 6), twigMat); t.position.set(x * 1.15, y * 1.15, -0.2); t.rotation.z = Math.atan2(y, x) + Math.PI / 2 + (Math.random() - 0.5) * 0.6; t.rotation.x = 0.3; scene.add(t); }

  let geo, lines = {}, glue, dew, spider, silk = 0, prey = null, wave = null, clock = 0, cycleStart = 0;
  const hub = new THREE.Vector2(0.15, 0.55);
  // frame polygon (slightly inside the anchors)
  const frame = anchors.map(([x, y]) => new THREE.Vector2(x * 0.92, y * 0.92));
  function frameR(theta) { // distance from hub to frame polygon along direction theta
    const d = new THREE.Vector2(Math.cos(theta), Math.sin(theta)); let best = 99;
    for (let i = 0; i < frame.length; i++) {
      const a = frame[i].clone().sub(hub), b = frame[(i + 1) % frame.length].clone().sub(hub), e = b.clone().sub(a);
      const den = d.x * e.y - d.y * e.x; if (Math.abs(den) < 1e-9) continue;
      const t = (a.x * e.y - a.y * e.x) / den, u = (a.x * d.y - a.y * d.x) / den;
      if (t > 0 && u >= 0 && u <= 1) best = Math.min(best, t);
    }
    return best;
  }
  function build() {
    const n = Math.round(P.radii), sp = P.spacing;
    const radAng = Array.from({ length: n }, (_, i) => (i / n) * Math.PI * 2 + (Math.sin(i * 7.1) * 0.06));
    const poly = (pts) => pts.map((p) => new THREE.Vector3(p.x, p.y, 0));
    const at = (th, r) => new THREE.Vector2(hub.x + Math.cos(th) * r, hub.y + Math.sin(th) * r);
    const g = {};
    g.bridge = poly([anchors[0], anchors[2]].map(([x, y]) => new THREE.Vector2(x * 0.92, y * 0.92)));
    g.frame = poly([...frame, frame[0]]);
    g.radii = []; radAng.forEach((th) => { g.radii.push(new THREE.Vector3(hub.x, hub.y, 0)); const e = at(th, frameR(th - 0)); g.radii.push(new THREE.Vector3(e.x, e.y, 0)); });
    g.hub = []; for (let k = 0; k < 4; k++) radAng.forEach((th, i) => { const a = at(th, 0.18 + k * 0.1), b = at(radAng[(i + 1) % n], 0.18 + k * 0.1); g.hub.push(new THREE.Vector3(a.x, a.y, 0), new THREE.Vector3(b.x, b.y, 0)); });
    // auxiliary spiral: outward, wide steps, chords between radii
    g.aux = []; { let r = 0.6; for (let k = 0; r < 6; k++) { const i = k % n, th = radAng[i]; const lim = frameR(th) * 0.86; if (r > lim) { if (r > 4.6) break; r += 0.02; continue; } const p = at(th, r); g.aux.push(new THREE.Vector3(p.x, p.y, 0.002)); r += 0.9 / n; } }
    // capture spiral: inward from the frame, fine steps, turning back at the edges
    g.cap = []; { let r = 4.6; for (let k = 0; r > 0.85 && k < 6000; k++) { const i = (n - (k % n)) % n, th = radAng[i]; const lim = frameR(th) * 0.84; const rr = Math.min(r, lim); const p = at(th, rr); g.cap.push(new THREE.Vector3(p.x, p.y, 0.004)); r -= sp / n; } }
    return g;
  }
  const mats = {
    bridge: new THREE.LineBasicMaterial({ color: 0xe8f0ff, transparent: true, opacity: 0.85 }),
    frame: new THREE.LineBasicMaterial({ color: 0xe8f0ff, transparent: true, opacity: 0.85 }),
    radii: new THREE.LineBasicMaterial({ color: 0xdfe8ff, transparent: true, opacity: 0.7 }),
    hub: new THREE.LineBasicMaterial({ color: 0xdfe8ff, transparent: true, opacity: 0.55 }),
    aux: new THREE.LineBasicMaterial({ color: 0x9ab0c8, transparent: true, opacity: 0.45 }),
    cap: new THREE.LineBasicMaterial({ color: 0xfff6dc, transparent: true, opacity: 0.95 }),
  };
  const group = new THREE.Group(); scene.add(group);
  function mkLine(pts, mat, segs) {
    const arr = new Float32Array(pts.length * 3); pts.forEach((p, i) => p.toArray(arr, i * 3));
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(arr, 3)); g.setDrawRange(0, 0);
    const l = segs ? new THREE.LineSegments(g, mat) : new THREE.Line(g, mat); l.userData.base = arr.slice(); group.add(l); return l;
  }
  function rebuild() {
    group.clear(); geo = build(); lines = {};
    for (const k of ['bridge', 'frame', 'radii', 'hub', 'aux', 'cap']) lines[k] = mkLine(geo[k], mats[k], k === 'radii' || k === 'hub');
    // glue droplets along the capture spiral (they bead up by the Plateau–Rayleigh instability)
    const gp = []; for (let i = 1; i < geo.cap.length; i++) { const a = geo.cap[i - 1], b = geo.cap[i]; const L = a.distanceTo(b); for (let s = 0.07; s < L; s += 0.11) gp.push(a.clone().lerp(b, s / L)); }
    const ga = new Float32Array(gp.length * 3); gp.forEach((p, i) => p.toArray(ga, i * 3));
    const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.BufferAttribute(ga, 3)); gg.setDrawRange(0, 0);
    glue = new THREE.Points(gg, new THREE.PointsMaterial({ map: glow, color: 0xfff1c4, size: 0.09, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); glue.userData.base = ga.slice(); group.add(glue);
    // dew: fewer, bigger drops
    const dp = gp.filter((_, i) => i % 9 === 0); const da = new Float32Array(dp.length * 3); dp.forEach((p, i) => p.toArray(da, i * 3));
    const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(da, 3));
    dew = new THREE.Points(dg, new THREE.PointsMaterial({ map: glow, color: 0xcfe9ff, size: 0.22, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); dew.userData.base = da.slice(); group.add(dew);
    silk = 0; for (const k of ['bridge', 'frame', 'radii', 'aux', 'cap']) { const pts = geo[k]; const step = k === 'radii' ? 2 : 1; for (let i = step === 2 ? 1 : 1; i < pts.length; i += step) silk += pts[i].distanceTo(pts[i - 1]); }
  }
  // the spider
  spider = new THREE.Group();
  const body = new THREE.MeshStandardMaterial({ color: 0x5a3a1c, roughness: 0.5 });
  const abd = new THREE.Mesh(new THREE.SphereGeometry(0.28, 20, 14), body); abd.scale.set(1, 1.25, 0.9); abd.position.y = -0.3; spider.add(abd);
  const cross = new THREE.Mesh(new THREE.SphereGeometry(0.29, 20, 14), new THREE.MeshStandardMaterial({ color: 0xd9c08f, roughness: 0.6, transparent: true, opacity: 0.35 })); cross.scale.set(0.35, 1.2, 0.92); cross.position.set(0, -0.3, 0.02); spider.add(cross);
  spider.add(new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), body));
  const legMat = new THREE.LineBasicMaterial({ color: 0x3a2410 });
  for (let i = 0; i < 8; i++) { const s = i < 4 ? 1 : -1, k = i % 4, a = (k - 1.5) * 0.45; const pts = [new THREE.Vector3(0, 0, 0), new THREE.Vector3(s * 0.35, 0.1 + Math.sin(a) * 0.3, 0.12), new THREE.Vector3(s * 0.62, Math.sin(a) * 0.65 - 0.05, 0)]; spider.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), legMat)); }
  spider.scale.setScalar(0.85); scene.add(spider);
  rebuild();
  const total = () => DUR.reduce((a, b) => a + b, 0);
  let phase = 0, phaseT = 0;
  if (mode === 'poster') clock = DUR.slice(0, 6).reduce((a, b) => a + b, 0) + 3;
  function progress() { let t = clock - cycleStart; for (let i = 0; i < DUR.length; i++) { if (t < DUR[i]) return [i, t / DUR[i]]; t -= DUR[i]; } return [DUR.length, 1]; }
  const tmpV = new THREE.Vector3();
  return {
    resize(w, h, dpr) { R.setPixelRatio(dpr); R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); },
    set(k, v) { P[k] = v; if (k === 'radii' || k === 'spacing') { rebuild(); cycleStart = clock; } },
    action(a) {
      if (a === 'rebuild') { cycleStart = clock; }
      if (a === 'prey' && geo) { const p = geo.cap[Math.floor(geo.cap.length * (0.2 + Math.random() * 0.5))]; prey = { pos: p.clone(), t: 0 }; wave = { pos: p.clone(), t: 0 }; }
      if (a === 'finish') { cycleStart = clock - DUR.slice(0, 6).reduce((x, y) => x + y, 0); }
    },
    pointer: (x, y, d, k) => ctl.pointer(x, y, d, k), wheel: (dy) => ctl.wheel(dy),
    frame(t, dt) {
      clock += dt * P.speed;
      [phase, phaseT] = progress();
      if (phase >= DUR.length) { cycleStart = clock; [phase, phaseT] = progress(); }
      const order = ['bridge', 'frame', 'radii', 'hub', 'aux', 'cap'];
      let tip = new THREE.Vector3(hub.x, hub.y, 0);
      order.forEach((k, i) => {
        const l = lines[k], n = l.geometry.attributes.position.count;
        const f = phase > i ? 1 : phase === i ? phaseT : 0;
        let shown = Math.floor(n * f); if (k === 'radii' || k === 'hub') shown -= shown % 2;
        l.geometry.setDrawRange(0, shown);
        if (phase === i && shown > 0) tip.fromBufferAttribute(l.geometry.attributes.position, Math.max(0, shown - 1));
      });
      // the temporary spiral is cut away as the capture spiral is laid
      lines.aux.material.opacity = phase < 5 ? 0.45 : phase === 5 ? 0.45 * (1 - phaseT) : 0;
      const gn = glue.geometry.attributes.position.count; glue.geometry.setDrawRange(0, phase > 5 ? gn : phase === 5 ? Math.floor(gn * phaseT) : 0);
      dew.material.opacity = phase === 6 ? Math.min(1, phaseT * 3) * P.dew : 0;
      // vibration from prey: a decaying ripple pushes threads out of plane
      if (wave) { wave.t += dt; if (wave.t > 4) wave = null; }
      for (const obj of [...Object.values(lines), glue, dew]) {
        const arr = obj.geometry.attributes.position.array, base = obj.userData.base;
        for (let i = 0; i < arr.length; i += 3) {
          let z = base[i + 2] + Math.sin(t * 0.8 + base[i] * 0.6) * 0.04 * P.breeze; // breeze sway
          if (wave) { const d = Math.hypot(base[i] - wave.pos.x, base[i + 1] - wave.pos.y); z += Math.sin(d * 5 - wave.t * 16) * 0.12 * Math.exp(-d * 0.5 - wave.t * 0.9) * (d < wave.t * 3.4 ? 1 : 0); }
          arr[i + 2] = z;
        }
        obj.geometry.attributes.position.needsUpdate = true;
      }
      // spider follows the drawing tip, then rests at the hub; rushes to prey
      const target = prey && prey.t < 3 ? prey.pos : phase >= 6 ? new THREE.Vector3(hub.x, hub.y, 0) : tip;
      if (prey) { prey.t += dt; if (prey.t > 6) prey = null; }
      spider.position.lerp(tmpV.set(target.x, target.y, 0.06), Math.min(1, dt * (prey ? 3 : 8)));
      spider.rotation.z = Math.PI; spider.children.forEach((c, i) => { if (i > 2) c.rotation.x = Math.sin(t * 14 + i) * (phase < 6 || prey ? 0.25 : 0.02); });
      bok.position.x = Math.sin(t * 0.05) * 1.5;
      ctl.update(dt); R.render(scene, cam);
    },
    readouts: () => [
      ['Phase', phase < PHASES.length ? PHASES[phase] : PHASES[6]], ['Progress', Math.round(Math.min(1, (clock - cycleStart) / total()) * 100) + '%'],
      ['Radii', Math.round(P.radii)], ['Capture turns', geo ? Math.round(geo.cap.length / Math.round(P.radii)) : 0],
      ['Silk laid', (silk * 0.05).toFixed(1) + ' m (scaled)'], ['Glue droplets', glue ? glue.geometry.drawRange.count === Infinity ? glue.geometry.attributes.position.count : Math.min(glue.geometry.drawRange.count, glue.geometry.attributes.position.count) : 0],
    ],
  };
}
