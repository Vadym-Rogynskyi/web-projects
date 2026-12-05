// Parametric surfaces are generated in model space. The last coordinate selects a finish.
const sphereMeshes=new Map();
function sculpture(id,phase,strength){
 const out=[],T=Math.PI*2,t=phase*T,k=strength/100,sin=Math.sin,cos=Math.cos;
 const sub=(a,b)=>a.map((v,i)=>v-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>{let d=Math.hypot(...a)||1;return a.map(x=>x/d)};
 const ry=(p,a)=>[p[0]*cos(a)+p[2]*sin(a),p[1],-p[0]*sin(a)+p[2]*cos(a)];
 const rx=(p,a)=>[p[0],p[1]*cos(a)-p[2]*sin(a),p[1]*sin(a)+p[2]*cos(a)];
 const rz=(p,a)=>[p[0]*cos(a)-p[1]*sin(a),p[0]*sin(a)+p[1]*cos(a),p[2]];
 function surface(U,V,fn,mat){const grid=[];for(let j=0;j<=V;j++)for(let i=0;i<=U;i++){let u=i/U,v=j/V,p=fn(u,v),du=sub(fn(u+.00015,v),fn(u-.00015,v)),dv=sub(fn(u,v+.00015),fn(u,v-.00015));grid.push([...p,...unit(cross(du,dv)),mat])}for(let j=0;j<V;j++)for(let i=0;i<U;i++){let n=j*(U+1)+i;for(let s of [n,n+1,n+U+2,n,n+U+2,n+U+1])out.push(...grid[s])}}
 function ball(x,y,z,r,mat,U=16,V=10){
  const key=U+','+V;
  if(!sphereMeshes.has(key)){
   const verts=[],at=(i,j)=>{const a=i*T/U,b=(j/V-.5)*Math.PI;return [cos(b)*cos(a),sin(b),cos(b)*sin(a)]};
   for(let j=0;j<V;j++)for(let i=0;i<U;i++)for(const [di,dj] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]])verts.push(...at(i+di,j+dj));sphereMeshes.set(key,verts)
  }
  const verts=sphereMeshes.get(key);for(let i=0;i<verts.length;i+=3){let X=verts[i],Y=verts[i+1],Z=verts[i+2];out.push(x+r*X,y+r*Y,z+r*Z,X,Y,Z,mat)}
 }
 function ring(R,r,transform,mat,U=48,V=8){surface(U,V,(u,v)=>transform([(R+r*cos(T*v))*cos(T*u),r*sin(T*v),(R+r*cos(T*v))*sin(T*u)]),mat)}
 function block(x,y,z,w,h,d,rot,mat){const corners=[];for(let i=0;i<8;i++){let p=ry([(i&1?w:-w)/2,(i&2?h:-h)/2,(i&4?d:-d)/2],rot);corners.push([x+p[0],y+p[1],z+p[2]])}for(let f of [[0,2,3,1],[4,5,7,6],[0,4,6,2],[1,3,7,5],[0,1,5,4],[2,6,7,3]]){let normal=unit(cross(sub(corners[f[1]],corners[f[0]]),sub(corners[f[2]],corners[f[0]])));for(let i of [0,1,2,0,2,3])out.push(...corners[f[i]],...normal,mat)}}
 if(id===0){for(let j=0;j<31;j++){let v=j/30,a=2.4*v+(k*2+.3)*sin(t-v*4);block(0,.10+v*2.8,0,2.52,.065,.82,a,j%7===0?1:0)}}
 if(id===1){for(let i=0;i<9;i++){let R=.35+i*.135;ring(R,.048,p=>{let q=ry(rx(p,.47+i*.24+sin(t+i*.45)*(.2+k)),i*.26+t*.0);return[q[0],q[1]+1.62,q[2]]},i%3===0?1:0)}ball(0,1.62,0,.23,2)}
 if(id===2){for(let i=0;i<23;i++){let a=i*T/23+t,r=1.13;block(r*cos(a),.15+i*.095+(1+sin(a*2))*.18*k,r*sin(a),.69,.13,.35,-a,i%5===0?1:0)}ring(1.14,.042,p=>[p[0],.10,p[2]],2)}
 if(id===3){for(let i=0;i<15;i++){let a=i*T/15;surface(12,9,(u,v)=>{const r=.25+u*1.28,tw=a+(v-.5)*.43+u*.52,raise=.38+.59*k*(1+sin(t));return [r*cos(tw),.38+u*u*raise+.28*sin(v*Math.PI)*u,r*sin(tw)]},i%4===0?1:0)}ball(0,.42,0,.31,2)}
 if(id===4){const center=a=>{let R=1+.43*cos(3*a+t)*(.4+k*.6);return[R*cos(2*a),1.54+.66*sin(3*a+t),R*sin(2*a)]};surface(132,12,(u,v)=>{let a=u*T,p=center(a),tangent=unit(sub(center(a+.001),center(a-.001))),n=unit(cross(tangent,[0,1,0])),b=cross(tangent,n);return p.map((z,i)=>z+.14*(n[i]*cos(v*T)+b[i]*sin(v*T)))},0)}
 if(id===5){for(let i=0;i<9;i++)for(let j=0;j<9;j++){let x=(i-4)*.32,z=(j-4)*.32,r=Math.hypot(x,z),y=.85+(.13+k*.52)*sin(4*r-t)+.16*Math.cos(i*.7);ball(x,y,z,.135,(i+j)%5===0?1:0,10,7)}}
 if(id===6){for(let i=0;i<17;i++){let a=i*T/17;surface(6,22,(u,v)=>{let angle=a+(v-.5)*(.4+k*1.9)*sin(t)+(u-.5)*.24,r=.48+.66*(2*v-1)**2;return[r*cos(angle),.15+v*2.65,r*sin(angle)]},i%4===0?1:0)}}
 if(id===7){for(let i=0;i<11;i++){let x=(i-5)*.235,an=sin(t+(i-5)*.42)*(.17+k*.60),z=1.86*sin(an),y=2.6-1.86*cos(an);
 surface(8,1,(u,v)=>[x+.013*cos(u*T),2.6+(y-2.6)*v,z*v+.013*sin(u*T)],2);ball(x,y,z,.145,i%3===0?1:0)}block(0,2.65,0,2.8,.08,.10,0,2);for(let x of [-1.4,1.4])block(x,1.36,0,.065,2.65,.065,0,2)}
 if(id===8){for(let i=0;i<19;i++){let v=i/18,y=.14+v*2.55,r=.52+.46*sin(v*2.6+.3)+.15*sin(t-v*T)*k;ring(r,.058,p=>{let q=rz(p,.16*k*sin(t+v*4));return[q[0]+.30*k*sin(t-v*4),q[1]+y,q[2]+.18*cos(v*4+t)]},i%4===0?1:0,44,8)}}
 if(id===9){for(let i=0;i<8;i++){let a=i*T/8;surface(20,16,(u,v)=>{const q=(v-.5)*2,open=.45+.52*k*(1+sin(t)),r=.12+u*open+.38*sin(u*Math.PI),w=q*.43*sin(Math.PI*u);let p=ry([r, .20+1.9*u-.7*u*u*open+.14*q*q*sin(Math.PI*u),w],a);return p},i%3===0?1:0)}ball(0,.48,0,.25,2)}
 return new Float32Array(out);
}
if(typeof module!=='undefined')module.exports=sculpture;
