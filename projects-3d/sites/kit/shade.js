// Full-screen fragment-shader helper. The quad is drawn behind everything; the orbit camera's position and rotation are
// passed in, so ray-marched scenes can be dragged around like any other 3D scene.
import { THREE } from './stage.js';
export const NOISE = `
float hash(vec3 p){ p=fract(p*0.3183099+.1); p*=17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float noise(vec3 x){ vec3 i=floor(x); vec3 f=fract(x); f=f*f*(3.0-2.0*f);
  return mix(mix(mix(hash(i+vec3(0,0,0)),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ float a=0.5, s=0.0; for(int i=0;i<5;i++){ s+=a*noise(p); p*=2.02; a*=0.5; } return s; }
vec3 pal(float t, vec3 a, vec3 b, vec3 c, vec3 d){ return a + b*cos(6.28318*(c*t+d)); }
`;
export function shaderScreen(st, frag, uniforms = {}, scale = 1) {
  const mat = new THREE.ShaderMaterial({
    uniforms: { iTime: { value: 0 }, iRes: { value: new THREE.Vector2(1, 1) }, camPos: { value: new THREE.Vector3() }, camRot: { value: new THREE.Matrix3() }, ...uniforms },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: 'precision highp float; uniform float iTime; uniform vec2 iRes; uniform vec3 camPos; uniform mat3 camRot; varying vec2 vUv;\n' + NOISE + frag,
    depthTest: false, depthWrite: false, toneMapped: false,
  });
  const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); q.frustumCulled = false; q.renderOrder = -10; st.scene.add(q);
  const v2 = new THREE.Vector2(), m4 = new THREE.Matrix4();
  return { mat, mesh: q, u: mat.uniforms, update(t) { mat.uniforms.iTime.value = t; st.R.getDrawingBufferSize(v2); mat.uniforms.iRes.value.copy(v2); st.cam.updateMatrixWorld(); mat.uniforms.camPos.value.copy(st.cam.position).multiplyScalar(scale); mat.uniforms.camRot.value.setFromMatrix4(m4.extractRotation(st.cam.matrixWorld)); } };
}
// Ray direction helper for fragment shaders: vec3 rd = rayDir(1.6);
export const RAY = 'vec3 rayDir(float f){ vec2 uv = (gl_FragCoord.xy - 0.5*iRes)/iRes.y; return normalize(camRot * vec3(uv, -f)); }\n';
