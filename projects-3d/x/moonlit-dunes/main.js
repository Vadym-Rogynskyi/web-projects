// Moonlit sand dunes. A ray-marched desert of crescent dunes under a full moon; sand streams off every crest in the
// wind and the dunes creep slowly downwind. Drag sideways to change the wind direction; tap to jump between night
// and golden hour.
import { world, THREE, say, stat, fullscreenShader } from '../kit/imm.js';
const W = world({ clear: 0x000000, tone: false });
const u = fullscreenShader(W, `uniform float wind; uniform float day;
float h21(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float n2(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float dunes(vec2 p){ vec2 w=vec2(cos(wind),sin(wind)); p+= w*iTime*.05; float a=dot(p,w), b=dot(p,vec2(-w.y,w.x)); float h=0., s=1.;
  for(int i=0;i<2;i++){ float ph=a*.09/s + n2(vec2(b*.04/s, a*.015))*1.6; float saw=fract(ph); h+= s*smoothstep(0.,.8,saw)*(1.-smoothstep(.8,1.,saw))*3.; s*=.3; a*=2.3; b*=2.1; }
  return h + n2(p*.03)*2.; }
float ripples(vec2 p){ return sin(dot(p,vec2(cos(wind+.3),sin(wind+.3)))*9.+n2(p*2.)*3.)*.015; }
void main(){ vec2 uv=(gl_FragCoord.xy-.5*iRes)/iRes.y; vec3 ro=vec3(0.,5.5,0.), rd=normalize(vec3(uv.x, uv.y-.12, 1.));
  vec3 moonD=normalize(mix(vec3(-.4,.35,1.), vec3(.8,.12,1.), day)); vec3 skyT=mix(vec3(.01,.02,.06), vec3(.25,.35,.6), day), skyH=mix(vec3(.05,.08,.16), vec3(1.,.6,.3), day);
  vec3 sky=mix(skyH, skyT, pow(max(rd.y,0.),.5)); float m=dot(rd,moonD); sky+= mix(vec3(.9,.92,1.), vec3(1.,.8,.4), day)*(smoothstep(.9985,.999,m)*1.5 + pow(max(m,0.),60.)*.25*(1.-day*.5));
  sky+= (1.-day)*step(.996,h21(floor(rd.xy*400.)))*smoothstep(0.,.3,rd.y)*.8;
  float t=.1; vec3 col=sky; bool hit=false; for(int i=0;i<160;i++){ vec3 p=ro+rd*t; float h=dunes(p.xz); if(p.y<h){ hit=true; break; } t+=max(.04,(p.y-h)*.3); if(t>120.) break; }
  if(hit){ vec3 p=ro+rd*t; vec2 e=vec2(.05,0.); float h=dunes(p.xz)+ripples(p.xz); vec3 n=normalize(vec3(dunes(p.xz-e.xy)+ripples(p.xz-e.xy)-dunes(p.xz+e.xy)-ripples(p.xz+e.xy), .1, dunes(p.xz-e.yx)+ripples(p.xz-e.yx)-dunes(p.xz+e.yx)-ripples(p.xz+e.yx)));
    float dif=max(dot(n,moonD),0.); vec3 sand=mix(vec3(.45,.5,.65), vec3(.95,.62,.35), day); col=sand*(.08+dif*mix(.75,1.1,day)) + skyT*.15; float sparkle=step(.995,h21(floor(p.xz*60.)))*dif; col+=sparkle*.4; col=mix(col, skyH, 1.-exp(-.0006*t*t)); }
  float drift=0.; for(int i=0;i<3;i++){ float fi=float(i); drift+=n2(vec2(uv.x*8.-iTime*(2.+fi)*cos(wind)+fi*7., uv.y*30.+fi*3.))*smoothstep(.1,-.25,uv.y); } col+=drift*.025*mix(vec3(.6,.65,.8),vec3(1.,.75,.45),day);
  gl_FragColor=vec4(pow(col,vec3(.9)),1.); }`, { wind: { value: 0.3 }, day: { value: 0 } });
let target = 0; W.on('move', (p) => { if (p.down) u.wind.value += p.dx * 2; }); W.on('tap', () => { target = target ? 0 : 1; });
W.loop((dt, t) => { u.iTime.value = t; u.day.value += (target - u.day.value) * Math.min(1, dt * 1.5); const deg = ((u.wind.value * 180 / Math.PI) % 360 + 360) % 360; say(u.day.value > 0.5 ? 'golden hour' : 'full moon'); stat(`wind from ${Math.round(deg)}°<br>barchan dunes creep downwind`); }, 3);
