const ctx=document.getElementById('scene').getContext('2d'),white='#f9faf1',navy='#243953',ink='#152e44',orange='#ff632b',gold='#ffc449',mint='#37c4b2',blue='#3982c7',grey='#a5b7c0',red='#e44329',colors=[orange,white,blue,mint,gold,red,navy];
let angle=.57,zoom=1,time=0,playing=!matchMedia('(prefers-reduced-motion: reduce)').matches,last=0,queue=[],cache={}
function shade(c,k){return cache[c+k]??='rgb('+[1,3,5].map(i=>Math.round(parseInt(c.slice(i,i+2),16)*k)).join(',')+')'}
function paint(){
let W=view.clientWidth,H=view.clientHeight,d=Math.min(devicePixelRatio,2)
if(view.width!==Math.round(W*d)||view.height!==Math.round(H*d)){view.width=Math.round(W*d);view.height=Math.round(H*d)}
let X=Math.cos(angle),Y=Math.sin(angle),s=Math.min(W/25,H/18)*zoom
ctx.setTransform(d*s,0,0,d*s,d*W*.51,d*H*.55)
function p(x,y,z){return [X*x-Y*y,(Y*x+X*y)*.51-z*.86]}
function poly(c,...pts){ctx.beginPath();for(let q of pts)ctx.lineTo(...q);ctx.closePath();ctx.fillStyle=c;ctx.fill();ctx.strokeStyle=c;ctx.lineWidth=.012;ctx.stroke()}
function line(c,w,...pts){ctx.beginPath();for(let q of pts)ctx.lineTo(...q);ctx.strokeStyle=c;ctx.lineWidth=w;ctx.stroke()}
function box(x,y,z,w,l,h,c,ribs=0){
queue.push([Y*(x+w/2)+X*(y+l/2)+z+h/2,()=>{
let A=p(x,y,z+h),B=p(x+w,y,z+h),C=p(x+w,y+l,z+h),D=p(x,y+l,z+h),E=p(x+w,y+l,z)
poly(shade(c,.63),B,C,E,p(x+w,y,z))
poly(shade(c,.84),D,C,E,p(x,y+l,z))
poly(c,A,B,C,D)
if(ribs){for(let i=.09;i<w-.04;i+=.125)line('#00000025',.035,p(x+i,y+l,z+.05),p(x+i,y+l,z+h-.05))
line('#ffffff80',.028,D,C);line('#00000035',.04,p(x+w,y+l*.5,z+.06),p(x+w,y+l*.5,z+h-.05))}
}])}
function flush(){queue.sort((a,b)=>a[0]-b[0]);for(let q of queue)q[1]();queue=[]}
let [a,b,c]=values,t=time
for(let i=0;i<650;i++){let x=((i*37.19+t*.35)%62)-31,y=Math.sin(i*823)*26;line(i%4?'#ffffff36':'#00647d35',.035,p(x,y,0),p(x+.14+i%7*.052,y,0))}
function pad(x,y,w,l){box(x,y,-.68,w,l,.68,'#b5c7cb');flush();for(let i=1;i<w;i++)line('#718b943f',.018,p(x+i,y,0),p(x+i,y+l,0))}
function cargo(x,y,z,i,col){box(x,y,z,1.86,.81,.82,col||colors[(i*13+Math.floor(i/5)*3)%7],1)}
function truck(x,y,col){
box(x,y,.2,3.8,1,.24,ink);box(x,y,.44,2.7,1,1,white,1);box(x+2.9,y,.44,.9,1,.91,col);box(x+3,y,.95,.82,1.02,.32,navy)
for(let j of [.25,.71,2.5,3.35])box(x+j,y+.9,0,.32,.2,.4,ink)}
if(id===0){
pad(-15,-10,30,8)
for(let i=-14;i<15;i+=2){box(i,-2.15,-.55,.4,.22,.61,ink);box(i,-2.5,0,1.85,.14,.04,gold);for(let j=0;j<3;j++)cargo(i,-9+j,0,i+20+j)}
flush()
for(let i=0;i<3;i++)truck(((t*1.1+i*9)%27)-15,-5.4,orange)
flush()
for(let k=0;k<3;k++){let x=-10+k*.5,y=-.65+k*.18;box(x,y,-.56,19-1*k,5.4-.36*k,.55+k*.52,[red,navy,ink][k]);flush()}
box(-8.8,-.12,1.03,16.6,4.34,.13,grey);flush()
for(let k=0;k<4;k++){box(-8.55+k*.09,.1+k*.12,1.16+k*.69,1.55,3.9-k*.24,.68,white);box(-8.57+k*.09,.08+k*.12,1.6+k*.69,1.59,3.94-k*.24,.17,navy)}
box(-8,1.8,3.91,.1,.1,1.15,ink)
for(let i=0;i<a;i++)cargo(-6.46+i%7*1.99,-.08+Math.floor(i/7)%5*.85,1.16+Math.floor(i/35)*.85,i)
flush()
for(let i=0;i<b;i++){
let x=(i-(b-1)/2)*16/b
for(let j of [-5.9,-2.65])for(let k of [-.84,.84]){
box(x+k,j,0,.32,.42,6.45,orange)
line(red,.14,p(x+k,j,4.9),p(x-k,j,.45))}
flush()
box(x-.95,-7,6.45,2.22,12,.32,orange);flush()
for(let k of [-.8,.8]){
box(x+k,-3.3,6.75,.2,.25,2.18,orange)
for(let j of [-6.9,2,4.85])line(ink,.045,p(x+k,-3.2,8.9),p(x+k,j,6.8))}
let u=t*c/36+i*2,y=-1+3.2*Math.sin(u)
line(ink,.055,p(x,y,6.55),p(x,y,5.45));cargo(x-.9,y-.4,4.7,i,gold);box(x-.7,-6.95,6.8,1.7,1.5,1,white);flush()}
for(let i=0;i<12;i++)line('#fff9',.06,p(-11+i*.13,5.1+.08*Math.sin(i+t),0),p(-10+i*.13,5.1+.08*Math.sin(i+t),0))
}else if(id===10){
for(let y of [-6,3.8])pad(-11,y,22,2.2)
for(let x of [-5,5])box(x,-3.8,0,.35,7.6,1.2,navy)
for(let i=0;i<b&&i<a;i++){let y=(i-(b-1)/2)*1.8-.7;box(-3,y,0,6,1.5,.6,ink);for(let j=0;j<3;j++)cargo(-3+j*2,y+.25,.6,i+j);box(-3,y,.6,.6,1.4,1.4,white)}
for(let i=0;i<Math.min(4,a-b);i++)box(-10,-3.5+i*1.8,0,4,1.4,.7,orange)
}else{
pad(-10,-6,20,12)
for(let j=-9;j<10;j++)box(j,4.9,0,.6,.09,.02,white)
flush()
if(id===1||id===6){let n=id===1?b:1
for(let i=0;i<Math.min(a,n*54);i++){let j=Math.floor(i/n);cargo(-9.3+j%9*2.1,Math.floor(j/9)*1.45-4.2,i%n*.86,i,id===6?white:null);if(id===6)box(-7.44+j%9*2.1,Math.floor(j/9)*1.45-4.1,.1,.12,.6,.64,mint)}
}else if(id===2){box(-9,-5,0,18,4,4,navy);flush()
for(let i=0;i<b;i++){let x=(i-b/2)*2.7;box(x,-1,0,1.9,.1,3,orange);if(i<a){box(x+.2,-.8,0,1.5,4,1.7,white);box(x+.2,3.2,0,1.5,1,1.42,blue)}}
}else if(id===3){for(let j=0;j<2;j++){let y=j*4-2.5;for(let k of [0,1])box(-10,y+k,0,20,.12,.15,ink);flush()
for(let i=0;i<8&&i+j*8<b;i++){let x=i*2.38-9.55;box(x,y,.15,2.28,1.2,.41,navy);for(let k=0;k<c&&(i+j*8)*c+k<a;k++)cargo(x+.2,y+.15,.56+k*.85,i+j+k)}}}
if(id===4||id===9){let rack=id===9,w=rack?1.5:1.18
for(let i=0;i<b;i++)for(let j=0;j<c;j++){let x=(i-b/2)*w;box(x,-1,j*1.13,w-.045,2,1.09,rack?navy:j*b+i<a?orange:white)
if(rack){for(let k=0;k<2;k++)if((j*b+i)*2+k<a)box(x+.06+k*.69,1,j*1.13+.09,.62,.42,.84,gold)}
else box(x+.85,1,j*1.13+.5,.19,.06,.08,ink)}}
if(id===5){let n=Math.ceil(Math.sqrt(c)),h=b/24
for(let i=0;i<n;i++)box((i-n/2)*2,-n,0,1.85,n*2,.4,'#b98755')
flush();for(let i=0;i<c;i++)for(let j=0;j<Math.floor(a/b);j++){let x=(i%n-n/2)*2,y=(Math.floor(i/n)-n/2)*2;box(x,y,.4+j*h,1.94,1.94,h-.04,'#e6ab68');box(x+.85,y,.4+(j+1)*h-.04,.28,1.94,.05,white)}}
if(id===7){for(let i=0;i<b;i++){let y=(i-b/2)*1.55;box(-9,y,0,18,1.36,.72,navy);flush()
for(let j=0;j<9;j++)box(-9+((2*j+t*c/90+i)%17),y+.17,.72,.95,.95,.88,j%2?orange:gold)}}
if(id===8){for(let i=0;i<Math.min(20,results[0]);i++)truck(-9.4+i%4*4.9,-5+Math.floor(i/4)*2,colors[i%7])}
}
flush()
}
function tick(now){if(now-last>32){if(playing&&[0,7].includes(id)){time+=Math.min(.1,(now-last)/1000);paint()}last=now}requestAnimationFrame(tick)}
