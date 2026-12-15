const {sin,cos,PI,pow,sqrt}=Math,T=2*PI
function draw(canvas,id,t,a,n,yaw,pitch,zoom,mini=false){
 const g=canvas.getContext('2d'),w=canvas.width,h=canvas.height,S=Math.min(w*.41,h*.43)*zoom
 const [name,hue,light]=forms[id],tint='#'+hue
 let seed=71231+id,rand=()=>((seed=seed*16807%2147483647)/2147483647)
 g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='source-over';g.globalAlpha=1;g.fillStyle='#04090f';g.fillRect(0,0,w,h)
 g.globalCompositeOperation='lighter'
 function glow(x,y,r,c,opacity){let f=g.createRadialGradient(x,y,0,x,y,r);f.addColorStop(0,c);f.addColorStop(1,c+'00');g.fillStyle=f;g.globalAlpha=opacity;g.fillRect(x-r,y-r,2*r,2*r)}
 glow(w*.52,h*.48,S*1.35,tint,.09);glow(.37*w,.22*h,S*1.2,'#12426a',.13)
 for(let i=0;i<(mini?80:700);i++){let x=rand()*w,y=((rand()+1-t*.004*(i%3+1))%1+1)%1*h,r=(.001+rand()**5*.005)*S;g.fillStyle=i%4?'#a8d7ed':tint;g.globalAlpha=.1+.29*rand();g.fillRect(x+S*.02*sin(i+t*.4),y,r,r)}
 g.translate(w*.5,h*.5+S*.024*sin(t));g.scale(S,S)
 let cy=cos(yaw),sy=sin(yaw),cp=cos(pitch),sp=sin(pitch),roll=[.43,-.25,-.4,.65,-.2,.42,.52,-.5,.25,.35,-.4][id],cr=cos(roll),sr=sin(roll)
 function project(x,y,z){
 let u=cy*x-sy*z,v=sy*x+cy*z,b=cp*y-sp*v,d=sp*y+cp*v,k=3.8/(3.8-d)
 return [(u*cr-b*sr)*k,(u*sr+b*cr)*k,k]
 }
 function path(fn,steps,alpha=.15,width=.002,color=tint){
 g.beginPath();let k
 for(let i=0;i<=steps;i++){let [x,y,d]=project(...fn(i/steps));g.lineTo(x,y);k=d}
 g.globalAlpha=Math.min(1,alpha*k*k);g.strokeStyle=color;g.lineWidth=Math.max(.58/S,width*k);g.stroke()
 }
 function dot(p,r=.005,op=.6){let [x,y,k]=project(...p);g.globalAlpha=op;g.fillStyle='#'+light;g.beginPath();g.arc(x,y,r*k,0,T);g.fill()}
 function mesh(fn,u,v,alpha=.14){if(mini){u=Math.ceil(u*.42);v=Math.ceil(v*.5)}
 for(let i=0;i<u;i++)path(q=>fn(i/u,q),36,alpha,i%7?.0016:.003)
 for(let j=1;j<=v;j++)path(q=>fn(q,j/v),84,alpha*.7,.0015,'#'+light)}
 const beat=sin(t*2),A=.4+a*1.2
 if(id===0){
 function bell(u,v){let r=u*T,b=v*1.68,R=(.59+.052*beat)*sin(b)*(1+.054*cos(16*r+t*.4)*v*v),y=-.36-(.28+.28*a)*cos(b)+.042*sin(8*r+t)*v**5
 return [R*cos(r),y,R*sin(r)]}
 mesh(bell,mini?150:265,62,.19)
 for(let j=0;j<8;j++)path(q=>bell(q,1-j*.006),160,.36,.003)
 for(let j=0;j<4;j++)mesh((u,v)=>{let r=T*u,b=T*v,R=.102+.064*cos(b);return [.22*cos(j*PI/2)+R*cos(r),-.49+.06*sin(b)+.05*sin(r+t),.22*sin(j*PI/2)+R*sin(r)]},22,6,.12)
 for(let i=0;i<n;i++){
 let r=T*i/n,l=.54+.79*rand(),rad=.11+.4*rand()
 let arm=(q,k)=>{let b=r+q*1.7+.19*sin(8*q-t+r),R=rad*(1-.4*q)+k*.038*cos(17*q-t+r)
 return [R*cos(b)+.12*sin(q*5-t+r)*q,-.31+l*q,R*sin(b)+k*.04*sin(q*15-t)]}
 for(let k=-3;k<=3;k++)path(q=>arm(q,k/3),48,.17,k===0?.0035:.0015)
 for(let j=0;j<11;j++)dot(arm(rand(),0),.0025+rand()*.003)
 }
 }else if(id===1){
 for(let i=0;i<n;i++)mesh((u,v)=>{let r=T*i/n+.27*sin(T*v)*(u+.3),d=.86*sin(PI*v)
 return [d*cos(r),d*sin(r),A*.33*sin(T*v+t*.4)+.22*u*beat]},26,6,.16)
 }else if(id===2){
 for(let i=0;i<n;i++)mesh((u,v)=>{let x=(2*u-1)*(.61+.55*a)*sin(PI*v)**2;return [x,v*1.8-.8+.15*Math.abs(x),.18*sin(7*v-t*2+Math.abs(x)*4)+i*.028+.18*x*x]},24,17,.085)
 for(let j=0;j<12;j++)path(q=>[.025*sin(q*7+j),q*.72+.43,.13*sin(q*6-t+j*.1)],35,.25)
 }else if(id===3){
 for(let i=0;i<n;i++){let r=2*T*i/n+t*.4,d=.31*A,R=.12+.046*sin(t*2+i)
 mesh((u,v)=>[d*cos(r)+R*cos(T*u)*sin(v*PI),1.64*(i/(n-1)-.5)+R*cos(v*PI),d*sin(r)+R*sin(T*u)*sin(v*PI)],26,12,.22)}
 }else if(id===4){
 function branch(x,y,z,r,l,d){let b=r+.07*sin(t+y*4),p=[x+l*sin(b),y-l*cos(b),z+l*(rand()-.5)]
 path(q=>[x+q*(p[0]-x),y+q*(p[1]-y),z+q*(p[2]-z)],1,.52,.002*d+.002);if(d)for(let k of [-1,1])branch(...p,b+k*(.12+a*.47),l*.75,d-1);else dot(p,.006)}
 for(let j=0;j<n;j++)branch(0,.76,0,(j/(n-1)-.5)*1.7,.425,mini?4:6)
 }else if(id===5){
 for(let j=0;j<n;j++){let fn=(u,v)=>{let r=(j+u*.68)*T/n+.34*sin(PI*v+t*.5),d=(.29+.37*a)*sin(v*PI)**.64;return [d*cos(r),.86*cos(v*PI),d*sin(r)]}
 mesh(fn,13,20,.12);for(let i=0;i<16;i++)path(q=>fn(q,((i+t*.9)%16)/16),6,.65,.005,'#'+light)}
 }else if(id===6){
 for(let k of [-1,1])for(let j=0;j<n;j++){let y=j/(n-1);let fn=q=>[.19*sin(6*y+t)+k*q*A*.6*sin(PI*y),1.65*(y-.5)+.14*sin(q*PI),.27*sin(5*y-t*2+q*3)];path(fn,40,.45,.0035);dot(fn(1),.009)}
 }else if(id===7){
 mesh((u,v)=>{let b=T*u,r=n*T*v+t*.16,R=.66*v+.03+v*A*.17*cos(b+.2*sin(t*3+v*20));return [R*cos(r),R*sin(r),.65*(v-.5)+v*A*.2*sin(b)]},115,120,.19)
 }else if(id===8){
 for(let j=0;j<n;j++)mesh((u,v)=>{let b=T*v,r=j*T/n+t*.19,d=.77+.075*u,X=d*cos(b),Z=d*sin(b)*sin(A*r);return [X*cos(r)-Z*sin(r),d*sin(b)*cos(A*r),X*sin(r)+Z*cos(r)]},20,6,.105)
 }else if(id===9){
 mesh((u,v)=>{let r=T*u+.7*v+.16*sin(t),R=.11+v*.65+.09*sin(n*r+t)*v;return [R*cos(r),v*1.34-.77+.19*A*v*sin(n*r+t*1.5),R*sin(r)]},260,76,.19)
 }else{
 for(let j=0;j<n;j++){let r=rand()*T,d=rand()*.48*A,b=rand()*T
 function fish(q){let f=b+t*.52-q*.33,h=r+f*3;return [.79*cos(f),d*sin(h)+.21*sin(f*2),.45*sin(f)+d*cos(h)]}
 for(let i=0;i<5;i++)path(q=>fish((q+i)/5),10,.75-i*.14,.008-.001*i)
 let p=fish(0);dot(p,.014);let [x,y]=project(...p);glow(x,y,.07,tint,.36)}
 }
}
