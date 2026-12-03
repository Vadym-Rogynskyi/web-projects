"use strict";
const $ = id => document.getElementById(id);
const scene = $("scene"), chart = $("chart");
const view = scene.getContext("2d"), plot = chart.getContext("2d");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const dt = 1/240, duration = 30;
const palette = ["#ddfa84","#fa7fb5"];
let runs, trails, samples, step, accumulator, running, size, chartSize;
let yaw = -.28, pitch = .15;
function derivatives([a,b,u,v]) {
  // Absolute angles from the downward vertical, equal masses and rod lengths.
  const d = a-b, g = 9.81;
  const den = 3-Math.cos(2*d);
  return [u,v,
    (-3*g*Math.sin(a)-g*Math.sin(a-2*b)-2*Math.sin(d)*(v*v+u*u*Math.cos(d)))/den,
    2*Math.sin(d)*(2*u*u+2*g*Math.cos(a)+v*v*Math.cos(d))/den];
}
function advance(state) {
  const k1 = derivatives(state);
  const k2 = derivatives(state.map((x,i)=>x+dt*k1[i]/2));
  const k3 = derivatives(state.map((x,i)=>x+dt*k2[i]/2));
  const k4 = derivatives(state.map((x,i)=>x+dt*k3[i]));
  return state.map((x,i)=>x+dt*(k1[i]+2*k2[i]+2*k3[i]+k4[i])/6);
}
function points([a,b]) {
  const x = Math.sin(a), y = Math.cos(a);
  return [[0,0,0],[x,y,0],[x+Math.sin(b),y+Math.cos(b),0]];
}
function separation() {
  const [a,b] = runs.map(run=>points(run)[2]);
  return Math.hypot(a[0]-b[0],a[1]-b[1]);
}
function sync() {
  $("distance").textContent = separation().toFixed(2)+" m";
  $("time").textContent = (step*dt).toFixed(1)+" s elapsed";
  $("status").textContent = running ? "Running" : step*dt >= duration ? "Run complete" : "Paused";
  $("pause").textContent = running ? "Pause" : step*dt >= duration ? "Replay" : "Play";
}
function start(play) {
  const [a,b] = $("preset").value === "gentle" ? [.24,.32] : [2.18,2.63];
  const offset = Number($("offset").value);
  $("offset-label").textContent = offset.toFixed(2)+"°";
  runs = [[a,b,0,0],[a,b+offset*Math.PI/180,0,0]];
  trails = runs.map(run=>[points(run)[2]]);
  samples = [separation()];
  step = accumulator = 0;
  running = play;
  sync();
  draw();
}
function fit(canvas,ctx) {
  const {width,height} = canvas.getBoundingClientRect();
  const ratio = Math.min(devicePixelRatio||1,2);
  canvas.width = Math.round(width*ratio);
  canvas.height = Math.round(height*ratio);
  ctx.setTransform(ratio,0,0,ratio,0,0);
  return {w:width,h:height};
}
function stroke(ctx,path,color,width=1) {
  ctx.beginPath();
  path.forEach(([x,y],i)=>i ? ctx.lineTo(x,y) : ctx.moveTo(x,y));
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
}
function draw() {
  if (!size || !chartSize || !runs) return;
  const {w,h} = size;
  const cx=w/2, cy=h*.48, unit=Math.min(w,h)*.205;
  const project=([x,y,z])=>{
    const a=x*Math.cos(yaw)+z*Math.sin(yaw);
    const b=z*Math.cos(yaw)-x*Math.sin(yaw);
    const c=y*Math.cos(pitch)-b*Math.sin(pitch);
    const depth=y*Math.sin(pitch)+b*Math.cos(pitch);
    const scale=unit*8/(8-depth);
    return [cx+a*scale,cy+c*scale,scale/unit];
  };
  const bg=view.createRadialGradient(cx,cy,1,cx,cy,Math.max(w,h)*.65);
  bg.addColorStop(0,"#2c2943");bg.addColorStop(1,"#11131d");
  view.fillStyle=bg;view.fillRect(0,0,w,h);
  for(let i=-5;i<=5;i++){
    const n=i*.49;
    stroke(view,[project([n,2.3,-2.45]),project([n,2.3,2.45])],"#9c98d031");
    stroke(view,[project([-2.45,2.3,n]),project([2.45,2.3,n])],"#9c98d031");
  }
  for(const r of [1,2]){
    const ring=Array.from({length:101},(_,i)=>project([r*Math.cos(i*Math.PI/50),r*Math.sin(i*Math.PI/50),0]));
    stroke(view,ring,"#a9a5d333");
  }
  stroke(view,[project([-2.3,0,0]),project([2.3,0,0])],"#a9a5d32d");
  stroke(view,[project([0,-2.3,0]),project([0,2.3,0])],"#a9a5d32d");
  trails.forEach((trail,i)=>{
    for(let j=1;j<trail.length;j++){
      view.globalAlpha=.55*j/trail.length;
      stroke(view,[project(trail[j-1]),project(trail[j])],palette[i],1.5);
    }
  });
  view.globalAlpha=1;
  runs.forEach((run,i)=>{
    const links=points(run).map(project);
    stroke(view,links,palette[i],i===0?4:2);
    links.forEach(([x,y,m],j)=>{
      const r=(j===2?10:j===1?7:4)*m;
      const fill=view.createRadialGradient(x-r*.3,y-r*.3,0,x,y,r);
      fill.addColorStop(0,"#ffffff");
      fill.addColorStop(.36,palette[i]);
      fill.addColorStop(1,i===0?"#799634":"#9c3c6b");
      view.beginPath();view.arc(x,y,r,0,Math.PI*2);
      view.fillStyle=fill;view.fill();
    });
  });
  const {w:pw,h:ph}=chartSize;
  plot.clearRect(0,0,pw,ph);
  const left=28, bottom=ph-5;
  plot.font="11px monospace";plot.fillStyle="#acb0c5";
  for(const m of [0,2,4]){
    const y=bottom-m*(bottom-8)/4;
    stroke(plot,[[left,y],[pw,y]],"#454760");
    plot.fillText(m+" m",0,y+3);
  }
  stroke(plot,samples.map((m,i)=>[left+i*(pw-left)/(duration*20),bottom-m*(bottom-8)/4]),palette[0],2);
}
const observer = new ResizeObserver(()=>{
  size=fit(scene,view);chartSize=fit(chart,plot);draw();
});
observer.observe(scene);observer.observe(chart);
$("reset").addEventListener("click",()=>start(true));
$("pause").addEventListener("click",()=>{
  if(step*dt>=duration) start(true);
  else {running=!running;sync();}
});
$("preset").addEventListener("change",()=>start(running));
$("offset").addEventListener("input",()=>start(running));
reduced.addEventListener("change",event=>{if(event.matches){running=false;sync();}});
function turn(x,y) {
  yaw+=x;pitch=Math.max(-.75,Math.min(.75,pitch+y));draw();
}
let pointer;
scene.addEventListener("pointerdown",event=>{
  if(!event.isPrimary || event.button!==0)return;
  pointer=[event.clientX,event.clientY];
  scene.setPointerCapture(event.pointerId);
});
scene.addEventListener("pointermove",event=>{
  if(!pointer||!event.isPrimary)return;
  turn((event.clientX-pointer[0])*.009,(event.clientY-pointer[1])*.009);
  pointer=[event.clientX,event.clientY];
});
scene.addEventListener("lostpointercapture",()=>{pointer=undefined;});
scene.addEventListener("keydown",event=>{
  const angles={ArrowLeft:[-.1,0],ArrowRight:[.1,0],ArrowUp:[0,-.1],ArrowDown:[0,.1]};
  if(!Object.hasOwn(angles,event.key))return;
  event.preventDefault();turn(...angles[event.key]);
});
let last;
function frame(now) {
  const elapsed = last===undefined ? 0 : Math.min(.08,(now-last)/1000);
  last=now;
  if(running){
    accumulator+=elapsed*Number($("speed").value);
    while(accumulator>=dt && step*dt<duration){
      runs=runs.map(advance);step++;accumulator-=dt;
      if(step%12===0){
        samples.push(separation());
        runs.forEach((run,i)=>{
          trails[i].push(points(run)[2]);
          if(trails[i].length>100)trails[i].shift();
        });
      }
    }
    if(step*dt>=duration){
      if($("loop").checked)start(true);
      else running=false;
    }
    sync();draw();
  }
  requestAnimationFrame(frame);
}
start(!reduced.matches);
requestAnimationFrame(frame);
