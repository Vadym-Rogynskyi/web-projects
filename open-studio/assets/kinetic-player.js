const $=s=>document.querySelector(s),cv=$('canvas'),ctx=cv.getContext('2d');
const a=$('#a'),b=$('#b'),play=$('#play'),guide=$('#guide'),speed=$('#speed');
let yaw=.68,pitch=.36,zoom=1.08,time=.85,run=!matchMedia('(prefers-reduced-motion: reduce)').matches,auto=false,elapsed=0,last=0,drag=null,dirty=true,chosen=-1;
const draw=()=>{let w=cv.clientWidth,h=cv.clientHeight,d=Math.min(devicePixelRatio||1,2),dw=Math.round(w*d),dh=Math.round(h*d);if(!dw||!dh)return;if(cv.width!==dw||cv.height!==dh){cv.width=dw;cv.height=dh}
 ctx.setTransform(d,0,0,d,0,0);let bg=ctx.createLinearGradient(0,0,w,h);bg.addColorStop(0,'#202d3a');bg.addColorStop(.65,'#101f2a');bg.addColorStop(1,'#0e1820');ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
 ctx.fillStyle='#7396a13a';for(let i=12;i<w;i+=24)for(let j=12;j<h;j+=24)ctx.fillRect(i,j,1,1);
 let scale=Math.min(w/760,h/445);ctx.translate(w/2-400*scale,h/2-234*scale);ctx.scale(scale,scale);
 let faces=facets(mesh(LAB.point,+a.value,+b.value,time,48,32),48,32,yaw,pitch,zoom,LAB.hue);
 for(let f of faces){ctx.beginPath();f.pts.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath();ctx.fillStyle=f.color;ctx.fill();ctx.strokeStyle=f.edge?'rgba(17,40,48,0.45)':f.color;ctx.lineWidth=f.edge?.7:.65;ctx.stroke()}
 dirty=false;};
function buttons(){play.textContent=run?'Pause motion':'Play motion';guide.textContent=auto?'Stop guided tour':'Start guided tour';guide.setAttribute('aria-pressed',String(auto));play.setAttribute('aria-pressed',String(run));[...document.querySelectorAll('.preset')].forEach((el,i)=>el.setAttribute('aria-pressed',String(i===chosen)));}
function update(){[a,b].forEach(el=>$('#v'+el.id).textContent=el.value);dirty=true;buttons()}
function preset(i){chosen=i;a.value=LAB.presets[i][1];b.value=LAB.presets[i][2];$('#scene').textContent=LAB.presets[i][0];elapsed=0;update()}
function manual(){chosen=-1;auto=false;$('#scene').textContent='Custom configuration';update()}
[a,b].forEach(el=>el.oninput=manual);document.querySelectorAll('.preset').forEach((el,i)=>el.onclick=()=>{auto=false;preset(i)});
play.onclick=()=>{run=!run;if(!run)auto=false;buttons()};guide.onclick=()=>{auto=!auto;if(auto){run=true;preset(0)}buttons()};
function angle(dy,dp){yaw+=dy;pitch=Math.max(-1.53,Math.min(1.53,pitch+dp));dirty=true}
cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY]};cv.onpointermove=e=>{if(drag){angle((e.clientX-drag[0])*.009,(e.clientY-drag[1])*.008);drag=[e.clientX,e.clientY]}};cv.onpointerup=cv.onpointercancel=()=>drag=null;
cv.onkeydown=e=>{let moves={ArrowLeft:[-.14,0],ArrowRight:[.14,0],ArrowUp:[0,.12],ArrowDown:[0,-.12]};if(moves[e.key]){e.preventDefault();angle(...moves[e.key])}};
$('#view').onchange=e=>{[yaw,pitch]=[[.68,.36],[0,1.5],[0,0]][Number(e.target.value)];dirty=true};
$('#zoom').oninput=e=>{zoom=+e.target.value;dirty=true};
$('#reset').onclick=()=>{auto=false;time=.85;yaw=.68;pitch=.36;zoom=1.08;$('#zoom').value=zoom;$('#view').value='0';speed.value='1';chosen=-1;a.value=a.defaultValue;b.value=b.defaultValue;$('#scene').textContent='Opening configuration';run=!matchMedia('(prefers-reduced-motion: reduce)').matches;update()};
function frame(now){if(now-last>33||dirty){let dt=Math.min(.12,(now-last)/1000);last=now;if(run&&!document.hidden){time+=dt*Number(speed.value);if(!drag)yaw+=dt*.14*Number(speed.value);if(auto){elapsed+=dt;if(elapsed>=7)preset((chosen+1)%3)}dirty=true}if(dirty)draw()}requestAnimationFrame(frame)}
window.addEventListener('resize',()=>dirty=true);update();requestAnimationFrame(frame);
