"use strict";
const $ = id => document.getElementById(id);
const canvas = $("scene");
const ctx = canvas.getContext("2d");
const map = document.createElement("canvas");
const mapCtx = map.getContext("2d");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const N = 108;
map.width = map.height = N;
const pixels = mapCtx.createImageData(N,N);
const presets = {
  maze:{f:.029,k:.057,note:"Branching ridges can expand from these seeds."},
  spots:{f:.035,k:.065,note:"Small islands of concentration can split and spread."},
  stripes:{f:.022,k:.051,note:"Neighboring bands compete as they spread."}
};
const buttons = [...document.querySelectorAll("[data-preset]")];
const names = Object.keys(presets);
let a = new Float32Array(N*N), b = new Float32Array(N*N);
let nextA = new Float32Array(N*N), nextB = new Float32Array(N*N);
const left = Array.from({length:N},(_,x)=>(x+N-1)%N);
const right = Array.from({length:N},(_,x)=>(x+1)%N);
const index = (x,y) => ((y+N)%N)*N+(x+N)%N;
function evolve(f,k){
  for(let y=0;y<N;y++){
    const row=y*N, up=left[y]*N, down=right[y]*N;
    for(let x=0;x<N;x++){
      const i=row+x, av=a[i], bv=b[i], v=av*bv*bv;
      const la=a[row+left[x]]+a[row+right[x]]+a[up+x]+a[down+x]-4*av;
      const lb=b[row+left[x]]+b[row+right[x]]+b[up+x]+b[down+x]-4*bv;
      nextA[i]=Math.max(0,Math.min(1,av+.16*la-v+f*(1-av)));
      nextB[i]=Math.max(0,Math.min(1,bv+.08*lb+v-(f+k)*bv));
    }
  }
  [a,nextA]=[nextA,a];
  [b,nextB]=[nextB,b];
}
let preset="maze", feed, kill, seed=7251, running=!reduced.matches, age=0;
let width=0,height=0,box,visible=true;
function random(){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  return seed/4294967296;
}
function plant(x,y,r=4){
  for(let dy=-r;dy<=r;dy++){
    for(let dx=-r;dx<=r;dx++){
      if(dx*dx+dy*dy>r*r)continue;
      const i=index(x+dx,y+dy);
      a[i]=.48+.055*random();
      b[i]=.24+.045*random();
    }
  }
}
function readRates(){
  feed=Number($("feed").value);
  kill=Number($("kill").value);
  $("feed-value").textContent=feed.toFixed(3);
  $("kill-value").textContent=kill.toFixed(3);
}
function reset(warmup){
  a.fill(1);b.fill(0);age=0;
  plant(N>>1,N>>1,7);
  for(let i=0;i<7;i++)plant(14+Math.floor(random()*(N-28)),14+Math.floor(random()*(N-28)),3+Math.floor(random()*3));
  for(let step=0;step<warmup;step++)evolve(feed,kill);
  draw();
}
function choose(name,warmup=360){
  preset=name;
  const option=presets[name];
  $("feed").value=option.f;
  $("kill").value=option.k;
  $("preset-note").textContent=option.note;
  buttons.forEach(button=>button.setAttribute("aria-pressed",button.dataset.preset===name));
  readRates();
  reset(warmup);
}
function sync(){
  $("status").textContent=running?"Growing":"Paused";
  $("pause").textContent=running?"Pause":"Resume";
}
function colors(value,shade=1){
  const t=Math.max(0,Math.min(1,value*2.3));
  return [
    (43+216*t)*shade,
    (26+170*t*t)*shade,
    (33+100*t*t)*shade
  ].map(value=>Math.round(Math.min(255,value)));
}
function drawMap(){
  for(let i=0;i<b.length;i++){
    const rgb=colors(b[i]), offset=i*4;
    pixels.data.set(rgb,offset);
    pixels.data[offset+3]=255;
  }
  mapCtx.putImageData(pixels,0,0);
  const size=Math.min(width*.87,height*.91);
  box={x:(width-size)/2,y:(height-size)/2,size};
  ctx.imageSmoothingEnabled=false;
  ctx.drawImage(map,box.x,box.y,size,size);
}
const mesh=54;
function drawSurface(){
  const unit=Math.min(width*.43,height*.62)/mesh;
  const vertices=[];
  for(let y=0;y<=mesh;y++){
    const row=[];
    for(let x=0;x<=mesh;x++){
      const concentration=b[(Math.min(N-1,y*2))*N+Math.min(N-1,x*2)];
      row.push({value:concentration,x:width/2+(x-y)*unit,y:height*.16+(x+y)*unit*.51-concentration*unit*21});
    }
    vertices.push(row);
  }
  const corners=[vertices[0][0],vertices[0][mesh],vertices[mesh][mesh],vertices[mesh][0]];
  for(const [j,k,fill] of [[1,2,"#4b2826"],[2,3,"#351e24"]]){
    const p=corners[j],q=corners[k];
    ctx.beginPath();
    ctx.moveTo(p.x,p.y);ctx.lineTo(q.x,q.y);ctx.lineTo(q.x,q.y+12);ctx.lineTo(p.x,p.y+12);
    ctx.closePath();ctx.fillStyle=fill;ctx.fill();
  }
  for(let diagonal=0;diagonal<mesh*2-1;diagonal++){
    for(let x=Math.max(0,diagonal-mesh+1);x<=Math.min(diagonal,mesh-1);x++){
      const y=diagonal-x;
      const p=vertices[y][x],q=vertices[y][x+1],r=vertices[y+1][x+1],s=vertices[y+1][x];
      const mean=(p.value+q.value+r.value+s.value)/4;
      const light=1+(s.value-q.value)*1.6;
      ctx.fillStyle="rgb("+colors(mean,light).join(",")+")";
      ctx.beginPath();
      ctx.moveTo(p.x,p.y);ctx.lineTo(q.x,q.y);ctx.lineTo(r.x,r.y);ctx.lineTo(s.x,s.y);ctx.closePath();
      ctx.fill();
      ctx.strokeStyle=ctx.fillStyle;ctx.lineWidth=.65;ctx.stroke();
    }
  }
}
function draw(){
  if(!width||!height)return;
  const gradient=ctx.createRadialGradient(width*.5,height*.47,0,width*.5,height*.47,width*.63);
  gradient.addColorStop(0,"#55312b");gradient.addColorStop(1,"#21191b");
  ctx.fillStyle=gradient;ctx.fillRect(0,0,width,height);
  if($("view").value==="2d")drawMap();
  else drawSurface();
}
new ResizeObserver(()=>{
  const rect=canvas.getBoundingClientRect(), dpr=Math.min(devicePixelRatio||1,2);
  width=rect.width;height=rect.height;
  canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);
  ctx.setTransform(dpr,0,0,dpr,0,0);draw();
}).observe(canvas);
new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;if(visible)draw();}).observe(canvas);
$("view").addEventListener("change",()=>{
  const flat=$("view").value==="2d";
  canvas.classList.toggle("paint",flat);
  $("view-label").textContent=flat?"2D CONCENTRATION MAP":"3D CONCENTRATION SURFACE";
  $("view-note").textContent=flat?"Paint on the map or press Enter on the canvas to add a seed.":"Switch to 2D to paint new seeds.";
  draw();
});
$("pause").addEventListener("click",()=>{running=!running;sync();});
$("restart").addEventListener("click",()=>{reset(0);running=true;sync();});
for(const input of ["feed","kill"]){
  $(input).addEventListener("input",()=>{
    readRates();$("preset-note").textContent="Custom rates applied to the current pattern.";
    buttons.forEach(button=>button.setAttribute("aria-pressed",false));
  });
}
buttons.forEach(button=>button.addEventListener("click",()=>choose(button.dataset.preset)));
function paint(event){
  if($("view").value!=="2d"||!box)return;
  const rect=canvas.getBoundingClientRect();
  const x=Math.floor((event.clientX-rect.left-box.x)*N/box.size);
  const y=Math.floor((event.clientY-rect.top-box.y)*N/box.size);
  if(x<0||x>=N||y<0||y>=N)return;
  plant(x,y);draw();
}
canvas.addEventListener("pointerdown",event=>{
  if(!event.isPrimary||event.button!==0||$("view").value!=="2d")return;
  canvas.setPointerCapture(event.pointerId);paint(event);
});
canvas.addEventListener("pointermove",event=>{if(canvas.hasPointerCapture(event.pointerId))paint(event);});
canvas.addEventListener("keydown",event=>{
  if(event.key==="Enter"&&$("view").value==="2d"){event.preventDefault();plant(N>>1,N>>1);draw();}
});
reduced.addEventListener("change",event=>{if(event.matches){running=false;sync();}});
let last=0;
function frame(now){
  if(now-last>=40){
    const elapsed=Math.min(.09,(now-last)/1000);
    last=now;
    if(running&&visible){
      for(let i=0;i<12;i++)evolve(feed,kill);
      age+=elapsed;
      if($("cycle").checked&&age>=14)choose(names[(names.indexOf(preset)+1)%names.length]);
      else draw();
    }
  }
  requestAnimationFrame(frame);
}
choose("maze",1050);sync();requestAnimationFrame(frame);
