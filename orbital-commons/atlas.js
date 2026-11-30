"use strict";
const canvas = document.querySelector("#space");
const ctx = canvas.getContext("2d");
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
const tau = Math.PI * 2;
const colors = {active:"#91f4cf",rocket:"#8ab3ff",fragment:"#ffbd84"};
const regions = {
  leo:{count:240, low:350, high:1500, color:"127, 244, 208", label:"Low Earth orbit · samples at 350–1,500 km"},
  meo:{count:80, low:8000, high:24000, color:"132, 173, 255", label:"Medium Earth orbit · samples at 8,000–24,000 km"},
  geo:{count:40, low:35786, high:35786, color:"255, 187, 132", label:"Geostationary orbit · 35,786 km"}
};
const defaults = {yaw:-0.3, pitch:0.31, zoom:1};
const state = {...defaults, region:"all", running:!reduceMotion.matches, speed:1, time:0};
let seed = 87193;
function random() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
}
const stars = Array.from({length:400}, () => [random(), random(), random()]);
const paths = [];
const objects = [];
for (const [region, config] of Object.entries(regions)) {
  const pathCount = region === "geo" ? 1 : region === "leo" ? 11 : 6;
  for (let index = 0; index < pathCount; index++) {
    const altitude = config.low + (config.high - config.low) * ((index + 0.5) / pathCount);
    const distance = 1 + 1.18 * Math.log1p(altitude / 400) / Math.log1p(35786 / 400);
    paths.push({region, distance, altitude, node:index * 2.39996, tilt:region === "geo" ? 0 : 0.18 + random() * 1.45});
  }
  const group = paths.filter(path => path.region === region);
  for (let index = 0; index < config.count; index++) {
    const path = group[index % group.length];
    const classification = random();
    objects.push({
      path, phase:random() * tau,
      type:classification < .40 ? "active" : classification < .56 ? "rocket" : "fragment",
      angularSpeed:Math.sqrt(398600.44 / (6371 + path.altitude) ** 3) * 180,
      size:0.75 + random() * 1.2
    });
  }
}
// Generalized coastline outlines in longitude and latitude for the stylized globe.
const land = [
 [[-168,65],[-159,59],[-143,59],[-132,54],[-125,49],[-124,40],[-117,32],[-105,22],[-97,19],[-90,21],[-85,17],[-81,9],[-75,8],[-79,13],[-87,16],[-88,22],[-96,23],[-97,28],[-89,30],[-84,29],[-81,25],[-80,33],[-75,39],[-69,44],[-59,47],[-63,54],[-77,55],[-82,62],[-95,67],[-106,69],[-119,72],[-139,69],[-157,71],[-168,68]],
 [[-81,10],[-74,12],[-62,10],[-52,5],[-49,0],[-35,-6],[-38,-14],[-43,-23],[-51,-29],[-57,-38],[-65,-44],[-67,-55],[-74,-52],[-73,-43],[-73,-34],[-70,-19],[-77,-11],[-81,-4]],
 [[-73,77],[-61,81],[-35,83],[-20,76],[-25,69],[-40,63],[-48,60],[-54,66],[-60,75]],
 [[-17,36],[-8,35],[1,37],[10,36],[15,32],[25,31],[33,31],[36,24],[43,12],[51,11],[47,3],[41,-4],[40,-13],[34,-20],[32,-28],[26,-34],[17,-35],[12,-23],[12,-14],[8,-6],[9,3],[0,5],[-8,5],[-16,12],[-17,22]],
 [[-10,36],[-9,43],[-1,44],[4,49],[9,55],[18,61],[19,69],[30,71],[41,67],[47,67],[54,72],[73,73],[89,76],[111,74],[126,72],[146,72],[164,68],[180,66],[170,59],[159,60],[155,53],[143,50],[139,45],[130,41],[123,39],[121,31],[115,22],[109,20],[108,13],[103,6],[99,8],[95,17],[89,22],[83,20],[78,9],[74,13],[69,23],[64,25],[58,24],[53,15],[44,12],[42,16],[37,26],[35,31],[31,38],[26,41],[22,39],[16,41],[14,45],[9,44],[6,42],[1,43],[-2,37]],
 [[-10,50],[-5,50],[1,53],[-2,58],[-6,56]],
 [[112,-22],[115,-34],[124,-35],[131,-32],[141,-39],[151,-37],[154,-28],[149,-20],[145,-15],[142,-11],[138,-17],[131,-12],[124,-15],[121,-19]],
 [[47,-13],[50,-15],[49,-23],[45,-26],[44,-20]],
 [[130,32],[136,35],[142,40],[145,44],[140,43],[137,37]],
 [[95,5],[104,0],[106,-6],[114,-8],[120,-8],[119,-11],[107,-8],[100,-4]],
 [[108,6],[116,8],[119,2],[116,-4],[111,-3]],
 [[130,-2],[141,-3],[151,-6],[148,-10],[141,-8],[135,-5]],
 [[-180,-75],[-140,-76],[-110,-72],[-76,-71],[-60,-62],[-58,-70],[-30,-78],[3,-72],[39,-69],[70,-67],[110,-66],[142,-68],[163,-74],[180,-75],[180,-90],[-180,-90]]
];
const map = document.createElement("canvas");
map.width = 720;
map.height = 360;
const mapCtx = map.getContext("2d");
for (const polygon of land) {
  mapCtx.beginPath();
  for (const [lon,lat] of polygon) mapCtx.lineTo((lon + 180) * 2, (90 - lat) * 2);
  mapCtx.closePath();
  mapCtx.fill();
  mapCtx.stroke();
}
const mask = mapCtx.getImageData(0,0,map.width,map.height).data;
const planet = document.createElement("canvas");
const resolution = 280;
planet.width = planet.height = resolution;
const planetCtx = planet.getContext("2d");
const pixels = planetCtx.createImageData(resolution,resolution);
const surface = [];
for (let y = 0; y < resolution; y++) {
  for (let x = 0; x < resolution; x++) {
    const u = (x + .5) / (resolution / 2) - 1;
    const v = 1 - (y + .5) / (resolution / 2);
    if (u*u + v*v >= 1) continue;
    const z = Math.sqrt(1-u*u-v*v);
    const light = Math.max(.045, -.52*u + .64*v + .57*z);
    surface.push({u,v,z,light, rim:(1-z)**3, grain:random() * 5, offset:4 * (y * resolution + x)});
  }
}
let globeKey = "";
function paintPlanet(rotation, pitch) {
  const key = rotation.toFixed(3) + "/" + pitch.toFixed(3);
  if (key === globeKey) return;
  globeKey = key;
  const sin = Math.sin(pitch), cos = Math.cos(pitch);
  for (const {u,v,z,light,rim,grain,offset} of surface) {
    const latitude = Math.asin(v*cos + z*sin);
    const longitude = Math.atan2(u,z*cos-v*sin) + rotation;
    const tx = ((Math.floor((longitude / tau + .5) * 720) % 720) + 720) % 720;
    const ty = Math.min(359,Math.floor((.5 - latitude / Math.PI) * 360));
    const terrain = mask[(ty*720+tx)*4+3] / 255;
    const grid = (tx % 60 <= 1 || ty % 30 === 0) ? 8 : 0;
    const haze = Math.max(0, Math.sin(longitude*9 + 3*Math.sin(latitude*20)) * Math.cos(latitude*13+longitude*3) - .41) * 14;
    pixels.data[offset] = 5 + (24 + terrain*63 + grid + haze + grain)*light + rim*20;
    pixels.data[offset+1] = 12 + (56 + terrain*111 + grid + haze + grain)*light + rim*60;
    pixels.data[offset+2] = 25 + (98 + terrain*70 + grid + haze + grain)*light + rim*88;
    pixels.data[offset+3] = 255;
  }
  planetCtx.putImageData(pixels,0,0);
}
let width, height, cx, cy, radius;
let visibleObjects = [];
let visiblePaths = [];
function project(path, angle, camera) {
  const x = path.distance * Math.cos(angle);
  const sine = path.distance * Math.sin(angle);
  const y = sine * Math.sin(path.tilt);
  const z = sine * Math.cos(path.tilt);
  const node = path.node + state.yaw;
  const rx = x*Math.cos(node) + z*Math.sin(node);
  const rz = z*Math.cos(node) - x*Math.sin(node);
  return {
    x:cx + rx*radius,
    y:cy - (y*camera.cos - rz*camera.sin)*radius,
    z:y*camera.sin + rz*camera.cos
  };
}
function drawPath(points, path, front) {
  ctx.beginPath();
  for (let i = 1; i < points.length; i++) {
    const a = points[i-1], b = points[i];
    if ((a.z+b.z >= 0) !== front) continue;
    ctx.moveTo(a.x,a.y);
    ctx.lineTo(b.x,b.y);
  }
  ctx.strokeStyle = "rgba(" + regions[path.region].color + "," + (front ? .29 : .13) + ")";
  ctx.stroke();
}
function drawObjects(positions, front) {
  for (const {object,point} of positions) {
    if ((point.z >= 0) !== front) continue;
    ctx.globalAlpha = front ? .94 : .42;
    ctx.fillStyle = colors[object.type];
    ctx.beginPath();
    ctx.arc(point.x,point.y,object.size,0,tau);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}
function draw() {
  if (!width || !height) return;
  ctx.clearRect(0,0,width,height);
  for (const [x,y,l] of stars) {
    ctx.fillStyle = "rgba(183,212,245," + (.13 + l*.45) + ")";
    ctx.fillRect(x*width,y*height,l > .97 ? 2 : 1,1);
  }
  const mobile = width <= 680;
  cx = width * (mobile ? .5 : .71);
  cy = height * (mobile ? .46 : .48);
  radius = Math.min(width*(mobile ? .235 : .171),height*.335) * state.zoom;
  const halo = ctx.createRadialGradient(cx,cy,radius*.94,cx,cy,radius*1.24);
  halo.addColorStop(0,"#577ef25e");
  halo.addColorStop(.29,"#56a7ff48");
  halo.addColorStop(1,"#2788ff00");
  ctx.fillStyle = halo;
  ctx.fillRect(cx-radius*1.25,cy-radius*1.25,radius*2.5,radius*2.5);
  const camera = {sin:Math.sin(state.pitch), cos:Math.cos(state.pitch)};
  const tracks = visiblePaths.map(path => ({path,points:Array.from({length:97},(_,i) => project(path,tau*i/96,camera))}));
  const positions = visibleObjects.map(object => ({object,point:project(object.path,object.phase + state.time*object.angularSpeed,camera)}));
  ctx.lineWidth = 1;
  tracks.forEach(({path,points}) => drawPath(points,path,false));
  drawObjects(positions,false);
  paintPlanet(-.7 - state.yaw - state.time*.0131,state.pitch);
  ctx.drawImage(planet,cx-radius,cy-radius,radius*2,radius*2);
  tracks.forEach(({path,points}) => drawPath(points,path,true));
  drawObjects(positions,true);
}
function updateFilters(region = state.region) {
  state.region = region;
  const types = new Set(Array.from(document.querySelectorAll(".legend input:checked"), input => input.value));
  visiblePaths = paths.filter(path => region === "all" || path.region === region);
  visibleObjects = objects.filter(object => visiblePaths.includes(object.path) && types.has(object.type));
  for (const button of document.querySelectorAll("[data-region]")) {
    button.setAttribute("aria-pressed",button.dataset.region === region);
  }
  document.querySelector("#count").textContent = visibleObjects.length + " of " + objects.length + " simulated objects visible";
  document.querySelector("#region-note").textContent = regions[region]?.label ?? "All three orbital regions";
  draw();
}
const toggle = document.querySelector("#toggle");
function updatePlayback() {
  toggle.textContent = state.running ? "Pause" : "Play";
  const status = document.querySelector("#status");
  status.classList.toggle("paused",!state.running);
  status.lastChild.textContent = state.running ? " Running" : " Paused";
}
toggle.addEventListener("click",() => {state.running = !state.running; updatePlayback();});
document.querySelector("#speed").addEventListener("change",event => {state.speed = Number(event.target.value);});
document.querySelector("#reset").addEventListener("click",() => {Object.assign(state,defaults);draw();});
document.querySelector("#regions").addEventListener("click",event => {
  const region = event.target.dataset.region;
  if (region) updateFilters(region);
});
document.querySelector(".legend").addEventListener("change",() => updateFilters());
for (const button of document.querySelectorAll("[data-jump]")) {
  button.addEventListener("click",() => {
    updateFilters(button.dataset.jump);
    canvas.focus({preventScroll:true});
    document.querySelector("#atlas").scrollIntoView();
  });
}
new ResizeObserver(() => {
  ({width,height} = canvas.getBoundingClientRect());
  const dpr = Math.min(devicePixelRatio || 1,2);
  canvas.width = Math.round(width*dpr);
  canvas.height = Math.round(height*dpr);
  ctx.setTransform(dpr,0,0,dpr,0,0);
  draw();
}).observe(canvas);
function rotate(dx,dy) {
  state.yaw += dx;
  state.pitch = Math.max(-1.45,Math.min(1.45,state.pitch+dy));
  draw();
}
function zoom(factor) {
  state.zoom = Math.max(.62,Math.min(1.65,state.zoom*factor));
  draw();
}
let pointer;
canvas.tabIndex = 0;
canvas.addEventListener("pointerdown",event => {
  if (!event.isPrimary || event.button !== 0) return;
  pointer = {x:event.clientX,y:event.clientY,id:event.pointerId};
  canvas.setPointerCapture(event.pointerId);
});
canvas.addEventListener("pointermove",event => {
  if (pointer?.id !== event.pointerId) return;
  rotate((event.clientX-pointer.x)*.009,(event.clientY-pointer.y)*.008);
  pointer.x = event.clientX;
  pointer.y = event.clientY;
});
canvas.addEventListener("lostpointercapture",() => {pointer = undefined;});
canvas.addEventListener("wheel",event => {
  if (document.activeElement !== canvas && !event.shiftKey) return;
  event.preventDefault();
  zoom(event.deltaY > 0 ? .94 : 1.065);
},{passive:false});
canvas.addEventListener("keydown",event => {
  const actions = {ArrowLeft:() => rotate(-.13,0),ArrowRight:() => rotate(.13,0),ArrowUp:() => rotate(0,-.11),ArrowDown:() => rotate(0,.11),"+":() => zoom(1.1),"=":() => zoom(1.1),"-":() => zoom(.91)};
  if (!Object.hasOwn(actions,event.key)) return;
  event.preventDefault();
  actions[event.key]();
});
reduceMotion.addEventListener("change",event => {if(event.matches){state.running = false; updatePlayback();}});
let onScreen = true;
new IntersectionObserver(([entry]) => {onScreen = entry.isIntersecting;}).observe(canvas);
let lastFrame = 0;
function animate(now) {
  const dt = (now-lastFrame)/1000;
  if (dt >= 1/32) {
    lastFrame = now;
    if (state.running && onScreen) {
      state.time += Math.min(.1,dt)*state.speed;
      draw();
    }
  }
  requestAnimationFrame(animate);
}
updateFilters();
updatePlayback();
requestAnimationFrame(animate);
