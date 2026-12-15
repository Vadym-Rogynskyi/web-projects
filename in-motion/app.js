import {projects} from './catalog.js'
const $=id=>document.getElementById(id)
const p=projects[+document.body.dataset.id],{id,accent,sky,horizon,font,A,B,calc,dark}=p
const icon=(name,size=20)=>'<svg width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+({
grid:'<rect x="3" y="3" width="7" height="7" rx="1.6"/><rect x="14" y="3" width="7" height="7" rx="1.6"/><rect x="3" y="14" width="7" height="7" rx="1.6"/><rect x="14" y="14" width="7" height="7" rx="1.6"/>',
info:'<circle cx="12" cy="12" r="9"/><path d="M12 16v-5m0-3v.1"/>',
pause:'<path d="M8 6v12M16 6v12" stroke-width="4"/>',play:'<path fill="currentColor" d="M6 4l13 8-13 8z"/>',
camera:'<path d="M5 6.5h2l2-3h6l2 3h3q2 0 2 2v9q0 2-2 2H4q-2 0-2-2v-9q0-2 2-2z"/><circle cx="12" cy="13" r="4"/>',
reset:'<path d="M3 4v6h6M3 10a9 9 0 1 1 2.5 9"/>',
next:'<path d="M3 12h17m-6-6 6 6-6 6"/>',back:'<path d="M21 12H4m6-6-6 6 6 6"/>',
close:'<path d="m5 5 14 14M19 5 5 19"/>',sound:'<path d="M3 9h4l5-5v16l-5-5H3zm13 0q3 3 0 6m3-9q6 6 0 12"/>',
drag:'<path d="M4 16c-6-6 5-10 11-7m0 0-3-4m3 4-5 2M20 8c6 6-5 10-11 7m0 0 3 4m-3-4 5-2"/>'
})[name]+'</svg>'
document.body.className=(dark?'dark ':'')+'p'+id
document.body.style.cssText='--accent:'+accent+';--sky:'+sky+';--horizon:'+horizon+';--display:'+font
let paused=matchMedia('(prefers-reduced-motion: reduce)').matches,index=0,state,update,a,b,osc,gain,ctx,sound=false
let inputs=[A,B],next=projects[(id+1)%11],prev=projects[(id+10)%11]
const num=x=>String(x).padStart(2,0)
$('ui').innerHTML=`
<header><a class="logo" href="../"><svg viewBox="0 0 46 32" width="45" aria-hidden="true"><path fill="var(--accent)" d="M0 30 15 2h9L9 30zm14 0L29 2h9L23 30zm14 0 9-17 9 17z"/></svg>In Motion</a>
<nav><button id="info" aria-label="How it works">${icon('info')}<span>How it works</span></button><a href="../" class="all">${icon('grid',17)} All projects</a></nav></header>
<section class="intro"><div class="topic">${p.category}</div><h1>${p.name}<i>.</i></h1><p>${p.intro}</p>
<div class="actions"><button class="primary" id="play"></button><button id="camera">${icon('camera')}<span id="angle"></span></button>${id===5?'<button id="sound" aria-label="Toggle test tone">'+icon('sound')+'</button>':''}</div></section>
<div class="instruments">
<div class="deck">${inputs.map(([label,min,max,step,val,unit],i)=>`<label for="s${i}"><span>${label}</span><strong id="n${i}"></strong><input type="range" id="s${i}" min="${min}" max="${max}" step="${id===5&&i===0?'any':step}" value="${val}"></label>`).join('')}
<div class="reading" id="m0"></div><div class="reading" id="m1"></div>
<button id="reset" aria-label="Reset settings" title="Reset settings">${icon('reset')}</button></div>
<footer><span class="credit">By Vadym Rogynskyi</span><span id="drag">${icon('drag')} Drag to orbit</span><div class="pager"><a href="../${prev.slug}/" aria-label="Previous project, ${prev.name}">${icon('back')}</a><b>${num(id+1)} <em>/ 11</em></b><a href="../${next.slug}/" aria-label="Next project, ${next.name}">${icon('next')}</a></div></footer></div>
<dialog id="notes"><button id="close" aria-label="Close">${icon('close')}</button><div class="topic">${p.name}</div><h2>${p.question}</h2><p>${p.explain}</p><h3>Model assumptions</h3><p>${p.formula}</p><small>Illustrative 3D scene · Geometry and distances are stylized.</small></dialog>`
$('notes').onclick=e=>{if(e.target===$('notes'))$('notes').close()}
$('info').onclick=()=>$('notes').showModal();$('close').onclick=()=>$('notes').close()
function read(){
a=+$('s0').value;b=+$('s1').value
if(id===5)a=Math.round(a*3)/3
inputs.forEach((q,i)=>{let val=i?b:a;$('s'+i).style.setProperty('--pc',100*(val-q[1])/(q[2]-q[1])+'%')
let out=+val.toFixed(2)+' '+q[5];$('n'+i).textContent=out;$('s'+i).setAttribute('aria-valuetext',out)})
calc(a,b).forEach(([label,n,u],i)=>$('m'+i).innerHTML='<span>'+label+'</span><strong>'+n+' <small>'+(u||'')+'</small></strong>')
if(osc)osc.frequency.setTargetAtTime(220*a/(100/3),ctx.currentTime,.02)
}
for(let i of [0,1])$('s'+i).oninput=read
function buttons(){
$('play').innerHTML=icon(paused?'play':'pause',16)+(paused?'Play':'Pause')
$('angle').textContent=p.cameras[index]+' view'
if(gain)gain.gain.setTargetAtTime(sound&&!paused?.048:0,ctx.currentTime,.04)
}
$('play').onclick=()=>{paused=!paused;buttons()}
$('camera').onclick=()=>{index=(index+1)%3;if(state){state.yaw=state.pitch=0;state.view=index;state.zoom=1}buttons()}
$('reset').onclick=()=>{inputs.forEach((q,i)=>$('s'+i).value=q[4]);index=2;$('camera').click();read()}
if(id===5)$('sound').onclick=()=>{if(!osc){ctx=new AudioContext();osc=ctx.createOscillator();gain=ctx.createGain();gain.gain.value=0;osc.connect(gain).connect(ctx.destination);osc.start();read()}
sound=!sound;$('sound').setAttribute('aria-pressed',sound);if(sound)paused=false;buttons()}
read();buttons()
const cv=$('scene')
let tour=new URLSearchParams(location.search).has('tour'),elapsed=0
if(tour){
paused=false;buttons()
let stop=document.createElement('button')
stop.id='tour';stop.textContent='End tour'
stop.onclick=()=>{tour=false;stop.remove();history.replaceState(null,'',location.pathname)}
document.querySelector('.instruments').append(stop)
}
async function start(){
try{
const [engine,art]=await Promise.all([import('./engine.js'),import(id?'./studies.js':'./highline.js')])
state=engine.world(cv,p);update=art.build(state,id)
}catch(e){console.warn(e);document.body.classList.add('preview');$('drag').textContent='Still preview · Enable WebGL for 3D';cv.style.background='url(../'+p.slug+'/view.webp) center / cover';document.querySelector('.actions').hidden=true;
if(tour){let fallback=setInterval(()=>{if(!tour){clearInterval(fallback);return}if($('notes').open||document.hidden)return
elapsed++;$('tour').style.setProperty('--progress',100*elapsed/15+'%')
if(elapsed>=15){clearInterval(fallback);location.replace(id===10?'../':'../'+next.slug+'/?tour=1')}},1000)}
return}
addEventListener('resize',state.resize)
let pt
cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);pt=[e.clientX,e.clientY]}
cv.onlostpointercapture=()=>pt=null
cv.onpointermove=e=>{if(!pt)return
state.yaw=Math.max(-1.08,Math.min(1.08,state.yaw-(e.clientX-pt[0])*.006))
state.pitch=Math.max(-.39,Math.min(.62,state.pitch+(e.clientY-pt[1])*.004));pt=[e.clientX,e.clientY]}
cv.onkeydown=e=>{if(e.key.startsWith('Arrow')){e.preventDefault();state.yaw+=e.key==='ArrowLeft'?-.12:e.key==='ArrowRight'?.12:0;state.pitch=Math.max(-.39,Math.min(.62,state.pitch+(e.key==='ArrowUp'?.08:e.key==='ArrowDown'?-.08:0)))}}
let last=performance.now(),old=''
function frame(now){
let dt=paused||document.hidden||$('notes').open?0:Math.max(0, Math.min((now-last)/1000,.75));last=now
if(tour&&dt){
elapsed+=dt;$('tour').style.setProperty('--progress',Math.min(100,100*elapsed/15)+'%')
if(elapsed>=15){location.replace(id===10?'../':'../'+next.slug+'/?tour=1');return}
}
let sig=[a,b,state.w,state.h,state.yaw,state.pitch,index].join()
if(dt||sig!==old){state.t+=dt;state.view=index;update(dt,a,b);state.renderer.render(state.scene,state.camera);old=sig;document.body.dataset.ready='true'}
requestAnimationFrame(frame)}
frame(last)
}
start()
