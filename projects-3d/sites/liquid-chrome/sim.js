// Liquid chrome: seven ray-marched blobs merge with a smooth minimum, so where they meet they flow together like
// mercury. The surface reflects a procedural studio sky; the material slider runs from mirror chrome to soft candy.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { shaderScreen, RAY } from '../kit/shade.js';
export async function create(canvas, { params, mode }) {
  const P = { blend: 0.6, speed: 1, gloss: 1, blobs: 7, ...params };
  const st = stage(canvas, mode, { clear: 0, hemi: false, sun: false, cam: { radius: 6, posterRadius: 5, phi: 1.25, theta: 0.5, auto: 0.05, min: 3, max: 12 } });
  const sh = shaderScreen(st, RAY + `uniform float blend, gloss, nb;
    float smin(float a, float b, float k){ float h=clamp(0.5+0.5*(b-a)/k,0.,1.); return mix(b,a,h)-k*h*(1.0-h); }
    float map(vec3 p){ float d=1e9; for(int i=0;i<9;i++){ if(float(i)>=nb) break; float fi=float(i); vec3 c=vec3(sin(iTime*0.7+fi*1.7)*1.3, cos(iTime*0.53+fi*2.3)*0.9, sin(iTime*0.41+fi*0.9)*1.2); d=smin(d, length(p-c)-(0.45+0.15*sin(fi*3.1+iTime*0.3)), blend); } return d; }
    vec3 sky(vec3 d){ float y=d.y; vec3 c=mix(vec3(0.05,0.05,0.09), vec3(0.75,0.82,0.95), smoothstep(-0.2,0.9,y)); c+=vec3(1.0,0.55,0.3)*smoothstep(0.96,1.0,dot(d,normalize(vec3(0.8,0.3,0.2))))*2.0; c+=vec3(0.4,0.6,1.0)*smoothstep(0.97,1.0,dot(d,normalize(vec3(-0.7,0.5,-0.4))))*1.5; c+=0.25*step(0.98,fract(atan(d.z,d.x)*3.0))*smoothstep(0.0,0.3,y); return c; }
    void main(){ vec3 ro=camPos, rd=rayDir(1.7); float t=0.0; bool hit=false; for(int i=0;i<90;i++){ float d=map(ro+rd*t); if(d<0.001){hit=true;break;} t+=d; if(t>20.0) break; }
      vec3 col=sky(rd)*0.6; if(hit){ vec3 p=ro+rd*t; vec2 e=vec2(0.001,0.); vec3 n=normalize(vec3(map(p+e.xyy)-map(p-e.xyy),map(p+e.yxy)-map(p-e.yxy),map(p+e.yyx)-map(p-e.yyx))); vec3 r=reflect(rd,n); float fr=pow(1.0-max(dot(-rd,n),0.0),3.0); vec3 candy=pal(dot(n,vec3(0.3,0.5,0.2))+iTime*0.05, vec3(0.6,0.5,0.6), vec3(0.4), vec3(1.0), vec3(0.0,0.2,0.5)); col=mix(candy*(0.4+0.6*max(dot(n,normalize(vec3(0.5,0.8,0.3))),0.0)), sky(r)*(0.8+0.6*fr), gloss); }
      gl_FragColor=vec4(pow(col,vec3(0.9)),1.0); }`, { blend: { value: 0.6 }, gloss: { value: 1 }, nb: { value: 7 } });
  let T = mode === 'poster' ? 3 : 0;
  return sim({ st, P, step(dt) { if (mode !== 'poster') T += dt * P.speed; sh.u.blend.value = P.blend; sh.u.gloss.value = P.gloss; sh.u.nb.value = Math.round(P.blobs); sh.update(T); },
    action(a) { if (a === 'chrome') P.gloss = 1; if (a === 'candy') P.gloss = 0.1; if (a === 'merge') P.blend = 1.2; if (a === 'apart') P.blend = 0.05; if (a === 'calm') P.speed = 0.3; if (a === 'wild') P.speed = 2.5; },
    readouts: () => [['Blobs', String(Math.round(P.blobs))], ['Merge radius k', fmt(P.blend, 2)], ['Finish', P.gloss > 0.7 ? 'mirror chrome' : P.gloss < 0.3 ? 'candy' : 'satin'], ['Technique', 'sphere tracing + smooth minimum'], ['Reflections', 'procedural studio sky']] });
}
