// Fibre ribbons, particle walls and linear-light bloom.
const vertex=`#version 300 es
precision highp float;
layout(location=2) in float idx;layout(location=0) in vec4 A;layout(location=1) in vec4 B;
uniform vec2 res,origin;
uniform float tm,hh,hw,dpr,growth,spread,len,droop,bend,amp,curl,dolly,yaw,width,focus,dof,wall,wallOn,opacity,roll,radius,twist,hour,tube,scale,push,tilt,drift,innerR,outerR;
uniform int mode,points;
out float side,along,energy,tint,wallFade,disc;
const float TAU=6.283185307;
vec3 world(vec2 s){return vec3((s.x-.5)*2.*hw,(.5-s.y)*2.*hh,0);}
vec3 fan(float t){
 float a=2.*A.x-1.;a=sign(a)*pow(abs(a),.76);
 if(A.w<.55)a=mix(a,round(a*3.)/3.,.77);
 float angle=a*spread*.62,az=(B.y-.5)*1.4;
 float L=len*(.78+.38*B.z);vec3 pos=world(origin);
 for(int j=0;j<20;j++){
 float q=t*(float(j)+.5)/20.,s=q*L,portion=s/max(.12,L*(.12+.19*A.z));
 float turn=mix(1.-exp(-portion),1.-exp(-portion*portion),bend);
 float wave=sin(s*(1.6+2.*A.z)+TAU*B.w-tm*(.55+B.x)*1.4)*(.06+.14*B.x+amp)*smoothstep(0.,.35,q);
 float heading=max(-1.62,angle*(turn+q*.12)+wave-droop*q*q+curl*B.w*(1.-B.z)*angle*q*.55);
 pos+=vec3(-cos(heading)*cos(az),sin(heading),cos(heading)*sin(az))*L*t/20.;
 }
 pos.z+=dolly*(.9+.1*A.w)+step(.965,A.y)*1.25*t;pos.x+=sin(yaw)*pos.z*.4;
 return pos;
}
const vec3 pts[16]=vec3[16](vec3(-2.7,-.9,-.3),vec3(-2.,-.8,0),vec3(-1.35,-.55,0),vec3(-.8,-.14,.1),vec3(-.6,.45,.15),vec3(-.3,.92,.15),vec3(.22,1.04,.1),vec3(.64,.8,.05),vec3(.75,.37,0),vec3(.55,-.02,-.12),vec3(.22,-.19,-.1),vec3(-.04,-.06,0),vec3(.18,.1,.22),vec3(.85,.09,.38),vec3(1.6,-.13,.5),vec3(2.8,-.3,.65));
vec3 path(float q){float f=clamp(q,0.,.99999)*15.;int i=int(f);float t=fract(f);vec3 a=pts[max(i-1,0)],b=pts[i],c=pts[i+1],d=pts[min(i+2,15)];return .5*((2.*b)+(-a+c)*t+(2.*a-5.*b+4.*c-d)*t*t+(-a+3.*b-3.*c+d)*t*t*t);}
vec3 curve(float q){
 if(mode<2)return fan(q);
 if(mode==4)return mix(world(vec2(1.05,origin.y)),world(origin),q);
 float ph=TAU*A.x;
 if(mode==3){float r=mix(innerR,outerR*(.86+.24*B.x),q);return world(origin)+vec3(cos(ph)*r,sin(ph)*r*cos(tilt),sin(ph)*r*sin(tilt)-q*.16);}
 float axis=(.5-q)*len,ang=mix(ph,round(ph/TAU*72.)*TAU/72.,hour);
 vec2 ring=vec2(cos(ang),sin(ang));vec2 other=vec2(cos(ang+twist),sin(ang+twist));
 vec2 v=mix(ring*(.012+pow(q,1.65)*radius),mix(ring,other,q)*radius,hour);
 vec3 p=vec3(axis,v.x+sin(q*8.+ph-tm*.8)*.025*(1.-hour),v.y);
 p.xy=mat2(cos(roll),sin(roll),-sin(roll),cos(roll))*p.xy;
 p+=world(origin);p.x+=mix(-len*.5,0.,hour);
 if(tube>0.){vec3 mid=path(q);vec3 dir=normalize(path(min(.9999,q+.001))-path(max(0.,q-.001)));vec3 n=normalize(cross(dir,vec3(0,0,1)));vec3 pos=mid+(.045+.005*q)*(cos(ph)*n+sin(ph)*cross(dir,n));pos*=scale;pos.yz=mat2(cos(tilt),sin(tilt),-sin(tilt),cos(tilt))*pos.yz;pos+=vec3(-drift,-drift*.55,push);p=mix(p,pos,tube);}
 return p;
}
vec3 proj(vec3 p){float w=max(.2,6.-p.z);return vec3(p.xy*6./vec2(hw,hh)/w,w);}
void main(){
 float t=floor(idx*.5)/96.*growth;float sg=mod(idx,2.)*2.-1.;float rwall=wall+(A.z-.5)*.035;
 disc=0.;float e=.065+.17*pow(B.z,2.);
 if(mode==5){vec2 pos=vec2(fract(A.x-tm*.009-drift*.07),A.y+.035*sin(tm*.4+B.x*TAU));gl_Position=vec4(pos*2.-1.,0,1);gl_PointSize=(10.+A.z*A.z*150.)*dpr;disc=2.;energy=.42*opacity;along=A.y;side=0.;tint=.2;wallFade=1.;return;}
 if(mode==6){vec3 n=proj(world(origin));gl_Position=vec4(n.xy,0,1);gl_PointSize=36.*dpr;disc=1.;energy=opacity*2.2;along=0.;side=0.;tint=1.;wallFade=1.;return;}
 if(points==1){
 float hit=0.,last=proj(curve(0.)).x*.5+.5;bool found=false;
 for(int j=1;j<=28;j++){float q=float(j)/28.*growth,x=proj(curve(q)).x*.5+.5;if(!found&&x<rwall-.008){hit=q-growth/28.*clamp((rwall-.008-x)/max(.00001,last-x),0.,1.);found=true;}last=x;}
 t=A.w<.62?hit:hit*(.45+.55*B.w);vec3 n=proj(curve(t));gl_Position=vec4(n.xy+vec2((B.x-.5)*.003,0),0,1);float size=min(13.,(3.+A.y*A.y*10.)*6./n.z);bool big=A.z>.93;
 gl_PointSize=min(110.,size*(big?7.:1.))*dpr*(res.x/dpr<820.?.75:1.);disc=big?2.:1.;energy=opacity*(found?1.:0.)*(.7+1.2*A.y)*(big?.16:1.);along=.3;side=0.;wallFade=1.;tint=.8;return;}
 vec3 n=proj(curve(t));vec2 delta=(proj(curve(min(1.,t+.0052))).xy-proj(curve(max(0.,t-.0052))).xy)*res;vec2 normal=vec2(-delta.y,delta.x)/max(length(delta),.000001);
 float core=width*dpr*(6./n.z)*(.55+.9*B.y),blur=abs(n.z-focus)*dof*dpr;
 gl_Position=vec4(n.xy+normal*sg*(core+blur)/res,0,1);side=sg;along=t/max(.001,growth);energy=e*opacity*core/max(.001,core+blur);tint=B.x;
 wallFade=mix(1.,mix(.3,1.,smoothstep(rwall-.018,rwall+.018,n.x*.5+.5)),wallOn);
 if(mode==2)energy*=mix(1.,mix(.12,1.5,1.-pow(abs(cos(TAU*A.x)),2.)),tube);
 if(mode==3)energy*=mix(1.1,.7,t)*2.8;if(mode==4)energy=opacity;
}`;
const fragment=`#version 300 es
precision highp float;in float side,along,energy,tint,wallFade,disc;out vec4 color;
void main(){vec3 gold=pow(vec3(.906,.741,.392),vec3(2)),ivory=pow(vec3(.969,.902,.769),vec3(2)),deep=pow(vec3(.647,.431,.212),vec3(2));vec3 c;
if(disc>.5){float d=length(gl_PointCoord*2.-1.);if(d>1.)discard;c=mix(gold,ivory,.42)*exp(-d*d*(disc>1.5?4.:5.))*(1.-smoothstep(.75,1.,d));}
else{float x=side*side;c=mix(gold,deep,smoothstep(.35,1.,along)*.7)*exp(-x*2.4)+ivory*(.35+.65*tint)*exp(-x*14.);c*=1.-smoothstep(.94,1.,along);}
color=vec4(c*energy*wallFade,1.);}`;
const quad=`#version 300 es
out vec2 uv;void main(){uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(uv*2.-1.,0,1);}`;
const post=`#version 300 es
precision highp float;in vec2 uv;out vec4 color;uniform sampler2D sharp,middle,wide;uniform int composite;uniform vec2 dir;
void main(){if(composite==1){vec3 c=texture(sharp,uv).rgb+.26*texture(middle,uv).rgb+.34*texture(wide,uv).rgb;vec3 bg=vec3(14.,9.,4.)/255.;vec3 lit=1.-exp(-c*.95);color=vec4(sqrt(bg*bg+(1.-bg*bg)*lit),1.);}else{vec3 c=texture(sharp,uv).rgb*.227027;for(int i=1;i<=4;i++){float w=i==1?.1945946:i==2?.1216216:i==3?.054054:.016216;c+=w*(texture(sharp,uv+float(i)*dir).rgb+texture(sharp,uv-float(i)*dir).rgb);}color=vec4(c,1.);}}`;
export function engine(canvas){
 const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false,powerPreference:'high-performance'});if(!gl)return null;
 function program(v,f){const p=gl.createProgram();for(const [type,src] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));gl.attachShader(p,s)}gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));const u={};for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){let n=gl.getActiveUniform(p,i).name;u[n]=gl.getUniformLocation(p,n)}return {p,u}}
 const lines=program(vertex,fragment),fx=program(quad,post),vao=gl.createVertexArray();gl.bindVertexArray(vao);
 let seed=1876;const seeds=Float32Array.from({length:720*8},()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296});const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,seeds,gl.STATIC_DRAW);
 for(let i=0;i<2;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,32,i*16);gl.vertexAttribDivisor(i,1)}const ids=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,ids);gl.bufferData(gl.ARRAY_BUFFER,Float32Array.from({length:194},(_,i)=>i),gl.STATIC_DRAW);gl.enableVertexAttribArray(2);gl.vertexAttribPointer(2,1,gl.FLOAT,false,4,0);gl.bindVertexArray(null);
 const float=gl.getExtension('EXT_color_buffer_float'),blank=gl.createVertexArray();let buffers=[],W,H,dpr;
 function target(w,h){const tex=gl.createTexture(),fb=gl.createFramebuffer();gl.bindTexture(gl.TEXTURE_2D,tex);gl.texStorage2D(gl.TEXTURE_2D,1,float?gl.RGBA16F:gl.RGBA8,w,h);for(const [p,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,p,v);gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);return{fb,tex,w,h}}
 function resize(){dpr=Math.min(devicePixelRatio,1.6);W=canvas.width=Math.round(innerWidth*dpr);H=canvas.height=Math.round(innerHeight*dpr);for(const b of buffers){gl.deleteFramebuffer(b.fb);gl.deleteTexture(b.tex)}buffers=[1,4,4,8,8].map(d=>target(Math.max(1,W/d|0),Math.max(1,H/d|0)))}
 function bind(b){gl.bindFramebuffer(gl.FRAMEBUFFER,b?.fb||null);gl.viewport(0,0,b?.w||W,b?.h||H)}
 function texture(i,t){gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t)}
 resize();addEventListener('resize',resize);
 return function render(time,layers){const {u}=lines,hh=6*Math.tan(Math.PI/12);gl.bindVertexArray(vao);gl.useProgram(lines.p);bind(buffers[0]);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.uniform2f(u.res,W,H);gl.uniform1f(u.hh,hh);gl.uniform1f(u.hw,hh*W/H);gl.uniform1f(u.dpr,dpr);gl.uniform1f(u.tm,time);
 for(const l of layers){if(l.opacity<.001||l.growth<.001)continue;
 const spec={growth:1,spread:1,len:1,droop:0,bend:0,amp:0,curl:0,dolly:0,yaw:0,width:1.5,focus:6,dof:.6,wall:.47,wallOn:0,opacity:1,roll:0,radius:.2,twist:0,hour:0,tube:0,scale:1,push:0,tilt:0,drift:0,innerR:.02,outerR:.1,...l};for(const k of Object.keys(spec))if(u[k]&&typeof spec[k]==='number'&&!['mode','points'].includes(k))gl.uniform1f(u[k],spec[k]);gl.uniform2fv(u.origin,l.origin||[.5,.5]);gl.uniform1i(u.mode,l.mode);gl.uniform1i(u.points,l.points?1:0);
 gl.drawArraysInstanced(l.points||l.mode===5?gl.POINTS:gl.TRIANGLE_STRIP,0,l.points||l.mode===5?1:194,l.count)}
 gl.disable(gl.BLEND);gl.bindVertexArray(blank);gl.useProgram(fx.p);gl.uniform1i(fx.u.sharp,0);gl.uniform1i(fx.u.middle,1);gl.uniform1i(fx.u.wide,2);gl.uniform1i(fx.u.composite,0);
 texture(1,null);texture(2,null);for(const [source,dest,dx,dy] of [[0,1,1,0],[1,2,0,1],[2,3,1,0],[3,4,0,1]]){bind(buffers[dest]);texture(0,buffers[source].tex);gl.uniform2f(fx.u.dir,dx/buffers[dest].w,dy/buffers[dest].h);gl.drawArrays(gl.TRIANGLES,0,3)}
 bind(null);texture(0,buffers[0].tex);texture(1,buffers[2].tex);texture(2,buffers[4].tex);gl.uniform1i(fx.u.composite,1);gl.drawArrays(gl.TRIANGLES,0,3)}
}
