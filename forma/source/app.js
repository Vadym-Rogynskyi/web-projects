import {Software} from './soft.mjs'
import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {STLExporter} from 'three/addons/exporters/STLExporter.js'
import {sites} from './data.mjs'
import {create} from './scenes.mjs'
import {icon,$,dialog} from './common.mjs'
const id=+document.body.dataset.id,[slug,title,cat,desc,bg,color,kind,labels,sets,fields,notes]=sites[id],cover=location.search==='?cover',next=sites[(id+1)%sites.length]
let k=0,p=sets[0].slice(),clock=0,active=!matchMedia('(prefers-reduced-motion:reduce)').matches,model,scene,renderer,dirty=true
let sport=kind==='sport',dark=kind==='space',extra=({1:'Download STL',5:'Auto aim',6:'Listen for 2 seconds',7:'Download STL',8:'Generate sequence'})[id]
document.body.className='studio '+kind+' '+slug+(cover?' cover':'')
document.body.style.setProperty('--accent',color);document.body.style.setProperty('--paper',bg)
document.body.innerHTML=`
<header><a href="../">${icon('back')} Gallery</a><strong><img width="22" src="../logo.svg" alt=""> Forma</strong><a href="../${next[0]}/" title="${next[1]}">Next site ${icon('go')}</a></header>
<main><section class="stage"><img class="still" src="cover.webp" alt="${title} preview"><div id="viewport"></div>
<div class="floating"><button id="run"></button><button id="reset" title="Reset camera" aria-label="Reset camera">${icon('reset')}</button><button id="save" title="Save image" aria-label="Save image">${icon('photo')}</button><button id="expand" title="Expand view" aria-label="Expand view">${icon('expand')}</button></div>
<div class="hint">Drag to rotate · Scroll or pinch to zoom</div></section>
<aside><div class="heading"><h1>${title}</h1><p>${desc}</p></div>
<section class="controls"><div class="choices">${labels.map(s=>'<button>'+s+'</button>').join('')}</div>
<div class="fields">${fields.map(([s,min,max,step,u],i)=>`<label><span>${s}</span><output></output><input aria-label="${s}" ${id===8?'type="text" maxlength="48" autocapitalize="characters" spellcheck="false"':'type="range" min="'+min+'" max="'+max+'" step="'+step+'"'}></label>`).join('')}</div>
${id===8?'<div class="legend"><span>A</span><span>T</span><span>G</span><span>C</span></div><p id="validation" aria-live="polite"></p>':''}
${extra?'<button id="extra">'+extra+'</button>':''}
</section>
<div class="readings"><div id="stats"></div><button id="info">${icon('info')} Model notes</button><button id="auto" aria-pressed="false">Auto cycle</button><button id="csv">Save CSV</button></div>
</aside></main>
<dialog><button class="close" aria-label="Close">×</button><h2>${title}</h2><p>${notes}</p></dialog>`
$('#info').onclick=dialog()
let stage=$('.stage'),inputs=[...document.querySelectorAll('input')],buttons=[...$('.choices').children],cam=new T.OrthographicCamera(-1,1,1,-1,.01,200),orbit
try{
 const canvas=document.createElement('canvas'),context=canvas.getContext('webgl2',{antialias:true,preserveDrawingBuffer:true,alpha:false});renderer=context?new T.WebGLRenderer({canvas,context,antialias:true,preserveDrawingBuffer:true,alpha:false}):new Software(id)
}catch{renderer=new Software(id)}
{
 renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false
 $('#viewport').append(renderer.domElement)
 orbit=new OrbitControls(cam,renderer.domElement);orbit.enablePan=false;orbit.minZoom=.45;orbit.maxZoom=4;orbit.addEventListener('change',()=>dirty=true)
}
function resize(){
 if(!renderer||!model)return
 let w=stage.clientWidth,h=stage.clientHeight,a=w/h
 let fit=model.size*(cover?1:Math.max(1.12,(id>=10?1.39:1.19)/a))
 if(id===2&&!cover)fit*=1.22
 if(id===5&&!cover)fit*=1.16
 Object.assign(cam,{left:-fit*a/2,right:fit*a/2,top:fit/2,bottom:-fit/2});cam.updateProjectionMatrix()
 renderer.setPixelRatio(cover?1:Math.min(devicePixelRatio,1.75));renderer.setSize(w,h);dirty=true
}
new ResizeObserver(resize).observe(stage)
function home(){if(!orbit)return
 cam.position.set(...model.camera);cam.zoom=1;orbit.target.set(...model.aim);orbit.maxPolarAngle=model.limit;cam.updateProjectionMatrix();orbit.update();dirty=true}
$('#reset').onclick=home
$('#expand').onclick=()=>{let full=stage.classList.toggle('expanded');$('#expand').ariaLabel=$('#expand').title=full?'Exit expanded view':'Expand view';document.body.style.overflow=full?'hidden':'';resize()}
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&stage.classList.contains('expanded'))$('#expand').click()})
function download(blob,file){let a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=slug+'.'+file;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)}
$('#save').onclick=()=>renderer.domElement.toBlob(blob=>download(blob,'png'))
function playlabel(){
 let end=(id===3||id===9)&&clock>3
 $('#run').innerHTML=end?icon('reset')+' Replay':active?icon('pause')+' Pause':icon('play')+' Play'
}
$('#run').onclick=()=>{auto(false);if((id===3||id===9)&&clock>3){clock=0;active=true}else active=!active;playlabel()}
function sync(){
 buttons.forEach((b,i)=>b.setAttribute('aria-pressed',i===k))
 inputs.forEach((e,i)=>{e.value=p[i];e.previousElementSibling.textContent=id===8?p[i].length+' bases':p[i]+fields[i][4]})
 if(id===8)$('#validation').textContent=''
}
function refresh(initial=false){
 if(scene){let old=scene;old.traverse(o=>{o.geometry?.dispose();if(o.material){o.material.map?.dispose();o.material.dispose()}o.shadow?.dispose();if(o.isInstancedMesh)o.dispose()});old.clear()}
 scene=new T.Scene();scene.background=new T.Color(bg);model=create(id,p,k,scene,cover)
 if(initial)home()
 else if(orbit){let d=new T.Vector3(...model.aim).sub(orbit.target);cam.position.add(d);orbit.target.add(d);orbit.update()}
 $('#stats').innerHTML=model.stats.map(([name,val])=>'<div><span>'+name+'</span><b>'+val+'</b></div>').join('')
 clock=!active&&(id===3||id===9)?3.1:0
 if(renderer){renderer.shadowMap.enabled=model.shadow;renderer.shadowMap.needsUpdate=true;resize()}
 dirty=true;playlabel()
}
let timer
function auto(on){
 clearInterval(timer);timer=null
 if(on){active=true;playlabel();timer=setInterval(()=>{if(!document.hidden&&!$('dialog').open)choose((k+1)%3)},7000)}
 $('#auto').setAttribute('aria-pressed',String(on));$('#auto').textContent=on?'Stop cycle':'Auto cycle'
}
function choose(i){k=i;p=sets[i].slice();sync();refresh(true)}
buttons.forEach((b,i)=>b.onclick=()=>{auto(false);choose(i)})
$('#auto').onclick=()=>auto(!timer)
$('#csv').onclick=()=>{
 const rows=[['Model',title],['Setting',labels[k]],...fields.map(([label,,,,u],i)=>[label,''+p[i]+u]),...model.stats]
 const csv=rows.map(r=>r.map(x=>'"'+String(x).replaceAll('"','""')+'"').join(',')).join('\r\n')
 download(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}),'csv')
}
let scheduled
inputs.forEach((e,i)=>e.oninput=()=>{auto(false);
 if(id===8){
 let v=e.value.toUpperCase();e.value=v
 if(!/^[ATGC]{4,48}$/.test(v)){$('#validation').textContent='Enter 4–48 bases using A, T, G and C. Showing the last valid sequence.';return}
 p[i]=v
 }else p[i]=+e.value
 sync();cancelAnimationFrame(scheduled);scheduled=requestAnimationFrame(()=>refresh())
})
let audio
if(extra)$('#extra').onclick=async()=>{auto(false);
 if(id===1||id===7){
 let copy=model.meshOut.clone();copy.rotation.set(0,0,0);copy.scale.multiplyScalar(id===7?80:20);copy.updateMatrixWorld(true)
 let data=new STLExporter().parse(copy,{binary:true});download(new Blob([data],{type:'model/stl'}),'stl')
 }else if(id===5){
 let [d,a]=p,r=a*Math.PI/180;if(d*Math.tan(r)<=2.1){a=Math.ceil(Math.atan(2.15/d)*180/Math.PI);r=a*Math.PI/180}
 let v=Math.sqrt(4.905*d*d/(d*Math.tan(r)-1.05))/Math.cos(r)
 p=[d,a,Math.round(v*20)/20];sync();refresh()
 }else if(id===6){
 audio??=new AudioContext();await audio.resume();let [f,n,amp]=p,at=audio.currentTime,gain=audio.createGain();gain.connect(audio.destination);gain.gain.setValueAtTime(0,at);gain.gain.linearRampToValueAtTime(.12,at+.06);gain.gain.linearRampToValueAtTime(0,at+2)
 for(let i=1;i<=n;i++){let osc=audio.createOscillator(),volume=audio.createGain();volume.gain.value=i===1?1:amp/100/i;osc.frequency.value=f*i;osc.connect(volume);volume.connect(gain);osc.start(at);osc.stop(at+2)}
 $('#extra').disabled=true;$('#extra').textContent='Playing…';setTimeout(()=>{$('#extra').disabled=false;$('#extra').textContent=extra;gain.disconnect()},2000)
 }else if(id===8){p=[Array.from({length:p[0].length},()=>'ATGC'[Math.floor(Math.random()*4)]).join('')];sync();refresh()}
}
sync();refresh(true)
let last=performance.now()
function frame(now){
 let dt=Math.min(.09,(now-last)/1000)
 let once=id===3||id===9
 if(!cover&&!document.hidden&&active&&(!once||clock<=3)&&dt>=(renderer.software?.033:.014)){clock+=dt;dirty=true;if(once&&clock>3)playlabel()}
 else if(!active||document.hidden)last=now
 if(renderer&&dirty){
  last=now;model.update(clock);if([1,3,4,5,7,9].includes(id)||id>=10&&model.shadow)renderer.shadowMap.needsUpdate=true
  if(id===2)scene.traverse(o=>{if(o.isPoints)o.material.size=Math.max(2.5,o.userData.pointWidth*stage.clientHeight*cam.zoom/(cam.top-cam.bottom))});renderer.render(scene,cam);dirty=false;document.body.dataset.ready='true'
 }
 if(!cover)requestAnimationFrame(frame)
}
frame(last)
