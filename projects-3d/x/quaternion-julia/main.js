// A quaternion Julia set: the 4D cousin of the Julia fractal, z → z² + c with z and c quaternions. We ray-march a 3D
// slice of the 4D object; as c drifts the shape melts and reforms. Drag to steer c; tap to cycle colour moods.
import { world, THREE, say, stat, fullscreenShader } from '../kit/imm.js';
const W = world({ clear: 0x000000, tone: false });
const u = fullscreenShader(W, `uniform vec4 C; uniform float mood; uniform float slice;
vec4 qsq(vec4 a){ return vec4(a.x*a.x-dot(a.yzw,a.yzw), 2.*a.x*a.yzw); }
float de(vec3 p, out float trap){ vec4 z=vec4(p,slice); vec4 dz=vec4(1,0,0,0); trap=1e9; float m=dot(z,z);
  for(int i=0;i<11;i++){ dz=2.*vec4(z.x*dz.x-dot(z.yzw,dz.yzw), z.x*dz.yzw+dz.x*z.yzw+cross(z.yzw,dz.yzw)); z=qsq(z)+C; m=dot(z,z); trap=min(trap,m); if(m>16.) break; }
  return .25*sqrt(m/dot(dz,dz))*log(m); }
vec3 nrm(vec3 p){ float t; vec2 e=vec2(.001,0); return normalize(vec3(de(p+e.xyy,t)-de(p-e.xyy,t),de(p+e.yxy,t)-de(p-e.yxy,t),de(p+e.yyx,t)-de(p-e.yyx,t))); }
void main(){ vec2 uv=(gl_FragCoord.xy-.5*iRes)/iRes.y; float a=iTime*.15; vec3 ro=vec3(3.3*sin(a),.9*sin(a*.7),3.3*cos(a)); vec3 f=normalize(-ro), r=normalize(cross(vec3(0,1,0),f)), up=cross(f,r); vec3 rd=normalize(f*1.7+uv.x*r+uv.y*up);
  float t=0., trap=0.; bool hit=false; for(int i=0;i<140;i++){ float d=de(ro+rd*t,trap); if(d<.0008){hit=true;break;} t+=d; if(t>6.) break; }
  vec3 bg=mix(vec3(.02,.01,.05), mood<.5? vec3(.15,.05,.25): mood<1.5? vec3(.0,.12,.16): vec3(.2,.12,.02), uv.y+.5);
  vec3 col=bg; if(hit){ vec3 p=ro+rd*t, n=nrm(p); vec3 l=normalize(vec3(.6,.8,.4)); float dif=max(dot(n,l),0.), sp=pow(max(dot(reflect(rd,n),l),0.),24.), fr=pow(1.+dot(rd,n),3.);
    vec3 pal = mood<.5? .5+.5*cos(6.28*(trap*1.4+vec3(0.,.33,.67))) : mood<1.5? .5+.5*cos(6.28*(trap*1.2+vec3(.5,.6,.7))) : .5+.5*cos(6.28*(trap*1.1+vec3(.0,.1,.2)));
    col=pal*(.15+.85*dif)+sp*.8+fr*vec3(.6,.7,1.)*.5; col=mix(col,bg,1.-exp(-.05*t*t)); }
  gl_FragColor=vec4(pow(col,vec3(.85)),1.); }`, { C: { value: new THREE.Vector4(-0.2, 0.6, 0.2, 0.2) }, mood: { value: 0 }, slice: { value: 0 } });
let off = [0, 0], mood = 0; W.on('move', (p) => { if (p.down) { off[0] += p.dx * 0.4; off[1] += p.dy * 0.4; } }); W.on('tap', () => { mood = (mood + 1) % 3; u.mood.value = mood; });
W.loop((dt, t) => { u.iTime.value = t; const c = u.C.value; c.set(-0.25 + 0.2 * Math.cos(t * 0.21) + off[0], 0.55 + 0.15 * Math.sin(t * 0.17) + off[1], 0.2 * Math.sin(t * 0.13), 0.15 * Math.cos(t * 0.19)); u.slice.value = 0.1 * Math.sin(t * 0.11);
  say(`c = ${c.x.toFixed(2)} + ${c.y.toFixed(2)}i + ${c.z.toFixed(2)}j + ${c.w.toFixed(2)}k`); stat('z → z² + c in quaternions<br>slice w = ' + u.slice.value.toFixed(3)); }, 6);
