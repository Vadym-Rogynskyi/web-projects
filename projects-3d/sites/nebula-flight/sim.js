// Fly through a nebula: volumetric ray marching through layered noise. Each pixel takes 48 steps into the cloud,
// adding emitted colour and absorbing light, so dense knots glow and dark lanes block the stars behind.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { shaderScreen, RAY } from '../kit/shade.js';
export async function create(canvas, { params, mode }) {
  const P = { speed: 1, density: 1, palette: 0, ...params };
  const st = stage(canvas, mode, { clear: 0, hemi: false, sun: false, cam: { radius: 1, posterRadius: 1, phi: 1.5, theta: 0.0, auto: 0.03, min: 0.5, max: 2 } });
  const sh = shaderScreen(st, RAY + `uniform float fly, dens, palm;
    vec3 colr(float t){ if(palm<0.5) return pal(t, vec3(0.5,0.3,0.5), vec3(0.5,0.4,0.4), vec3(1.0), vec3(0.75,0.4,0.15)); if(palm<1.5) return pal(t, vec3(0.3,0.5,0.6), vec3(0.4,0.4,0.5), vec3(1.0), vec3(0.4,0.55,0.75)); return pal(t, vec3(0.6,0.4,0.2), vec3(0.4,0.3,0.2), vec3(1.0), vec3(0.0,0.1,0.2)); }
    void main(){ vec3 rd=rayDir(1.3); vec3 ro=vec3(0.0,0.0,-fly); vec3 acc=vec3(0.0); float T=1.0;
      for(int i=0;i<48;i++){ float t=0.15+float(i)*0.12; vec3 p=ro+rd*t; float d=fbm(p*0.9+vec3(0.0,iTime*0.02,0.0)); d=smoothstep(0.42,0.85,d)*dens; if(d>0.001){ vec3 c=colr(d*1.4+p.z*0.05)*(1.6*d); acc+=T*c*0.12; T*=exp(-d*0.16); } if(T<0.03) break; }
      float s=pow(hash(floor(rd*400.0)),40.0)*3.0; vec3 col=acc+T*(vec3(s)+vec3(0.01,0.01,0.03)); gl_FragColor=vec4(col/(1.0+col)*1.3,1.0); }`, { fly: { value: 0 }, dens: { value: 1 }, palm: { value: 0 } });
  let Z = mode === 'poster' ? 6 : 0, T = 0;
  return sim({ st, P, step(dt) { T += dt; if (mode !== 'poster') Z += dt * 0.35 * P.speed; sh.u.fly.value = Z; sh.u.dens.value = P.density; sh.u.palm.value = Math.round(P.palette); sh.update(T); },
    action(a) { if (a === 'rose') P.palette = 0; if (a === 'teal') P.palette = 1; if (a === 'gold') P.palette = 2; if (a === 'warp') P.speed = 5; if (a === 'drift') P.speed = 0.4; if (a === 'thick') P.density = 1.8; },
    readouts: () => [['Distance flown', fmt(Z * 3.2, 1) + ' light-years (illustrative)'], ['Samples per pixel', '48'], ['Cloud density', fmt(P.density, 2)], ['Palette', ['rose emission', 'teal oxygen', 'gold dust'][Math.round(P.palette)]], ['Technique', 'volumetric ray marching through fBm noise']] });
}
