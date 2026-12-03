"use strict";
const $ = id => document.getElementById(id);
const spec = specs[document.body.dataset.lab];
const canvas = $("scene"), ctx = canvas.getContext("2d");
const motion = matchMedia("(prefers-reduced-motion: reduce)");
document.documentElement.style.setProperty("--accent",spec.color);
let result, w=0, h=0, progress=0, running=!motion.matches, visible=true, last;
let yaw=.2, drag, sweep=0, sweepTime=0;
const colors=[spec.color,"#f19dc3"];
if(spec.color==="#ffa9d3")colors[1]="#a2e7ef";
const inputs=[...document.querySelectorAll('input[type="range"]')];
function syncPlayback(){
  $("play").textContent=running?"Pause scan":"Play scan";
  $("state").textContent=running?"SCANNING":"SCAN PAUSED";
}
function update(){
  const values=inputs.map((input,i)=>{
    const value=Number(input.value);
    $("value-"+i).textContent=round(value,3)+spec.controls[i][5];
    return value;
  });
  result=spec.run(...values);
  $("metric").textContent=result.metric;
  $("caption").textContent=result.caption;
  $("detail").textContent=result.detail;
  $("legend").replaceChildren(...result.series.map((series,i)=>{
    const label=document.createElement("span");
    const swatch=document.createElement("i");
    swatch.style.background=colors[i];
    label.append(swatch,series.name);
    return label;
  }));
  const header=document.createElement("tr");
  [spec.shape==="bars"?"Category":"Sample",...result.series.map(s=>s.name)].forEach(label=>{
    const cell=document.createElement("th");cell.scope="col";cell.textContent=label;header.append(cell);
  });
  $("data-head").replaceChildren(header);
  $("data-body").replaceChildren(...result.series[0].values.map((_,i)=>{
    const row=document.createElement("tr");
    [result.labels?.[i]??i,...result.series.map(series=>round(series.values[i],4))].forEach((value,j)=>{
      const cell=document.createElement(j===0?"th":"td");
      if(j===0)cell.scope="row";
      cell.textContent=value;row.append(cell);
    });
    return row;
  }));
  draw();
}
function path(points,stroke,fill,width=1){
  ctx.beginPath();
  points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
  if(fill){ctx.closePath();ctx.fillStyle=fill;ctx.fill();}
  if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();}
}
function dot([x,y],color,r=5){
  ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();
}
function draw(){
  if(!w||!h||!result)return;
  const bg=ctx.createRadialGradient(w*.52,h*.4,0,w*.52,h*.4,w*.8);
  bg.addColorStop(0,"#24283d");bg.addColorStop(1,"#10121c");
  ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
  const all=result.series.flatMap(s=>s.values);
  const lo=Math.min(0,...all), hi=Math.max(0,...all);
  const span=hi-lo||1, zero=(0-lo)/span;
  const scale=v=>(v-lo)/span;
  const inset=w<430?51:66, chartWidth=w-inset-30;
  const project=(x,y,z)=>[inset+x*chartWidth*.86+z*(13+31*yaw),h*.78-y*h*.51-z*h*.055+x*h*yaw*.08];
  ctx.font=(w<430?"10":"12")+"px ui-monospace, monospace";
  ctx.textAlign="right";
  for(let i=0;i<=4;i++){
    const y=i/4;
    const origin=project(0,y,0), top=project(0,y,1);
    path([origin,top,project(1,y,1)],"#69719149");
    ctx.fillStyle="#c0c7db";ctx.fillText(round(lo+span*y,2),origin[0]-6,origin[1]+4);
  }
  for(let i=0;i<=10;i++)path([project(i/10,zero,0),project(i/10,zero,1)],"#69719155");
  path([project(0,zero,0),project(1,zero,0)],"#8790ad");
  if(spec.shape==="bars"){
    const values=result.series[0].values, count=values.length;
    values.forEach((value,i)=>{
      const a=(i+.18)/count,b=(i+.81)/count,y=scale(value), bright=result.highlight===undefined||i<result.highlight;
      const color=bright?colors[0]:"#8491b7";
      const tl=project(a,y,0),tr=project(b,y,0),br=project(b,zero,0),bl=project(a,zero,0);
      path([tl,tr,br,bl],color,color+"a5");
      path([tr,project(b,y,.28),project(b,zero,.28),br],color,color+"55");
      path([tl,tr,project(b,y,.28),project(a,y,.28)],color,color+"e8");
      const x=(i+.5)/count, [sx,sy]=project(x,0,0);
      ctx.fillStyle="#e2e7fa";ctx.textAlign="center";ctx.fillText(count>4?String(i+1):result.labels[i],sx,sy+18);
      if(i===Math.min(count-1,Math.floor(progress*count)))dot(project(x,y,.13),"#fff",4);
    });
  }else{
    result.series.forEach((series,i)=>{
      const line=series.values.map((value,j)=>project(j/(series.values.length-1),scale(value),i*.25));
      const floor=line.map((_,j)=>project(j/(line.length-1),zero,i*.25));
      path([...line,...floor.reverse()],null,colors[i]+"24");
      path(line,colors[i],null,2.5);
      dot(line[Math.min(line.length-1,Math.floor(progress*line.length))],colors[i],4.5);
    });
    if(result.marker!=null){
      const x=result.marker;
      path([project(x,0,0),project(x,1,0)],"#ffffff8c",null,1.5);
    }
    ctx.fillStyle="#c0c7db";
    ctx.textAlign="left";ctx.fillText("START",inset,h*.92);
    ctx.textAlign="right";ctx.fillText("END",w-26,h*.92);
  }
}
const observer=new ResizeObserver(()=>{
  const rect=canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2);
  w=rect.width;h=rect.height;
  canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
  ctx.setTransform(dpr,0,0,dpr,0,0);draw();
});
observer.observe(canvas);
new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;}).observe(canvas);
function turn(delta){yaw=Math.max(-.22,Math.min(.68,yaw+delta));draw();}
canvas.addEventListener("pointerdown",event=>{
  if(event.button!==0||!event.isPrimary)return;
  drag=event.clientX;canvas.setPointerCapture(event.pointerId);
});
canvas.addEventListener("pointermove",event=>{
  if(drag===undefined||!event.isPrimary)return;
  turn((event.clientX-drag)*.008);drag=event.clientX;
});
canvas.addEventListener("lostpointercapture",()=>{drag=undefined;});
canvas.addEventListener("keydown",event=>{
  if(event.key!=="ArrowLeft"&&event.key!=="ArrowRight")return;
  event.preventDefault();turn(event.key==="ArrowLeft"?-.075:.075);
});
inputs.forEach(input=>input.addEventListener("input",()=>{
  $("auto").checked=false;update();
}));
$("auto").addEventListener("change",()=>{sweep=0;sweepTime=0;});
$("reset").addEventListener("click",()=>{
  inputs.forEach((input,i)=>{input.value=spec.controls[i][4];});
  $("auto").checked=false;progress=0;yaw=.2;update();
});
$("play").addEventListener("click",()=>{running=!running;syncPlayback();});
motion.addEventListener("change",event=>{if(event.matches){running=false;syncPlayback();}});
function frame(now){
  if(last===undefined)last=now;
  if(now-last>=34){
    const elapsed=Math.min(now-last,80);
    if(running&&visible){progress=(progress+elapsed/8500)%1;draw();}
    if(visible&&$("auto").checked){
      sweepTime+=elapsed;
      if(sweepTime>=300){
        sweepTime=0;
        sweep=(sweep+.04)%2;
        const [ ,min,max,increment]=spec.controls[0];
        const fraction=1-Math.abs(1-sweep);
        inputs[0].value=(min+Math.round(fraction*(max-min)/increment)*increment).toFixed(4);
        update();
      }
    }
    last=now;
  }
  requestAnimationFrame(frame);
}
update();syncPlayback();requestAnimationFrame(frame);
