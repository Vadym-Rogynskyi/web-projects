import {extended} from "./models.mjs"
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
const {Vector3:V,Color:C}=T,{sin,cos,PI,exp,sqrt,pow,abs,floor,min,max}=Math,tau=PI*2
function seeded(seed){return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)}
function drawTex(size,fn){let c=document.createElement('canvas');c.width=c.height=size;fn(c.getContext('2d'),size);let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t}
function grain(n,base,amp){
 let r=seeded(53)
 return drawTex(n,(ctx,w)=>{let pix=ctx.createImageData(n,n)
 for(let i=0;i<pix.data.length;i+=4){let noise=amp*(r()-.5);for(let j=0;j<3;j++)pix.data[i+j]=base[j]+noise;pix.data[i+3]=255}ctx.putImageData(pix,0,0)})
}
function glow(){return drawTex(128,(ctx,w)=>{let g=ctx.createRadialGradient(64,64,0,64,64,64);for(const [r,a] of [[0,1],[.12,.8],[.28,.32],[.5,.09],[1,0]])g.addColorStop(r,'rgba(255,255,255,'+a+')');ctx.fillStyle=g;ctx.fillRect(0,0,w,w)})}
export function create(id,p,k,S,cover){
 let rand=seeded(2458),g=new T.Group(),camera=[4,3,6],size=6,update=()=>{},stats=[],meshOut,shadow=true,aim=[0,0,0],action=null,limit=1.52
 S.add(g)
 const mat=(color,opts)=>new T.MeshStandardMaterial({color,...opts})
 function obj(geo,m,x=0,y=0,z=0,parent=g){let o=new T.Mesh(geo,m.isMaterial?m:mat(m));o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;parent.add(o);return o}
 const box=(w,h,d,m,x,y,z,parent,r=0)=>obj(r?new RoundedBoxGeometry(w,h,d,2,r):new T.BoxGeometry(w,h,d),m,x,y,z,parent)
 const ball=(r,m,...xyz)=>obj(new T.SphereGeometry(r,40,28),m,...xyz)
 function tube(points,r,m,parent=g,loop=false){return obj(new T.TubeGeometry(new T.CatmullRomCurve3(points,loop),points.length*2,r,8,loop),m,0,0,0,parent)}
 function ground(y,color){let o=obj(new T.PlaneGeometry(180,180),color,0,y,0);o.rotation.x=-PI/2;o.castShadow=false;return o}
 function shade(x,y,z,w,d,opacity=.45,parent=g){let o=obj(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:glow(),transparent:true,opacity,color:0x20132e,depthWrite:false}),x,y,z,parent);o.rotation.x=-PI/2;o.castShadow=o.receiveShadow=false}
 let key=new T.DirectionalLight(0xfff4e5,2.15),hemi=new T.HemisphereLight(0xfffaff,0xd4cde3,1.7),rim=new T.DirectionalLight(0xfff2ec,1)
 key.position.set(-4,7,3);rim.position.set(1,3,-5);S.add(key,hemi,rim)
 if(id>=10)return extended({id,p,k,S,g,cover,mat,obj,box,ball,ground,shade,key,rim,hemi,seeded})
 if(id===0){
  let [rpm,angle,speed]=p;camera=[0,3.9,7];size=3.55;aim=[0,-.1,0];key.position.set(-5,6,-2);hemi.intensity=1.34;key.intensity=2.7
  let surface=grain(1024,[28,95,198],70);surface.wrapS=surface.wrapT=T.RepeatWrapping;surface.repeat.set(32,32);surface.anisotropy=8
  ground(-1,mat('white',{map:surface,bumpMap:surface,bumpScale:.1}))
  let stripes=new T.Group();stripes.rotation.y=-.68;g.add(stripes)
  for(let z of [-2.85,5.8])box(80,.008,.38,0xf3f5ff,0,-.996,z,stripes)
  box(.38,.008,60,0xf3f5ff,-5.8,-.995,0,stripes);shade(.12,-.983,0,3.7,3.7,.8)
  let spin=new T.Group(),core=new T.Group();g.add(spin);spin.add(core);core.rotation.set(.62,1.03,-.61)
  const felt=grain(1024,[201,238,32],88);felt.anisotropy=8
  obj(new T.SphereGeometry(1,128,96),mat(0xffffff,{map:felt,bumpMap:felt,bumpScale:.09}),0,0,0,core)
  let path=[];for(let i=0;i<360;i++){let a=tau*i/360,b=.69*cos(2*a);path.push(new V(cos(a)*cos(b),sin(b),sin(a)*cos(b)).multiplyScalar(.967))}
  tube(path,.053,0xfffee9,core,true)
  const fibers=[],colors=[];for(let i=0;i<(cover?130000:39000);i++){
   let a=tau*rand(),y=2*rand()-1,r=sqrt(1-y*y)
   if(abs(Math.asin(y)-.69*cos(2*a))<.057) continue
   let v=new V(r*cos(a),y,r*sin(a)),l=.005+rand()*.015,c=new C().setHSL(.18+rand()*.028,.88,.26+rand()*.49)
   fibers.push(...v.toArray(),...v.multiplyScalar(1+l).add(new V(rand()-.5,rand()-.5,rand()-.5).multiplyScalar(.017)).toArray());colors.push(c.r,c.g,c.b,c.r,c.g,c.b)}
  let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(fibers,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  core.add(new T.LineSegments(geo,new T.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.38})))
  update=t=>spin.setRotationFromAxisAngle(new V(-cos(angle*PI/180),sin(angle*PI/180),0),t*tau*rpm/60*speed/100)
  stats=[['Revolutions / sec',(rpm/60).toFixed(1)],['One turn',(60000/rpm).toFixed(1)+' ms'],['On screen',(rpm/60*speed/100).toFixed(2)+' rps']]
 }else if(id===1){
  let [a,b,n,th]=p;const gcd=(x,y)=>y?gcd(y,x%y):x;let f=gcd(a,b);a/=f;b/=f
  camera=[0,1,8];size=5.84;aim=[0,.16,0];key.position.set(-5,6,3);hemi.intensity=1.13;key.intensity=2.8
  const palette=[['#fe542b','#faab87','#ffcebf'],['#7444cb','#dda4ff','#ecd5fd'],['#ec7100','#ffdb40','#ffebba']][k]
  ground(-2.75,mat(palette[2],{roughness:1}));S.background=new C(palette[2])
  let loop=new T.Group();g.add(loop);loop.rotation.set(-.37,.12,.14)
  function pt(t){let r=1.37+.64*cos(b*t);return new V(r*sin(a*t),r*cos(a*t),-.9*sin(b*t))}
  let geom=new T.CylinderGeometry(1,1,1,56),m=mat(0xffffff,{roughness:.38})
  for(let i=0;i<n;i++){let t=tau*i/n,v=pt(t),diff=pt(t+.001).sub(pt(t-.001)),c=new C(palette[0]).lerp(new C(palette[1]),.17+.33*(1+sin(t*b-.4)))
   let disc=obj(geom,mat(c,{roughness:.36}),...v.toArray(),loop)
   disc.quaternion.setFromUnitVectors(new V(0,1,0),diff.clone().normalize())
   disc.scale.set(th/57,diff.length()/.002*tau/n*.63,th/57)}
  shade(0,-2.74,0,11,7,.52);meshOut=loop
  update=t=>{loop.rotation.y=.12+t*.34;loop.rotation.x=-.37+.14*sin(t*.7)}
  stats=[['Winding ratio',a+' ∶ '+b],['Discs',n],['Path',a===1||b===1?'Simple loop':'Torus knot']]
 }else if(id===2){
  shadow=false;camera=[0,4.1,8];size=6.9;limit=PI
  let [arms,n,turn,scatter]=p;let stars=new T.Group();stars.rotation.z=.36;g.add(stars)
  let tex=glow(),pal=[['#586cff','#b28afe','#80dcff'],['#ff652f','#ffb53e','#fc6fa7'],['#0ee4ca','#686dff','#ff70f4']][k]
  function cloud(count,width,opacity,mode){
   let geo=new T.BufferGeometry(),pos=[],col=[],attr=[]
   for(let i=0;i<count;i++){
    let r=pow(rand(),1.4)*5.3,arm=i%arms,a=arm*tau/arms+r*turn*.0045
    let noise=()=>rand()+rand()+rand()-1.5,j=scatter/100*(1+r*1.05)
    let v=new V(r*cos(a)+noise()*j,noise()*(.16+.27*exp(-r)),r*sin(a)+noise()*j)
    let c=new C(pal[arm%3]).lerp(new C(pal[floor(rand()*3)]),rand()).lerp(new C('#fff1e6'),max(0,1-r*.8))
    if(mode===2){v.set(18*(rand()-.5),12*(rand()-.5),rand()*10-5);c.set('#dce4ff')}
    pos.push(...v.toArray());col.push(...c.multiplyScalar(.32+rand()*.8).toArray());attr.push(rand()*.8+.4)
   }
   geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('color',new T.Float32BufferAttribute(col,3))
   let m=new T.PointsMaterial({size:width,map:tex,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity,vertexColors:true})
   let o=new T.Points(geo,m);o.userData.pointWidth=width;(mode===2?g:stars).add(o);return [geo.attributes.position,pos]
  }
  let clouds=[cloud(n,.055,1,0),cloud(4200,.52,.16,1)];cloud(2400,.038,.9,2)
  for(let [s,c,op] of [[5,pal[1],.55],[2.3,'#ffce9b',.68],[.86,'#ffffff',1]]){let o=new T.Sprite(new T.SpriteMaterial({map:tex,color:c,blending:T.AdditiveBlending,opacity:op,depthWrite:false}));o.scale.set(s,s,s);stars.add(o)}
  update=t=>{for(let [attr,pos] of clouds){for(let i=0;i<pos.length;i+=3){let x=pos[i],z=pos[i+2],a=t*.48/(1+sqrt(x*x+z*z));attr.array[i]=x*cos(a)-z*sin(a);attr.array[i+2]=z*cos(a)+x*sin(a)}attr.needsUpdate=true}}
  stats=[['Star particles',n.toLocaleString('en-US')],['Arms',arms],['Mean per arm',Math.round(n/arms).toLocaleString('en-US')]]
 }else if(id===3){
  let [height,coverage,area]=p;camera=[6,5.4,8];size=9.3;aim=[0,1.32,0];ground(-.36,'#c9c6fc')
  box(6.73,.32,6.73,'#817dd8',0,-.19,0,g,.09)
  let total=0,homes=0,buildings=[],b=3**.5,road='#e1dfff'
  for(let i=0;i<=6;i++){let v=(i-3)*1.06;box(6.6,.015,.021,road,0,-.016,v);box(.021,.015,6.6,road,v,-.016,0)}
  let group=new T.Group();g.add(group)
  for(let i=0;i<36;i++){
   let x=i%6-2.5,z=floor(i/6)-2.5,d=sqrt(x*x+z*z),h=max(1,Math.round(height*(.22+.8*exp(-.23*d*d))*(.55+.58*rand()))),w=sqrt(coverage/100)*.94
   total+=h*9*coverage;homes+=floor(h*9*coverage*.8/area)
   let c=new C('#ebe9ff').lerp(new C('#5140dc'),h/height),tower=new T.Group();tower.position.set(x*1.06,0,z*1.06);group.add(tower);buildings.push(tower)
   box(.93,.07,.93,'#edebff',0,.01,0,tower);box(w,h*.178,w,c,0,h*.089+.045,0,tower)
   for(let j=0;j<h;j++)box(w+.007,.037,w+.007,c.clone().multiplyScalar(.53),0,.124+.178*j,0,tower)
   box(w+.017,.038,w+.017,'#fafaff',0,h*.178+.05,0,tower)
   box(w*.45,.085,w*.31,c,0,h*.178+.1,0,tower)
  }
  size+=max(0,height-26)*.18;aim[1]+=max(0,height-26)*.07
  update=t=>{group.rotation.y=0;buildings.forEach((o,i)=>o.scale.y=cover?1:min(1,.15+max(0,t-i*.012)*1.24))}
  stats=[['Homes',homes.toLocaleString('en-US')],['Gross area',total.toLocaleString('en-US')+' m²'],['Floor area ratio',(total/32400).toFixed(2)]]
 }else if(id===4){
  let [water,relief,seed]=p;camera=[5,5.5,7];size=8.1;aim=[0,.88,0];ground(-.48,'#b7d4cd');key.position.set(-4,6,-3);hemi.intensity=1.38
  let N=100,side=6.4,heights=[],geometry=new T.PlaneGeometry(side,side,N,N);geometry.rotateX(-PI/2)
  let hash=(x,z)=>{let a=sin(x*43.12+z*63.3+seed*75.77)*4795;return a-floor(a)}
  function noise(x,z){let X=floor(x),Z=floor(z),u=x-X,v=z-Z;u=u*u*(3-2*u);v=v*v*(3-2*v);return (1-u)*((1-v)*hash(X,Z)+v*hash(X,Z+1))+u*((1-v)*hash(X+1,Z)+v*hash(X+1,Z+1))}
  let attr=geometry.attributes.position,cl=[],count=0,level=water*.04,peak=0
  for(let i=0;i<attr.count;i++){
   let x=attr.getX(i),z=attr.getZ(i),v=0;for(let a=1;a<40;a*=2)v+=abs(noise(x*a,z*a)-.5)/a
   let h=max(.02,(.56+v*1.5+.88*exp(-.8*((x+.5)**2+(z+1.6)**2))-.58*exp(-.8*(x-.64*sin(z*1.4))**2)-.09*z)*relief/46)
   heights.push(h);peak=max(peak,h);if(h<level)count++
   let c=new C(h>2.42?'#fafbff':h>2.05?'#839095':h>1.78?'#406259':h>level+.15?'#649458':'#d4c891')
   cl.push(...c.multiplyScalar(.75+.38*rand()).toArray());attr.setY(i,h)
  }
  geometry.setAttribute('color',new T.Float32BufferAttribute(cl,3));geometry.computeVertexNormals();obj(geometry,mat('white',{flatShading:true,vertexColors:true}))
  box(side,.46,side,'#354a45',0,-.24,0,g,.045)
  let edges=[];for(let i=0;i<=N;i++){edges.push(i,N*(N+1)+i,i*(N+1),i*(N+1)+N)}
  let walls=[];for(let i=0;i<edges.length-4;i++){let a=edges[i],b=edges[i+4],x=attr.getX(a),z=attr.getZ(a),u=attr.getX(b),v=attr.getZ(b);walls.push(x,-.02,z,x,heights[a],z,u,heights[b],v,x,-.02,z,u,heights[b],v,u,-.02,v)}
  let edge=new T.BufferGeometry();edge.setAttribute('position',new T.Float32BufferAttribute(walls,3));edge.computeVertexNormals();obj(edge,mat('#665944',{side:T.DoubleSide}))
  let lake=box(side+.012,level,side+.012,mat('#21becd',{transparent:true,opacity:.8,roughness:.2}),0,level/2,0);lake.castShadow=false
  let pine=new T.ConeGeometry(.075,.33,6)
  for(let i=0;i<720;i++){let j=floor(rand()*attr.count),h=heights[j];if(h>level+.06&&h<1.96){let tree=obj(pine,rand()>.5?'#074839':'#20614a',attr.getX(j),h+.095,attr.getZ(j));tree.scale.setScalar(.55+rand()*.7)}}
  update=t=>{lake.position.y=level/2+.01*sin(t*2);g.rotation.y=.13*sin(t*.38)}
  size+=max(0,peak-3)*.68;aim[1]+=max(0,peak-3)*.28
  stats=[['Underwater',(100*count/attr.count).toFixed(1)+'%'],['Dry land',(100-100*count/attr.count).toFixed(1)+'%'],['Grid samples',attr.count.toLocaleString()]]
 }else if(id===5){
  let [d,angle,v]=p,a=angle*PI/180,vx=v*cos(a),vy=v*sin(a),hit=d/vx,flight=(vy+sqrt(vy*vy+39.24))/9.81
  let pos=t=>new V(-d+t*vx,2+t*vy-4.905*t*t,0)
  let diff=pos(hit).y-3.05,swish=abs(diff)<.11&&vy-hit*9.81<0
  camera=cover?[-3,5,5]:[-3,4.8,9];size=cover?1.37:max(5,d*.86+2,vy*vy/9.81+2);aim=cover?[-.1,3.12,0]:[-d*.5,2.32,0]
  ground(-.03,'#efb888');S.background=new C('#ffddbc')
  box(.11,3.6,.11,'#6e2b27',.64,1.8,0)
  box(.06,1.08,1.83,'#c04724',.41,3.46,0)
  box(.025,1,1.75,'#ffefe1',.37,3.46,0)
  for(let z of [-.28,.28])box(.012,.45,.036,'#d54c1c',.35,3.29,z)
  for(let y of [3.08,3.5])box(.012,.032,.58,'#d54c1c',.35,y,0)
  box(.15,.045,.11,'#cf3312',.285,3.05,0)
  obj(new T.TorusGeometry(.229,.014,12,80),'#ef3612',0,3.05,0).rotation.x=PI/2
  for(let i=0;i<12;i++)for(let dir of [-1,1]){
   let path=[];for(let j=0;j<=10;j++){let r=.22-.08*sin(j*.21),q=tau*i/12+dir*j*PI/16;path.push(new V(r*cos(q),3.05-j*.043,r*sin(q)))}
   tube(path,.0045,'#ffffff')
  }
  for(let r of [1.25,4.25,6.75])obj(new T.RingGeometry(r-.025,r+.025,96),'#fff7ea',0,-.016,0).rotation.x=-PI/2
  let b=new T.Group();g.add(b);let tex=grain(512,[241,96,12],73)
  ball(.12,mat('white',{map:tex,bumpMap:tex,bumpScale:.006}),0,0,0,b)
  for(let j=0;j<4;j++){let path=[];for(let i=0;i<64;i++){let a=tau*i/64,v=new V(cos(a),sin(a),j<2?0:(j===2?-1:1)*(.35+.56*sin(a)**2)).normalize().multiplyScalar(.119);if(j===1)v.applyAxisAngle(new V(1,0,0),PI/2);path.push(v)}tube(path,.003,0x371c19,b,true)}
  if(!cover){for(let i=0;i<55;i++){let v=pos(i*min(flight,hit)/54);ball(.021,swish?'#106e56':'#e33813',...v.toArray())}}
  update=t=>{let time=cover?max(0,hit-.108):min((t*.72)%((swish?hit+.26:min(hit+.17,flight))+.5),swish?hit+.26:min(hit+.17,flight));b.position.copy(pos(time));b.rotation.set(.41,.32,-time*8)}
  stats=[['At the rim',swish?'On target':vy-hit*9.81>=0?'Still rising':diff>0?'High':'Short'],['Center error',hit>flight?'Falls short':(diff*100).toFixed(1)+' cm'],['Peak height',(2+vy*vy/19.62).toFixed(2)+' m']]
 }else if(id===6){
  let [hz,n,amp]=p;camera=[4,4,8];size=6.7;shadow=false;limit=PI
  function wave(a){let y=sin(a);for(let j=2;j<=n;j++)y+=amp/100/j*sin(a*j);return y}
  let lines=[]
  for(let i=0;i<82;i++){
   let geo=new T.BufferGeometry(),pts=new Float32Array(320*3)
   for(let j=0;j<320;j++){pts[3*j]=(j/319-.5)*10;pts[3*j+2]=(i/81-.5)*6}
   let attr=new T.BufferAttribute(pts,3);geo.setAttribute('position',attr)
   let c=new C().setHSL((.44+i*.004+k*.23)%1,.91,.64)
   let o=new T.Line(geo,new T.LineBasicMaterial({color:c,transparent:true,opacity:.88,blending:T.AdditiveBlending}));g.add(o);lines.push(attr)
  }
  update=t=>{let samples=Array.from({length:2048},(_,j)=>wave(j/2048*tau));lines.forEach((at,i)=>{for(let j=0;j<320;j++)at.setY(j,1.14*samples[floor(2048*((hz/135*j/319+i/117+t*.34)%1))]);at.needsUpdate=true})}
  let rms=.5;for(let i=2;i<=n;i++)rms+=.5*(amp/100/i)**2
  stats=[['Period',(1000/hz).toFixed(2)+' ms'],['RMS',sqrt(rms).toFixed(3)],['Highest partial',hz*n+' Hz']]
 }else if(id===7){
  let [flutes,opening,shoulder]=p,segments=288,H=94,vertices=[],idx=[],widest=0
  function rad(t){let x=t*100,r=x<shoulder?.63+.69*sin(x/shoulder*PI/2):opening/100+(1.32-opening/100)*(1+cos((x-shoulder)/(100-shoulder)*PI))/2;return r}
  function row(y,r,mod=1){for(let i=0;i<segments;i++){let a=i/segments*tau,r1=r+mod*.047*sin(a*flutes+y*.65)*(flutes?1:0);widest=max(r1,widest);vertices.push(r1*cos(a),y,r1*sin(a))}}
  for(let i=0;i<=H;i++)row(3.65*i/H,rad(i/H))
  for(let i=H;i>=0;i--){let y=.15+3.5*i/H;row(y,rad(y/3.65)-.085)}
  let last=vertices.length/3-segments
  for(let j=0;j<=last;j+=segments)for(let i=0;i<segments;i++){let v=j+i,w=j+(i+1)%segments;if(j<last)idx.push(v,v+segments,w,w,v+segments,w+segments);else idx.push(v,vertices.length/3+1,w);if(j===0)idx.push(v,w,vertices.length/3)}
  vertices.push(0,0,0,0,.15,0);let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.setIndex(idx);geo.computeVertexNormals()
  meshOut=obj(geo,mat(['#233cb7','#14826a','#d75269'][k],{roughness:.205,side:T.DoubleSide}))
  ground(-.02,mat('#cabeb2',{roughness:1}));shade(0,-.012,0,6,6,.63)
  size=5;camera=[1,4.3,9];aim=[0,1.8,0];key.position.set(-4,7,2);key.intensity=2.6;rim.intensity=3
  update=t=>meshOut.rotation.y=t*.36
  stats=[['Height','29.2 cm'],['Max. width',(16*widest).toFixed(1)+' cm'],['Lip diameter',(opening*.16).toFixed(1)+' cm']]
 }else if(id===8){
  let seq=p[0],map={A:'T',T:'A',C:'G',G:'C'},color={A:'#fc9741',T:'#3ed3fe',G:'#ea508c',C:'#66ffbd'},L=seq.length,com=[...seq].map(a=>map[a]).join('')
  let dna=new T.Group();g.add(dna);g.rotation.z=-.84;size=cover?6.5:max(5,L*.29+1.4);camera=[0,0,8];limit=PI
  for(let side of [0,1]){
   let path=[];for(let j=0;j<L;j++){
    let a=j*tau/10.5+side*PI,v=new V(cos(a),(j-(L-1)*.5)*.34,sin(a));path.push(v);ball(.154,'#dbf2ff',...v.toArray(),dna)
    let c=color[(side?com:seq)[j]]
    let o=obj(new T.CylinderGeometry(.089,.089,.86,18),c,v.x*.52,v.y,v.z*.52,dna);o.rotation.order='YXZ';o.rotation.set(PI/2,PI/2-a,0)
    ball(.093,c,v.x*.115,v.y,v.z*.115,dna)
   }tube(path,.075,0x87aec9,dna)
  }
  update=t=>dna.rotation.y=.55*t
  stats=[['Base pairs',L],['GC content',(100*[...seq].filter(c=>'GC'.includes(c)).length/L).toFixed(1)+'%'],['Complement · 3′ to 5′',com]]
 }else{
  let dims=[p,[p[1],p[0],p[2]],[p[2],p[0],p[1]],[p[0],p[2],p[1]],[p[1],p[2],p[0]],[p[2],p[1],p[0]]]
  let fit=([a,b,c])=>[floor(120/a),floor(100/b),floor(120/c)],volume=d=>d[0]*d[1]*d[2],count=d=>volume(fit(d))
  let best=dims.sort((a,b)=>count(b)-count(a))[0],[x,y,z]=fit(best),[w,d,h]=best.map(v=>v/25)
  ground(-.45,'#c1d9f7');camera=[6,6.5,8];size=8.4;aim=[0,2.08,0]
  for(let j=-1;j<=1;j++)box(.46,.38,4,'#955d3c',j*2.05,-.25,0)
  for(let i=0;i<9;i++)box(4.82,.13,.395,'#f6b666',0,-.065,(i-4)*.445)
  const N=x*y*z,groups=[]
  function batch(geo,m){let o=new T.InstancedMesh(geo,mat(m),N);o.castShadow=o.receiveShadow=true;o.frustumCulled=false;g.add(o);groups.push(o)}
  batch(new RoundedBoxGeometry(w-.022,h-.018,d-.022,1,.027),'#e98934');batch(new T.BoxGeometry(.13,h-.009,d-.018),'#f8cd88');batch(new T.BoxGeometry(w*.32,h*.28,.01),'#fff8e3')
  let temp=new T.Object3D()
  update=t=>{for(let i=0;i<N;i++){
   let layer=floor(i/x/y),j=i%x,m=floor(i/x)%y
   let yy=h*(layer+.5),xx=(j-(x-1)/2)*w,zz=(m-(y-1)/2)*d
   let lift=cover?0:max(0,1-t*1.4+i/N*2.7)
   temp.position.set(xx,yy+lift*lift*6,zz);temp.updateMatrix();groups[0].setMatrixAt(i,temp.matrix);groups[1].setMatrixAt(i,temp.matrix)
   temp.position.add(new V(w*.26,h*.13,d*.5-.01));temp.updateMatrix();groups[2].setMatrixAt(i,temp.matrix)
  }groups.forEach(o=>o.instanceMatrix.needsUpdate=true)}
  stats=[['Best fit',N+' boxes'],['Layout',x+' × '+y+' × '+z],['Space used',(volume(p)*N/14400).toFixed(1)+'%'],['Orientation · cm',best.join(' × ')],['Gain over input','+'+(N-count(p))+' boxes']]
 }
 if(shadow){key.castShadow=true;let r=id===0?3:id===5&&cover?4:7;Object.assign(key.shadow.camera,{left:-r,right:r,top:r,bottom:-r,near:.1,far:28});key.shadow.mapSize.set(cover?2048:1024,cover?2048:1024);key.shadow.normalBias=.014;key.shadow.bias=-.00028;key.shadow.radius=4}
 return {size,camera,aim,stats,update,meshOut,limit,shadow}
}
