// Aurora — shader-painted auroral curtains over a mountain lake. Activity is simulated.
import * as THREE from 'three';
import { renderer } from '../kit/orbit.js';

const frag = /* glsl */`
precision highp float;
uniform vec2 uRes; uniform float uTime, uKp, uRed, uSpeed; uniform vec2 uLook;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*noise(p);p*=2.03;a*=.5;}return v;}
vec3 sky(vec2 uv){ // uv.y from 0 (horizon) upward
  vec3 col=mix(vec3(.01,.02,.05),vec3(.0,.0,.015),clamp(uv.y,0.,1.));
  // stars
  vec2 g=uv*vec2(uRes.x/uRes.y,1.)*180.; vec2 id=floor(g); float h=hash(id);
  if(h>.985){vec2 f=fract(g)-.5; float tw=.6+.4*sin(uTime*2.+h*90.); col+=vec3(.8,.85,1.)*smoothstep(.12,0.,length(f))*tw*(h-.985)*60.;}
  // aurora: several curtains, each a wavy ribbon with vertical rays
  float act=uKp/9.;
  vec3 aur=vec3(0.);
  for(int i=0;i<4;i++){
    float fi=float(i);
    float t=uTime*uSpeed*(.05+.02*fi);
    float x=uv.x*(1.2+fi*.25)+uLook.x*.3;
    float base=.06+.1*fi*act+.16*sin(x*.9+fi*1.7+t*2.)+.06*sin(x*2.3+t*3.+fi)+.1*fbm(vec2(x*1.3+t,fi*3.1));
    float h=uv.y-base;
    float rays=pow(fbm(vec2(x*28.+t*6.,fi*7.)),2.2);
    float band=smoothstep(-.02,.03,h)*exp(-h*(6.5-act*3.5));
    float bright=band*(.35+1.6*rays)*(.25+act*1.1)*(1.-fi*.18);
    vec3 green=vec3(.25,1.,.55), teal=vec3(.1,.9,.8), red=vec3(1.,.18,.35), violet=vec3(.55,.3,1.);
    vec3 c=mix(green,teal,.3+.3*sin(fi+x));
    c=mix(c,mix(red,violet,.4),smoothstep(.12,.5,h)*uRed*act*1.4); // high-altitude oxygen red
    aur+=c*bright;
  }
  return col+aur;
}
float ridge(float x){return 1.-abs(2.*fbm(vec2(x,3.7))-1.);}
float mountains(float x){return .006+.075*pow(ridge(x*1.3),4.)+.02*pow(ridge(x*4.2),3.)+.006*fbm(vec2(x*16.,9.));}
void main(){
  vec2 uv=gl_FragCoord.xy/uRes; uv.x*=uRes.x/uRes.y;
  float horizon=.22;
  vec3 col;
  float m=horizon+mountains(uv.x+uLook.x*.1)*.9;
  if(uv.y>horizon){
    vec2 s=vec2(uv.x,(uv.y-horizon)/(1.-horizon));
    col=sky(s);
    if(uv.y<m){ // mountain silhouette, faint rim from aurora glow
      vec3 rim=sky(vec2(uv.x,.3))*.12; float hgt=(uv.y-horizon)/max(.001,m-horizon); col=mix(vec3(.004,.007,.012),vec3(.02,.035,.05),hgt)+rim*smoothstep(m-.03,m,uv.y);
      float snow=smoothstep(.7,1.,fbm(vec2(uv.x*30.,uv.y*60.)))*smoothstep(m-.08,m,uv.y); col+=snow*sky(vec2(uv.x,.3))*.15;
    }
  } else {
    // lake reflection with ripples
    float d=horizon-uv.y;
    float rip=(fbm(vec2(uv.x*6.,d*40.-uTime*.3))-.5)*.008*(1.+d*5.);
    vec2 r=vec2(uv.x+rip,(d*1.1)/(horizon)*.45+rip*.4);
    float mr=mountains(uv.x+rip+uLook.x*.1)*.9;
    col=(d*1.1<mr)? vec3(.004,.006,.01) : sky(r)*.55;
    col*=.7+.3*smoothstep(0.,.3,d);
    col+=vec3(.02,.04,.06)*smoothstep(.0,.004,abs(d-.0)) * 0.;
  }
  col=1.-exp(-col*1.25); // tonemap
  col+= (hash(gl_FragCoord.xy+uTime)-.5)*.015;
  gl_FragColor=vec4(pow(col,vec3(.9)),1.);
}`;

export async function create(canvas, { params, mode }) {
  const R = renderer(THREE, canvas);
  R.outputColorSpace = THREE.LinearSRGBColorSpace;
  const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const P = { ...params };
  const u = { uRes: { value: new THREE.Vector2(1, 1) }, uTime: { value: 0 }, uKp: { value: P.kp }, uRed: { value: P.red }, uSpeed: { value: P.speed }, uLook: { value: new THREE.Vector2() } };
  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: u, fragmentShader: frag, vertexShader: 'void main(){gl_Position=vec4(position,1.);}' })));
  let kpShown = P.kp, storm = 0, drag = null, look = 0, lookT = 0, substorms = 0, simT = mode === 'poster' ? 40 : 0;
  return {
    resize(w, h, dpr) { R.setPixelRatio(dpr); R.setSize(w, h, false); u.uRes.value.set(w * dpr, h * dpr); },
    set(k, v) { P[k] = v; },
    action(a) { if (a === 'substorm') { storm = 1; substorms++; } if (a === 'calm') { P.kp = 2; } },
    pointer(x, y, down, kind) { if (kind === 'down') drag = x; else if (kind === 'up') drag = null; else if (down && drag !== null) { lookT += (x - drag) * 3; drag = x; } },
    frame(t, dt) {
      simT += dt;
      storm = Math.max(0, storm - dt * 0.12);
      // the "activity" drifts gently on its own, like a real night
      const drift = Math.sin(simT * 0.11) * 0.6 + Math.sin(simT * 0.037) * 0.5;
      kpShown += ((Math.min(9, P.kp + drift + storm * 4)) - kpShown) * Math.min(1, dt * 1.5);
      look += (lookT - look) * Math.min(1, dt * 3);
      u.uTime.value = simT * (1 + storm * 2); u.uKp.value = Math.max(0, kpShown); u.uRed.value = P.red; u.uSpeed.value = P.speed; u.uLook.value.set(look, 0);
      R.render(scene, cam);
    },
    readouts: () => {
      const kp = Math.max(0, kpShown);
      const lat = kp <= 5 ? 66.5 - 2.04 * kp : 56.3 - 2.05 * (kp - 5); // approx. equatorward edge (NOAA SWPC Kp table)
      const name = kp < 3 ? 'Quiet' : kp < 5 ? 'Active' : kp < 6 ? 'Minor storm (G1)' : kp < 7 ? 'Moderate storm (G2)' : kp < 8 ? 'Strong storm (G3)' : 'Severe storm (G4+)';
      return [['Kp (simulated)', kp.toFixed(1)], ['Conditions', name], ['Visible to ~', lat.toFixed(0) + '° magnetic lat.'], ['Green glow', '~100–250 km up'], ['Red glow', kp > 5 ? 'Likely, 250+ km' : 'Faint'], ['Substorms', substorms]];
    },
  };
}
