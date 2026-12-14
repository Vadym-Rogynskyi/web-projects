import * as T from 'three'
const {Vector3:V,Color:C}=T,{sin,cos,PI,exp,sqrt,pow,abs,floor,min,max,tan,round,hypot}=Math,tau=PI*2,deg=PI/180
const seq=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)),v=(...args)=>new V(...args),sum=arr=>arr.reduce((a,b)=>a+b,0),gcd=(a,b)=>b?gcd(b,a%b):a,fmt=(x,n=1)=>x.toLocaleString('en-US',{maximumFractionDigits:n}),money=x=>'$'+fmt(x,0),cycle=(r,y,t)=>v(r*cos(t),y,r*sin(t)),up=v(0,1,0)
export function extended({id,p,k,S,g,cover,mat,obj,box,ball,ground,shade,key,rim,hemi,seeded}){
 let [a,b,c]=p,aim=[0,0,0],camera=[4,4,7],size=7.8,stats,animate=()=>{},limit=Math.PI,shadow=false
 let dark=S.background.getHSL({}).l<.46,ink=dark?'#fff1d3':'#23304b',gold='#ffb328',blue='#3361d9',mint='#4ed9be',red='#ff5034',white='#fffdf6',purple='#925de8'
 let root=new T.Group();g.add(root)
 const group=(par=root,x=0,y=0,z=0)=>{let q=new T.Group();q.position.set(x,y,z);par.add(q);return q}
 let unit=new T.SphereGeometry(1,16,12),lineGeo=new T.CylinderGeometry(1,1,1,10)
 function dot(pt,r,m=gold,parent=root){let o=obj(unit,m,...pt.toArray(),parent);o.scale.setScalar(r);return o}
 function rod(o,s,e,r){o.position.lerpVectors(s,e,.5);o.scale.set(r,s.distanceTo(e),r);o.quaternion.setFromUnitVectors(up,e.clone().sub(s).normalize());return o}
 function bar(s,e,r,m=white,par=root){return rod(obj(lineGeo,m,0,0,0,par),s,e,r)}
 function block(w,h,d,x,y,z,m,par=root,r=0){return box(w,h,d,m,x,y,z,par,r)}
 function disk(r,h,x,y,z,m,par=root){return obj(new T.CylinderGeometry(r,r,h,64),m,x,y,z,par)}
 function ring(r,x,y,z,m,t=.025,par=root){let o=obj(new T.TorusGeometry(r,t,8,80),m,x,y,z,par);o.rotation.x=PI/2;return o}
 function path(pts,r,m,loop=false,par=root){return obj(new T.TubeGeometry(new T.CatmullRomCurve3(pts,loop),pts.length,r,6,loop),m,0,0,0,par)}
 function poly(pts,m,width=.035,closed=false,parent=root){for(let i=0;i<pts.length-(closed?0:1);i++)bar(pts[i],pts[(i+1)%pts.length],width,m,parent)}
 function sample(pts,phase,loop=false){let value=(phase%1)*(pts.length-(loop?0:1)),j=floor(value);return pts[j].clone().lerp(pts[(j+1)%pts.length],value-j)}
 function floorAt(y){ground(y,S.background.clone().multiplyScalar(.84));shadow=true;limit=1.49}
 function spin(rate=.22){animate=t=>root.rotation.y=t*rate}
 function tubeLine(points,m){let geom=new T.BufferGeometry().setFromPoints(points),o=new T.Line(geom,new T.LineBasicMaterial({color:m}));root.add(o);return fn=>{let p=geom.attributes.position;for(let j=0;j<p.count;j++){let q=fn(j);p.setXYZ(j,q.x,q.y,q.z)}p.needsUpdate=true;o.frustumCulled=false}}
 function batch(geo,items){let o=new T.InstancedMesh(geo,mat('white'),items.length),temp=new T.Object3D();items.forEach(([pos,scale,col],i)=>{temp.position.copy(pos);if(typeof scale==='number')temp.scale.setScalar(scale);else temp.scale.copy(scale);temp.updateMatrix();o.setMatrixAt(i,temp.matrix);o.setColorAt(i,new C(col))});root.add(o);return o}
 if(id===10){
  floorAt(-.35);size=7.25;camera=[3,7,8]
  function lane(t,r){let L=2*tau/2*r+8,u=((t%1)+1)%1*L
   if(u<4)return v(-2+u,0,-r);u-=4
   if(u<PI*r)return v(2+r*sin(u/r),0,-r*cos(u/r));u-=PI*r
   if(u<4)return v(2-u,0,r);u-=4;return v(-2-r*sin(u/r),0,r*cos(u/r))}
  for(let [r,y,m] of [[2.48,-.2,'#bc3927'],[1.38,-.17,'#409563']]){block(4,.22,2*r,0,y,0,m);for(let x of [-2,2])disk(r,.22,x,y,0,m)}
  for(let i=0;i<5;i++)path(seq(144,j=>lane(j/144,1.4+i*.265).setY(-.05)),.016,white,true)
  block(.05,.03,1.1,-2,-.035,-1.93,white)
  let p1=dot(v(),.16,gold),p2=dot(v(),.16,blue)
  animate=t=>{p1.position.copy(lane(.18+t*20/a,1.79)).y=.105;p2.position.copy(lane(.18+t*20/c,2.08)).y=.105}
  stats=[['Distance',400*b+' m'],['Finish',floor(a*b/60)+'m '+a*b%60+'s'],['Lead at finish',(c-a)*b+' s'],['Speed',fmt(1440/a)+' km/h']]
 }else if(id===11){
  camera=[2,2.2,10];size=6.4;let gear=(n,x,col)=>{let q=group(root,x,0,0),r=n*.039
   for(let j=0;j<n;j++){let u=j*tau/n;block(.115,.19,.2,r*sin(u),r*cos(u),0,col,q).rotation.z=-u}
   for(let j=0;j<6;j++){let u=j*tau/6;bar(v(),v(r*cos(u),r*sin(u),0),.09,col,q)}
   ring(r-.07,0,0,0,col,.13,q).rotation.x=0;ring(.28,0,0,0,white,.08,q).rotation.x=0;return q}
  let q=gear(a,-1.75,gold),s=gear(b,2.55,mint)
  for(let sign of [-1,1])bar(v(-1.75,sign*a*.039,-.08),v(2.55,sign*b*.039,-.08),.06,'#a9bbd0')
  bar(v(0,0,.21),v(0,-1.6,.21),.085,white,q);block(.57,.12,.32,0,-1.6,.34,red,q)
  animate=t=>{q.rotation.z=-t*c*tau/60;s.rotation.z=q.rotation.z*a/b}
  stats=[['Drive ratio',fmt(a/b,2)],['Wheel cadence',fmt(a*c/b)+' rpm'],['Rollout',fmt(2.1*a/b,2)+' m'],['Speed',fmt(2.1*a*c/b*.06)+' km/h']]
 }else if(id===12){
  floorAt(-.36);camera=[3,7,6];size=7.55
  block(8.6,.38,4.7,0,-.15,0,white,root,.1);block(8,.09,4,0,.05,0,'#139ce2')
  for(let j=-1;j<2;j++){block(7.2,.02,.048,0,.1,j*1.3,'#0a52a5');for(let x of [-3.6,3.6])block(.045,.03,.55,x,.105,j*1.3,'#0a52a5')}
  for(let i=0;i<4;i++)for(let j=0;j<48;j++)dot(v((j-23.5)/6,.115,(i-1.5)*1.3),.073,j%8<4?red:white)
  let balls=seq(3,i=>dot(v(0,.19,(i-1)*1.3),.17,[white,gold,'#11275e'][i]))
  animate=t=>balls.forEach((o,i)=>{let split=b*(.95+i*.05),u=(t*10+18)/(split+c),j=floor(u);o.position.x=(min(1,(u-j)*(split+c)/split)-.5)*7.5*(j%2?-1:1)})
  stats=[['Set distance',50*a+' m'],['Swimming',a*b+' s'],['Recovery',(a-1)*c+' s'],['Total',fmt((a*b+c*(a-1))/60,2)+' min']]
 }else if(id===13){
  let hill=group();hill.rotation.z=-.25;block(8.7,.32,4.9,0,-.17,0,white,hill,.14);camera=[2,6.8,8];size=7.4
  let pts=seq(a,i=>v(-3.9+i*7.8/(a-1),.08,(i%2?-1:1)*c*.225))
  pts.forEach((pos,i)=>{let m=i%2?red:blue;bar(pos,pos.clone().add(v(0,1,0)),.035,m,hill);block(.28,.26,.035,pos.x+.14,.91,pos.z,m,hill)})
  poly(pts,'#8dd2fa',.026,false,hill)
  let runner=dot(v(),.155,'#252650',hill),D=hypot(b,2*c)*(a-1)
  animate=t=>runner.position.copy(sample(pts,.35+t*12/D)).y=.18
  stats=[['Route length',fmt(D)+' m'],['Run time',fmt(D/12)+' s'],['Turn angle',fmt(2*Math.atan(2*c/b)/deg)+'°']]
 }else if(id===14){
  camera=[3,4.7,7];size=7.5;floorAt(-.25)
  block(9,.34,4,0,-.07,0,'#488839',root,.16)
  for(let i=0;i<8;i++)block(.99,.02,3.7,i-3.5,.107,0,i%2?'#69ad47':'#77bc57')
  let dist=a*a/2/b,scale=7.35/max(c,dist),x=-3.7+c*scale
  disk(.18,.03,x,.12,0,ink);bar(v(x,.12,0),v(x,2.12,0),.028,white);block(.76,.43,.03,x+.38,1.86,0,red)
  for(let i=0;i<27;i++)dot(v(-3.7+dist*scale*i/26,.15,0),.024,white)
  let o=dot(v(-3.7,.27,0),.15,white)
  animate=t=>{let u=min(a/b,(t+a/b*.22)%(a/b+.9));o.position.x=-3.7+(a*u-b*u*u/2)*scale}
  stats=[['Roll distance',fmt(dist,2)+' m'],['Stop time',fmt(a/b,2)+' s'],['Past the hole',fmt(dist-c,2)+' m']]
 }else if(id===15){
  camera=[3,1.8,7];size=6.55;floorAt(-2.71);let rand=seeded(c)
  block(4.3,5.35,.25,0,0,0,'#d48868',root,.12)
  for(let i=0;i<54;i++)dot(v((rand()-.5)*4,(rand()-.5)*4.8,.18),.05+rand()*.09,i%2?'#8d4b48':'#f4ccb2')
  let pts=seq(a,i=>v((rand()-.5)*4*b/100,-2.5+i*5/(a-1),.32))
  pts.forEach(q=>dot(q,.135,'#12615e'));poly(pts,white,.02);let o=dot(v(),.145,gold);animate=t=>o.position.copy(sample(pts,t*.12))
  let distances=pts.slice(1).map((q,i)=>q.distanceTo(pts[i]));stats=[['Route length',fmt(sum(distances),2)+' m'],['Longest reach',fmt(max(...distances),2)+' m'],['Moves',a-1]]
 }else if(id===16){
  floorAt(-.25);size=8;camera=[2,7,6]
  block(8.4,.2,5.44,0,-.12,0,'#157656')
  for(let j=-4;j<=4;j++)block(.9,.04,5.34,j*.9,-.02,0,j%2?'#208957':'#259462')
  for(let x of [-3.98,0,3.98])block(.033,.03,5.12,x,.02,0,white)
  for(let z of [-2.56,2.56])block(7.98,.03,.033,0,.02,z,white)
  for(let x of [-3.4,3.4]){for(let z of [-1.42,1.42])block(1.15,.03,.032,x,.02,z,white);block(.032,.03,2.86,x*.83,.02,0,white)}
  ring(.7,0,.02,0,white,.018)
  let team=[1,a,b,10-a-b].map((n,i)=>seq(n,j=>v([-3.68,-2.42,-.13,2.43][i],.2,(j-(n-1)/2)*4.8/n)))
  team.flat().forEach((pt,i)=>disk(.157,.26,pt.x,.16,pt.z,i?blue:gold))
  let route=[team[1][0],team[2][b-1],team[3][0],team[2][0]],lengths=route.map((q,i)=>q.distanceTo(route[(i+1)%4])/.0758),D=sum(lengths)
  poly(route,gold,.027,true);let o=dot(v(),.132,white);animate=t=>{let d=(t*c+10)%D,j=0;while(j<3&&d>lengths[j])d-=lengths[j++];o.position.lerpVectors(route[j],route[(j+1)%4],d/lengths[j]).y=.36}
  stats=[['Formation',[a,b,10-a-b].join('–')],['Circuit',fmt(D)+' m'],['Pass time',fmt(D/c)+' s']]
 }else if(id===17){
  camera=[3,6,7];size=7.2;ground(-.1,'#378cc5');limit=1.46
  let pts=seq(c+1,i=>v(-3.8+i*7.6/c,.01,(i%2?1:-1)*min(2.15,3.8*tan(a*deg)/c)))
  poly(pts,white,.03);pts.forEach(q=>dot(q,.112,red))
  let boat=group(),hull=dot(v(),1,white,boat);hull.scale.set(.67,.18,.28)
  bar(v(),v(0,1.8,0),.031,ink,boat);let sail=new T.BufferGeometry();sail.setAttribute('position',new T.Float32BufferAttribute([0,1.8,0,0,.25,0,-.88,.25,.2],3));sail.computeVertexNormals();obj(sail,mat(gold,{side:T.DoubleSide}),0,0,0,boat)
  let D=1/cos(a*deg);animate=t=>{let u=(.39+t*b/D/85)%1;boat.position.copy(sample(pts,u));boat.rotation.y=(floor(u*c)%2?1:-1)*a*deg}
  stats=[['Upwind speed',fmt(b/D,2)+' kn'],['Total distance',fmt(D,2)+' nmi'],['Travel time',fmt(D*60/b,2)+' min'],['Tacks',c-1]]
 }
 else if(id===18){
  let r=c/50,h=b/50,col=['#b9632e','#557996','#b74130'][k];size=max(2.65*r,h+3.2);floorAt(-h/2-.25)
  disk(.18,h+1.3,0,.45,0,ink)
  let railing=[]
  for(let j=0;j<a;j++){
   let u=tau*j/a,y=h*(j+1)/a-h/2,pt=cycle(r*.94,y,u)
   let tread=group(root,0,y,0);tread.rotation.y=-u
   block(r,.122,r*tau/a*.86,r/2,0,0,col,tread,.04)
   let top=pt.clone().add(v(0,1,0));bar(pt,top,.032,ink);railing.push(top)
  }
  path(railing,.064,ink);spin()
  stats=[['Rise per step',fmt(b/a)+' cm'],['Diameter',2*c+' cm'],['Walk length',fmt(hypot(.7*tau*c,b)/100,2)+' m']]
 }else if(id===19){
  floorAt(-.15);camera=[6,4,5];aim=[0,b*.15,0];size=6.9
  block(6.5,.15,c*.3+.55,0,-.06,0,'#90745a')
  let arc=seq(65,j=>v(0,b*.3*sin(j*PI/64),c*.15*cos(j*PI/64)))
  for(let i=0;i<a;i++)path(arc,.055,['#a55721','#377268','#cb684f'][k]).position.x=6*i/(a-1)-3
  for(let i=0;i<9;i++)bar(arc[i*8].clone().setX(-3.2),arc[i*8].clone().setX(3.2),.035,ink)
  animate=t=>root.rotation.y=.38*sin(t*.45)
  stats=[['Footprint',20*c+' m²'],['Rib spacing',fmt(20/(a-1),2)+' m'],['Total rib length',fmt(sum(arc.slice(1).map((q,i)=>q.distanceTo(arc[i])))*a/.3)+' m']]
 }else if(id===20){
  let W=(c+2)*a+2,H=36*b+2,s=6/max(H,W),col=['#9c5734','#49586d','#aae0b4'][k];camera=[3,2,8];floorAt(-H*s/2);size=max(6.4,H*s+2)
  let shelf=group(root,-W*s/2,-H*s/2,0)
  for(let i=0;i<=a;i++)block(2*s,H*s,30*s,(1+i*(c+2))*s,H*s/2,0,col,shelf)
  for(let j=0;j<=b;j++)block((W-4)*s,2*s,30*s,W*s/2,(j*36+1)*s,0,col,shelf)
  let rand=seeded(42)
  for(let i=0;i<a;i++)for(let j=0;j<b;j++){
   let u=rand(),x=(i*(c+2)+2)*s,y=(36*j+2)*s
   if(u<.43)for(let m=0;m<floor(c/6);m++){let h=(15+rand()*14)*s;block(4.5*s,h,18*s,x+(3+5*m)*s,y+h/2,0,[ink,red,gold,white][floor(rand()*4)],shelf)}
   else if(u<.7)dot(v(x+c*s*.5,y+10*s,0),10*s,[white,'#348270',red][k],shelf)
  }
  animate=t=>root.rotation.y=sin(.48*t)*.5
  stats=[['Outer size',W+' × '+H+' cm'],['Compartments',a*b],['Board area',fmt((2*H+(W-4)*(b+1)+(a-1)*b*34)*.003,2)+' m²']]
 }else if(id===21){
  camera=[0,9,2];size=7.2;disk(3,.36,0,0,0,'#26394a');ring(2.94,0,.18,0,gold,.07);ring(2.2,0,.2,0,'#577883',.013)
  for(let j=0;j<b;j++){let u=tau*j/b;block(j%5?.063:.104,.048,j%5?.23:.39,2.62*sin(u),.2,-2.62*cos(u),j%5?white:gold).rotation.y=-u}
  let hands=[1.6,c*.025,2.39].map((r,i)=>{let q=group();block([.17,.12,.043][i],.067,r,0,.28+i*.09,-r/2,[gold,white,red][i],q);return q})
  dot(v(0,.52,0),.14,gold)
  animate=()=>{let now=cover?36635:Date.now()/1000+a*3600;hands.forEach((o,j)=>o.rotation.y=-tau*(now/[43200,3600,60][j]%1))}
  stats=[['Time zone','UTC'+(a>=0?'+':'')+a],['Tick spacing',fmt(360/b,2)+'°'],['Dial','12 hours']]
 }else if(id===22){
  camera=[2,4,7];size=5.8;let R=2.45,r=R*b/100,h=R*c/100,col=['#54ddff','#ff3958','#00ffc4'][k]
  function face(points,color){let geo=new T.BufferGeometry().setFromPoints(points);geo.computeVertexNormals();obj(geo,mat(color,{side:T.DoubleSide,roughness:.27}))}
  for(let j=0;j<a;j++){
   let u=j*tau/a,w=(j+1)*tau/a,l=cycle(R,0,u),m=cycle(R,0,w),n=cycle(r,.98,u+.5*tau/a),s=cycle(r,.98,w+.5*tau/a)
   face([l,m,v(0,-h,0)],new C(col).multiplyScalar(j%2?.68:.36));face([l,n,m],col);face([n,s,m],new C(col).lerp(new C(white),.55));face([v(0,.98,0),s,n],col)
   bar(l,n,.012,white);bar(n,s,.013,white);bar(l,v(0,-h,0),.014,col)
  }
  let A=a*50*sin(tau/a),f=b/100
  stats=[['Facets',a*3+1],['Table width',fmt(b*.2)+' mm'],['Volume',fmt(A/3*(4*(1+f+f*f)+c/10))+' mm³']];spin(.42)
 }else if(id===23){
  let total=0;size=8.25;camera=[3,7,5];let hues=[[red,'#f6c66b'],['#185989',white],['#546431','#ff8555']][k]
  for(let i=0;i<a;i++)for(let d=0;d<2;d++){
   let pts=seq((a-1)*6+1,j=>{let x=i*6/(a-1)-3,z=j/(a-1)-3,angle=((d?j/6-i:i-j/6)+.5)*PI/b;return v(d?z:x,(d?-1:1)*c*.02*sin(angle),d?x:z)})
   total+=sum(pts.slice(1).map((q,j)=>q.distanceTo(pts[j])));path(pts,min(.105,2.6/a),hues[d])
  }
  stats=[['Crossings',a*a],['Threads',2*a],['Yarn estimate',fmt(total*.05,2)+' m']];spin(.16)
 }else if(id===24){
  let h=a*.21,w=c*.086;floorAt(-h/2-.11);size=max(6,h+2.7)
  for(let i=0;i<a;i++){let q=group(root,0,(i+.5)*.21-h/2,0);q.rotation.y=b*i*deg;block(w,.055,w,0,.075,0,white,q);block(w*.91,.172,w*.91,0,0,0,['#4179af','#45978e','#323f68'][k],q)}
  stats=[['Height',fmt(a*3.4)+' m'],['Floor area',fmt(c*c*a)+' m²'],['Total turn',fmt(b*(a-1))+'°']];spin(.25)
 }else if(id===25){
  let r=c/18;size=8.8;camera=[3,-1,7]
  let sun=dot(v(),1.1,mat('#fffad0',{emissive:'#ff9642',emissiveIntensity:1}));S.add(new T.PointLight('#ff8833',8))
  ring(r,0,0,0,gold,.038)
  for(let i=0;i<a;i++){let u=tau*i/a,q=group();q.rotation.y=-u;let fin=ball(1,[0xff745a,0xfcb542,0xffb496][k],r,0,0,q);fin.scale.set(.8,2,.105);fin.rotation.z=deg*b;fin.rotation.y=.36}
  bar(v(0,.2,0),v(0,8,0),.036,gold);spin(.24)
  stats=[['Mount diameter',2*c+' cm'],['Fin pitch',fmt(c*tau/a,2)+' cm'],['Spacing angle',fmt(360/a,2)+'°']]
 }
 else if(id===26||id===32){
  let ripple=id===26,N=64,geom=new T.PlaneGeometry(7,7,N,N);geom.rotateX(-PI/2)
  let pos=geom.attributes.position,cols=new T.BufferAttribute(new Float32Array(pos.count*3),3),shade=new C()
  geom.setAttribute('color',cols)
  let mesh=obj(geom,mat(white,{vertexColors:true,side:T.DoubleSide,roughness:.54}));size=8;camera=[3,5,7]
  let vals=seq(pos.count,i=>{let x=pos.getX(i),z=pos.getZ(i);return ripple?[tau*hypot(x+a/2,z)/b,tau*hypot(x-a/2,z)/b+c*deg]:sin((x/7+.5)*a*PI)*sin((z/7+.5)*b*PI)})
  animate=t=>{
   let phase=t*tau
   for(let i=0;i<pos.count;i++){
    let y=ripple?(sin(vals[i][0]-phase)+sin(vals[i][1]-phase))*.5:vals[i]*cos(phase)
    pos.setY(i,y*(ripple?.68:c*.03));shade.setHSL((ripple?.56:.85)-y*.105,.94,.47+y*.21);cols.setXYZ(i,shade.r,shade.g,shade.b)
   }
   pos.needsUpdate=cols.needsUpdate=true;geom.computeVertexNormals()
  }
  if(ripple)for(let x of [-a/2,a/2]){dot(v(x,.86,0),.117,gold);bar(v(x,.8,0),v(x,-.7,0),.022,white)}
  stats=ripple?[['Wave speed',b+' m/s'],['Midpoint amplitude',fmt(2*abs(cos(c*deg/2)),3)+'×'],['Gap in wavelengths',fmt(a/b,2)]]:[['Nodal lines',a+b-2],['Vibrating regions',a*b],['Frequency ratio',fmt(sqrt((a*a+b*b)/2),3)+'×']]
 }else if(id===27){
  let d=5/a,list=[];size=9;let point=(x,y,z)=>v(x*d-2.5,y*d-2.5,z*d-2.5)
  for(let i=0;i<=a;i++)for(let j=0;j<=a;j++)for(let l=0;l<=a;l++){
   let p=point(i,j,l);list.push([p,d*c/100,'#71a8ff'])
   if(k===1&&max(i,j,l)<a)list.push([point(i+.5,j+.5,l+.5),d*c/100,gold])
   if(k===2)for(let f=0;f<3;f++){let vec=[i+.5,j+.5,l+.5];vec[f]-=.5;if(max(...vec)<=a)list.push([point(...vec),d*c/100,'#f26798'])}
  }
  for(let i=0;i<=a;i++)for(let j=0;j<=a;j++){
   bar(point(i,j,0),point(i,j,a),.018,white);bar(point(i,0,j),point(i,a,j),.018,white);bar(point(0,i,j),point(a,i,j),.018,white)}
  batch(unit,list);spin(.23);stats=[['Effective atoms',a**3*2**k],['Visible atoms',list.length],['Array width',a*b+' Å']]
 }else if(id===28){
  let q=c/100,h=(1-q**a)/(1-q);size=1.52*h;aim=[0,h*.35,0];camera=[2,2,7];floorAt(-.055)
  function tree(pt,dir,i){let end=pt.clone().addScaledVector(dir,q**i);bar(pt,end,.073*.78**i,'#613428')
   if(i===a-1){dot(end,.13,[0x77ad3d,0x1b8065,0xd35a22][k]);return}
   let axis=v(cos(i*2.1),0,sin(i*2.1))
   for(let j of [-1,1])tree(end,dir.clone().applyAxisAngle(axis,b*deg*j),i+1)
  }
  tree(v(),up,0);spin(.26);stats=[['Branches',2**a-1],['Tips',2**(a-1)],['Total length',fmt(sum(seq(a,i=>(2*q)**i)))+' m']]
 }else if(id===29){
  floorAt(-.35);size=8.5;camera=[4,4.1,8];aim=[0,1.1,0]
  block(8,.36,6,0,-.13,0,'#8bb383',root,.12)
  let blades=seq(c,i=>{let x=(i%3-1)*2.52,z=(floor(i/3)-1)*1.82,h=1.93,r=b/121
   obj(new T.CylinderGeometry(.044,.114,h,14),white,x,h/2,z)
   let q=group(root,x,h,.15+z);dot(v(),.123,'#30659c',q)
   for(let j=0;j<3;j++){let arm=group(q);arm.rotation.z=j*tau/3;let fin=dot(v(0,r/2,0),1,white,arm);fin.scale.set(.067,r/2,.029);block(.083,.09,.049,0,r*.92,0,red,arm)}
   return q})
  animate=t=>blades.forEach((o,j)=>o.rotation.z=j*.57-t*a*.22)
  let area=PI*(b/2)**2,W=.5*1.225*area*a**3*.38
  stats=[['Swept area each',fmt(area,0)+' m²'],['Per turbine',fmt(W/1000)+' kW'],['Combined',fmt(W*c/1e6,3)+' MW']]
 }else if(id===30){
  camera=[2,1,9];size=7.4;block(3.25,.22,1.66,0,2.68,0,'#5b95c0',root,.08)
  let coil=path(seq(360,j=>cycle(.44,-j/359,j/359*tau*11)),.034,mint);coil.position.y=2.54
  let mass=group();block(1.4,.84,1.4,0,0,0,gold,mass,.13)
  let freq=sqrt(b/a)
  animate=t=>{let pos=-1.15+c*.024*cos(t*freq);mass.position.y=pos;coil.scale.y=2.16-pos}
  stats=[['Period',fmt(tau/freq,3)+' s'],['Frequency',fmt(freq/tau,3)+' Hz'],['Energy',fmt(.5*b*(c/100)**2,3)+' J']]
 }else if(id===31){
  camera=[1.7,2,9];size=7.6
  let f=b*sin(a*deg)/c,angle=f>1?a*deg:Math.asin(f)
  block(7,.07,3.5,0,-.02,0,mat('#2f92cd',{transparent:true,opacity:.43}));bar(v(-3.5,0,1.75),v(3.5,0,1.75),.024,mint)
  for(let i=-8;i<9;i++)bar(v(0,i*.38,0),v(0,i*.38+.17,0),.017,'#aabbff')
  let A=v(-3.1*sin(a*deg),3.1*cos(a*deg),0),B=v(3.1*sin(angle),3.1*cos(angle)*(f>1?1:-1),0)
  bar(A,v(),.047,gold);bar(v(),B,.049,f>1?red:mint);dot(v(),.092,white)
  let o=dot(v(),.136,white);animate=t=>o.position.copy(sample([A,v(),B],(t*.42+.19)%1))
  stats=[['Behavior',f>1?'Reflection':'Transmission'],['Exit angle',fmt(angle/deg,2)+'°'],['Critical angle',b>c?fmt(Math.asin(c/b)/deg,2)+'°':'None']]
 }
 else if(id===33){
  size=8.4;floorAt(-.26);camera=[4,6,7];let cap=b*3600/c
  block(8.9,.26,6,0,-.1,0,white,root,.09)
  for(let i=0;i<b;i++){
   let x=(i-(b-1)/2)*1.23
   block(1.02,.82,1.44,x,.46,-1.93,purple,root,.08);block(.87,.06,.95,x,.9,-1.76,ink);block(.58,.45,.11,x,1.13,-2.34,mint)
  }
  let n=min(60,max(b,Math.ceil(4*b*min(1,a/cap)+max(0,a-cap))))
  let customers=seq(n,j=>{let q=group(),i=j%b;q.position.x=(i-(b-1)/2)*1.23;dot(v(0,.64,0),.144,'#e3a178',q);obj(new T.CylinderGeometry(.14,.19,.47,16),[blue,red,'#21837e',gold][j%4],0,.28,0,q);return q})
  animate=t=>customers.forEach((o,j)=>{let z=floor(j/b)-(t*30/c)%1;o.visible=z<7;o.position.z=-.63+z*.51})
  stats=[['Hourly capacity',fmt(cap)],['Demand / capacity',fmt(100*a/cap)+'%'],['Waiting after 1 h',Math.ceil(max(0,a-cap))],['Flow',a<=cap?'Within capacity':'Overloaded']]
 }else if(id===34){
  size=8.75;floorAt(-2.5)
  let tank=group(),water=disk(1.94,1,0,0,0,'#1396c5',tank);ring(2,0,2.24,0,ink,.074);disk(2.06,.24,0,-2.3,0,ink)
  for(let i=0;i<8;i++){let u=i*PI/4;bar(cycle(2,-2.27,u),cycle(2,2.24,u),.044,ink)}
  for(let i=1;i<5;i++)ring(2,0,-2.2+i*.88,0,white,.025)
  bar(v(-3,2.9,0),v(-1,2.9,0),.15,'#415867');bar(v(-1,2.9,0),v(-1,2.4,0),.15,ink);bar(v(1.89,-2,0),v(3,-2,0),.17,ink)
  let stream=bar(v(),v(),.05,'#31baf1')
  let level=t=>min(5000,max(0,50*a+(b-c)*t))
  animate=t=>{let h=level((2*t)%24)*4.4/5000;water.scale.y=max(.001,h);water.position.y=-2.2+h/2;stream.visible=!!b;rod(stream,v(-1,2.4,0),v(-1,h-2.2,0),.054)}
  stats=[['After 24 h',level(24)+' L'],['Daily net flow',(b-c)*24+' L'],['Overflow',max(0,a*50+24*(b-c)-5000)+' L'],['Unmet demand',max(0,-a*50-24*(b-c))+' L']]
 }else if(id===35){
  let rate=b/1200,balance=y=>rate?a*(pow(1+rate,y*12)-1)/rate:a*y*12,total=balance(c),bars=[]
  camera=[3,3,9];size=7.1
  block(8.45,.15,1.86,0,-2.53,0,'#365170')
  for(let i=1;i<=c;i++){
   let deposit=12*a*i,d=5*deposit/total,h=5*(balance(i)-deposit)/total,w=8/c,x=(i-(c+1)/2)*w
   let q=group(root,x,-2.44,0);block(w*.8,d,1,0,d/2,0,mint,q);if(h>.00001)block(w*.8,h,1,0,d+h/2,0,gold,q);bars.push(q)}
  let marker=dot(v(),.11,white);animate=t=>{let y=1+floor((t*.13%1)*(c-1));marker.position.set((y-(c+1)/2)*8/c,-2.18+5*balance(y)/total,0);root.rotation.y=.35*sin(t*.42)}
  stats=[['Ending value',money(total)],['Deposits',money(12*a*c)],['Growth',money(total-12*a*c)],['Final year gain',money(total-balance(c-1)-a*12)]]
 }else if(id===36){
  let lights=[];size=a<=4?7:8.5;camera=[5,4,9]
  for(let i=0;i<a;i++){
   let x=(i%4-(min(a,4)-1)/2)*1.92,z=a>4?(i<4?-1.57:1.57):0
   block(1.72,4.5,2.3,x,0,z,'#243858',root,.11)
   for(let j=0;j<b;j++){
    let y=-2+j*.103;block(1.54,.084,.19,x,y,z+1.15,'#0b142d')
    lights.push(block(.68,.036,.03,x-.26,y,z+1.251,c>390?gold:mint))
    block(.17,.025,.031,x+.55,y,z+1.25,white)
   }
  }
  animate=t=>{lights.forEach((o,i)=>o.scale.x=.57+.42*sin(i*3.3+7*t));root.rotation.y=.23*sin(.6*t)}
  let kw=a*b*c/1000;stats=[['Servers',a*b],['IT power',fmt(kw,2)+' kW'],['Facility power',fmt(kw*1.4,2)+' kW'],['Daily use',fmt(kw*33.6)+' kWh']]
 }else if(id===37){
  camera=[3,8,6];size=8.55;floorAt(-.32);block(6.65,.24,6.65,0,-.17,0,'#b8d292',root,.08)
  for(let i=-5;i<=5;i++){block(6.6,.03,.054,0,-.038,i*.62,white);block(.054,.03,6.6,i*.62,-.038,0,white)}
  let rand=seeded(b),pts=[v(0,.15,0),...seq(a,()=>v((rand()-.5)*6.2,.15,(rand()-.5)*6.2))]
  pts.forEach((q,j)=>{bar(q,q.clone().setY(.69),.055,ink);dot(q.clone().setY(.7),.16,j?red:gold)})
  let dist=pts.map(q=>pts.map(s=>q.distanceTo(s)/.62)),best=Infinity,order,initial
  function find(route,remaining,d){
   if(d>best)return
   let last=route.at(-1)
   if(!remaining.length){d+=dist[last][0];initial??=d;if(d<best){best=d;order=[...route,0]}return}
   for(let n of remaining)find([...route,n],remaining.filter(i=>i!==n),d+dist[last][n])
  }
  find([0],seq(a,i=>i+1),0);poly(order.map(i=>pts[i]),'#104244',.042)
  let truck=block(.28,.23,.25,0,.24,0,blue,root,.05)
  animate=t=>{let d=(t*c/90)%best,i=0;while(i<a&&d>dist[order[i]][order[i+1]]){d-=dist[order[i]][order[i+1]];i++}truck.position.lerpVectors(pts[order[i]],pts[order[i+1]],d/dist[order[i]][order[i+1]]).y=.31}
  stats=[['Shortest loop',fmt(best,2)+' km'],['Input order',fmt(initial,2)+' km'],['Savings',fmt((1-best/initial)*100)+'%'],['Drive time',fmt(best*60/c)+' min']]
 }else if(id===38){
  camera=[2.5,6.6,7];size=7.85;floorAt(-.27);disk(1.44,.28,0,.05,-1.87,ink);disk(1.33,.04,0,.2,-1.87,white)
  let count=a*(a+13),sold=floor(count*b/100),i=0
  for(let j=0;j<a;j++){
   let n=14+2*j,r=2+j*2.56/a
   for(let l=0;l<n;l++){
    let angle=(l/(n-1)-.5)*2.72,h=.21+j*.072
    let q=group(root,r*sin(angle),0,r*cos(angle)-1.87);q.rotation.y=angle
    let col=i++<sold?'#ef7326':'#695990'
    block(.185,h+.12,.13,0,h/2,0,col,q);block(.18,.15,.04,0,h+.12,.059,col,q)
   }
  }
  animate=t=>root.rotation.y=sin(.4*t)*.47
  stats=[['Gross sales',money(sold*c)],['Capacity',count],['Tickets sold',sold],['Empty seats',count-sold]]
 }else if(id===39){
  size=6.45;floorAt(-.72);camera=[3.3,3.9,8.5];let slow=max(a,b,c)
  block(8.6,.48,1.62,0,-.16,0,'#223e62')
  for(let i=0;i<33;i++)bar(v(i*.26-4.16,.11,-.77),v(i*.26-4.16,.11,.77),.09,'#bed1e2')
  let arms=p.map((n,j)=>{let x=(j-1)*2.76,m=n===slow?red:blue;for(let z of [-.93,.93])block(.54,2.9,.32,x,.7,z,m);block(.62,.32,2.22,x,2.2,0,m)
   return block(.34,.78,.37,x,1.39,0,ink)})
  let boxes=seq(3,i=>block(.69,.57,.68,0,.5,0,gold,root,.052))
  animate=t=>{arms.forEach((o,j)=>o.position.y=1.55+.29*cos(t*tau*10/p[j]));boxes.forEach((o,i)=>o.position.x=((i+.35+t*10/slow)%3-1.5)*2.76)}
  stats=[['Throughput',fmt(3600/slow)+' / h'],['Bottleneck',p.map((n,i)=>n===slow?['Build','Test','Pack'][i]:null).filter(Boolean).join(' + ')],['First unit',sum(p)+' s'],['Full first hour',1+floor((3600-sum(p))/slow)]]
 }
 else if(id===40){
  let points=seq(16,i=>seq(4,j=>(i>>j)&1?1:-1)),nodes=points.map((_,j)=>dot(v(),.093,j<8?gold:white)),edges=[]
  for(let i=0;i<16;i++)for(let j=0;j<4;j++)if(!(i&1<<j))edges.push([i,i+(1<<j),bar(v(),up,.032,[mint,'#53caff','#ba7aff',gold][j])])
  animate=t=>{let u=.45+t*a*deg,l=.2+t*b*deg
   let pts=points.map(([x,y,z,w],j)=>{let f=1.25/(1-10*(x*sin(u)+w*cos(u))/c)
    let q=v(x*cos(u)-w*sin(u),y*cos(l)-z*sin(l),y*sin(l)+z*cos(l)).multiplyScalar(f)
    nodes[j].position.copy(q);return q})
   edges.forEach(([i,j,o])=>rod(o,pts[i],pts[j],.032))}
  stats=[['Dimensions','4 → 3'],['Vertices',16],['Edges',32],['Cubic cells',8]]
 }else if(id===41){
  let w=b*.023
  function point(t,s){return cycle(2.05+s*w*cos(a*t/2),w*s*sin(a*t/2),t)}
  let geo=new T.BufferGeometry(),pos=[],idx=[]
  for(let j=0;j<=280;j++){
   pos.push(...point(tau*j/280,-1).toArray(),...point(tau*j/280,1).toArray())
   if(j<280){let x=j*2;idx.push(x,x+1,x+2,x+1,x+3,x+2)}
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(idx);geo.computeVertexNormals();obj(geo,mat(['#da4f77','#793acc','#d86c20'][k],{side:T.DoubleSide,roughness:.32}))
  for(let s of [-1,1])path(seq(281,i=>point(tau*i/280,s)),.038,white)
  let bead=dot(v(),.15,ink);animate=t=>{bead.position.copy(point(t*tau*c/100,1));root.rotation.y=.15*t}
  stats=[['Sides',a%2?1:2],['Boundary curves',a%2?1:2],['Return time',fmt((a%2?200:100)/c)+' s']]
 }else if(id===42){
  camera=[2,7.5,4];size=7.2
  let list=seq(a,i=>{let f=i/a,r=3*sqrt(f),col=new C().setHSL(.04+f*.22,.83,.52)
   return [cycle(r,(.5-f)*c*.028,i*b*deg),min(.22,2.4/sqrt(a)),col]})
  batch(new T.SphereGeometry(1,10,7),list);spin(.21)
  stats=[['Turns',fmt(b*(a-1)/360,2)],['Golden angle gap',fmt(abs(b-180*(3-sqrt(5))),3)+'°'],['Seeds',a]]
 }else if(id===43){
  let n=3**a,items=[],set=new Set(),d=4.22/n
  function make(x,y,z,j){if(j===0){set.add(x+100*y+10000*z);items.push([v((x+.5-n/2)*d,(y+.5-n/2)*d,(z+.5-n/2)*d),d*.992,new C('#ed702b').lerp(new C('#ffca7d'),y/n)]);return}
   for(let i=0;i<27;i++){let u=i%3,w=floor(i/3)%3,h=floor(i/9);if(+(u===1)+(w===1)+(h===1)<=1)make(3*x+u,3*y+w,3*z+h,j-1)}
  }
  make(0,0,0,a);batch(new T.BoxGeometry(1,1,1),items);let faces=0
  for(let q of set)for(let j of [-1,1,100,-100,10000,-10000])if(!set.has(q+j))faces++
  spin(c*deg);stats=[['Cubes',fmt(items.length)],['Solid volume',fmt(b**3*(20/27)**a,2)+' m³'],['Surface area',fmt(faces*(b/n)**2)+' m²']]
 }else if(id===44){
  let q=v(1,1,1),pts=[]
  function rate({x,y,z}){return v(a*(y-x),x*(b-z)-y,x*y-c*z/10)}
  for(let i=0;i<5200;i++){
   let d=rate(q),e=rate(q.clone().addScaledVector(d,.005)),f=rate(q.clone().addScaledVector(e,.005)),h=rate(q.clone().addScaledVector(f,.01))
   q.addScaledVector(d,.01/6).addScaledVector(e,.01/3).addScaledVector(f,.01/3).addScaledVector(h,.01/6)
   pts.push(v(q.x,q.z,-q.y))
  }
  let bounds=new T.Box3().setFromPoints(pts),mid=bounds.getCenter(v()),scale=6/bounds.getSize(v()).y
  pts.forEach(o=>o.sub(mid).multiplyScalar(scale))
  for(let i=0;i<26;i++)tubeLine(pts.slice(i*200,i*200+201),new C().setHSL(.49+i/26*.49,.96,.66))
  let cursor=dot(v(),.105,white);animate=t=>{cursor.position.copy(sample(pts,t/26));root.rotation.y=.6*sin(t*.24)}
  camera=[1,1,8];stats=[['Samples',5200],['Peak Z',fmt(bounds.max.y,2)],['X range',fmt(bounds.getSize(v()).x,2)]]
 }else if(id===45){
  let u=cos(a*deg),w=sin(a*deg),curves=[];size=6.1
  for(let i=0;i<2*b;i++){
   let points=seq(121,j=>{let r=tau*i/b,s=tau*j/120;if(i>=b)[r,s]=[s,r];return [u*cos(r),u*sin(r),w*cos(s),w*sin(s)]})
   let draw=tubeLine(points.map(()=>v()),new C().setHSL(i<b?.06+.07*i/b:.48+.18*(i-b)/b,1,.64))
   curves.push([points,draw])
  }
  animate=t=>{let h=t*c*deg+.33;for(let [points,draw] of curves)draw(i=>{let [x,y,z,s]=points[i];return v(x*cos(h)-s*sin(h),y,z).multiplyScalar(3.4/(1.6-x*sin(h)-s*cos(h)))})}
  stats=[['Circles',b*2],['First radius',fmt(u,3)],['Second radius',fmt(w,3)],['4D norm',1]]
 }else if(id===46){
  camera=[0,6,6];size=7.4;let row=[1],bright=0,items=[],d=8/(a+1)
  for(let i=0;i<=a;i++){
   for(let j=0;j<=i;j++){
    let z=row[j]%b,h=.1+c*.24*z/(b-1)
    if(z)bright++
    items.push([v((j-i/2)*d,h/2,(i-a/2)*d),v(d*.93,h,d*.88),z?new C().setHSL(.78-.38*z/b,.84,.53):'#a8a0c1'])
   }
   if(i<a)row=seq(i+2,j=>(row[j-1]||0)+(row[j]||0))
  }
  batch(new T.BoxGeometry(1,1,1),items);animate=t=>root.rotation.y=.32*sin(.58*t)
  stats=[['Bright blocks',bright],['Divisible entries',items.length-bright],['Last row sum',fmt(2**a,0)],['Largest entry',fmt(max(...row),0)]]
 }else if(id===47){
  let point=t=>v(2.58*sin(a*t+.3),2.15*sin(b*t+.8),2.27*sin(c*t))
  let pts=seq(1201,i=>point(i*tau/1200))
  for(let i=0;i<20;i++)path(pts.slice(i*60,i*60+61),.044,new C().setHSL(.91+i*.013,.96,.63))
  let cursor=dot(v(),.17,white);animate=t=>{cursor.position.copy(point(t*.55));root.rotation.y=.14*t}
  stats=[['Common divisor',gcd(gcd(a,b),c)],['Period',fmt(tau/gcd(gcd(a,b),c),3)],['Frequency ratio',p.join(' ∶ ')]]
 }else if(id===48){
  let s=5.5/max(2*a,b),r=a*s,h=b*s,f=c/100,top=r*(1-f),y0=-h/2,y1=y0+h*f
  obj(new T.CylinderGeometry(top,r,h*f,72),'#21897e',0,y0+h*f/2,0)
  ring(r,0,y0,0,ink);ring(top,0,y1,0,ink);disk(top,.032,0,y1+.01,0,gold)
  for(let i=0;i<16;i++)bar(cycle(top,y1,tau*i/16),v(0,h/2,0),.016,'#709c96')
  bar(v(-r,y0,0),v(-top,y1,0),.041,white);spin(.44)
  stats=[['Top radius',fmt(a*(1-f),2)+' cm'],['Volume',fmt(PI*a*a*b/3*(1-(1-f)**3),2)+' cm³'],['Volume kept',fmt(100*(1-(1-f)**3),2)+'%']]
 }else if(id===49){
  let count=gcd(a,b),r=c*.022;size=8.5
  for(let i=0;i<count;i++){
   let pts=seq(740,j=>{let t=tau*j/740,u=t*a/count,w=t*b/count+i*tau/a;return cycle(2+r*cos(w),r*sin(w),u)})
   path(pts,.073,new C().setHSL((.47+i/count)%1,.89,.61),true)
  }
  root.rotation.x=.34;spin(.29)
  stats=[['Components',count],['Turns per strand',a/count],['Loops per strand',b/count],['Type',count===1?'Knot':'Link']]
 }
 if(!stats)throw Error('Unknown site '+id)
 if(cover)size*=.96
 return {camera,aim,size,stats,update:animate,limit,shadow}
}
