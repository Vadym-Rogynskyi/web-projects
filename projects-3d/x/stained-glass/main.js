// A cathedral window of stained glass, generated as a Voronoi mosaic. Light from a moving sun shines through; each
// pane glows with its own tint, the lead lines stay dark, and dust drifts through the beams. Drag to move the sun;
// tap for a new window design.
import { world, THREE, say, stat, fullscreenShader } from '../kit/imm.js';
const W = world({ clear: 0x000000, tone: false });
const u = fullscreenShader(W, `uniform vec2 sun; uniform float seed;
vec2 h2(vec2 p){ p=vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))); return fract(sin(p+seed)*43758.5453); }
vec3 vor(vec2 x){ vec2 n=floor(x), f=fract(x); float md=8., md2=8.; vec2 mr, mg; for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ vec2 g=vec2(i,j); vec2 o=h2(n+g); vec2 r=g+o-f; float d=dot(r,r); if(d<md){ md2=md; md=d; mr=r; mg=n+g; } else if(d<md2) md2=d; } return vec3(sqrt(md2)-sqrt(md), mg); }
void main(){ vec2 uv=(gl_FragCoord.xy-.5*iRes)/iRes.y; vec2 w=uv*vec2(1.,1.); float arch = step(length(vec2(uv.x*1.6, max(uv.y-.15,0.))),.62)*step(abs(uv.x),.38)*step(uv.y,.8);
  vec3 v=vor(uv*7.); float lead=smoothstep(.02,.06,v.x); vec2 id=v.yz; vec3 h=vec3(fract(sin(dot(id,vec2(12.9,78.2))+seed)*43758.), fract(sin(dot(id,vec2(39.3,11.1))+seed)*24634.), fract(sin(dot(id,vec2(73.1,52.7))+seed)*91731.));
  vec3 pal[5]; pal[0]=vec3(.75,.08,.12); pal[1]=vec3(.1,.25,.85); pal[2]=vec3(.95,.7,.1); pal[3]=vec3(.1,.55,.3); pal[4]=vec3(.55,.15,.65); int k=int(h.x*5.); vec3 glass= k==0?pal[0]:k==1?pal[1]:k==2?pal[2]:k==3?pal[3]:pal[4]; glass*=.7+.6*h.y;
  float rose = smoothstep(.2,.19,length(uv-vec2(0.,.42))); vec2 rp=uv-vec2(0.,.42); float pet=.5+.5*cos(atan(rp.y,rp.x)*12.); if(rose>0.){ glass = mix(vec3(.9,.75,.2), vec3(.7,.1,.2), pet); lead=smoothstep(.03,.07,abs(fract(length(rp)*14.)-.5))*smoothstep(.02,.06,abs(fract(atan(rp.y,rp.x)*12./6.2831)-.5)); }
  float d=length(uv-sun); float light=1.2*exp(-d*d*1.8)+.35; float flicker=.92+.08*sin(iTime*2.+h.z*30.); vec3 col=glass*light*flicker*lead*arch;
  vec3 wall=vec3(.06,.05,.045)*(1.-arch)*(.6+.4*fract(sin(dot(floor(uv*vec2(14.,28.)),vec2(1.,57.)))*43758.)); vec3 frame=vec3(.12,.1,.08)*(1.-arch);
  float beams=0.; for(int i=0;i<3;i++){ float fi=float(i); beams += .03*smoothstep(.4,0.,abs(uv.x-sun.x*.3-(.15*fi-.15)+(uv.y)*.4))*(1.-arch); }
  float dust = step(.997, fract(sin(dot(floor(gl_FragCoord.xy/2.)+floor(iTime*8.),vec2(12.9,78.2)))*43758.))*(1.-arch)*.5;
  gl_FragColor=vec4(pow(col+wall+frame+beams*vec3(1.,.9,.7)+dust,vec3(.9)),1.); }`, { sun: { value: new THREE.Vector2(0.3, 0.5) }, seed: { value: 1 } });
let manual = false; W.on('move', (p) => { if (p.down) { manual = true; u.sun.value.set(p.x * W.aspect * 0.5, p.y * 0.5); } }); W.on('tap', () => { u.seed.value = Math.random() * 100; });
W.loop((dt, t) => { u.iTime.value = t; if (!manual) u.sun.value.set(Math.sin(t * 0.15) * 0.5, 0.25 + 0.25 * Math.cos(t * 0.11)); say('sun at ' + (u.sun.value.x > 0 ? 'east' : 'west') + ' · design ' + u.seed.value.toFixed(0)); stat('Voronoi mosaic · lead came · rose window'); }, 4);
