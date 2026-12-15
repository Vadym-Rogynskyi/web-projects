import {T,pi,tau,cos,sin,abs,pow,rand,pick,v,group,box,bar,ball,tube,cyl,mesh,mat,basic,tex,decal,batch,pine,terrain} from './engine.js'
const red=0xf43318,black=0x142332,steel=0x505e68
function shell(g,c,w,h,d,r,y,bevel=.05){
let s=new T.Shape(),x=w/2-r,z=d/2-r
s.absarc(x,z,r,0,pi/2);s.absarc(-x,z,r,pi/2,pi);s.absarc(-x,-z,r,pi,pi*1.5);s.absarc(x,-z,r,pi*1.5,tau);s.closePath()
let o=mesh(g,new T.ExtrudeGeometry(s,{depth:h-2*bevel,bevelSize:bevel,bevelThickness:bevel,bevelSegments:4,curveSegments:6}),c,0,y-h/2+bevel,0);o.rotation.x=-pi/2;return o}
function reflected(){
return tex(768,450,(ctx,w,h)=>{
let grad=ctx.createLinearGradient(0,0,0,h);grad.addColorStop(0,'#0d2234');grad.addColorStop(.1,'#193447');grad.addColorStop(.62,'#537791');grad.addColorStop(1,'#19354a');ctx.fillStyle=grad;ctx.fillRect(0,0,w,h)
for(let i=0;i<4;i++){ctx.fillStyle=['#96b3c5','#46687f','#243f55','#122736'][i];ctx.beginPath();ctx.moveTo(0,h)
for(let x=0;x<w+5;x+=4){let y=235+47*i+35*sin(.015*x+.8*i)+19*sin(.043*x)+62*cos(.006*x+i*.5)+rand()*14
ctx.lineTo(x,y);if(i>1&&rand()>.35){ctx.lineTo(x+3,y-36*rand());ctx.lineTo(x+5,y)}}
ctx.lineTo(w,h);ctx.fill()}
for(let i=0;i<26;i++){ctx.fillStyle='rgba(242,250,255,'+(.014+rand()*.05)+')';ctx.setTransform(1,0,-.37,1,0,0);ctx.fillRect(rand()*940,0,rand()*79,h)}
ctx.resetTransform();ctx.fillStyle='#0a1c2880';ctx.fillRect(0,0,w,24);ctx.fillRect(0,h-12,w,12)
})}
function cabin(g){
let body=group(g),shiny=new T.MeshStandardMaterial({color:red,roughness:.29,metalness:.14})
shell(body,black,2.7,.19,1.92,.32,-1.21)
shell(body,shiny,2.98,.8,2.11,.4,-.836,.11)
shell(body,black,3.085,1.51,2.22,.45,.245,.065)
shell(body,shiny,3.096,.215,2.228,.425,1.047,.066)
shell(body,black,2.79,.106,1.96,.38,1.19,.04)
shell(body,steel,2.59,.1,1.6,.32,1.266,.035)
let windowTex=reflected()
for(let s of [-1,1]){
for(let i of [-1,0,1]){
let pane=windowTex.clone();pane.repeat.x=1/3;pane.offset.x=(i+1)/3;let panel=decal(body,pane,.714,1.285,i*.78,.241,1.18*s);panel.rotation.y=s<0?pi:0
box(body,black,.743,.029,.03,i*.78,-.205,1.191*s)
}
decal(body,windowTex,1.34,1.28,s*1.614,.24,0).rotation.y=s*pi/2
box(body,black,.024,.032,1.36,1.62*s,-.205,0)
for(let i of [-1,1]){
box(body,black,.026,.867,.022,.391*i,-.838,s*1.169)
box(body,steel,.069,.133,.048,.313*i,-.61,s*1.168,.015)
box(body,0xfb6b44,.022,1.39,.026,1.187*i,.22,s*1.177)
}
for(let j=-3;j<=3;j++)box(body,black,.026,.035,.31,s*1.604,-.82+j*.05,.46)
}
let logo=tex(512,180,(c,w,h)=>{c.fillStyle='#fff';c.beginPath();c.moveTo(10,150);c.lineTo(95,19);c.lineTo(139,82);c.lineTo(164,45);c.lineTo(233,150);c.lineTo(185,150);c.lineTo(163,115);c.lineTo(138,150);c.lineTo(96,88);c.lineTo(56,150);c.fill();c.font='bold 125px Arial';c.fillText('01',285,136)})
decal(body,logo,1.02,.36,1.608,-.815,-.15).rotation.y=pi/2
decal(body,tex(256,180,c=>{c.fillStyle='#fff';c.fillRect(94,15,42,140);c.fillRect(45,64,140,42)}),.43,.307,-.832,-.82,1.17)
for(let x of [-.99,.99])box(body,black,.5,.095,1.38,x,1.36,0,.045)
box(body,black,.37,.235,1.22,0,1.397,0,.035)
for(let x of [-.125,.125]){
tube(body,steel,.069,[[x,1.44,-.44],[x,1.64,-.48],[x,2.23,-.12],[x,2.53,0]])
bar(body,black,.043,[x,1.4,.52],[x,2.14,-.11])}
for(let y of [1.54,2.185])bar(body,0xadb8bc,.085,[-.235,y,y<2?-.431:-.147],[.235,y,y<2?-.431:-.147])
let grip=group(body,0,2.55,0);grip.rotation.z=.293
box(grip,steel,1.32,.159,.265,0,0,0,.046)
for(let x of [-.57,-.34,.34,.57]){cyl(grip,black,.119,.317,x,.035,0).rotation.x=pi/2;cyl(grip,0x9caaaa,.06,.33,x,.035,0).rotation.x=pi/2}
return batch(body)}
export function build(w){
let {scene}=w
scene.fog=new T.FogExp2(0xe1effc,.011)
let hero=cabin(scene)
let track=group(scene)
for(let z of [0,-7])bar(track,black,.029,[-130,-36.45,z],[80,26.55,z])
let others=[]
for(let i=0;i<10;i++){let o=group(scene)
box(o,red,3,.85,2.12,0,-.78,0,.2);box(o,black,3.09,1.48,2.18,0,.27,0,.21);box(o,red,3.12,.18,2.2,0,1.07,0,.08)
bar(o,steel,.126,[0,1.11,0],[0,2.55,0]);box(o,black,1.16,.2,.27,0,2.55,0)
for(let x of [-.43,.43])box(o,steel,.058,1.3,.04,x,.25,1.1)
others.push(batch(o))}
let forest=group(scene),ridge=group(scene)
for(let j=0;j<4;j++){
let offset=j*18,depth=-42-offset
terrain(ridge,165,44,(u,t,i,k)=>{
let x=(u-.5)*210+(rand()-.5)*1.4,z=depth-32*t+(rand()-.5)*1.2
let peak=11+j*3.8+6*cos(.119*x+j*2)+2.9*sin(.266*x+j)+1.7*cos(.43*x)
let y=-19+peak*(1-abs(t-.67)*1.66)+9*t+2*rand()+1.4*sin(x*.52+t*9)+.85*cos(x*.8+t*20)
return [x,y,z]},(a,b,c)=>{let slope=abs((b[1]-a[1])/(b[0]-a[0]));return slope>1.18||a[1]<-8?pick([0x526e88,0x68869e,0x3a5b74,0x869dad]):pick([0xffffff,0xf5fbff,0xe3eef7])})}
ridge.rotation.y=.55;ridge.position.y=-7.2
for(let j=0;j<2;j++){
let base=j?-24:-9
let h=(x,z)=> -9.3+(j?-.6:0)+sin(x*.19+2*j)*1.87+cos(x*.42+z*.27)*.86+.21*z+.055*x
terrain(forest,78,16,(a,b)=>{let x=a*145-80,z=base+9-b*17;return [x,h(x,z)+rand()*.32,z]},()=>pick([0xddeaf8,0xeaf5ff,0xc4d6ed]))
for(let k=0;k<540;k++){let x=rand()*143-79,z=base-7+rand()*15
pine(forest,x,h(x,z)-.25,z,.98+pow(rand(),2)*3.3,true)}
}
batch(forest)
function tower(){
let g=group(scene)
cyl(g,steel,.26,29,0,-14.35,-3.5,.66,12)
box(g,steel,.56,.39,9,0,.16,-3.5)
for(let s of [-1,1]){let z=-3.5+s*3.5
bar(g,steel,.122,[0,-2.29,-3.5],[0,.18,z])
box(g,black,3.56,.22,.29,0,.26,z).rotation.z=.293
for(let i=-3;i<=3;i++)cyl(g,steel,.218,.36,i*.486,.193+.146*i,z).rotation.x=pi/2
for(let i=0;i<4;i++)bar(g,steel,.037,[i*.78-1.28,.3,z],[i*.78-1.28,1.17,z])
box(g,steel,3,.072,.076,0,1.17,z)}
return batch(g)}
let pylons=[tower(),tower(),tower()]
let travel=0,phase=0
return (dt,a,b)=>{
travel+=dt*a*.37;phase+=dt
let space=b*.37
others.forEach((o,i)=>{let x=i<4?-(i+1)*space:(travel*2+space*.44)%(space*6)-space*(i-3);o.position.set(x,x*.3,i<4?0:-7);o.visible=x<32&&x>-170})
pylons.forEach((p,i)=>{let x=12-(travel+34)%54-54*i;p.position.set(x,x*.3+2.55,0)})
forest.position.x=-6*sin(travel*.043);forest.position.y=2.5-.72*sin(travel*.056)
hero.rotation.z=.012*sin(phase*1.34);hero.rotation.x=.018*sin(phase*.9)
w.pose([[6.35,1.02,9.53],[1.2,-.92,11.45],[7.88,5.25,10.54]],[0,.29,0],w.small?w.fit()*.91:w.fit()*1.075,.699,w.small?.54:.465)
}}

