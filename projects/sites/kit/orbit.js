// Tiny orbit controller shared by the 3D sites: drag to orbit, wheel to zoom, idle auto-rotate.
export function orbit(camera, { radius = 6, theta = 0.6, phi = 1.2, target = [0, 0, 0], min = 2, max = 40, auto = 0.08 } = {}) {
  const s = { radius, theta, phi, target, drag: null, idle: 0, auto };
  const apply = () => {
    const [tx, ty, tz] = s.target;
    camera.position.set(
      tx + s.radius * Math.sin(s.phi) * Math.sin(s.theta),
      ty + s.radius * Math.cos(s.phi),
      tz + s.radius * Math.sin(s.phi) * Math.cos(s.theta),
    );
    camera.lookAt(tx, ty, tz);
  };
  apply();
  return {
    state: s,
    pointer(x, y, down, kind) {
      if (kind === 'down') s.drag = [x, y];
      else if (kind === 'up') s.drag = null;
      else if (down && s.drag) {
        s.theta -= (x - s.drag[0]) * 4; s.phi = Math.min(3.0, Math.max(0.15, s.phi - (y - s.drag[1]) * 3));
        s.drag = [x, y]; s.idle = 0;
      }
    },
    wheel(dy) { s.radius = Math.min(max, Math.max(min, s.radius * (1 + dy * 0.001))); s.idle = 0; },
    update(dt) { s.idle += dt; if (!s.drag && s.idle > 2) s.theta += s.auto * dt; apply(); },
  };
}

// Shared WebGL renderer setup with graceful failure.
export function renderer(THREE, canvas, { alpha = false, clear = 0x000000 } = {}) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha, preserveDrawingBuffer: true });
  r.setClearColor(clear, alpha ? 0 : 1);
  r.outputColorSpace = THREE.SRGBColorSpace;
  return r;
}

export function stars(THREE, n = 1500, r = 60, color = 0xffffff, size = 0.12) {
  const g = new THREE.BufferGeometry();
  const p = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const u = Math.random() * 2 - 1, a = Math.random() * Math.PI * 2, rr = r * (0.6 + Math.random() * 0.4);
    p[i * 3] = rr * Math.sqrt(1 - u * u) * Math.cos(a); p[i * 3 + 1] = rr * u; p[i * 3 + 2] = rr * Math.sqrt(1 - u * u) * Math.sin(a);
  }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  return new THREE.Points(g, new THREE.PointsMaterial({ color, size, sizeAttenuation: true, transparent: true, opacity: 0.8, depthWrite: false }));
}

// glow sprite texture
export function glowTexture(THREE, inner = 'rgba(255,255,255,1)', outer = 'rgba(255,255,255,0)') {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d'); const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, inner); g.addColorStop(0.25, inner.replace(/[\d.]+\)$/, '0.6)')); g.addColorStop(1, outer);
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
