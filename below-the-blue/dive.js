"use strict";
const $ = selector => document.querySelector(selector);
const canvas = $("#ocean");
const ctx = canvas.getContext("2d");
const motion = matchMedia("(prefers-reduced-motion: reduce)");
const depthSlider = $("#range");
const auto = $("#auto");
const buttons = [...document.querySelectorAll("[data-depth]")];
const layers = [
  {from:0,to:200,name:"Sunlight",term:"Epipelagic",title:"Life runs on light.",text:"In the upper ocean, sunlight can support photosynthesis. Microscopic phytoplankton turn that light into energy that feeds much of the marine food web."},
  {from:200,to:1000,name:"Twilight",term:"Mesopelagic",title:"The ocean moves after dark.",text:"Many fish and other animals migrate toward the surface to feed at night, then descend again to reduce their chances of being seen by predators."},
  {from:1000,to:4000,name:"Midnight",term:"Bathypelagic",title:"Life makes its own light.",text:"Sunlight is effectively absent here. Some animals use bioluminescence as a lure, a signal, or a defense."},
  {from:4000,to:6000,name:"Abyssal",term:"Abyssopelagic",title:"Food falls from above.",text:"Sinking organic matter, often called marine snow, carries food from shallower water into the deep ocean."},
  {from:6000,to:11000,name:"Hadal",term:"Hadalpelagic",title:"The ocean floor folds into trenches.",text:"Hadal habitats occupy deep ocean trenches. At 10,000 meters, pressure is roughly 1,000 times atmospheric pressure at sea level."}
];
const tau = 2*Math.PI;
const meterFormat = new Intl.NumberFormat("en-US");
const state = {depth:0, progress:0, active:false, time:0, yaw:0, pitch:0, layer:-1};
let width = 0, height = 0;
let seed = 81349;
function random() {
  seed = (Math.imul(seed,1664525)+1013904223) >>> 0;
  return seed / 4294967296;
}
const motes = Array.from({length:540},() => ({
  x:(random()-.5)*46, y:(random()-.5)*29, z:1+random()*39, size:.35+random()*1.3, phase:random()*tau
}));
const fish = Array.from({length:46},() => ({
  x:(random()-.5)*19, y:(random()-.5)*6, z:7+random()*19, size:.45+random()*.8, phase:random()*tau
}));
const clamp = (value,min,max) => Math.max(min,Math.min(max,value));
function project(x,y,z) {
  const shiftedX = x-state.yaw*z;
  const shiftedY = y-state.pitch*z;
  const scale = Math.min(width*.72,height*.85)/z;
  return {x:width*(width > 620 ? .68 : .57)+shiftedX*scale,y:height*.48+shiftedY*scale,scale};
}
function beam(x,light,phase) {
  const t = state.time;
  const origin = x + Math.sin(t*.25+phase)*width*.029;
  const gradient = ctx.createLinearGradient(0,0,0,height*.82);
  gradient.addColorStop(0,"rgba(169,255,236,"+light+")");
  gradient.addColorStop(.55,"rgba(72,217,207,"+(light*.24)+")");
  gradient.addColorStop(1,"rgba(72,217,207,0)");
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.moveTo(origin-width*.008,0);
  ctx.lineTo(origin+width*.014,0);
  ctx.lineTo(origin-width*.10,height*.91);
  ctx.lineTo(origin-width*.24,height*.91);
  ctx.closePath();
  ctx.fill();
}
function waveSurface(sun) {
  ctx.save();
  ctx.lineWidth = 1;
  for (let row = 0; row < 19; row++) {
    ctx.strokeStyle = "rgba(149,255,233,"+(sun*.21*(1-row/19))+")";
    ctx.beginPath();
    for(let x=0; x<=width+12; x+=12) {
      const y = row*4 + Math.sin(x*.016+row*.41+state.time*.45)*8 + Math.sin(x*.043-row*.5+state.time*.24)*2.5;
      if (x === 0) ctx.moveTo(x,y);
      else ctx.lineTo(x,y);
    }
    ctx.stroke();
  }
  ctx.restore();
}
function drawFish(sun) {
  if (sun < .055) return;
  for (const body of fish) {
    const drift = Math.sin(state.time*.28+body.phase)*.7;
    const p = project(body.x+drift,body.y+Math.cos(state.time*.36+body.phase)*.26,body.z);
    const size = p.scale*body.size*.28;
    ctx.save();
    ctx.translate(p.x,p.y);
    ctx.rotate(-.23 + Math.sin(body.phase)*.16);
    ctx.fillStyle = "rgba(3,20,29,"+clamp(sun*.9,0,.77)+")";
    ctx.beginPath();
    ctx.moveTo(size,0);
    ctx.quadraticCurveTo(0,-size*.55,-size*.76,0);
    ctx.lineTo(-size*1.22,-size*.39);
    ctx.lineTo(-size*1.12,size*.37);
    ctx.lineTo(-size*.76,0);
    ctx.quadraticCurveTo(0,size*.48,size,0);
    ctx.fill();
    ctx.restore();
  }
}
function drawRay(opacity) {
  if (opacity < .02) return;
  const time = state.time;
  const p = project(.1+Math.sin(time*.23)*1.35,.1+Math.cos(time*.3)*.4,11);
  const s = p.scale*(width < 620 ? 5.4 : 6.8);
  const flap = Math.sin(time*1.45)*.1;
  ctx.save();
  ctx.translate(p.x,p.y+(width < 620 ? 78 : 8));
  ctx.rotate(-.18+Math.sin(time*.34)*.11);
  ctx.scale(s,s);
  ctx.globalAlpha = opacity;
  const skin = ctx.createLinearGradient(0,-.3,0,.35);
  skin.addColorStop(0,"#428991");
  skin.addColorStop(.38,"#123743");
  skin.addColorStop(1,"#03151f");
  ctx.fillStyle = skin;
  ctx.strokeStyle = "#69c8c780";
  ctx.lineWidth = .0025;
  ctx.beginPath();
  ctx.moveTo(0,-.19);
  ctx.bezierCurveTo(-.13,-.16,-.36,-.14+flap,-.57,-.34+flap);
  ctx.bezierCurveTo(-.53,-.10,-.32,.15,-.08,.17);
  ctx.quadraticCurveTo(-.035,.22,0,.25);
  ctx.quadraticCurveTo(.035,.22,.08,.17);
  ctx.bezierCurveTo(.32,.15,.53,-.10,.57,-.34-flap);
  ctx.bezierCurveTo(.36,-.14-flap,.13,-.16,0,-.19);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = "#0b333f";
  ctx.lineWidth = .012;
  ctx.beginPath();
  ctx.moveTo(0,.22);
  ctx.quadraticCurveTo(-.012,.43,-.16+Math.sin(time)*.033,.61);
  ctx.stroke();
  ctx.strokeStyle = "#64b8b94d";
  ctx.lineWidth = .0025;
  for (const sign of [-1,1]) {
    for (let line=0;line<6;line++) {
      const fraction = line/6;
      ctx.beginPath();
      ctx.moveTo(sign*.07,-.09+fraction*.034);
      ctx.quadraticCurveTo(sign*(.24+fraction*.035),.025+fraction*.12,sign*(.53-fraction*.17),-.25+fraction*.27-sign*flap*.6);
      ctx.stroke();
    }
  }
  ctx.restore();
}
function drawJelly(x,y,z,opacity,phase) {
  if (opacity < .02) return;
  const time = state.time;
  const p = project(x+Math.sin(time*.3+phase)*.62,y+Math.cos(time*.42+phase)*.32,z);
  const size = p.scale*1.65;
  const pulse = .91+Math.sin(time*1.4+phase)*.09;
  ctx.save();
  ctx.translate(p.x,p.y+(width < 620 ? 72 : 0));
  ctx.globalAlpha = opacity;
  const glow = ctx.createRadialGradient(0,0,0,0,0,size);
  glow.addColorStop(0,"#a3f8ef9c");
  glow.addColorStop(.47,"#5ca8e939");
  glow.addColorStop(1,"#5ca8e900");
  ctx.fillStyle = glow;
  ctx.fillRect(-size,-size,size*2,size*2);
  ctx.strokeStyle = "#a5ffecbd";
  ctx.fillStyle = "#4bb6b554";
  ctx.lineWidth = 1.15;
  ctx.beginPath();
  ctx.ellipse(0,0,size*.57*pulse,size*.38,0,Math.PI,tau);
  ctx.quadraticCurveTo(0,size*.35,-size*.57*pulse,0);
  ctx.fill();
  ctx.stroke();
  for(let i=-4;i<=4;i++) {
    ctx.beginPath();
    ctx.moveTo(i*size*.1,size*.08);
    ctx.bezierCurveTo((i*.09-.18)*size,size*.55,(i*.12+.22)*size,size*.8,(i*.12+Math.sin(time*1.16+i)*.17)*size,size*(.91+Math.cos(i)*.29));
    ctx.strokeStyle = "rgba(127,234,233,"+(.52-Math.abs(i)*.063)+")";
    ctx.stroke();
  }
  ctx.restore();
}
function drawTrench(strength) {
  if (strength < .02) return;
  ctx.save();
  ctx.globalAlpha = strength;
  for (let side of [-1,1]) {
    for (let row=31;row>=0;row--) {
      const z = 3+row*1.3;
      ctx.beginPath();
      for (let col=0;col<=20;col++) {
        const x = side*(2.2+col*.7);
        const y = 3.7-Math.pow(col/20,1.25)*(5.5+Math.sin(z*.25)*2)-Math.sin(z*.77+x)*.36;
        const p = project(x,y,z);
        if (col === 0) ctx.moveTo(p.x,p.y);
        else ctx.lineTo(p.x,p.y);
      }
      ctx.strokeStyle = "rgba(112,157,204,"+(.07+(1-row/32)*.16)+")";
      ctx.stroke();
    }
  }
  ctx.restore();
}
function draw() {
  if (!width || !height) return;
  const sun = Math.exp(-state.depth/410);
  const abyss = clamp((state.depth-3200)/3800,0,1);
  const field = ctx.createRadialGradient(width*.7,0,0,width*.62,height*.18,width*.87);
  field.addColorStop(0,"rgb("+Math.round(7+38*sun)+","+Math.round(19+112*sun)+","+Math.round(34+105*sun)+")");
  field.addColorStop(.56,"rgb("+Math.round(4+6*sun)+","+Math.round(14+42*sun)+","+Math.round(26+49*sun)+")");
  field.addColorStop(1,"#030811");
  ctx.fillStyle = field;
  ctx.fillRect(0,0,width,height);
  for (let i=0;i<7;i++) beam(width*(.34+i*.117),sun*(.09+(i%3)*.047),i);
  waveSurface(sun);
  drawTrench(abyss);
  drawFish(sun);
  drawRay(clamp(1-state.depth/420,0,1));
  const jelly = clamp(state.depth/350,0,1)*clamp(1-(state.depth-1050)/3200,0,1);
  drawJelly(1,-.8,9,jelly,0);
  drawJelly(5.4,1.05,15,jelly*.66,2);
  drawJelly(-2,-1.8,19,jelly*.48,4);
  for (const mote of motes) {
    const y = ((mote.y+15+state.time*(.15+.08*abyss))%30)-15;
    const p = project(mote.x+Math.sin(state.time*.42+mote.phase)*.21,y,mote.z);
    if (p.x<0 || p.x>width || p.y<0 || p.y>height) continue;
    const alpha = (.18+.37*sun)*(1-mote.z/45);
    ctx.fillStyle = "rgba(172,233,233,"+alpha+")";
    ctx.beginPath();
    ctx.arc(p.x,p.y,mote.size*(1.35-mote.z/47),0,tau);
    ctx.fill();
  }
}
function setDepth(value) {
  state.depth = clamp(Math.round(value),0,11000);
  const index = layers.findLastIndex(layer => state.depth >= layer.from);
  const layer = layers[index];
  depthSlider.value = state.depth;
  depthSlider.setAttribute("aria-valuetext",meterFormat.format(state.depth)+" meters, "+layer.name+" zone");
  $("#depth-number").textContent = meterFormat.format(state.depth);
  if(index !== state.layer) {
    state.layer = index;
    $("#zone").textContent = layer.name+" zone";
    $("#scientific").textContent = layer.term.toUpperCase();
    $("#headline").textContent = layer.title;
    $("#detail").textContent = layer.text;
    buttons.forEach((button,i) => button.setAttribute("aria-pressed",i === index));
  }
}
function setAuto(active) {
  state.active = active;
  auto.textContent = active ? "Pause auto dive" : state.depth === 11000 ? "Replay auto dive" : "Start auto dive";
  auto.setAttribute("aria-pressed",active);
}
function pilot(value) {
  setDepth(value);
  setAuto(false);
  draw();
}
const secondsPerZone = 8;
auto.addEventListener("click",() => {
  if(state.active) {setAuto(false);return;}
  if(state.depth === 11000) setDepth(0);
  const layer = layers[state.layer];
  state.progress = secondsPerZone*(state.layer+(state.depth-layer.from)/(layer.to-layer.from));
  setAuto(true);
});
$("#surface").addEventListener("click",() => {
  state.yaw = state.pitch = 0;
  pilot(0);
});
depthSlider.addEventListener("input",() => pilot(Number(depthSlider.value)));
buttons.forEach(button => button.addEventListener("click",() => pilot(Number(button.dataset.depth))));
new ResizeObserver(() => {
  const rect = canvas.getBoundingClientRect();
  width = rect.width;
  height = rect.height;
  const dpr = Math.min(devicePixelRatio||1,2);
  canvas.width = Math.round(width*dpr);
  canvas.height = Math.round(height*dpr);
  ctx.setTransform(dpr,0,0,dpr,0,0);
  draw();
}).observe(canvas);
let drag;
function look(dx,dy) {
  state.yaw = clamp(state.yaw+dx,-.6,.6);
  state.pitch = clamp(state.pitch+dy,-.35,.35);
  draw();
}
canvas.addEventListener("pointerdown",event => {
  if (!event.isPrimary || event.button !== 0) return;
  drag = {x:event.clientX,y:event.clientY};
  canvas.setPointerCapture(event.pointerId);
});
canvas.addEventListener("pointermove",event => {
  if (!drag || !event.isPrimary) return;
  look((drag.x-event.clientX)/width,(drag.y-event.clientY)/height);
  drag = {x:event.clientX,y:event.clientY};
});
canvas.addEventListener("lostpointercapture",() => {drag = undefined;});
canvas.addEventListener("keydown",event => {
  const vectors = {ArrowLeft:[-.05,0],ArrowRight:[.05,0],ArrowUp:[0,-.05],ArrowDown:[0,.05]};
  if(!Object.hasOwn(vectors,event.key)) return;
  event.preventDefault();
  look(...vectors[event.key]);
});
let last = 0;
let visible = true;
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  if (visible) draw();
}).observe(canvas);
let speed = 1;
$("#speed").addEventListener("change",event => {speed = Number(event.target.value);});
function animate(now) {
  const dt = (now-last)/1000;
  if (dt >= 1/32) {
    last = now;
    if (state.active) {
      state.progress = Math.min(secondsPerZone*layers.length,state.progress+Math.min(dt,.1)*speed);
      const step = state.progress/secondsPerZone;
      const i = Math.min(layers.length-1,Math.floor(step));
      const layer = layers[i];
      setDepth(layer.from+(layer.to-layer.from)*(step-i));
      if (state.progress === secondsPerZone*layers.length) setAuto(false);
    }
    if (!motion.matches) state.time += Math.min(dt,.1);
    if (visible && (!motion.matches || state.active || state.depth === 11000 && lastDrawnDepth !== 11000)) draw();
    lastDrawnDepth = state.depth;
  }
  requestAnimationFrame(animate);
}
motion.addEventListener("change",() => draw());
let lastDrawnDepth = 0;
setDepth(0);
requestAnimationFrame(animate);
