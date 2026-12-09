// Hummingbird — a ruby-throated hummingbird hovering and feeding, with figure-eight wing kinematics
// (the wing inverts on the upstroke, so both strokes make lift) and adjustable slow motion.
import * as THREE from 'three';
import { orbit, renderer, glowTexture } from '../kit/orbit.js';

export async function create(canvas, { params, mode }) {
  const R = renderer(THREE, canvas, { clear: 0x0f1a14 });
  R.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene(); scene.fog = new THREE.Fog(0x0f1a14, 18, 50);
  const cam = new THREE.PerspectiveCamera(38, 1, 0.05, 200);
  const ctl = orbit(cam, { radius: mode === 'poster' ? 3.6 : mode === 'embed' ? 6 : 5.2, phi: 1.42, theta: 0.75, target: mode === 'poster' ? [2.1, -0.3, 0] : [0.7, 0, 0.2], auto: 0.06, min: 2.5 });
  const P = { ...params };
  scene.add(new THREE.HemisphereLight(0xfff6e0, 0x23331f, 1.4));
  const key = new THREE.DirectionalLight(0xfff0d0, 3); key.position.set(4, 6, 5); scene.add(key);
  const rim = new THREE.DirectionalLight(0x9fe0ff, 1.6); rim.position.set(-5, 2, -4); scene.add(rim);
  // bokeh garden
  const glow = glowTexture(THREE);
  for (let i = 0; i < 60; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: new THREE.Color().setHSL(0.15 + Math.random() * 0.3, 0.7, 0.3 + Math.random() * 0.3), transparent: true, opacity: 0.4, depthWrite: false })); s.position.set((Math.random() - 0.5) * 40, (Math.random() - 0.5) * 20, -12 - Math.random() * 20); s.scale.setScalar(2 + Math.random() * 6); scene.add(s); }
  // trumpet-honeysuckle style flowers: whorls of slim red tubes, mouths facing +x
  const flowers = [];
  const petal = new THREE.MeshStandardMaterial({ color: 0xd81f2e, roughness: 0.45, side: THREE.DoubleSide, emissive: 0x2a0000 });
  const throatM = new THREE.MeshStandardMaterial({ color: 0xffc23a, roughness: 0.6, side: THREE.DoubleSide, emissive: 0x332000 });
  const stemMat = new THREE.MeshStandardMaterial({ color: 0x3f6b2c, roughness: 0.8 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x2f5f2a, roughness: 0.7, side: THREE.DoubleSide });
  const trumpet = (len) => {
    const t = new THREE.Group();
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.055, len, 16, 1, true), petal); tube.rotation.z = Math.PI / 2; t.add(tube);
    const bell = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.1, 16, 1, true), petal); bell.rotation.z = Math.PI / 2; bell.position.x = len / 2 + 0.03; t.add(bell);
    const inner = new THREE.Mesh(new THREE.CircleGeometry(0.05, 12), throatM); inner.rotation.y = Math.PI / 2; inner.position.x = len / 2 - 0.02; t.add(inner);
    return t;
  };
  [[1.0, -0.2, 0], [-1.6, 0.55, -1.0], [-0.2, -0.95, 1.4]].forEach(([x, y, z]) => {
    const g = new THREE.Group();
    g.add(trumpet(0.8));
    for (let k = 0; k < 4; k++) { const t = trumpet(0.7); const a = (k / 4 + 0.12) * Math.PI * 2; t.rotation.set(a, 0, 0.5 + 0.15 * Math.sin(a * 3)); t.position.set(-0.32, -0.05, 0); t.rotateZ(0); g.add(t); }
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 4, 6), stemMat); stem.position.set(-0.4, -2.05, 0); g.add(stem);
    for (const s of [1, -1]) { const leaf = new THREE.Mesh(new THREE.CircleGeometry(0.32, 20), leafMat); leaf.scale.set(1, 0.55, 1); leaf.position.set(-0.4, -0.5, 0.25 * s); leaf.rotation.set(Math.PI / 2 - 0.3 * s, 0, 0.4); g.add(leaf); }
    g.position.set(x, y, z); scene.add(g); flowers.push(g);
  });
  // the bird: torso tilted (hovering posture), head and bill level, wings on a horizontal stroke plane
  const bird = new THREE.Group(); scene.add(bird);
  const torso = new THREE.Group(); torso.rotation.z = -0.6; bird.add(torso);
  const green = new THREE.MeshPhysicalMaterial({ color: 0x2f8f4a, metalness: 0.5, roughness: 0.3, iridescence: 1, iridescenceIOR: 1.6, clearcoat: 0.6 });
  const white = new THREE.MeshStandardMaterial({ color: 0xe9eadf, roughness: 0.7 });
  const ruby = new THREE.MeshPhysicalMaterial({ color: 0xc4102c, metalness: 0.6, roughness: 0.25, iridescence: 1, iridescenceIOR: 1.8, emissive: 0x3a0008 });
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.3, 32, 20), green); body.scale.set(1.55, 1, 1); torso.add(body);
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.28, 24, 16), white); belly.scale.set(1.4, 0.8, 0.9); belly.position.set(0.02, -0.08, 0); torso.add(belly);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.5, 4), green); tail.rotation.z = -Math.PI / 2 - 0.2; tail.scale.z = 0.3; tail.position.set(0.66, -0.06, 0); torso.add(tail);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 24, 16), green); head.position.set(-0.46, 0.44, 0); bird.add(head);
  const throat = new THREE.Mesh(new THREE.SphereGeometry(0.18, 20, 12), ruby); throat.scale.set(1, 0.85, 1.05); throat.position.set(-0.42, 0.29, 0); bird.add(throat);
  const beak = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.028, 0.72, 8), new THREE.MeshStandardMaterial({ color: 0x141414 })); beak.rotation.z = Math.PI / 2; beak.position.set(-0.97, 0.42, 0); bird.add(beak);
  const eyeM = new THREE.MeshStandardMaterial({ color: 0x050505, roughness: 0.1 });
  for (const s of [1, -1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), eyeM); e.position.set(-0.55, 0.5, 0.14 * s); bird.add(e); }
  const wingShape = new THREE.Shape(); wingShape.moveTo(0, 0); wingShape.bezierCurveTo(0.2, 0.15, 0.5, 0.95, 0.12, 1.25); wingShape.bezierCurveTo(-0.05, 0.9, -0.12, 0.4, 0, 0);
  const wingMat = new THREE.MeshPhysicalMaterial({ color: 0x6d7263, transparent: true, opacity: 0.8, side: THREE.DoubleSide, roughness: 0.35, sheen: 1, sheenColor: new THREE.Color(0xb8c8a8) });
  const wings = [1, -1].map((s) => { const pivot = new THREE.Group(); pivot.position.set(-0.18, 0.3, 0.15 * s); const w = new THREE.Mesh(new THREE.ShapeGeometry(wingShape, 12), wingMat); w.rotation.x = s > 0 ? -Math.PI / 2 : Math.PI / 2; pivot.add(w); bird.add(pivot); pivot.userData.s = s; return pivot; });
  // wingtip trails
  const TR = 240, trails = wings.map(() => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(TR * 3), 3)); const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: 0xffd36e, transparent: true, opacity: 0.85 })); l.frustumCulled = false; bird.add(l); return { l, pts: [] }; });
  const tipLocal = new THREE.Vector3(0.12, 1.25, 0);
  // behaviour: hover-feed at a flower (bill ~0.25 inside the main tube), then dart to the next
  let target = 0, stateT = 0, phase = 0, beats = 0, simT = 0;
  const feedPos = (i) => { const f = flowers[i]; return new THREE.Vector3(f.position.x + 1.53, f.position.y - 0.42, f.position.z); };
  bird.position.copy(feedPos(0));
  return {
    resize(w, h, dpr) { R.setPixelRatio(dpr); R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); },
    set(k, v) { P[k] = v; },
    action(a) { if (a === 'next') { target = (target + 1) % flowers.length; stateT = 0; } if (a === 'clear') trails.forEach((tr) => (tr.pts = [])); },
    pointer: (x, y, d, k) => ctl.pointer(x, y, d, k), wheel: (dy) => ctl.wheel(dy),
    frame(t, dt) {
      const slow = P.slow; // fraction of real speed (e.g. 0.01 = 100× slow motion)
      const sdt = dt * slow;
      simT += sdt; stateT += dt;
      // wingbeat: ~53 Hz for a ruby-throated hummingbird hovering
      phase += sdt * P.freq * Math.PI * 2; beats = simT * P.freq;
      const stroke = Math.cos(phase);           // forward/back sweep
      const lift = Math.sin(phase * 2) * 0.38;   // figure-eight: up-down twice per beat
      wings.forEach((p) => {
        const s = p.userData.s;
        p.rotation.set(0, 0, 0);
        p.rotateY(s * (stroke * 1.15));          // sweep forward (downstroke) and back (upstroke)
        p.rotateZ(-0.2 + lift);
        p.rotateX(s * (Math.sin(phase) > 0 ? -0.15 : 0.15) + s * Math.sin(phase) * 1.2 * 0.0); // inversion on the upstroke
        p.children[0].rotation.y = Math.sin(phase) * 0.9 * s; // wing pitch flips → lift both ways
      });
      // body: hover (tilted up), feed, then dart
      const goal = feedPos(target);
      if (stateT > 5 / Math.max(0.2, P.activity)) { target = (target + 1) % flowers.length; stateT = 0; }
      const k = 1 - Math.exp(-dt * (stateT < 0.8 ? 3.5 : 1.5));
      bird.position.lerp(goal, k * Math.min(1, P.activity));
      bird.position.y += Math.sin(simT * 6 * Math.PI) * 0.002 + Math.sin(t * 2) * 0.004;
      const toward = goal.clone().sub(bird.position); const far = toward.length() > 0.3;
      const yaw = far ? Math.atan2(toward.z, -toward.x) : 0;
      bird.rotation.y += (yaw - bird.rotation.y) * Math.min(1, dt * 4);
            // trails in the bird's own frame, so they show the pure wing path
      trails.forEach((tr, i) => {
        bird.updateMatrixWorld(); const v = tipLocal.clone(); wings[i].children[0].localToWorld(v); bird.worldToLocal(v); tr.pts.push(v);
        if (tr.pts.length > TR) tr.pts.shift();
        const arr = tr.l.geometry.attributes.position.array; tr.pts.forEach((q, j) => q.toArray(arr, j * 3)); tr.l.geometry.setDrawRange(0, tr.pts.length); tr.l.geometry.attributes.position.needsUpdate = true;
        tr.l.visible = P.trails > 0.5;
      });
      ctl.update(dt); R.render(scene, cam);
    },
    readouts: () => [
      ['Playback', P.slow >= 1 ? 'Real time' : '1/' + Math.round(1 / P.slow) + ' speed'], ['Wingbeat', P.freq.toFixed(0) + ' Hz'],
      ['Beats shown', Math.floor(beats).toLocaleString()], ['Stroke', Math.cos(phase) > 0 ? 'Downstroke (≈75% of lift)' : 'Upstroke (≈25% of lift)'],
      ['Heart rate (hovering)', '~1,200 bpm'], ['Activity', stateT < 0.8 ? 'Darting' : 'Feeding'],
    ],
  };
}
