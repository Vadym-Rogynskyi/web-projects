"use strict";
const $ = selector => document.querySelector(selector);
const canvas = $("#earth");
const ctx = canvas.getContext("2d");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const tau = Math.PI*2;
const outerCore = 3480/6371;
const innerCore = 1220/6371;
const origin = {x:-.76,y:-.65};
const stations = [
  {id:"far",point:{x:.97,y:.243}},
  {id:"near",point:{x:.28,y:-.96}}
];
const speeds = {p:.37,s:.21};
const colors = {p:"#aaf7dd",s:"#ff9867"};
const controls = {mode:$("#mode"),speed:$("#speed"),loop:$("#loop"),pause:$("#pause")};
const state = {time:0,phase:"ready",angle:.45,mode:"both"};
const limit = (n,min,max) => Math.min(max,Math.max(min,n));
function hitCore(start,end) {
  const dx = end.x-start.x, dy = end.y-start.y;
  const a = dx*dx+dy*dy;
  const b = 2*(start.x*dx+start.y*dy);
  const c = start.x*start.x+start.y*start.y-outerCore*outerCore;
  const discriminant = b*b-4*a*c;
  if (discriminant < 0) return null;
  const hit = (-b-Math.sqrt(discriminant))/(2*a);
  return hit > 0 && hit < 1 ? hit : null;
}
const paths = stations.flatMap(({id,point}) => Object.keys(speeds).map(wave => {
  const length = Math.hypot(point.x-origin.x,point.y-origin.y);
  const collision = wave === "s" ? hitCore(origin,point) : null;
  const stop = collision ?? 1;
  return {id,wave,point,collision,stop,time:length*stop/speeds[wave],element:$("#"+id+"-"+wave)};
}));
const endTime = Math.max(...paths.map(path=>path.time))+.8;
let w = 0, h = 0, cx = 0, cy = 0, radius = 0;
function project(x,y) {
  const horizontal = x*Math.cos(state.angle);
  const lean = -.095;
  return {
    x:cx+radius*(horizontal*Math.cos(lean)-y*Math.sin(lean)),
    y:cy+radius*(horizontal*Math.sin(lean)+y*Math.cos(lean))
  };
}
function circle(x,y,r) {
  ctx.beginPath();
  ctx.arc(x,y,r,0,tau);
}
function rim(r,fill,stroke) {
  const lean = -.095;
  ctx.beginPath();
  ctx.ellipse(cx,cy,radius*r*Math.cos(state.angle),radius*r,lean,0,tau);
  if (fill) {ctx.fillStyle = fill;ctx.fill();}
  if (stroke) {ctx.strokeStyle = stroke;ctx.stroke();}
}
function line(a,b,color,width=1) {
  ctx.strokeStyle = color;ctx.lineWidth = width;
  ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
}
function mix(point,t) {
  return project(origin.x+(point.x-origin.x)*t,origin.y+(point.y-origin.y)*t);
}
function tag(text,point,dx,dy,align="left") {
  ctx.font = "500 "+(w<420?11:12)+"px monospace";
  ctx.textAlign = align;
  ctx.fillStyle = "#fae1c8";
  ctx.fillText(text,point.x+dx,point.y+dy);
}
function draw() {
  if (!w || !h) return;
  cx = w*.51;cy = h*.52;
  radius = Math.min(w*.365,h*.402);
  const backdrop = ctx.createRadialGradient(cx,cy,0,cx,cy,Math.max(w,h)*.74);
  backdrop.addColorStop(0,"#422723");
  backdrop.addColorStop(1,"#171311");
  ctx.fillStyle = backdrop;ctx.fillRect(0,0,w,h);
  ctx.lineWidth = 1;
  for(let x=16;x<w;x+=23) line({x,y:0},{x,y:h},"#d8845414");
  for(let y=9;y<h;y+=23) line({x:0,y},{x:w,y},"#d8845414");
  ctx.setLineDash([2,5]);
  circle(cx,cy,radius+13);
  ctx.strokeStyle="#edb99855";ctx.stroke();
  ctx.setLineDash([]);
  const shell = ctx.createRadialGradient(cx-radius*.45,cy-radius*.5,0,cx,cy,radius*1.27);
  shell.addColorStop(0,"#ac694e");shell.addColorStop(.57,"#60423a");shell.addColorStop(1,"#312423");
  circle(cx,cy,radius);ctx.fillStyle=shell;ctx.fill();
  ctx.save();circle(cx,cy,radius);ctx.clip();
  for (let level=-5;level<=5;level++) {
    ctx.beginPath();
    for(let i=0;i<=100;i++) {
      const px=-1+2*i/100;
      const py=level*.15 + .045*Math.sin(px*5+level*.51) + .015*Math.sin(px*15+level);
      if(i===0)ctx.moveTo(cx+px*radius,cy+py*radius);
      else ctx.lineTo(cx+px*radius,cy+py*radius);
    }
    ctx.strokeStyle="#ffc89942";ctx.stroke();
  }
  ctx.restore();
  const mantle = ctx.createLinearGradient(cx-radius,cy-radius,cx+radius,cy+radius);
  mantle.addColorStop(0,"#a84e34");mantle.addColorStop(.5,"#6a2c26");mantle.addColorStop(1,"#381b1e");
  rim(1,mantle,"#e9a282");
  for (const r of [.64,.75,.88,.96]) rim(r,null,"#efab7b34");
  const liquid = ctx.createLinearGradient(cx-radius*.6,cy-radius*.5,cx+radius*.5,cy+radius*.5);
  liquid.addColorStop(0,"#ffac5f");liquid.addColorStop(1,"#9b3b23");
  rim(outerCore,liquid,"#ffc07c");
  rim(innerCore,"#ffe0a2","#fff2c6");
  const source = project(origin.x,origin.y);
  const stationPoints = stations.map(({id,point})=>({id,...project(point.x,point.y)}));
  for (const station of stationPoints) {
    ctx.setLineDash([4,5]);line(source,station,"#ffe0bb64");ctx.setLineDash([]);
    circle(station.x,station.y,4);
    ctx.fillStyle="#271e1c";ctx.fill();
    ctx.strokeStyle="#ffe0bb";ctx.stroke();
  }
  for (const path of paths) {
    if(state.phase === "ready" || state.mode !== "both" && state.mode !== path.wave) continue;
    const progress = path.stop*Math.min(1,state.time/path.time);
    const offset = path.wave === "p" ? -2 : 2;
    const tip = mix(path.point,progress);
    tip.y+=offset;
    ctx.globalAlpha=.72;
    line({x:source.x,y:source.y+offset},tip,colors[path.wave],1.5);
    ctx.globalAlpha=1;
    circle(tip.x,tip.y,3.9);
    ctx.fillStyle=colors[path.wave];ctx.fill();
    if(path.collision !== null && progress >= path.stop) {
      line({x:tip.x-5,y:tip.y-5},{x:tip.x+5,y:tip.y+5},colors.s,1.5);
      line({x:tip.x-5,y:tip.y+5},{x:tip.x+5,y:tip.y-5},colors.s,1.5);
    }
  }
  circle(source.x,source.y,5);
  ctx.fillStyle="#fff3d5";ctx.fill();
  tag("SOURCE",source,-7,-11,"right");
  tag("NEAR",stationPoints[1],8,-8);
  tag("FAR",stationPoints[0],9,-7);
  const labelPoint = project(0,outerCore);
  const labelEnd = w*.84;
  line(labelPoint,{x:labelEnd,y:labelPoint.y},"#ffc78992");
  tag("LIQUID OUTER CORE",{x:labelEnd,y:labelPoint.y},0,15,"right");
}
function setPhase(phase) {
  state.phase = phase;
  controls.pause.disabled = phase === "ready" || phase === "done";
  controls.pause.textContent = phase === "paused" ? "Resume" : "Pause";
  $("#status").textContent = {
    ready:"Ready to run.",running:"Experiment running.",paused:"Experiment paused.",done:"Experiment complete."
  }[phase];
}
function updateReadings() {
  $("#clock").textContent = state.time.toFixed(1)+" s model time";
  for (const path of paths) {
    const name = path.wave.toUpperCase()+" wave";
    let text;
    if(state.mode !== "both" && state.mode !== path.wave) text = name+" hidden";
    else if(state.phase === "ready") text = name+" awaiting launch";
    else if(state.time < path.time) text = name+" in transit";
    else if(path.collision !== null) text = name+" stopped at outer core";
    else text = name+" arrived at "+path.time.toFixed(1)+" s";
    if(path.element.textContent !== text) path.element.textContent = text;
  }
}
function launch() {
  state.time = 0;
  setPhase("running");
  updateReadings();
  draw();
}
$("#trigger").addEventListener("click",launch);
controls.pause.addEventListener("click",() => setPhase(state.phase === "paused" ? "running" : "paused"));
controls.mode.addEventListener("change",event => {state.mode = event.target.value;updateReadings();draw();});
controls.loop.addEventListener("change",() => {
  if(controls.loop.checked && (state.phase === "ready" || state.phase === "done")) launch();
});
new ResizeObserver(() => {
  const rect = canvas.getBoundingClientRect();
  w=rect.width;h=rect.height;
  const dpr=Math.min(devicePixelRatio||1,2);
  canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
  ctx.setTransform(dpr,0,0,dpr,0,0);
  draw();
}).observe(canvas);
let drag;
function turn(delta) {
  state.angle=limit(state.angle+delta,-1.06,1.06);
  draw();
}
canvas.addEventListener("pointerdown",event => {
  if(!event.isPrimary || event.button !== 0) return;
  drag=event.clientX;
  canvas.setPointerCapture(event.pointerId);
});
canvas.addEventListener("pointermove",event => {
  if(drag === undefined || !event.isPrimary) return;
  turn((event.clientX-drag)*.009);
  drag=event.clientX;
});
canvas.addEventListener("lostpointercapture",() => {drag=undefined;});
canvas.addEventListener("keydown",event => {
  if(event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
  event.preventDefault();
  turn(event.key === "ArrowLeft" ? -.1 : .1);
});
let last = 0;
function frame(now) {
  const dt = (now-last)/1000;
  if(dt >= 1/(reduced.matches?7:40)) {
    last=now;
    if(state.phase === "running") {
      state.time=Math.min(endTime,state.time+Math.min(dt,.2)*Number(controls.speed.value));
      if(state.time === endTime && controls.loop.checked) launch();
      else {
        if(state.time === endTime) setPhase("done");
        updateReadings();
        draw();
      }
    }
  }
  requestAnimationFrame(frame);
}
updateReadings();
requestAnimationFrame(frame);
