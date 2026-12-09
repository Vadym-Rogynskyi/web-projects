// Black Hole — every pixel traces a ray of light backwards through curved spacetime around a
// non-spinning (Schwarzschild) black hole. Units: Schwarzschild radius r_s = 1.
import * as THREE from 'three';
import { orbit } from '../kit/orbit.js';

const FRAG = /* glsl */`
precision highp float;
uniform vec2 uRes; uniform vec3 uCam; uniform mat3 uRot; uniform float uFov, uTime, uDisk, uDoppler, uSteps;
varying vec2 vUv;
float hash(vec3 p){ p = fract(p*0.3183099+.1); p *= 17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
  float a=fract(sin(dot(i,vec2(127.1,311.7)))*43758.5), b=fract(sin(dot(i+vec2(1,0),vec2(127.1,311.7)))*43758.5),
        c=fract(sin(dot(i+vec2(0,1),vec2(127.1,311.7)))*43758.5), d=fract(sin(dot(i+vec2(1,1),vec2(127.1,311.7)))*43758.5);
  return mix(mix(a,b,f.x),mix(c,d,f.x),f.y); }
vec3 blackbody(float t){ // t ~ 0..1.6, warm to blue-white
  return clamp(vec3(1.0, 0.45+0.5*t, 0.12+0.7*t*t), 0.0, 1.6) * (0.4 + t); }
vec3 sky(vec3 d){
  vec3 c = vec3(0.0);
  vec3 q1 = d*160.0; vec3 g = floor(q1); float h = hash(g);
  if(h > 0.985) c += vec3(0.8,0.85,1.0) * smoothstep(0.22, 0.0, length(fract(q1)-0.5)) * (h-0.985)*120.0;
  vec3 q2 = d*60.0; vec3 g2 = floor(q2); float h2 = hash(g2+7.0);
  if(h2 > 0.992) c += vec3(1.0,0.85,0.7) * smoothstep(0.18, 0.0, length(fract(q2)-0.5)) * 2.0;
  float band = exp(-pow(d.y*3.2 + 0.4*d.x, 2.0)); // a faint galactic band
  c += vec3(0.16,0.12,0.2) * band * (0.6 + 0.6*noise(d.xz*9.0));
  return c;
}
void main(){
  vec2 p = (vUv*2.0-1.0); p.x *= uRes.x/uRes.y;
  vec3 dir = normalize(uRot * vec3(p * tan(uFov*0.5), -1.0));
  vec3 pos = uCam, vel = dir;
  vec3 h = cross(pos, vel); float h2 = dot(h,h);
  vec3 col = vec3(0.0); float alpha = 0.0; bool captured = false;
  for(int i=0;i<400;i++){
    if(float(i) > uSteps) break;
    float r = length(pos);
    if(r < 1.0){ captured = true; break; }
    if(r > 80.0 && dot(pos,vel) > 0.0) break;
    float dt = clamp(0.06*r, 0.015, 2.5);
    vec3 acc = -1.5 * h2 * pos / pow(r, 5.0);
    vec3 np = pos + (vel + acc*dt)*dt;
    // crossing the disk plane y = 0
    if(pos.y*np.y < 0.0){
      float f = pos.y/(pos.y-np.y); vec3 q = mix(pos, np, f); float rq = length(q.xz);
      if(rq > 3.0 && rq < 14.0){
        float temp = pow(3.0/rq, 0.75) * pow(max(0.0, 1.0 - sqrt(3.0/rq)), 0.25) * 2.2;
        // Keplerian orbit (counter-clockwise seen from +y): velocity in units of c
        float v = sqrt(0.5/(rq - 1.0));
        vec3 vdir = normalize(vec3(-q.z, 0.0, q.x));
        float beta = clamp(v, 0.0, 0.8), gamma = 1.0/sqrt(1.0-beta*beta);
        float dop = 1.0 / (gamma * (1.0 - beta*dot(vdir, -normalize(vel)))); // >1 approaching
        float grav = sqrt(max(0.0, 1.0 - 1.5/rq));
        float g = mix(1.0, dop, uDoppler) * grav;
        float ang = atan(q.z, q.x) - uTime * 0.6 * pow(3.0/rq, 1.5);
        float turb = 0.55 + 0.45*noise(vec2(ang*6.0, rq*2.2)) * (0.6+0.4*noise(vec2(ang*19.0, rq*7.0)));
        float edge = smoothstep(3.0, 3.6, rq) * smoothstep(14.0, 9.0, rq);
        vec3 c = blackbody(temp * g) * pow(g, 3.0) * turb * edge * uDisk;
        float a = clamp(edge * 0.9 * turb, 0.0, 1.0);
        col += (1.0 - alpha) * c * a; alpha += (1.0 - alpha) * a;
        if(alpha > 0.98) break;
      }
    }
    vel += acc*dt; pos = np;
  }
  if(!captured) col += (1.0 - alpha) * sky(normalize(vel));
  col = col / (1.0 + col*0.6);         // gentle tone map
  col = pow(col, vec3(0.9));
  gl_FragColor = vec4(col, 1.0);
}`;

export async function create(canvas, { params, mode }) {
  const P = { disk: 1, doppler: 1, spin: 1, ...params };
  let R;
  try { R = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); }
  catch (e) { const x = canvas.getContext('2d'); x && (x.fillStyle = '#000', x.fillRect(0, 0, canvas.width, canvas.height)); return { resize() {}, set() {}, action() {}, pointer() {}, wheel() {}, frame() {}, readouts: () => [['WebGL', 'Not available']] }; }
  const scene = new THREE.Scene(), ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const cam = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
  const ctl = orbit(cam, { radius: mode === 'poster' ? 19 : 24, phi: mode === 'poster' ? 1.47 : 1.4, theta: 0.2, auto: 0.04, min: 5, max: 60 });
  const U = { uRes: { value: new THREE.Vector2(1, 1) }, uCam: { value: new THREE.Vector3() }, uRot: { value: new THREE.Matrix3() }, uFov: { value: 50 * Math.PI / 180 }, uTime: { value: 0 }, uDisk: { value: 1 }, uDoppler: { value: 1 }, uSteps: { value: mode === 'embed' ? 220 : 320 } };
  const mat = new THREE.ShaderMaterial({ uniforms: U, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: FRAG, depthTest: false, depthWrite: false });
  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat));
  let clock = 0, scale = 1;
  const RS_SGRA = 12.7e6; // km, Schwarzschild radius of Sagittarius A* (~4.3 million suns)
  return {
    resize(w, h, dpr) {
      scale = mode === 'poster' ? 1 : Math.min(1, dpr) * (w * h > 1.2e6 ? 0.7 : 0.9);
      R.setPixelRatio(scale); R.setSize(w, h, false); U.uRes.value.set(w, h); cam.aspect = w / h; cam.updateProjectionMatrix();
    },
    set(k, v) { P[k] = v; },
    action(a) {
      if (a === 'edge') { ctl.state.phi = 1.52; ctl.state.radius = 22; }
      if (a === 'top') { ctl.state.phi = 0.35; ctl.state.radius = 26; }
      if (a === 'close') { ctl.state.phi = 1.45; ctl.state.radius = 7; }
    },
    pointer: (x, y, d, k) => ctl.pointer(x, y, d, k), wheel: (dy) => ctl.wheel(dy),
    frame(t, dt) {
      clock += dt * P.spin; ctl.update(dt); cam.updateMatrixWorld();
      U.uCam.value.copy(cam.position); U.uRot.value.setFromMatrix4(cam.matrixWorld);
      U.uTime.value = clock; U.uDisk.value = P.disk; U.uDoppler.value = P.doppler;
      R.render(scene, ortho);
    },
    readouts() {
      const r = cam.position.length(), dil = Math.sqrt(Math.max(0, 1 - 1 / r));
      return [
        ['Your distance', `${r.toFixed(1)} r_s`],
        ['Clocks here tick at', `${(dil * 100).toFixed(1)}% of far away`],
        ['Shadow radius', '≈ 2.6 r_s'],
        ['Photon sphere', '1.5 r_s'],
        ['Inner disk edge (ISCO)', '3 r_s'],
        ['If this were Sgr A*', `you'd be ${(r * RS_SGRA / 1e6).toFixed(0)} million km away`],
      ];
    },
  };
}
