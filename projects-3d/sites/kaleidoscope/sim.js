// A living kaleidoscope: flowing noise folded into N mirrored wedges, then folded again in polar space. Turn the
// mirror count and watch patterns snap between snowflakes, mandalas and stained glass.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { shaderScreen } from '../kit/shade.js';
export async function create(canvas, { params, mode }) {
  const P = { mirrors: 8, speed: 1, zoom: 1, palette: 0.0, ...params };
  const st = stage(canvas, mode, { clear: 0, hemi: false, sun: false, cam: { radius: 5, auto: 0 } });
  const sh = shaderScreen(st, `uniform float N, zoom, palv;
    void main(){ vec2 uv=(gl_FragCoord.xy-0.5*iRes)/iRes.y*zoom*2.2; float r=length(uv), a=atan(uv.y,uv.x); float w=6.28318/N; a=mod(a,w); a=abs(a-w*0.5); vec2 q=vec2(cos(a),sin(a))*r;
      float t=iTime*0.15; vec3 p=vec3(q*2.2, t); float f=fbm(p+fbm(p*1.7+t)); float rings=0.5+0.5*sin(r*14.0-iTime*1.2+f*6.0); float edge=smoothstep(0.02,0.0,abs(fract(f*6.0)-0.5)-0.45);
      vec3 col=pal(f*1.3+r*0.3+palv+iTime*0.03, vec3(0.5), vec3(0.5), vec3(1.0,1.0,1.0), vec3(0.0,0.33,0.67))*(0.45+0.7*rings); col=mix(col, vec3(1.0,0.95,0.85), edge*0.7); col*=smoothstep(1.9*zoom*1.2,0.2,r)+0.15; gl_FragColor=vec4(col,1.0); }`, { N: { value: 8 }, zoom: { value: 1 }, palv: { value: 0 } });
  let T = mode === 'poster' ? 12 : 0; st.ctl.update = () => {};
  return sim({ st, P, step(dt) { if (mode !== 'poster') T += dt * P.speed; sh.u.N.value = Math.round(P.mirrors); sh.u.zoom.value = P.zoom; sh.u.palv.value = P.palette; sh.update(T); },
    action(a) { if (a === 'snow') P.mirrors = 6; if (a === 'mandala') P.mirrors = 12; if (a === 'glass') P.mirrors = 4; if (a === 'many') P.mirrors = 24; if (a === 'shift') P.palette = (P.palette + 0.2) % 1; if (a === 'calm') P.speed = 0.3; },
    readouts: () => [['Mirrors', String(Math.round(P.mirrors))], ['Symmetry group', 'dihedral D' + Math.round(P.mirrors)], ['Wedge angle', fmt(360 / Math.round(P.mirrors), 1) + '°'], ['Source', 'domain-warped fractal noise'], ['Speed', fmt(P.speed, 2) + '×']] });
}
