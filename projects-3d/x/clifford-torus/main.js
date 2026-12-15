// The Clifford torus: a perfectly flat torus living in 4D, (cos a, sin a, cos b, sin b)/√2. Rotating it in 4D and
// stereographically projecting it into our space makes a doughnut that endlessly turns itself inside out.
// Liquid-metal stripes show its two families of circles. Drag to orbit; tap to switch stripe style.
import { world, THREE, say, stat } from '../kit/imm.js';
const W = world({ clear: 0x120a1e, fov: 40, orbit: { radius: 11, phi: 1.1, theta: 0.3, auto: 0.07, min: 4, max: 30 }, exposure: 1.1 });
const N = 180, M = 90; const g = new THREE.BufferGeometry(); const pos = new Float32Array((N + 1) * (M + 1) * 3), uv = new Float32Array((N + 1) * (M + 1) * 2); const idx = [];
for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) { const k = i * (M + 1) + j; uv[k * 2] = i / N; uv[k * 2 + 1] = j / M; if (i < N && j < M) { const a = k, b = k + M + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); } }
g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx);
const mat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { mode: { value: 0 }, t: { value: 0 } }, vertexShader: 'varying vec2 vUv; varying vec3 vN; varying vec3 vP; void main(){ vUv=uv; vN=normalize(normalMatrix*normal); vec4 mv=modelViewMatrix*vec4(position,1.); vP=mv.xyz; gl_Position=projectionMatrix*mv; }',
  fragmentShader: `uniform float mode; uniform float t; varying vec2 vUv; varying vec3 vN; varying vec3 vP; void main(){ vec3 n=normalize(vN); if(!gl_FrontFacing) n=-n; vec3 v=normalize(-vP); float fr=pow(1.-abs(dot(n,v)),2.5);
  float s1=smoothstep(.45,.5,abs(fract(vUv.x*16.)-.5)), s2=smoothstep(.45,.5,abs(fract(vUv.y*8.)-.5)); float s = mode<.5? max(s1,s2) : mode<1.5? s1 : smoothstep(.4,.5,abs(fract(vUv.x*12.+vUv.y*12.)-.5));
  vec3 base = mix(vec3(.9,.35,.65), vec3(.25,.7,1.), vUv.y); base = mix(base, vec3(1.,.85,.4), s*.9); vec3 env = mix(vec3(.08,.04,.15), vec3(1.,.8,.95), .5+.5*reflect(-v,n).y);
  float sp=pow(max(dot(reflect(-v,n),normalize(vec3(.4,.8,.3))),0.),40.); gl_FragColor=vec4(base*(.25+.75*max(dot(n,normalize(vec3(.3,.9,.5))),0.))+env*fr*.7+sp, 1.); }` });
const mesh = new THREE.Mesh(g, mat); W.scene.add(mesh); let a1 = 0, mode = 0; const MODES = ['both circle families', 'one family of circles', 'diagonal (Villarceau) stripes'];
W.on('tap', () => { mode = (mode + 1) % 3; mat.uniforms.mode.value = mode; });
W.loop((dt, t) => { a1 += dt * 0.45; const c = Math.cos(a1), s = Math.sin(a1), c2 = Math.cos(a1 * 0.37), s2 = Math.sin(a1 * 0.37);
  for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) { const a = i / N * 6.2832, b = j / M * 6.2832; let x = Math.cos(a) / Math.SQRT2, y = Math.sin(a) / Math.SQRT2, z = Math.cos(b) / Math.SQRT2, w = Math.sin(b) / Math.SQRT2; [x, w] = [x * c - w * s, x * s + w * c]; [y, z] = [y * c2 - z * s2, y * s2 + z * c2]; const k = 1 / (1.0001 - w); const q = (i * (M + 1) + j) * 3; pos[q] = x * k * 1.8; pos[q + 1] = y * k * 1.8; pos[q + 2] = z * k * 1.8; }
  g.attributes.position.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingSphere(); say(MODES[mode]); stat('flat torus in 4D · zero curvature<br>projected stereographically'); }, 2.5);
