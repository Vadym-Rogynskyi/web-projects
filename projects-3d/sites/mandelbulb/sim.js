// The Mandelbulb, ray-marched live: a 3D cousin of the Mandelbrot set using 'triplex' powers in spherical coordinates.
// Every pixel fires a ray and steps forward by a distance estimate until it touches the fractal's surface.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { shaderScreen, RAY } from '../kit/shade.js';
export async function create(canvas, { params, mode }) {
  const P = { power: 8, auto: 1, glow: 1, hue: 0.6, ...params };
  const st = stage(canvas, mode, { clear: 0x000000, hemi: false, sun: false, cam: { radius: 3.9, posterRadius: 3.1, phi: 1.2, theta: 0.6, auto: 0.06, min: 1.4, max: 6 } });
  const sh = shaderScreen(st, RAY + `uniform float power, glow, hue;
    float DE(vec3 p, out float trap){ vec3 z=p; float dr=1.0, r=0.0; trap=1e9; for(int i=0;i<8;i++){ r=length(z); if(r>2.0) break; float th=acos(clamp(z.y/r,-1.,1.))*power, ph=atan(z.z,z.x)*power; dr=pow(r,power-1.0)*power*dr+1.0; float zr=pow(r,power); z=zr*vec3(sin(th)*cos(ph), cos(th), sin(th)*sin(ph))+p; trap=min(trap, length(z)); } return 0.5*log(r)*r/dr; }
    void main(){ vec3 ro=camPos, rd=rayDir(1.8); float t=0.0, tr=0.0, steps=0.0; bool hit=false; float b=dot(ro,rd), c=dot(ro,ro)-1.44, h=b*b-c; if(h>0.0){ t=max(0.0,-b-sqrt(h)); for(int i=0;i<110;i++){ vec3 p=ro+rd*t; float d=DE(p,tr); if(d<0.0007*t){hit=true;break;} t+=d; steps+=1.0; if(t>8.0) break; } }
      vec3 bg=mix(vec3(0.02,0.02,0.05), vec3(0.08,0.04,0.12), gl_FragCoord.y/iRes.y); vec3 col=bg + glow*steps/110.0*pal(0.6+hue,vec3(0.5),vec3(0.5),vec3(1.0),vec3(0.0,0.33,0.67))*0.6;
      if(hit){ vec3 p=ro+rd*t; float tt; vec2 e=vec2(0.0008,0.0); vec3 n=normalize(vec3(DE(p+e.xyy,tt)-DE(p-e.xyy,tt), DE(p+e.yxy,tt)-DE(p-e.yxy,tt), DE(p+e.yyx,tt)-DE(p-e.yyx,tt))); vec3 L=normalize(vec3(0.6,0.8,0.4)); float dif=clamp(dot(n,L),0.0,1.0), ao=1.0-steps/110.0; vec3 base=pal(tr*0.8+hue, vec3(0.55), vec3(0.45), vec3(1.0), vec3(0.0,0.15,0.3)); col=base*(0.25+dif*0.9)*ao + pow(clamp(dot(reflect(rd,n),L),0.,1.),24.0)*0.6; }
      gl_FragColor=vec4(pow(col,vec3(0.85)),1.0); }`, { power: { value: 8 }, glow: { value: 1 }, hue: { value: 0.6 } });
  let T = 0;
  return sim({ st, P, set(k) { if (k === 'power') P.auto = 0; }, step(dt) { T += dt; if (P.auto && mode !== 'poster') P.power = 5 + 3 * (0.5 - 0.5 * Math.cos(T * 0.15)) * 1.0 + 0.0; sh.u.power.value = P.power; sh.u.glow.value = P.glow; sh.u.hue.value = P.hue; sh.update(T); },
    action(a) { if (a === 'classic') { P.auto = 0; P.power = 8; } if (a === 'low') { P.auto = 0; P.power = 3; } if (a === 'morph') P.auto = 1; if (a === 'fire') P.hue = 0.0; if (a === 'ice') P.hue = 0.55; },
    readouts: () => [['Power n', fmt(P.power, 2)], ['Rule', 'z ← zⁿ + c in spherical coordinates'], ['Ray steps per pixel', 'up to 110'], ['Iterations', '8 per distance estimate'], ['Discovered', 'Daniel White & Paul Nylander, 2009']] });
}
