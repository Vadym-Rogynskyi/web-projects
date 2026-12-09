// Infinite Coastline — Mandelbrot set on the GPU with an autopilot that dives into famous regions.
import * as THREE from 'three';
import { renderer } from '../kit/orbit.js';

export const TARGETS = [
  { name: 'Seahorse Valley', x: -0.743643887037151, y: 0.13182590420533 },
  { name: 'Elephant Valley', x: 0.281717921930775, y: 0.5771052841488505 },
  { name: 'Triple Spiral', x: -0.0452407411, y: 0.9868162204352258 },
  { name: 'Mini-Mandelbrot', x: -1.7685736562, y: 0.0047422 },
  { name: 'Starfish', x: -0.374004139, y: 0.659792175 },
  { name: 'Lightning', x: -0.170337, y: -1.06506 },
];
const frag = `precision highp float;
uniform vec2 uRes; uniform vec2 uCenterHi, uCenterLo; uniform float uScale, uIter, uPal, uTime, uMode; uniform vec2 uJulia;
vec3 pal(float t){ return .5+.5*cos(6.28318*(vec3(1.,1.,1.)*t+vec3(0.,.1,.2)+uPal)); }
void main(){
  vec2 p=(gl_FragCoord.xy-.5*uRes)/uRes.y;
  vec2 d=p*uScale; vec2 c=uCenterHi+(uCenterLo+d);
  vec2 z=vec2(0.); vec2 cc=c;
  if(uMode>.5){ z=c; cc=uJulia; }
  float n=0., trap=1e9;
  for(int i=0;i<2000;i++){
    if(float(i)>=uIter) break;
    z=vec2(z.x*z.x-z.y*z.y,2.*z.x*z.y)+cc;
    trap=min(trap,abs(length(z)-.5));
    if(dot(z,z)>256.) break;
    n+=1.;
  }
  vec3 col;
  if(n>=uIter){ col=vec3(.01,.012,.03)+vec3(.05,.08,.15)*exp(-trap*6.); }
  else {
    float sn=n-log2(log2(dot(z,z)))+4.;
    float t=sqrt(sn/uIter*6.)*.9+uTime*.02;
    col=pal(t); col*=.35+.65*smoothstep(0.,1.,sn/18.);
    col+=vec3(1.,.85,.6)*exp(-trap*14.)*.35;
  }
  vec2 q=gl_FragCoord.xy/uRes-.5; col*=1.-dot(q,q)*.5;
  gl_FragColor=vec4(pow(col,vec3(.95)),1.);
}`;

export async function create(canvas, { params, mode }) {
  const R = renderer(THREE, canvas); R.outputColorSpace = THREE.LinearSRGBColorSpace;
  const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const P = { ...params };
  const u = { uRes: { value: new THREE.Vector2() }, uCenterHi: { value: new THREE.Vector2() }, uCenterLo: { value: new THREE.Vector2() }, uScale: { value: 3 }, uIter: { value: 300 }, uPal: { value: 0 }, uTime: { value: 0 }, uMode: { value: 0 }, uJulia: { value: new THREE.Vector2(-0.8, 0.156) } };
  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: u, fragmentShader: frag, vertexShader: 'void main(){gl_Position=vec4(position,1.);}' })));
  let ti = Math.round(P.target) % TARGETS.length, cx = -0.6, cy = 0, logZoom = 0, phase = 'dive', fadeT = 0, manual = false, drag = null;
  const MAXZ = 4.4; // 10^4.4 ≈ 25,000× (float32 precision limit)
  if (mode === 'poster') { ti = 0; logZoom = 1.6; cx = TARGETS[0].x; cy = TARGETS[0].y; }
  const tgt = () => TARGETS[ti];
  const setCenter = (x, y) => { const hx = Math.fround(x), hy = Math.fround(y); u.uCenterHi.value.set(hx, hy); u.uCenterLo.value.set(x - hx, y - hy); };
  return {
    resize(w, h, dpr) { R.setPixelRatio(dpr); R.setSize(w, h, false); u.uRes.value.set(w * dpr, h * dpr); },
    set(k, v) { P[k] = v; if (k === 'target') { ti = Math.round(v) % TARGETS.length; logZoom = 0; manual = false; phase = 'dive'; } if (k === 'julia') u.uMode.value = v; },
    action(a) { if (a === 'next') { ti = (ti + 1) % TARGETS.length; logZoom = 0; manual = false; phase = 'dive'; } if (a === 'out') { logZoom = 0; manual = true; } },
    pointer(x, y, down, kind) {
      if (kind === 'down') { drag = [x, y]; manual = true; }
      else if (kind === 'up') drag = null;
      else if (down && drag) { const s = 3 / Math.pow(10, logZoom); cx -= (x - drag[0]) * s * (u.uRes.value.x / u.uRes.value.y); cy += (y - drag[1]) * s; drag = [x, y]; }
      if (P.julia > 0.5 && kind === 'move') u.uJulia.value.set(-0.9 + x * 1.2, -0.6 + (1 - y) * 1.2);
    },
    wheel(dy) { manual = true; logZoom = Math.min(MAXZ, Math.max(-0.3, logZoom - dy * 0.0015)); },
    frame(t, dt) {
      u.uTime.value = t; u.uPal.value = P.palette;
      if (!manual) {
        const T = tgt();
        if (phase === 'dive') { logZoom += dt * P.speed * 0.18; if (logZoom >= MAXZ) { phase = 'hold'; fadeT = 0; } }
        else if (phase === 'hold') { fadeT += dt; if (fadeT > 2.5) { phase = 'rise'; } }
        else if (phase === 'rise') { logZoom -= dt * 1.6; if (logZoom <= 0) { logZoom = 0; ti = (ti + 1) % TARGETS.length; phase = 'dive'; } }
        // ease centre toward target, faster as we zoom
        const k = Math.min(1, dt * (1.2 + logZoom));
        cx += (T.x - cx) * k; cy += (T.y - cy) * k;
      }
      const scale = 3 / Math.pow(10, logZoom);
      setCenter(cx, cy); u.uScale.value = scale;
      u.uIter.value = Math.min(2000, Math.round(P.iter * (1 + logZoom * 0.6)));
      R.render(scene, cam);
    },
    readouts: () => {
      const mag = Math.pow(10, logZoom);
      return [['Destination', manual ? 'Free flight' : tgt().name], ['Magnification', mag < 10 ? mag.toFixed(1) + '×' : Math.round(mag).toLocaleString() + '×'],
        ['Centre', `${cx.toFixed(6)} ${cy >= 0 ? '+' : '−'} ${Math.abs(cy).toFixed(6)}i`], ['Iterations', u.uIter.value],
        ['Mode', P.julia > 0.5 ? 'Julia set' : 'Mandelbrot set'], ['Autopilot', manual ? 'Off (drag or scroll)' : phase === 'dive' ? 'Diving' : phase === 'hold' ? 'Holding' : 'Surfacing']];
    },
  };
}
