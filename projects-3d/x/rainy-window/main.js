// Rain on a window at night. Drops bead, merge and slide down the glass, each one a tiny lens that flips the blurred city
// lights behind it. Your breath fogs the pane: drag to wipe a clear streak (it slowly mists over again). Tap to change
// the city colours.
import { world, THREE, say, stat, fullscreenShader } from '../kit/imm.js';
const W = world({ clear: 0x000000, tone: false });
const MW = 256, MH = 160; const mask = new Uint8Array(MW * MH * 4); const mtex = new THREE.DataTexture(mask, MW, MH); mtex.magFilter = mtex.minFilter = THREE.LinearFilter;
const u = fullscreenShader(W, `uniform sampler2D wipe; uniform float pal;
float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
vec3 city(vec2 uv, float blur){ vec3 c=mix(vec3(.02,.02,.05), vec3(.08,.05,.1), uv.y); for(int i=0;i<36;i++){ float fi=float(i); vec2 p=vec2(h(vec2(fi,1.)), .15+.55*h(vec2(fi,2.))); p.x=fract(p.x+iTime*.004*(h(vec2(fi,4.))-.5)); float r=.02+.06*h(vec2(fi,3.)); float d=length((uv-p)*vec2(iRes.x/iRes.y,1.)); vec3 col = pal<.5? (h(vec2(fi,5.))<.5? vec3(1.,.55,.2): vec3(.3,.6,1.)) : pal<1.5? (h(vec2(fi,5.))<.5? vec3(1.,.2,.5): vec3(.2,1.,.8)) : vec3(1.,.85,.6); c+=col*smoothstep(r+blur,r-blur*.5,d)*.55; } return c; }
vec2 drops(vec2 uv, float t, out float m){ vec2 off=vec2(0.); m=0.; vec2 a=vec2(iRes.x/iRes.y,1.);
  for(int L=0;L<2;L++){ float sc=L==0? 14.: 30.; vec2 g=uv*a*sc; g.y+=t*(L==0? .8: .3)*sc*.1; vec2 id=floor(g); vec2 f=fract(g)-.5; float n=h(id); float tt=fract(t*.12+n); vec2 p=vec2((n-.5)*.6, .4-tt*.8 + sin(tt*20.+n*30.)*.05*(1.-tt)); vec2 d=(f-p)*vec2(1.,1.4); float r=L==0? .22: .12; float drop=smoothstep(r,r*.6,length(d)); off+=d*drop*(L==0? 1.4: .8); m=max(m,drop);
    float trail=smoothstep(.06,.0,abs(f.x-p.x))*smoothstep(p.y,.5,f.y)*step(.5,n)*(L==0? 1.: 0.); float bead=smoothstep(.05,.02,length(vec2(f.x-p.x, fract(f.y*6.)-.5)/vec2(1.,6.)))*trail; m=max(m,bead*.8); off+=vec2(f.x-p.x,0.)*bead; }
  vec2 sg=floor(uv*a*90.); float st=h(sg+floor(t*.3)); float s=step(.93,st)*smoothstep(.45,.2,length(fract(uv*a*90.)-.5)); m=max(m,s*.6); off+=(fract(uv*a*90.)-.5)*s*.5; return off; }
void main(){ vec2 uv=gl_FragCoord.xy/iRes; float m; vec2 off=drops(uv,iTime,m); float clear=texture2D(wipe,uv).r; float fog=(1.-clear)*.85; float blur=mix(.03,.006,max(m,clear));
  vec3 bg=city(uv-off*.25+vec2(0.,m*.08), blur); vec3 frost=mix(bg, vec3(.35,.38,.45)*.5+bg*.6, fog*(1.-m)); vec3 col=mix(frost, city(uv*vec2(1.,-1.)+vec2(0.,1.)+off*.5, .01)*1.3, m*.85);
  col+=m*pow(max(0.,off.y*3.),2.)*.2; gl_FragColor=vec4(pow(col,vec3(.9)),1.); }`, { wipe: { value: mtex }, pal: { value: 0 } });
W.on('move', (p) => { if (!p.down) return; const cx = (p.x * 0.5 + 0.5) * MW, cy = (p.y * 0.5 + 0.5) * MH; for (let y = Math.max(0, cy - 10); y < Math.min(MH, cy + 10); y++) for (let x = Math.max(0, cx - 14); x < Math.min(MW, cx + 14); x++) { const d = Math.hypot((x - cx) / 14, (y - cy) / 10); if (d < 1) mask[(Math.floor(y) * MW + Math.floor(x)) * 4] = 255; } });
W.on('tap', () => { u.pal.value = (u.pal.value + 1) % 3; });
let auto = 0;
W.loop((dt, t) => { u.iTime.value = t; for (let i = 0; i < MW * MH; i++) if (mask[i * 4] > 0) mask[i * 4] = Math.max(0, mask[i * 4] - 0.25); if (t < 3.5) { auto += dt; const cx = MW * (0.2 + 0.6 * auto / 3.5), cy = MH * (0.5 + 0.15 * Math.sin(auto * 3)); for (let y = cy - 9; y < cy + 9; y++) for (let x = cx - 12; x < cx + 12; x++) if (x >= 0 && x < MW && y >= 0 && y < MH && Math.hypot((x - cx) / 12, (y - cy) / 9) < 1) mask[(Math.floor(y) * MW + Math.floor(x)) * 4] = 255; } mtex.needsUpdate = true;
  say(['amber streetlights', 'neon district', 'warm windows'][u.pal.value]); stat('each drop is a lens: the city flips inside it'); }, 3);
