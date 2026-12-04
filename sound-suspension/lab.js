"use strict";
const $=id=>document.getElementById(id);
const scene=$("scene"), profile=$("profile");
const ctx=scene.getContext("2d"), chart=profile.getContext("2d");
const motion=matchMedia("(prefers-reduced-motion: reduce)");
const tau=2*Math.PI, speedOfSound=343, halfWindow=16;
let frequency=40, sweeping=!motion.matches, elapsed=0, last, yaw=-.38, pitch=.24, drag, view, plot, visible=true;
function model(kHz){
  const wavelength=speedOfSound/kHz;
  const spacing=wavelength/2;
  const first=Math.ceil(-halfWindow/spacing-.5);
  const last=Math.floor(halfWindow/spacing-.5);
  const nodes=Array.from({length:last-first+1},(_,i)=>(first+i+.5)*spacing);
  return {wavelength,spacing,nodes,pressure:z=>Math.abs(Math.cos(tau*z/wavelength))};
}
function path(context,points,color,width=1,fill){
  context.beginPath();
  points.forEach(([x,y],i)=>i?context.lineTo(x,y):context.moveTo(x,y));
  if(fill){context.closePath();context.fillStyle=fill;context.fill();}
  if(color){context.strokeStyle=color;context.lineWidth=width;context.stroke();}
}
function circle(context,x,y,r,color){
  context.beginPath();context.arc(x,y,r,0,tau);context.fillStyle=color;context.fill();
}
function drawScene(data){
  const {w,h}=view, unit=Math.min(w/35,h/40);
  const bg=ctx.createRadialGradient(w*.5,h*.53,0,w*.5,h*.5,w*.72);
  bg.addColorStop(0,"#182e68");bg.addColorStop(.6,"#0b173a");bg.addColorStop(1,"#070d23");
  ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
  for(let x=12;x<w;x+=23)for(let y=12;y<h;y+=23)circle(ctx,x,y,.65,"#829cdd45");
  const project=(x,y,z)=>{
    const x1=x*Math.cos(yaw)+z*Math.sin(yaw), z1=z*Math.cos(yaw)-x*Math.sin(yaw);
    const y1=y*Math.cos(pitch)-z1*Math.sin(pitch), depth=y*Math.sin(pitch)+z1*Math.cos(pitch);
    const scale=unit*57/(57-depth);
    return [w*.5+x1*scale,h*.5-y1*scale,scale,depth];
  };
  const ring=(y,r)=>Array.from({length:81},(_,i)=>project(r*Math.cos(i*tau/80),y,r*Math.sin(i*tau/80)));
  for(let i=0;i<10;i++){
    const θ=i*tau/10;
    const points=Array.from({length:161},(_,n)=>{
      const y=-16+n/5, r=1.1+5.5*data.pressure(y);
      return project(r*Math.cos(θ),y,r*Math.sin(θ));
    });
    path(ctx,points,i<5?"#77abff43":"#8096f27a",1);
  }
  for(let i=0;i<=64;i++){
    const y=-16+i*.5,r=1.1+5.5*data.pressure(y);
    path(ctx,ring(y,r),"#7c98f645");
  }
  for(const z of [-16,16]){
    path(ctx,ring(z,7.75),"#a3bdfa95",1,"#6088ed1c");
    path(ctx,ring(z,6.9),"#6088ed69");
  }
  path(ctx,[project(0,-17,0),project(0,17,0)],"#dae7ff6e");
  for(const z of data.nodes){
    path(ctx,ring(z,6.8),"#80f6e5b0",1.15,"#7afce51c");
    const [x,y,s]=project(0,z,0);
    if($("particles").checked){
      const r=Math.max(3.5,s*.51);
      const glow=ctx.createRadialGradient(x,y,0,x,y,r*4);
      glow.addColorStop(0,"#c8fffbd1");glow.addColorStop(1,"#71e7fd00");
      circle(ctx,x,y,r*4,glow);
      const pearl=ctx.createRadialGradient(x-r*.27,y-r*.3,0,x,y,r);
      pearl.addColorStop(0,"#fff");pearl.addColorStop(.48,"#d9f8ff");pearl.addColorStop(1,"#6796dc");
      circle(ctx,x,y,r,pearl);
    }
  }
}
function drawProfile(data){
  const {w,h}=plot;
  const x=z=>15+(w-30)*(z+16)/32, y=p=>h-15-p*(h-28);
  chart.clearRect(0,0,w,h);
  for(const p of [0,.5,1])path(chart,[[x(-16),y(p)],[x(16),y(p)]],"#7488b63d");
  const points=Array.from({length:241},(_,i)=>{
    const z=-16+32*i/240;
    return [x(z),y(data.pressure(z))];
  });
  path(chart,points,"#86b0ff",1.6);
  for(const z of data.nodes)circle(chart,x(z),y(0),2.8,"#80f6e5");
}
function draw(){
  const data=model(frequency);
  if(view?.w&&view?.h)drawScene(data);
  if(plot?.w&&plot?.h)drawProfile(data);
}
function readout(){
  const data=model(frequency);
  $("frequency").value=frequency.toFixed(1);
  $("frequency-value").textContent=frequency.toFixed(1)+" kHz";
  $("wavelength").textContent=data.wavelength.toFixed(2)+" mm";
  $("spacing").textContent=data.spacing.toFixed(2)+" mm";
  $("count").textContent=data.nodes.length;
  draw();
}
function setSweep(active){
  sweeping=active;
  $("sweep").textContent=active?"Pause auto sweep":"Start auto sweep";
  $("sweep").setAttribute("aria-pressed",active);
  $("status").textContent=active?"AUTO SWEEP":"MANUAL";
}
function fit(canvas,context){
  const {width:w,height:h}=canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2);
  canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
  context.setTransform(dpr,0,0,dpr,0,0);
  return {w,h};
}
const resize=new ResizeObserver(()=>{view=fit(scene,ctx);plot=fit(profile,chart);draw();});
resize.observe(scene);resize.observe(profile);
new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;}).observe(scene);
$("sweep").addEventListener("click",()=>{
  if(!sweeping)elapsed=Math.asin((frequency-40)/16)*18/tau;
  setSweep(!sweeping);
});
$("frequency").addEventListener("input",event=>{
  setSweep(false);frequency=Number(event.target.value);readout();
});
$("reset").addEventListener("click",()=>{
  setSweep(false);frequency=40;elapsed=0;yaw=-.38;pitch=.24;readout();
});
$("particles").addEventListener("change",draw);
function turn(dx,dy){
  yaw+=dx;pitch=Math.max(-.62,Math.min(.62,pitch+dy));draw();
}
scene.addEventListener("pointerdown",event=>{
  if(event.button!==0||!event.isPrimary)return;
  drag=[event.clientX,event.clientY];scene.setPointerCapture(event.pointerId);
});
scene.addEventListener("pointermove",event=>{
  if(!drag||!event.isPrimary)return;
  turn((event.clientX-drag[0])*.01,(event.clientY-drag[1])*.008);
  drag=[event.clientX,event.clientY];
});
scene.addEventListener("lostpointercapture",()=>{drag=undefined;});
scene.addEventListener("keydown",event=>{
  const keys={ArrowLeft:[-.1,0],ArrowRight:[.1,0],ArrowUp:[0,-.08],ArrowDown:[0,.08]};
  if(!Object.hasOwn(keys,event.key))return;
  event.preventDefault();turn(...keys[event.key]);
});
motion.addEventListener("change",event=>{if(event.matches)setSweep(false);});
function frame(now){
  if(last===undefined)last=now;
  if(now-last>=42){
    if(sweeping&&visible){
      elapsed+=Math.min(now-last,85)/1000;
      frequency=Math.round((40+16*Math.sin(elapsed*tau/18))*10)/10;
      readout();
    }
    last=now;
  }
  requestAnimationFrame(frame);
}
setSweep(sweeping);readout();requestAnimationFrame(frame);
