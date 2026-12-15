import {T,pi,tau,cos,sin,abs,sqrt,rand,pick,v,group,box,bar,ball,tube,cyl,ring,mesh,mat,basic,tex,decal,batch,pine,put,terrain} from './engine.js'
const cream=0xfff1d8,ink=0x152635,iron=0x485567,white=0xffffff,red=0xea361a,teal=0x097074,yellow=0xffac1c
const both=[-1,1],clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>.5-.5*cos(pi*clamp(x))
function water(g,y,color=0x367e98,wide=95){
let sea=group(g,0,y,0)
box(sea,color,wide*2,.4,wide*2,0,-.22,0)
for(let i=0;i<520;i++)box(sea,pick([0x89c1cc,0x68adb7,0xb8e3e1]),.17+rand()*1.9,.012,.03+rand()*.05,(rand()-.5)*wide,.002,(rand()-.5)*wide)
return batch(sea)}
function house(g,x,y,z,h,r=red,col=cream){
let b=group(g,x,y,z);b.scale.setScalar(h)
box(b,col,1,1,1.5,0,.5,0)
box(b,r,.83,.83,1.62,0,1,0).rotation.z=pi/4
box(b,col,.14,.52,.17,.23,1.36,-.37)
for(let i of both){box(b,ink,.2,.31,.02,i*.24,.62,.76);box(b,ink,.02,.29,.23,.51,.62,i*.35)}}
function lock(w){
let g=w.scene,station=group(g),flow=group(g),upper=group(g)
let gates=[group(g,0,0,4),group(g,0,0,-4)]
for(let s of both){
box(station,0x416661,3.1,2.7,16,s*2.38,-.08,0)
box(station,0x8cbd69,3.05,.18,15.94,s*2.42,1.31,0)
box(station,0xcebea2,.56,.24,16,s*1.12,1.36,0)
for(let i=-8;i<=8;i++){box(station,0x909894,.18,2.2,.12,s*.87,.19,i);cyl(station,ink,.05,.18,s*1.06,1.56,i)}
for(let i=0;i<21;i++)pine(station,s*(1.9+rand()*1.75),1.39,rand()*14-7,.74+rand()*1.53)
for(let [i,gate] of gates.entries()){let b=group(gate,s*.81,0,0)
box(b,0x704432,.82,2,.12,-s*.405,.39,0)
for(let y of [.1,.66,1.27,1.62])box(b,iron,.82,.055,.17,-s*.405,y,0)
for(let x of [0,.41,.79])box(b,ink,.044,.52,.074,-s*x,1.42,0)}
}
house(station,-2,1.39,-1,1.07);house(station,-2.1,1.39,.8,.7,teal)
batch(station)
for(let [o,z,l] of [[flow,0,8],[upper,-6,4],[g,6,4]]){box(o,0x218e9e,1.69,1.5,l,0,-.75,z);for(let k=0;k<49;k++)box(o,0x9bdfdf,rand()*.34,.004,.019,rand()*1.35-.69,.006,z+(rand()-.5)*l)}
let boat=group(g)
box(boat,ink,1,.48,3.49,0,.095,0,.16);box(boat,red,.93,.12,3.34,0,.33,0,.04)
box(boat,cream,.83,.54,2.54,0,.62,.03,.046);box(boat,teal,.91,.088,2.67,0,.91,.03,.033)
for(let z of [-.84,-.29,.29,.84])box(boat,ink,.86,.25,.32,0,.63,z)
cyl(boat,iron,.082,.31,.15,1.05,.74)
for(let i of both)ring(boat,red,.154,.046,i*.47,.56,.02).rotation.y=pi/2
let time=7.7
return (dt,a,b)=>{
let fill=320*a/b/36,cycle=10+fill;time=(time+dt)%cycle
let h=a*.2*clamp((time-5)/fill);flow.position.y=boat.position.y=h;upper.position.y=a*.2
boat.position.z=5*(1-ease(time/3.6))-5*ease((time-fill-6.45)/3.55)
gates.forEach((gate,i)=>gate.children.forEach((o,j)=>o.rotation.y=(j?1:-1)*(i?-1:1)*1.5*(i?ease((time-5-fill)/1.45):1-ease((time-3.6)/1.4))))
w.pose([[5,15,12],[3,7,15],[0,22,.02]],[0,.75,0],w.fit()*1.13,.695,.464)
}}
function wheel(w){
let g=w.scene,frame=group(g),rotor=group(g),pods=[],base=group(g)
water(g,-.58,0x6aa4ad)
for(let i=-32;i<32;i++){
let h=.4+rand()**2*5;box(base,pick([0xbc7d73,0xc79b85,0x9a7474]),1.1,h,1.4,i*1.19,h/2-1,-15-rand()*2)}
box(base,0x915c46,24,.4,4,-5,-.33,0)
for(let i=-16;i<7;i++)box(base,0xecc19a,.962,.16,4.1,i,-.06,0)
for(let s of both)for(let i of both){
bar(frame,cream,.125,[i*1.91,.1,s*1.11],[0,3.4,s*.61]);box(base,ink,.58,.26,.52,i*1.91,.14,s*1.11)
}
for(let s of both){
for(let r of [2.75,3.03,1.05])ring(rotor,r===1.05?red:cream,r,.046,0,0,.36*s)
for(let i=0;i<24;i++){let a=tau*i/24
bar(rotor,cream,.021,[0,0,.36*s],[3*cos(a),3*sin(a),.36*s])
bar(rotor,red,.031,[2.75*cos(a),2.75*sin(a),.36*s],[3.03*cos(a+tau/24),3.03*sin(a+tau/24),.36*s])}}
for(let i=0;i<24;i++){let a=tau*i/24
bar(rotor,red,.038,[3*cos(a),3*sin(a),-.49],[3*cos(a),3*sin(a),.49])
let o=group(g),c=[0xbf1644,0xf76932,0xffb02e,0x158593][i%4]
box(o,c,.425,.208,.61,0,-.236,0,.063);box(o,0x29394a,.39,.185,.56,0,-.076,0,.046);box(o,c,.446,.078,.6,0,.045,0,.034)
for(let s of both)box(o,cream,.028,.182,.58,.099*s,-.06,0)
pods.push(o)}
for(let z of [-.65,.65]){cyl(frame,red,.48,.23,0,3.4,z).rotation.x=pi/2;cyl(frame,cream,.28,.25,0,3.4,z).rotation.x=pi/2}
batch(base);batch(rotor);batch(frame)
let angle=0
return(dt,a,b)=>{let k=a/60,cy=3*k+.4
frame.scale.set(k,cy/3.4,1);rotor.position.y=cy;rotor.scale.set(k,k,1)
angle+=dt*pi/b;rotor.rotation.z=angle
pods.forEach((o,i)=>{let t=angle+tau*i/24;o.position.set(3*k*cos(t),cy+3*k*sin(t),0);o.scale.setScalar(Math.min(1,k*1.55))})
w.pose([[6.2,2.3,14.7],[0,.12,16],[8,11,11]],[0,cy,0],w.fit()*Math.max(.81,k*1.1),.69,.432)
}}
function light(w){
let g=w.scene,land=group(g)
w.scene.fog=new T.FogExp2(0x534a80,.018);w.sun.color.set(0xffb5a0)
let sea=group(g);box(sea,0x101e3f,200,.15,200,0,-.085,0)
for(let i=0;i<650;i++)box(sea,pick([0x37426e,0x585480,0x253458]),rand()*1.2,.013,.045,rand()*52-26,0,rand()*46-23)
for(let i=0;i<95;i++){let a=rand()*tau,r=rand()*3.5
let m=mesh(land,new T.IcosahedronGeometry(1,0),pick([0x33334a,0x242842,0x3f4058]),cos(a)*r,.12,sin(a)*r*.76)
m.scale.set(.86,1.73-r*.33,.86);m.rotation.z=rand()}
cyl(land,0x275b51,2.25,.38,0,1.22,0,2.61,10)
for(let i=0;i<5;i++)cyl(land,i%2?0xbd3438:cream,.75-.063*(i+1),.79,0,1.79+i*.79,0,.75-.063*i)
for(let i=0;i<3;i++)box(land,ink,.148,.32,.16,0,1.85+1.59*i,.643-i*.12)
cyl(land,ink,.79,.19,0,5.37,0)
for(let y of [5.6,5.79])ring(land,ink,.76,.023,0,y,0).rotation.x=pi/2
for(let i=0;i<16;i++)cyl(land,ink,.019,.43,.76*cos(i*pi/8),5.61,.76*sin(i*pi/8))
cyl(land,basic(0xffdf80),.41,.78,0,5.89,0)
for(let i=0;i<8;i++)cyl(land,ink,.028,.81,.42*cos(i*pi/4),5.89,.42*sin(i*pi/4))
cyl(land,0xa32e24,.036,.52,0,6.51,0,.7);cyl(land,ink,.039,.5,0,6.92,0)
house(land,-1.27,1.39,0,.95)
let lights=group(g,0,5.9,0)
for(let i=0;i<4;i++){let o=group(lights)
for(let j=0;j<5;j++)cyl(o,basic(0xffda70,.052),.04,14,7,0,0,1.25-j*.18).rotation.z=pi/2}
let glow=tex(256,256,c=>{let a=c.createRadialGradient(128,128,0,128,128,128);a.addColorStop(0,'#fffdaa');a.addColorStop(.18,'#ffbb4899');a.addColorStop(1,'#ff9d1800');c.fillStyle=a;c.fillRect(0,0,256,256)})
let halo=decal(g,glow,4.6,4.6,0,5.89,0)
let stars=[];for(let i=0;i<1400;i++)stars.push(rand()*154-77,rand()*53-6,rand()*148-74)
g.add(new T.Points(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(stars,3)),new T.PointsMaterial({size:.085,color:cream,fog:false})))
batch(land);batch(sea)
return(dt,a,b)=>{lights.rotation.y+=dt*tau*a/60
lights.children.forEach((o,i)=>{o.visible=i<b;o.rotation.y=i*tau/b})
w.pose([[7,2.8,15],[5,2,8],[3,15,6]],[0,w.view===1?5.25:3.3,0],w.fit(),.699,.455);halo.quaternion.copy(w.camera.quaternion)
}}
export function build(w,id){return [null,lock,wheel,light,rail,vinyl,pivot,bridge,press,track,balloons][id](w)}
function rail(w){
let g=w.scene,b=group(g),train=group(g)
const pale=0xb68b68
for(let j=0;j<3;j++){
terrain(b,83,16,(u,t)=>{let x=66*u-33;return [x,-5+(5+sin(.7*x)+j*2+rand())*(1-abs(t-.5)*2),-6-6*j-t*7]},()=>pick([0x5d7a63,0x709881,0x8d9d75]))}
water(g,-2.79,0x498d92,55)
for(let i=-3;i<=3;i++){
let x=1.5*i;box(b,pale,.34,4,.84,x,-.95,0);box(b,0x996649,.39,.17,.91,x,.83,0)
if(i<3){let s=new T.Shape();s.moveTo(-.61,0);s.absarc(0,0,.61,pi,0,true);s.lineTo(.61,.83);s.lineTo(-.61,.83)
mesh(b,new T.ExtrudeGeometry(s,{depth:.84,bevelEnabled:false}),pale,x+.75,.89,-.42)
for(let k=0;k<15;k++){let t=(k+.5)*pi/15;box(b,k%2?0xeac49b:0xd4aa82,.135,.143,.88,x+.75+.672*cos(t),.89+.672*sin(t),0).rotation.z=t-pi/2}}
bar(b,iron,.017,[x,1.87,-.34],[x,2.98,-.34]);bar(b,iron,.019,[x,2.94,-.34],[x,2.94,.11])}
for(let s of both){box(b,0x618049,17,5.4,7.4,s*13,-.96,0)
for(let j=0;j<115;j++){let x=s*(4.8+rand()*12),z=rand()*7-3.5;if(abs(z)>.8)pine(b,x,1.65,z,.57+rand()*1.56,false,pick([0x51622c,0x384e2f,0x966624]))}}
box(b,0x8d6050,30,.18,.94,0,1.74,0)
for(let s of both){box(b,iron,31,.067,.042,0,1.853,s*.165);box(b,cream,9,.112,.064,0,1.816,s*.453)}
box(b,ink,30,.016,.016,0,2.94,0)
for(let i=0;i<8;i++){
let o=group(train,-i-.5,1.9,0)
box(o,red,.987,.449,.455,0,.28,0,.075)
box(o,cream,.894,.048,.412,0,.497,0,.02)
box(o,ink,.948,.098,.39,0,.064,0)
for(let s of both){box(o,cream,.955,.043,.018,0,.198,s*.228)
for(let k=-2;k<=2;k++)box(o,ink,.139,.144,.021,.17*k,.333,s*.225,.009)}
box(o,ink,.026,.141,.361,.489,.329,0)
for(let s of both)box(o,yellow,.022,.06,.077,.5,.165,.137*s)
batch(o)}
batch(b);let front=2.45
return(dt,a,n)=>{front+=dt*a/36;if(front>7+n)front=-6.5
train.position.x=front;train.children.forEach((o,i)=>o.visible=i<n)
w.pose([[6,3.5,11],[0,1.1,13],[3,10,6]],[0,.635,0],w.fit()*1.12,.665,.463)
}}
function vinyl(w){
let g=w.scene,disc=group(g,-.54,.34,0),satin=new T.MeshStandardMaterial({color:0x999594,roughness:.34,metalness:.48})
box(g,ink,7.99,.61,6.39,0,-.15,0,.254)
box(g,0xb35e37,7.98,.48,6.4,0,.036,0,.174)
box(g,0x222126,7.68,.082,6.12,0,.277,0,.057)
for(let s of both)for(let i of both)cyl(g,ink,.37,.45,s*3.29,-.58,i*2.49)
cyl(g,satin,2.9,.215,-.54,.39,0,2.9,128)
cyl(disc,0x111019,2.81,.07,0,.175,0,2.81,144)
let art=tex(1024,1024,(c,W,H)=>{
c.translate(W/2,H/2);let shade=c.createConicGradient(.23,0,0)
for(let j=0;j<=12;j++)shade.addColorStop(j/12,['#0c0d13','#15151a','#414350','#15151d','#14151b','#101014'][j%6])
c.fillStyle=shade;c.beginPath();c.arc(0,0,512,0,tau);c.fill()
for(let j=181;j<511;j+=2){c.beginPath();c.strokeStyle=j%50===1?'#030309':'#04051877';c.arc(0,0,j,0,tau);c.stroke()}
c.fillStyle='#f3682d';c.beginPath();c.arc(0,0,169,0,tau);c.fill();c.fillStyle='#2a1d22';c.font='900 75px Arial';c.fillText('SIDE A',-127,-28)
for(let j=0;j<7;j++)c.fillRect(-106,29+10*j,212,6)})
decal(disc,art,5.6,5.6,0,.216,0).rotation.x=-pi/2
cyl(disc,satin,.071,.21,0,.29,0)
for(let j=0;j<100;j++)box(disc,cream,.084,.032,.032,2.893*sin(j*tau/100),.07,2.893*cos(j*tau/100)).rotation.y=j*tau/100
let arm=group(g,2.88,.66,-1.83)
cyl(g,satin,.547,.42,2.88,.53,-1.83)
cyl(arm,ink,.347,.39,0,.16,0)
bar(arm,satin,.094,[0,.27,-.97],[0,.27,3.37],24)
bar(arm,ink,.226,[0,.27,-.83],[0,.27,-.46],32)
box(arm,cream,.33,.19,.62,0,.176,3.52,.047)
box(arm,red,.24,.133,.36,0,.027,3.54,.022)
cyl(arm,ink,.019,.071,0,-.071,3.54)
for(let k=0;k<2;k++){cyl(g,satin,.26,.153,2.82+k*.63,.405,2.5);cyl(g,ink,.222,.143,2.82+k*.63,.465,2.5)}
for(let k=0;k<12;k++)box(g,cream,.097,.014,.018,3.41,.33,k*.15-.612)
box(g,satin,.21,.105,.15,3.215,.38,.16)
box(g,0xff6b34,.51,.125,.33,-3.33,.367,2.62,.026)
return(dt,a,b)=>{disc.rotation.y-=tau*dt*a/60
let radius=b*.01865,l=3.54,d=Math.hypot(3.42,1.83)
arm.rotation.y=-Math.atan2(3.42,1.83)+Math.acos((l*l+d*d-radius*radius)/(2*l*d))
w.pose([[4,10,8],[0,12,.001],[5,5,6]],[0,0,0],w.fit()*1.34,.677,.435)
}}
function pivot(w){
let g=w.scene,land=group(g),field=group(g),boom=group(g,0,.04,0),rain=group(boom)
box(land,0xb49a58,11,1.02,11,0,-.55,0,.127)
box(land,0xe2bf6c,11,.15,11,0,-.106,0,.068)
for(let i=0;i<86;i++)box(land,0xcdaa58,.049,.012,10.88,i*.126-5.36,-.021,0)
house(land,-3.95,0,-3.9,1);cyl(land,0x7b9298,.36,1.72,-2.99,.86,-4.41);cyl(land,ink,.015,.36,-2.99,1.87,-4.41,.43)
for(let i=0;i<36;i++)pine(land,rand()*10-5,0,5.14,.41+rand()*.54)
cyl(field,0x618825,4.71,.062,0,0,0,4.71,128)
for(let i=1;i<=44;i++)ring(field,i%2?0x7fa534:0x507634,.104*i,.045,0,.036,0).rotation.x=pi/2
cyl(boom,iron,.144,.75,0,.367,0)
for(let i=0;i<7;i++){
let x=i*.666
for(let z of both){
bar(boom,ink,.024,[x,.728,0],[x+.33,.41,.11*z]);bar(boom,ink,.024,[x+.33,.41,.11*z],[x+.666,.728,0])
bar(boom,iron,.031,[x+.666,.7,0],[x+.666,.138,z*.214]);cyl(boom,ink,.12,.076,x+.666,.138,z*.214).rotation.x=pi/2}}
bar(boom,cream,.05,[0,.73,0],[4.7,.73,0])
for(let i=0;i<155;i++)box(rain,0xc2e7ed,.012,.051,.012,rand()*4.62,.1+rand()*.43,(rand()-.5)*.32)
batch(land);batch(boom)
let t=0
return(dt,a,b)=>{field.scale.x=field.scale.z=boom.scale.x=a/400
boom.rotation.y=-.55+w.t*tau/24;rain.scale.z=b/30;rain.position.y=-.065*(w.t*6%1)
w.pose([[9,11,11],[0,18,.03],[5,3.3,6]],[0,.22,0],w.fit()*1.42,.678,.444)
}}
function bridge(w){
let g=w.scene,city=group(g),leaves=[],land=group(g)
water(g,-.31,0x2589ad)
for(let s of both){
let o=group(g);leaves.push(o)
box(o,0x1959ba,3,.19,1.34,-s*1.5,0,0)
box(o,iron,3,.057,1.22,-s*1.5,.12,0)
for(let i=0;i<7;i++)box(o,cream,.225,.017,.03,-s*(i+.5)*3/7,.161,0)
for(let z of both){
for(let i=0;i<8;i++){let x=-s*i*.418
bar(o,0x124db9,.028,[x,.07,z*.65],[x,.434,z*.65])
if(i<7)bar(o,0x124db9,.027,[x,.425,z*.65],[x-s*.418,.07,z*.65])}
bar(o,yellow,.045,[0,.461,z*.652],[-s*3,.461,z*.652])}
batch(o)
box(land,0x97897c,9,1.44,13,s*7.51,.38,0)
box(land,0xd2c4a5,9,.13,13,s*7.51,1.081,0)
box(land,iron,9,.061,1.26,s*7.51,1.17,0)
for(let z of both){cyl(land,0x1255ad,.303,.22,s*3,1.06,z*.697).rotation.x=pi/2
cyl(land,yellow,.149,.28,s*3,1.06,z*.694).rotation.x=pi/2
for(let k=0;k<5;k++)cyl(land,iron,.07,.35,s*3.21,1.24,z*(1.75+k))}
for(let j=0;j<35;j++){let x=(3.85+j%7*1.13)*s,z=-(1.96+Math.floor(j/7)*1.33),h=.66+rand()*2.73
box(land,pick([0xee8c59,0xf6c780,0xf6eacf,0x90a7b1]),.98,h,1.17,x,h/2+1.12,z)
for(let i=0;i<h-.41;i+=.415)for(let k of both)box(land,ink,.21,.22,.027,x+.21*k,i+1.47,z+.59)}
house(land,s*3.94,1.14,1.8,.81,0x2852a7)
}
batch(land)
return(dt,a,b)=>{
let k=b/22;land.scale.x=k
leaves.forEach((o,i)=>{let s=both[i];o.scale.x=k;o.position.set(3*s*k,1.06,0);o.rotation.z=-s*a*pi/180*clamp(.69+.69*cos(w.t*.59))})
w.pose([[6,5.4,13],[0,2,15],[1,12,7]],[0,1.41,0],w.fit()*1.25,.68,.452)
}}
function press(w){
let g=w.scene,b=group(g),rollers=[],prints=[]
for(let s of both){
box(b,ink,6,.39,.42,0,-1.28,s*1.69,.09)
for(let x of [-2.5,0,2.5])box(b,iron,.375,1.33,.31,x,-.74,s*1.69,.047)
box(b,0x146376,6.37,.65,.35,0,-.345,1.68*s,.12)
for(let j of [-1,1]){let x=j*1.61
box(b,0x146376,1.29,1.22,.35,x,.23,1.68*s,.155)
for(let k of [-1,1]){cyl(b,ink,.357,.39,x,.49*k,1.68*s).rotation.x=pi/2
cyl(b,cream,.218,.436,x,.49*k,1.68*s).rotation.x=pi/2}}}
for(let s of both)for(let k of both){
let o=group(g,1.61*s,.49*k,0);rollers.push(o)
cyl(o,k<0?iron:s<0?red:0x124365,.487,3.07,0,0,0,.487,64).rotation.x=pi/2
for(let i=0;i<10;i++)box(o,k<0?ink:s<0?0xff5e3f:0x1d628a,.027,.016,2.97,.482*sin(i*pi/5),.482*cos(i*pi/5),0).rotation.z=-i*pi/5
box(o,iron,.212,.048,.05,0,0,1.91)}
box(b,cream,9.8,.018,2.86,0,0,0)
for(let i=0;i<14;i++){
let o=group(g);prints.push(o)
let one=group(o),two=group(o)
box(one,red,.85,.022,1.27,0,.02,-.6)
cyl(one,red,.392,.024,0,.02,.69,.392,48)
for(let s of both)box(two,ink,.095,.023,1.7,s*.159,.044,-.38).rotation.y=.32
box(two,ink,.85,.022,.059,0,.045,1.18)
box(two,ink,.85,.022,.028,0,.045,1.31)
}
batch(b)
let travel=0
return(dt,a,b)=>{travel+=dt*a/20
rollers.forEach((o,i)=>o.rotation.z=(i%2?1:-1)*travel/.49)
let pitch=b*.022
prints.forEach((o,i)=>{let x=o.position.x=travel%pitch+(i-7)*pitch;o.scale.x=pitch;o.visible=abs(x)<4.9-pitch*.43;o.children[0].visible=x>-1.61;o.children[1].visible=x>1.61})
w.pose([[7,7,10],[.1,13,.1],[-5,4,7]],[0,0,0],w.fit()*1.24,.678,.46)
}}
function track(w){
let g=w.scene,stadium=group(g),r=2.26,len=(12.5-pi*r)/2,half=12.5
function at(d){d=(d+25)%25;let sign=d<half?1:-1;d%=half;let angle=Math.max(0,(d-2*len)/r)
return {x:sign*(d<=2*len?d-len:len+r*sin(angle)),z:sign*r*cos(angle),rot:angle+(sign<0?pi:0)}}
let path=[];for(let j=0;j<300;j++)path.push(at(j/12))
function band(width,y,c){
let coords=[],indices=[]
path.forEach(({x,z,rot},i)=>{for(let k of both)coords.push(x+sin(rot)*k*width,y+.115*width*k,z+cos(rot)*k*width)
let a=i*2,b=(i*2+2)%600;indices.push(a,a+1,b,b,b+1,a+1)})
let bg=new T.BufferGeometry();bg.setAttribute('position',new T.Float32BufferAttribute(coords,3));bg.setIndex(indices);bg.computeVertexNormals()
mesh(stadium,bg,new T.MeshLambertMaterial({color:c,side:T.DoubleSide}))}
band(1,0,0xf3b56d);band(.98,.002,0xdaad70)
for(let j=0;j<3;j++)band(.86-j*.3,.004+j*.004,[0xeaac68,0xe9ad6c,0xe5a769][j])
box(stadium,0x0c4853,12.7,.68,7.9,0,-.526,0,.304)
for(let [k,c] of [[-1,0x69b9d6],[-.59,0xb12213],[.55,0x14659e],[1,white],[1.16,0x335777],[1.32,0x6d8a98]])tube(stadium,c,k>=1?.079:.024,path.filter((o,i)=>i%5===0).map(({x,z,rot})=>[x+sin(rot)*k,k*.115+.036,z+cos(rot)*k]),true)
for(let s of both){box(stadium,white,.135,.019,2,0,.046,r*s).rotation.x=-.115*s;box(stadium,ink,.035,.023,2,0,.052,r*s).rotation.x=-.115*s}
let logo=tex(780,200,c=>{c.font='italic 900 151px Arial';c.fillStyle='#b4e846';c.fillText('PURSUIT',39,157)})
decal(g,logo,4.72,1.2,0,-.159,0).rotation.x=-pi/2
let riders=[red,0x1582ff].map(c=>{let o=group(g),bike=group(o);bike.rotation.x=-.29
for(let s of both){ring(bike,ink,.165,.031,s*.27,.204,0)
bar(bike,c,.027,[.27*s,.21,0],[.167*s,.47,0])
bar(bike,white,.03,[.27*s,.21,0],[0,.23,0])}
bar(bike,ink,.03,[-.18,.449,0],[.17,.449,0])
ball(bike,c,.23,.119,.116,-.026,.633,0).rotation.z=-.38
ball(bike,c,.124,.098,.104,.221,.64,0)
for(let s of both){bar(bike,ink,.054,[-.19,.561,s*.046],[0,.287,s*.079]);bar(bike,c,.039,[.072,.617,s*.09],[.297,.421,s*.074])}
return o})
batch(stadium)
let time=0,prev=''
return(dt,a,b)=>{if(prev!==a+' '+b){time=0;prev=a+' '+b}time+=dt*3
riders.forEach((o,i)=>{let {x,z,rot}=at((time*(i?b:a)/36+half*i+len)%25),lane=i?.125:-.125;o.position.set(x+lane*sin(rot),.042,z+lane*cos(rot));o.rotation.y=rot})
w.pose([[6,10,12],[0,16,.01],[-7,4,9]],[0,0,0],w.fit()*1.38,.672,.45)
}}
function balloons(w){
let g=w.scene,land=group(g)
function make(color,alt){
let o=group(g)
for(let i=0;i<20;i++){
let points=[[.425,-1.74],[.514,-1.53],[.824,-1.12],[1.26,-.501],[1.48,.02],[1.51,.475],[1.44,.913],[1.23,1.326],[.9,1.618],[.47,1.784],[.01,1.857]].map(p=>new T.Vector2(...p))
let panel=new T.LatheGeometry(points,6,i*pi/10,pi/10+.0005)
let attr=panel.attributes.position
for(let j=0;j<attr.count;j++){let k=1+.038*sin(pi*Math.floor(j/points.length)/6);attr.setX(j,k*attr.getX(j));attr.setZ(j,k*attr.getZ(j))}
panel.computeVertexNormals()
mesh(o,panel,i%2?alt:color)
}
cyl(o,color,.471,.233,0,-1.759,0,.372)
for(let s of both)for(let j of both)bar(o,ink,.012,[s*.29,-1.81,j*.29],[s*.216,-2.43,j*.216])
box(o,0x815338,.535,.413,.511,0,-2.54,0,.051)
box(o,ink,.574,.076,.538,0,-2.362,0,.022)
cyl(o,0xf88611,.071,.25,0,-2.207,0)
return o}
let hero=make(0xde3e19,cream)
for(let i=0;i<8;i++){
let o=make([teal,0xee9425,0xad3853][i%3],cream);o.position.set((i-4)*4.2,rand()*6-4,-9-rand()*14);o.scale.setScalar(.54+rand()*.47)}
for(let i=-11;i<=11;i++)for(let j=-10;j<6;j++){
let x=i*3.65,z=j*3.7,y=-8.4+sin(i*.48)*1.1+cos(j*.55)*1.19
box(land,pick([0x6f943e,0x9fac4b,0xd5ab43,0xb27b42,0xdcc987]),3.64,3,3.69,x,y,z)
if(rand()>.57)house(land,x,y+1.5,z,.62)
for(let k=0;k<3;k++)pine(land,x-1.5,y+1.47,z+k*.63,.75+rand()*.49)}
batch(land)
w.scene.fog=new T.FogExp2(0xffebca,.032)
let distance=.42,down=0
return(dt,a,b)=>{distance=(distance+dt*b/46)%1;down+=dt*a*.068
hero.rotation.z=.043*sin(w.t*.65);hero.position.y=sin(w.t)*.105
land.position.set(-down%11,-distance*3.15,0)
w.pose([[3.5,2.36,10.1],[4,-2.72,7.43],[4,8,5]],[0,-.37,0],w.fit()*1.062,.69,.449)
}}
