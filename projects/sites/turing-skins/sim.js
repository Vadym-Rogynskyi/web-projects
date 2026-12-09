// Turing Skins — Gray–Scott reaction–diffusion on the GPU (ping-pong render targets).
import * as THREE from 'three';
import { renderer } from '../kit/orbit.js';

export const PRESETS = [
  { name: 'Leopard spots', F: 0.030, k: 0.062, pal: [[0.96, 0.82, 0.55], [0.85, 0.55, 0.2], [0.12, 0.07, 0.03]] },
  { name: 'Zebra labyrinth', F: 0.029, k: 0.057, pal: [[0.97, 0.95, 0.9], [0.6, 0.58, 0.55], [0.05, 0.05, 0.06]] },
  { name: 'Coral growth', F: 0.0545, k: 0.062, pal: [[0.08, 0.12, 0.3], [0.95, 0.35, 0.45], [1.0, 0.85, 0.7]] },
  { name: 'Pufferfish', F: 0.035, k: 0.065, pal: [[0.85, 0.9, 0.65], [0.45, 0.55, 0.25], [0.12, 0.16, 0.08]] },
  { name: 'Wandering worms', F: 0.078, k: 0.061, pal: [[0.05, 0.04, 0.1], [0.4, 0.2, 0.9], [0.9, 0.9, 1.0]] },
  { name: 'Mitosis', F: 0.0367, k: 0.0649, pal: [[0.02, 0.08, 0.1], [0.1, 0.75, 0.7], [0.85, 1.0, 0.9]] },
];

const simFrag = `precision highp float;
uniform sampler2D uState; uniform vec2 uPx; uniform float uF, uK; uniform vec3 uBrush; uniform float uAspect;
varying vec2 vUv;
void main(){
  vec2 c=texture2D(uState,vUv).rg;
  vec2 lap = -c
    + .2*(texture2D(uState,vUv+vec2(uPx.x,0.)).rg+texture2D(uState,vUv-vec2(uPx.x,0.)).rg+texture2D(uState,vUv+vec2(0.,uPx.y)).rg+texture2D(uState,vUv-vec2(0.,uPx.y)).rg)
    + .05*(texture2D(uState,vUv+uPx).rg+texture2D(uState,vUv-uPx).rg+texture2D(uState,vUv+vec2(uPx.x,-uPx.y)).rg+texture2D(uState,vUv+vec2(-uPx.x,uPx.y)).rg);
  float a=c.r,b=c.g, r=a*b*b;
  float na=a+(1.0*lap.r - r + uF*(1.-a));
  float nb=b+(.5*lap.g + r - (uK+uF)*b);
  if(uBrush.z>0.){ vec2 d=vUv-uBrush.xy; d.x*=uAspect; if(length(d)<uBrush.z) nb=.9; }
  gl_FragColor=vec4(clamp(na,0.,1.),clamp(nb,0.,1.),0.,1.);
}`;
const viewFrag = `precision highp float;
uniform sampler2D uState; uniform vec3 uC0,uC1,uC2; uniform vec2 uPx; varying vec2 vUv;
void main(){
  float b=texture2D(uState,vUv).g;
  float bx=texture2D(uState,vUv+vec2(uPx.x,0.)).g-texture2D(uState,vUv-vec2(uPx.x,0.)).g;
  float by=texture2D(uState,vUv+vec2(0.,uPx.y)).g-texture2D(uState,vUv-vec2(0.,uPx.y)).g;
  vec3 n=normalize(vec3(-bx*6.,-by*6.,1.)); float light=clamp(dot(n,normalize(vec3(-.4,.5,.8))),0.,1.);
  float t=smoothstep(.08,.38,b);
  vec3 col=mix(uC0,uC1,smoothstep(0.,.5,t)); col=mix(col,uC2,smoothstep(.45,1.,t));
  col*= .75+.4*light; col+=pow(light,24.)*.18;
  vec2 q=vUv-.5; col*=1.-dot(q,q)*.6;
  gl_FragColor=vec4(col,1.);
}`;
const vert = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position,1.); }';

export async function create(canvas, { params, mode }) {
  const R = renderer(THREE, canvas);
  R.outputColorSpace = THREE.LinearSRGBColorSpace;
  const P = { ...params };
  const SZ = mode === 'embed' ? 256 : 384;
  let aspect = 1, simW = SZ, simH = SZ;
  const opts = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, depthBuffer: false };
  let rtA, rtB;
  const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  scene.add(quad);
  const simMat = new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader: simFrag, uniforms: { uState: { value: null }, uPx: { value: new THREE.Vector2() }, uF: { value: 0 }, uK: { value: 0 }, uBrush: { value: new THREE.Vector3() }, uAspect: { value: 1 } } });
  const viewMat = new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader: viewFrag, uniforms: { uState: { value: null }, uC0: { value: new THREE.Vector3() }, uC1: { value: new THREE.Vector3() }, uC2: { value: new THREE.Vector3() }, uPx: { value: new THREE.Vector2() } } });
  let preset = PRESETS[Math.round(P.preset) % PRESETS.length], F = preset.F, K = preset.k, steps = 0;
  const pal = preset.pal.map((c) => new THREE.Vector3(...c));
  function seedTexture() {
    const data = new Float32Array(simW * simH * 4);
    for (let i = 0; i < simW * simH; i++) { data[i * 4] = 1; data[i * 4 + 1] = 0; data[i * 4 + 3] = 1; }
    const n = 30 + Math.random() * 30;
    for (let s = 0; s < n; s++) {
      const cx = Math.random() * simW, cy = Math.random() * simH, r = 3 + Math.random() * 6;
      for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r) { const px = ((Math.floor(cx + x) % simW) + simW) % simW, py = ((Math.floor(cy + y) % simH) + simH) % simH; const i = py * simW + px; data[i * 4] = 0.5; data[i * 4 + 1] = 0.25 + Math.random() * 0.1; }
    }
    const tex = new THREE.DataTexture(data, simW, simH, THREE.RGBAFormat, THREE.FloatType); tex.needsUpdate = true; return tex;
  }
  function alloc() {
    rtA?.dispose(); rtB?.dispose();
    rtA = new THREE.WebGLRenderTarget(simW, simH, opts); rtB = new THREE.WebGLRenderTarget(simW, simH, opts);
    const seed = seedTexture();
    const copy = new THREE.MeshBasicMaterial({ map: seed });
    quad.material = copy; R.setRenderTarget(rtA); R.render(scene, cam); R.setRenderTarget(null);
    copy.dispose(); seed.dispose(); steps = 0;
  }
  function applyPreset(i) { preset = PRESETS[i % PRESETS.length]; F = preset.F; K = preset.k; preset.pal.forEach((c, j) => pal[j].set(...c)); }
  applyPreset(Math.round(P.preset)); alloc();
  let brush = null;
  function simStep() {
    simMat.uniforms.uState.value = rtA.texture; simMat.uniforms.uPx.value.set(1 / simW, 1 / simH);
    simMat.uniforms.uF.value = F + P.feed * 0.001; simMat.uniforms.uK.value = K + P.kill * 0.001; simMat.uniforms.uAspect.value = simW / simH;
    simMat.uniforms.uBrush.value.set(brush ? brush[0] : 0, brush ? brush[1] : 0, brush ? 0.012 : 0);
    quad.material = simMat; R.setRenderTarget(rtB); R.render(scene, cam); R.setRenderTarget(null);
    [rtA, rtB] = [rtB, rtA]; steps++;
  }
  return {
    resize(w, h, dpr) {
      R.setPixelRatio(dpr); R.setSize(w, h, false);
      const na = w / h; if (Math.abs(na - aspect) > 0.05 || !rtA) { aspect = na; simW = Math.round(SZ * Math.max(1, na)); simH = Math.round(SZ * Math.max(1, 1 / na)); alloc(); if (mode === 'poster') for (let i = 0; i < 2500; i++) simStep(); }
    },
    set(key, v) { P[key] = v; if (key === 'preset') { applyPreset(Math.round(v)); alloc(); } },
    action(a) { if (a === 'reseed') alloc(); if (a === 'next') { P.preset = (Math.round(P.preset) + 1) % PRESETS.length; applyPreset(P.preset); alloc(); } },
    pointer(x, y, down, kind) { brush = down || kind === 'down' ? [x, 1 - y] : null; },
    frame() {
      const n = Math.round(P.speed);
      for (let i = 0; i < n; i++) simStep();
      viewMat.uniforms.uState.value = rtA.texture; viewMat.uniforms.uPx.value.set(1 / simW, 1 / simH);
      viewMat.uniforms.uC0.value.copy(pal[0]); viewMat.uniforms.uC1.value.copy(pal[1]); viewMat.uniforms.uC2.value.copy(pal[2]);
      quad.material = viewMat; R.render(scene, cam);
    },
    readouts: () => [['Pattern', preset.name], ['Feed F', (F + P.feed * 0.001).toFixed(4)], ['Kill k', (K + P.kill * 0.001).toFixed(4)], ['Steps', steps.toLocaleString()], ['Grid', `${simW} × ${simH}`], ['Brush', brush ? 'Painting' : 'Click & drag']],
  };
}
