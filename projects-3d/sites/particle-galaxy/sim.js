// A galaxy of 80,000 stars computed on the GPU. Each star orbits at a speed set by a flat rotation curve, so the arms
// wind and stretch over time. Morph between a spiral, a barred spiral, an elliptical and a collision with a companion.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
export async function create(canvas, { params, mode }) {
  const P = { shape: 0, arms: 3, spin: 1, count: 80000, auto: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x020208, starsN: 1500, starsR: 400, cam: { radius: 34, posterRadius: 26, phi: 1.0, theta: 0.4, auto: 0.02 } });
  const N = 120000, g = new THREE.BufferGeometry(); const a = new Float32Array(N * 4), pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { const r = Math.pow(Math.random(), 1.6) * 14 + 0.2; a.set([r, Math.random() * 6.2832, (Math.random() - 0.5) * 2, Math.random()], i * 4); }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('seed', new THREE.BufferAttribute(a, 4));
  const mat = new THREE.ShaderMaterial({ uniforms: { t: { value: 0 }, shape: { value: 0 }, arms: { value: 3 }, from: { value: 0 }, mix_: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec4 seed; uniform float t, shape, from, mix_, arms; varying vec3 vC; varying float vA;
      vec3 place(float s){ float r=seed.x, th=seed.y, h=seed.z, k=seed.w; float w=0.9/(0.6+r*0.08);
        if(s<0.5){ float arm=floor(k*arms)/arms*6.2832; float a=arm + log(r+1.0)*2.4 + (fract(k*arms)-0.5)*(0.9-r*0.03) - t*w*0.35; return vec3(cos(a)*r, h*(0.35+0.4*exp(-r*0.3)), sin(a)*r); }
        if(s<1.5){ float bar=r<4.0?1.0:0.0; float arm=floor(k*2.0)*3.1416; float a=mix(arm + log(max(r-3.0,0.1)+1.0)*2.8 + (fract(k*2.0)-0.5)*0.6, arm+(fract(k*2.)-0.5)*0.35, bar) - t*0.25; float rr=bar>0.5? (k*2.0-floor(k*2.0)-0.5)*8.0 : r; return vec3(cos(a)*rr, h*0.4, sin(a)*rr*(bar>0.5?0.35:1.0)) ; }
        if(s<2.5){ vec3 d=normalize(vec3(cos(th)*sqrt(1.0-h*h), h, sin(th)*sqrt(1.0-h*h))); float rr=r*0.55; float a=t*w*0.2; return vec3(d.x*cos(a)-d.z*sin(a), d.y*0.7, d.x*sin(a)+d.z*cos(a))*rr; }
        float a=th - t*w*0.35; vec3 p=vec3(cos(a)*r, h*0.5, sin(a)*r); float pull=smoothstep(4.0,14.0,r); vec3 comp=vec3(16.0*cos(t*0.15),2.0,16.0*sin(t*0.15)); return mix(p, comp + (p-comp)*0.15*k + vec3(sin(r*3.0+t)*2.0, 0.0, cos(r*2.0+t)*2.0)*pull, pull*0.7*(0.5+0.5*sin(t*0.2+k)));}
      void main(){ vec3 p = mix(place(from), place(shape), mix_); vec4 mv=modelViewMatrix*vec4(p,1.0); gl_Position=projectionMatrix*mv; float r=seed.x; gl_PointSize=(1.2+2.2*seed.w*seed.w)*(60.0/-mv.z);
        vC = mix(vec3(1.0,0.85,0.6), mix(vec3(0.5,0.7,1.0), vec3(1.0,0.5,0.8), step(0.93,seed.w)), smoothstep(1.0,6.0,r)); vA = 0.55*exp(-r*0.05); }`,
    fragmentShader: `varying vec3 vC; varying float vA; void main(){ vec2 d=gl_PointCoord-0.5; float f=exp(-dot(d,d)*18.0); gl_FragColor=vec4(vC*f*vA*1.6, 1.0); }` });
  const pts = new THREE.Points(g, mat); pts.frustumCulled = false; st.scene.add(pts);
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.8, 24, 16), new THREE.MeshBasicMaterial({ color: 0xffe2b0 })); st.scene.add(core);
  let T = mode === 'poster' ? 30 : 0, cur = 0, mx = 1, hold = 0;
  return sim({ st, P, set(k) { if (k === 'shape') P.auto = 0; }, step(dt) { if (mode !== 'poster') T += dt * P.spin; const s = Math.round(P.shape); if (s !== cur) { mat.uniforms.from.value = cur; cur = s; mx = 0; } mx = Math.min(1, mx + dt * 0.5); if (P.auto && mode !== 'poster') { hold += dt; if (hold > 12) { hold = 0; P.shape = (s + 1) % 4; } } mat.uniforms.t.value = T; mat.uniforms.shape.value = cur; mat.uniforms.mix_.value = mx * mx * (3 - 2 * mx); mat.uniforms.arms.value = Math.round(P.arms); g.setDrawRange(0, Math.round(P.count)); },
    action(a) { const M = { spiral: 0, barred: 1, elliptical: 2, collision: 3 }; if (a in M) { P.auto = 0; P.shape = M[a]; } if (a === 'tour') P.auto = 1; if (a === 'fast') P.spin = 4; },
    readouts: () => [['Form', ['spiral', 'barred spiral', 'elliptical', 'collision'][cur]], ['Stars drawn', Math.round(P.count).toLocaleString('en-US')], ['Spiral arms', String(Math.round(P.arms))], ['Elapsed', fmt(T * 25, 0) + ' million years (illustrative)'], ['Computed on', 'your GPU, every frame']] });
}
