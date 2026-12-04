"use strict";
const $=id=>document.getElementById(id);
const spec=labs[document.body.dataset.project];
const canvas=$("scene"), ctx=canvas.getContext("2d");
const inputs=spec.inputs.map((_,i)=>$("parameter-"+i));
const motion=matchMedia("(prefers-reduced-motion: reduce)");
let model, w=0,h=0,elapsed=0,viewAngle=0,last,running=!motion.matches,visible=true,sweep=0;
const ink="#eff3ff", dim="#aab7d1", faint="#7280a43d", accent=spec.color, second="#fb9cbb";
function path(points,color,width=1,fill){
 ctx.beginPath();
 points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
 if(fill){ctx.closePath();ctx.fillStyle=fill;ctx.fill();}
 if(color){ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();}
}
function dot(x,y,r,color){
 ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();
}
function text(value,x,y,color=dim,alignment="center"){
 ctx.font="12px ui-monospace, monospace";ctx.fillStyle=color;ctx.textAlign=alignment;ctx.fillText(value,x,y);
}
function arrow(x,y,X,Y,color,width=2){
 path([[x,y],[X,Y]],color,width);
 const a=Math.atan2(Y-y,X-x);
 path([[X-10*Math.cos(a-.45),Y-10*Math.sin(a-.45)],[X,Y],[X-10*Math.cos(a+.45),Y-10*Math.sin(a+.45)]],color,width);
}
const scenes={
 bloch(m){
  const r=Math.min(w,h)*.34,cx=w/2,cy=h/2;
  const camera=elapsed*.24+viewAngle;
  const project=(x,y,z)=>{
   const X=x*Math.cos(camera)+z*Math.sin(camera),Z=z*Math.cos(camera)-x*Math.sin(camera);
   return [cx+r*X,cy-r*(y*.92-Z*.392)];
  };
  const sphere=ctx.createRadialGradient(cx-r*.3,cy-r*.45,0,cx,cy,r);
  sphere.addColorStop(0,"#46568b");sphere.addColorStop(1,"#161f3e");
  dot(cx,cy,r,sphere);
  for(const y of [-.8,-.55,-.28,0,.28,.55,.8]){
   const q=Math.sqrt(1-y*y);
   path(Array.from({length:73},(_,i)=>project(q*Math.cos(i*Math.PI/36),y,q*Math.sin(i*Math.PI/36))),faint);
  }
  for(let i=0;i<6;i++){
   const longitude=i*Math.PI/6;
   path(Array.from({length:73},(_,j)=>project(Math.sin(j*Math.PI/36)*Math.cos(longitude),Math.cos(j*Math.PI/36),Math.sin(j*Math.PI/36)*Math.sin(longitude))),faint);
  }
  const t=m.theta*deg,p=m.phi*deg;
  const [x,y]=project(Math.sin(t)*Math.cos(p),Math.cos(t),Math.sin(t)*Math.sin(p));
  arrow(cx,cy,x,y,accent,3);dot(x,y,6,accent);
  text("|0⟩",cx,cy-r-13,ink);text("|1⟩",cx,cy+r+23,ink);
 },
 ray(m){
  const x=w/2,y=h/2,len=Math.min(w,h)*.35;
  ctx.fillStyle="#2a457646";ctx.fillRect(0,0,w,y);
  ctx.fillStyle="#51aa932a";ctx.fillRect(0,y,w,y);
  path([[15,y],[w-15,y]],accent);path([[x,18],[x,h-18]],faint,2);
  text("INCIDENT MEDIUM",w*.5,27);text("SECOND MEDIUM",w*.5,h-18);
  const a=m.angle*deg;
  const start=[x-len*Math.sin(a),y-len*Math.cos(a)];
  arrow(...start,x,y,ink,2.5);
  const t=m.transmitted;
  if(t!==null)arrow(x,y,x+len*Math.sin(t*deg),y+len*Math.cos(t*deg),accent,3);
  arrow(x,y,x+len*Math.sin(a),y-len*Math.cos(a),second,t===null?3:1);
  const p=(elapsed*.65)%1;dot(start[0]+(x-start[0])*p,start[1]+(y-start[1])*p,4,ink);
 },
 heat(m){
  const left=w*.13,right=w*.87,top=h*.24,bottom=h*.73,edge=left+(right-left)*100/(100+m.thick);
  ctx.fillStyle="#663b3c";ctx.fillRect(left,top,edge-left,bottom-top);
  ctx.fillStyle="#293c6b";ctx.fillRect(edge,top,right-edge,bottom-top);
  const y=t=>bottom-(t+20)/40*(bottom-top);
  path([[left,y(20)],[edge,y(m.interface)],[right,y(m.out)]],accent,3);
  for(const [x,t] of [[left,20],[edge,m.interface],[right,m.out]])dot(x,y(t),4,ink);
  text("BRICK",left+(edge-left)/2,bottom+24);
  if(m.thick>=30)text("INSULATION",edge+(right-edge)/2,bottom+24);
  text("20 °C",left,top-16);text(fmt(m.out)+" °C",right,top-16);
  const p=(elapsed*.36)%1;arrow(left+p*(right-left-20),h*.88,left+p*(right-left-20)+20,h*.88,accent);
 },
 gear(m){
  const unit=Math.min(w/(2*(m.a+m.b)+12),h/(Math.max(m.a,m.b)*2+20)), r1=m.a*unit,r2=m.b*unit,center=w*.5+r1-r2;
  function gear(x,r,n,angle,color){
   const points=Array.from({length:n*4},(_,i)=>{
    const a=angle+i*Math.PI*2/(n*4),radius=r+(i%4===1||i%4===2?2:-3);
    return [x+radius*Math.cos(a),h*.48+radius*Math.sin(a)];
   });
   path(points,color,2,color+"38");dot(x,h*.48,6,color);
   path([[x,h*.48],[x+r*.75*Math.cos(angle),h*.48+r*.75*Math.sin(angle)]],color,2);
   text(n+" teeth",x,h*.88,ink);
  }
  gear(center-r1,r1,m.a,elapsed*1.36,accent);
  gear(center+r2,r2,m.b,-elapsed*1.36*m.a/m.b+Math.PI/m.b,second);
 },
 lidar(m){
  const x=w*.12,X=x+(w*.75)*m.distance/100,y=h*.52;
  path([[x,y],[w*.9,y]],faint,2);
  path([[x-10,y-26],[x+10,y-26],[x+10,y+26],[x-10,y+26]],accent,2,accent+"33");
  path([[X,y-45],[X,y+45]],ink,3);
  const tick=(elapsed*.55)%2,f=1-Math.abs(1-tick);
  dot(x+(X-x)*f,y,7,tick<1?accent:second);
  text("SENSOR",x,h*.24);text("TARGET",X,h*.74);text(fmt(m.distance)+" m",X,h*.82,accent);
 },
 bits(m){
  const slot=w*.85/m.n,start=w*.075,step=Math.floor(elapsed/1.25);
  let count=0;
  text("TRANSMITTED BIT 1",w/2,h*.23);
  for(let i=0;i<m.n;i++){
   const sample=Math.sin((step+1)*749.13+i*318.72)*43758.5453;
   const flipped=sample-Math.floor(sample)<m.p;
   if(!flipped)count++;
   const x=start+(i+.5)*slot,color=flipped?second:accent;
   dot(x,h*.49,Math.min(slot*.37,26),color+"2d");text(flipped?"0":"1",x,h*.49+4,color);
  }
  text("MAJORITY DECISION: "+(count>m.n/2?"1":"0"),w/2,h*.76,ink);
 },
 stack(m){
  const top=h*.16,base=h*.83,left=w*.17,width=w*.30;
  let y=base;
  m.parts.forEach(([label,value],i)=>{
   const colors=[accent,second,"#95b9f8"],color=colors[i],height=(base-top)*value/200;
   ctx.fillStyle=color+"a0";ctx.fillRect(left,y-height,width,height);
   const Y=top+32+i*((base-top)/3);
   dot(w*.57,Y-4,4,color);
   text(label,w*.61,Y,color,"left");text(usd(value)+"m",w*.61,Y+21,ink,"left");
   y-=height;
  });
  path([[left,top],[left+width,top],[left+width,base],[left,base],[left,top]],faint);
 },
 stock(m){
  const left=w*.12,right=w*.9,base=h*.81,top=h*.2;
  const values=m.values,lo=Math.min(...values,0),hi=Math.max(...values);
  const point=(i,v)=>[left+(right-left)*i/220,base-(base-top)*(v-lo)/(hi-lo)];
  for(let i=0;i<5;i++)path([[left,top+(base-top)*i/4],[right,top+(base-top)*i/4]],faint);
  path(values.map((value,i)=>point(i,value)),accent,2.5);
  dot(...point(m.n,values[m.n]),6,ink);dot(...point(m.optimal,values[m.optimal]),5,second);
  text("0",left,base+25);text("UNITS STOCKED",w*.5,base+25);text("220",right,base+25);
  text("BEST ORDER: "+m.optimal,w*.5,top-18,second);
 },
 net(m){
  const nodes=[[w*.5,h*.23],[w*.76,h*.72],[w*.24,h*.72]];
  nodes.forEach(([x,y],i)=>{
   const [X,Y]=nodes[(i+1)%3],dx=X-x,dy=Y-y;
   if(m.edges[i]>0)arrow(x+dx*.16,y+dy*.16,x+dx*.84,y+dy*.84,accent,1+m.edges[i]/45);
   text(usd(m.edges[i])+"k",(x+X)/2,(y+Y)/2-10,ink);
  });
  nodes.forEach(([x,y],i)=>{dot(x,y,24,"#31405f");text("ABC"[i],x,y+4,ink);text("Net "+usd(m.net[i])+"k",x,y+43,dim);});
 },
 scores(m){
  const left=w*.12,right=w*.9,base=h*.82,top=h*.19;
  const at=(x,y)=>[left+x*(right-left),base-y*(base-top)];
  for(let i=0;i<5;i++)path([at(0,i/4),at(1,i/4)],faint);
  path([at(0,0),at(1,m.p)],accent,3);path([at(0,1-m.p),at(1,0)],second,3);
  path([at(m.t,0),at(m.t,1)],ink,1.5);
  text("THRESHOLD "+fmt(100*m.t)+"%",w*.5,base+24,ink);
  text("POSITIVE",left,top-13,accent,"left");text("NEGATIVE",right,top-13,second,"right");
 }
};
function draw(){
 if(!w||!h||!model)return;
 const bg=ctx.createRadialGradient(w*.5,h*.48,0,w*.5,h*.48,w*.73);
 bg.addColorStop(0,"#243352");bg.addColorStop(1,"#111a30");
 ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
 for(let x=12;x<w;x+=22)for(let y=12;y<h;y+=22)dot(x,y,.65,"#a5b9e338");
 scenes[spec.kind](model);
}
function sync(){
 $("play").textContent=running?"Pause playback":"Resume playback";
 $("status").textContent=running?"RUNNING":"PAUSED";
}
function update(){
 const values=inputs.map((input,i)=>{
  const n=Number(input.value);$("value-"+i).textContent=fmt(n,3)+spec.inputs[i][5];return n;
 });
 model=spec.run(...values);
 $("metric").textContent=model.metric;$("metric-label").textContent=model.label;$("detail").textContent=model.detail;
 draw();
}
new ResizeObserver(()=>{
 const rect=canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2);
 w=rect.width;h=rect.height;canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
 ctx.setTransform(dpr,0,0,dpr,0,0);draw();
}).observe(canvas);
new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;}).observe(canvas);
for(const input of inputs)input.addEventListener("input",()=>{$("auto").checked=false;update();});
$("play").addEventListener("click",()=>{running=!running;sync();});
$("reset").addEventListener("click",()=>{
 inputs.forEach((input,i)=>{input.value=spec.inputs[i][4];});
 $("auto").checked=false;elapsed=0;viewAngle=0;sweep=0;update();
});
$("auto").addEventListener("change",()=>{sweep=0;});
motion.addEventListener("change",event=>{if(event.matches){running=false;$("auto").checked=false;sync();}});
if(spec.kind==="bloch")canvas.addEventListener("keydown",event=>{
 if(event.key!=="ArrowLeft"&&event.key!=="ArrowRight")return;
 event.preventDefault();viewAngle+=event.key==="ArrowLeft"?-.12:.12;draw();
});
function frame(now){
 const dt=last===undefined?0:Math.min(.1,(now-last)/1000);
 last=now;
 if(visible&&running){
  elapsed+=dt;
  if($("auto").checked){
   sweep+=dt;
   const [ ,min,max,step]=spec.inputs[0],fraction=(1-Math.cos(sweep*Math.PI/9))/2;
   const value=(min+Math.round((max-min)*fraction/step)*step).toFixed(3);
   if(Number(inputs[0].value)!==Number(value)){inputs[0].value=value;update();}
   else draw();
  }else if(["bloch","ray","heat","gear","lidar","bits"].includes(spec.kind))draw();
 }
 requestAnimationFrame(frame);
}
update();sync();requestAnimationFrame(frame);
