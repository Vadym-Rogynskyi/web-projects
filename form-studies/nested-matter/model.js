const CFG={"color": "#f69d80", "unit": "mm"};
const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d'),range=document.querySelector('input'),auto=document.querySelector('#auto'),orbit=document.querySelector('#orbit');
const PI=Math.PI,ink=CFG.color,soft=ink+'88',reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
let yaw=.62,tilt=.52,spin=!reduced,sweep=false,clock=0,drag=null,last=0,queue=[],scale,cx,cy,step=Number(range.step),v=Number(range.value);
function projection([x,y,z]){const u=x*Math.cos(yaw)-z*Math.sin(yaw),d=x*Math.sin(yaw)+z*Math.cos(yaw);return [cx+u*scale,cy+(d*Math.sin(tilt)-y*Math.cos(tilt))*scale,d*Math.cos(tilt)+y*Math.sin(tilt)]}
function path(points,color,width,fill){const p=points.map(projection);queue.push([p.reduce((s,q)=>s+q[2],0)/p.length,p,color,width,fill])}
function line(a,b,color,width=1){path([a,b],color,width)}
function curve(n,fn,color,width=1){const p=[];for(let i=0;i<=n;i++)p.push(fn(i/n));path(p,color,width)}
function ring(r,y,c,w=1){curve(80,t=>[r*Math.cos(t*2*PI),y,r*Math.sin(t*2*PI)],c,w)}
function face(p,c){path(p,c,1,c.slice(0,7)+'35')}
function box(x,y,z,a,b,c,color){const p=[];for(let i=0;i<8;i++)p.push([x+(i&1?a:-a),y+(i&2?b:-b),z+(i&4?c:-c)]);for(const f of [[0,1,3,2],[4,5,7,6],[0,4,6,2],[1,5,7,3],[0,1,5,4],[2,3,7,6]])face(f.map(i=>p[i]),color)}
function draw(){let w=canvas.clientWidth,h=canvas.clientHeight,dpr=Math.min(devicePixelRatio||1,2);if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)}ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);scale=Math.min(w/78,h/69);cx=w/2;cy=h*.50;queue=[];
for(let k=-32;k<=32;k+=4){line([k,-23,-32],[k,-23,32],'#ffffff12');line([-32,-23,k],[32,-23,k],'#ffffff12')}
for(let r of [24,(20-v)*1.2]){for(let j=-8;j<=8;j++){let a=j*PI/18;curve(55,t=>[r*Math.cos(a)*Math.cos(t*1.5*PI),r*Math.sin(a),r*Math.cos(a)*Math.sin(t*1.5*PI)],r===24?ink:soft)}for(let j=0;j<=15;j++){let a=j*PI/10;curve(35,t=>[r*Math.sin(t*PI)*Math.cos(a),r*Math.cos(t*PI),r*Math.sin(t*PI)*Math.sin(a)],soft)}}
queue.sort((a,b)=>a[0]-b[0]);for(const [,p,col,weight,fill] of queue){ctx.beginPath();p.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));if(fill){ctx.closePath();ctx.fillStyle=fill;ctx.fill()}ctx.strokeStyle=col;ctx.lineWidth=weight;ctx.stroke()}}
function measure(v){return 4*Math.PI*(8000-(20-v)**3)/3000}
function refresh(){v=Number(range.value);document.querySelector('#setting').textContent=v+' '+CFG.unit;document.querySelector('#result').textContent=new Intl.NumberFormat('en-US',{maximumFractionDigits:2}).format(measure(v));renderComparison(v);draw()}
function states(){auto.textContent=sweep?'Pause sweep':'Sweep settings';orbit.textContent=spin?'Pause orbit':'Orbit model';auto.setAttribute('aria-pressed',sweep);orbit.setAttribute('aria-pressed',spin)}
function animate(ts){if(!document.hidden && ts-last>=48){const dt=Math.min(0.1,(ts-last)/1000);last=ts;if(spin)yaw+=dt*.18;if(sweep){clock+=dt;if(clock>=.7){clock=0;range.value=v+step>Number(range.max)+1e-8?range.min:Math.round((v+step)*100)/100;refresh()}}if(spin)draw()}requestAnimationFrame(animate)}
range.oninput=()=>{sweep=false;states();refresh()};auto.onclick=()=>{sweep=!sweep;states()};orbit.onclick=()=>{spin=!spin;states()};document.querySelector('#turn').onclick=()=>{yaw+=PI/6;draw()};
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY];spin=false;states()};canvas.onpointermove=e=>{if(!drag)return;yaw+=(e.clientX-drag[0])*.009;tilt=Math.max(-1.1,Math.min(1.2,tilt+(e.clientY-drag[1])*.009));drag=[e.clientX,e.clientY];draw()};canvas.onpointerup=canvas.onpointercancel=()=>drag=null;
new ResizeObserver(draw).observe(canvas);states();refresh();requestAnimationFrame(animate);
