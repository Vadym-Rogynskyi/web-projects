// An endless ocean at sunset, ray-marched in a fragment shader. The sea surface is a sum of sharpened octaves of waves;
// each pixel finds where its ray meets the water, then lights it with sky reflection (Fresnel), sun glitter and
// subsurface green in the crests.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { shaderScreen, RAY } from '../kit/shade.js';
export async function create(canvas, { params, mode }) {
  const P = { waves: 1, sun: 0.08, speed: 1, ...params };
  const st = stage(canvas, mode, { clear: 0, hemi: false, sun: false, cam: { radius: 1, posterRadius: 1, phi: 1.62, theta: 0, auto: 0.01, min: 0.9, max: 1.1 } });
  const sh = shaderScreen(st, RAY + `uniform float amp, sunh;
    float wave(vec2 p, float t){ float h=0.0, a=0.6*amp, f=0.16; mat2 m=mat2(1.6,1.2,-1.2,1.6); for(int i=0;i<5;i++){ vec2 q=p*f + t*vec2(0.4,0.3)*(1.0+float(i)*0.2); float w=1.0-abs(sin(q.x+noise(vec3(q,0.0))*1.5)); w*=1.0-abs(sin(q.y*0.9)); h+=pow(w,3.0)*a; p=m*p; a*=0.45; f*=1.9; } return h; }
    vec3 skyc(vec3 d, vec3 sd){ float y=max(d.y,0.0); vec3 c=mix(vec3(1.0,0.55,0.3), vec3(0.18,0.2,0.45), pow(y,0.5)); c=mix(c, vec3(1.0,0.75,0.45), pow(max(dot(d,sd),0.0),8.0)*0.6); c+=vec3(1.0,0.8,0.5)*pow(max(dot(d,sd),0.0),900.0)*6.0; c+=vec3(1.0,0.6,0.5)*fbm(vec3(d.xz/(d.y+0.12)*2.0, iTime*0.02))*0.35*smoothstep(0.0,0.25,d.y); return c; }
    void main(){ vec3 rd=rayDir(1.4); vec3 ro=vec3(0.0,2.2,iTime*1.5); vec3 sd=normalize(vec3(0.0,sunh,1.0)); vec3 col;
      if(rd.y>0.0){ col=skyc(rd,sd); } else { float t=0.0; for(int i=0;i<60;i++){ vec3 p=ro+rd*t; float d=p.y-wave(p.xz,iTime); if(d<0.01*t) break; t+=d*0.6; if(t>200.0) break; }
        vec3 p=ro+rd*t; vec2 e=vec2(0.05*t*0.02+0.01,0.0); vec3 n=normalize(vec3(wave(p.xz-e.xy,iTime)-wave(p.xz+e.xy,iTime), 2.0*e.x, wave(p.xz-e.yx,iTime)-wave(p.xz+e.yx,iTime))); float fr=pow(1.0-max(dot(n,-rd),0.0),4.0)*0.85+0.08;
        vec3 sea=vec3(0.01,0.05,0.12)+vec3(0.05,0.2,0.22)*pow(max(p.y,0.0)/(amp+0.01),2.0)*0.6; col=mix(sea, skyc(reflect(rd,n),sd)*vec3(0.75,0.85,1.0), fr); col+=vec3(1.0,0.8,0.55)*pow(max(dot(reflect(rd,n),sd),0.0),120.0)*3.0; col=mix(col, skyc(vec3(rd.x,0.001,rd.z),sd), smoothstep(30.0,200.0,t)); }
      gl_FragColor=vec4(pow(col/(1.0+col*0.4),vec3(0.95)),1.0); }`, { amp: { value: 1 }, sunh: { value: 0.08 } });
  let T = mode === 'poster' ? 10 : 0;
  return sim({ st, P, step(dt) { if (mode !== 'poster') T += dt * P.speed; sh.u.amp.value = P.waves; sh.u.sunh.value = P.sun; sh.update(T); },
    action(a) { if (a === 'calm') P.waves = 0.35; if (a === 'storm') P.waves = 2; if (a === 'dusk') P.sun = 0.02; if (a === 'golden') P.sun = 0.12; if (a === 'high') P.sun = 0.4; },
    readouts: () => [['Wave height', fmt(P.waves, 2) + '×'], ['Sun elevation', fmt(Math.atan(P.sun) * 180 / Math.PI, 1) + '°'], ['Wave octaves', '5 sharpened sine layers'], ['Lighting', 'Fresnel sky reflection + sun glitter'], ['Technique', 'height-field ray marching']] });
}
