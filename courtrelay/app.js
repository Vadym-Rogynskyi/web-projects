import {Engine} from './runtime/engine.js'
import {session,time} from './site-actions.js'
import {scene} from './court.js'
const $=id=>document.getElementById(id),defaults={rain:false,late:false,duration:60,budget:30,cheapest:false}
let held=null
let state={...defaults},active,busy=false,pending=false,version=0
const base=new URL('./',import.meta.url).href
function show(body){
 $('content').innerHTML=body
 if(!$('modal').open)$('modal').showModal()
}
$('close').onclick=()=>$('modal').close()
const display=(k,v)=>$(k).textContent=v
function sync(){
 document.querySelectorAll('[data-k]').forEach(b=>b.setAttribute('aria-pressed',Number(state[b.dataset.k])===+b.dataset.v))
 $('budget').value=state.budget
 display('dollars','$'+state.budget)
 $('late').checked=state.late
 $('priority').selectedIndex=Number(state.cheapest)
}
function render(){
 const {check_calendar:cal,check_surface:weather,rank_options:result}=session
 if(!result?.options||!cal||!weather)throw Error('Incomplete agent results')
 active=result.best
 display('label',active?'Recommended court'.toUpperCase():'NO MATCH')
 display('name',active?.name||'No court fits')
 display('type',active?active.indoor?'Indoor':'Outdoor':'Try a change')
 display('date',active?time(active.slot)+' – '+time(active.end)+'   ·   '+state.duration+' min':result.alternative)
 display('cost',active?'$'+active.price+' total':'—')
 $('hero').classList.toggle('indoor',!!active?.indoor)
 $('hero').classList.toggle('blocked',!active)
 $('art').innerHTML=scene(active?.indoor,state.rain)
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)$('art').firstChild.pauseAnimations()
 $('review').disabled=!active
 showHold()
 $('list').innerHTML=result.options.map(v=>'<div class="court '+(active===v?'chosen':'')+'"><b>'+v.name+'<em>'+(v.indoor?'Indoor':'Outdoor')+'</em></b><span>'+(v.slot&&v.reason!=='Rain closure'?time(v.slot):'—')+'</span><span>$'+v.price+'</span><span>'+(active===v?'✓ Selected':v.reason)+'</span></div>').join('')
 const lines=[['Surface agent',weather.filter(w=>w.open).length+' of 4 courts playable'],['Calendar agent',cal.window+' shared'],['Captain',active?(state.cheapest?'Lowest price':'Earliest start')+' within budget':'No eligible slots']]
 $('steps').innerHTML=lines.map(([name,t],i)=>'<div class="step"><span class="num">0'+(i+1)+'</span><div><b>'+name+'</b><em>'+t+'</em></div></div>').join('')
 display('status','✓ 3 checks complete')
}
async function plan(){
 sync()
 version++
 pending=true
 if(busy)return
 busy=true
 try{
 while(pending){
  pending=false
  $('review').disabled=true
  $('release').disabled=true
  display('status','Running agents…')
  const engine=new Engine({originUrl:base})
  engine.onConsent=async()=> 'decline'
  Object.assign(session,{state:{...state},check_surface:null,check_calendar:null,rank_options:null})
  await engine.run('Find a feasible practice for the current team settings.')
  if(!pending)render()
 }
 }catch(e){console.error(e);active=null;display('status','Network unavailable');display('name','Could not plan');display('date','Check site files and reset.');$('steps').replaceChildren();$('list').replaceChildren();display('cost','—')}
 finally{busy=false;$('release').disabled=false}
}
document.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{const k=b.dataset.k;state[k]=k==='duration'?+b.dataset.v:!!+b.dataset.v;plan()})
$('budget').oninput=e=>{state.budget=+e.target.value;plan()}
$('late').onchange=e=>{state.late=e.target.checked;plan()}
$('priority').onchange=e=>{state.cheapest=!!e.target.selectedIndex;plan()}
$('reset').onclick=()=>{state={...defaults};plan()}
$('setup').onsubmit=e=>e.preventDefault()
function same(a,b){return a&&b&&a.id===b.id&&a.slot===b.slot&&a.end===b.end}
function showHold(){
 $('held').hidden=!held
 display('review',held&&active&&!same(active,held)?'Review switch  ↗︎':'Review plan  ↗︎')
 if(!held)return
 const cal=session.check_calendar
 const reason=state.rain&&!held.indoor?'Outdoor court closed for rain':held.slot<cal.from||held.end>cal.until?'Outside the shared window':held.price>state.budget?'Above the new budget':held.end-held.slot!==state.duration?'Session length changed':''
 $('held').classList.toggle('conflict',!!reason)
 display('prior','Demo hold · '+held.name+' · '+time(held.slot)+' – '+time(held.end))
 display('condition',reason?reason+'. '+(active?'Review the new plan to switch.':'No replacement fits yet.'):'Held in this tab only. No real booking.')
}
$('release').onclick=()=>{held=null;showHold()}
$('review').onclick=()=>{
 if(!active)return
 const text='Doubles practice at '+active.name+' ('+(active.indoor?'indoor':'outdoor')+'), '+time(active.slot)+' – '+time(active.end)+'. $'+active.price+' total, $'+(active.price/4).toFixed(2)+' per player. Simulated practice. Please confirm.'
 show('<small>LOCAL PREVIEW</small><h3>Review the team plan</h3><p>'+text+'</p>'+session.check_calendar.players.map(([n,a,b])=>'<article class="row"><b>'+n+'</b>'+time(a)+' – '+time(b)+'</article>').join('')+'<p>No real reservation or message will be sent.</p><div id="decision"></div><button class="primary" id="copy">Copy team draft</button><button id="save">Save plan JSON ↓</button><div id="notice" role="status"></div>')
 if(!same(held,active)){
   $('decision').innerHTML='<button id="hold" class="primary">'+(held?'Replace '+held.name+' with '+active.name:'Hold '+active.name+' in this tab')+'</button>'
   $('hold').onclick=()=>{held={...active};showHold();$('modal').close()}
 }else display('decision','Current demo hold')
 $('copy').onclick=async()=>{try{await navigator.clipboard.writeText(text);display('notice','Draft copied.')}catch{display('notice','Select the draft above to copy it manually.')}}
 $('save').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({simulation:true,settings:state,proposal:active,text},null,2)],{type:'application/json'}));a.download='practice.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
}
$('network').onclick=()=>{
 show('<small>OPEN AGENTIC WEB</small><h3>Inside the network</h3><p>The captain delegates two checks, then ranks playable slots under the team budget. The browser runs the published graph using a deterministic local router. No API key is needed.</p><article><b>01 &nbsp; Surface</b><p>Dry weather opens all four venues. Rain excludes outdoor courts.</p></article><article><b>02 &nbsp; Calendar</b><p>Intersect four player windows with available court starts. Each session must finish before or at the earliest departure.</p></article><article><b>03 &nbsp; Captain</b><p>Apply the spending limit. Break time ties by price and price ties by start time.</p></article><a target="_blank" href="agent-manifest.json">Manifest ↗︎</a> &nbsp; <a target="_blank" href="courtrelay.network.json">Agent graph ↗︎</a> &nbsp; <a href="runtime/engine.js" target="_blank">Runtime ↗︎</a>')
}
$('model').onclick=()=>{
 show('<small>OPTIONAL AI EXPLANATION</small><h3>Model settings</h3><p>The planner uses local rules. For a separate explanation you can send the simulated plan and your question to your own provider. Usage fees may apply. The key is for this request only.</p><label>Provider <select id="provider"><option value="https://openrouter.ai/api/v1">OpenRouter</option><option value="https://api.otari.ai/api/v1">Otari</option></select></label><p></p><label>Model ID<input id="mid" autocomplete="off" placeholder="Provider model ID"></label><label>API key<input type="password" autocomplete="off" id="key"></label><label>Question<textarea id="q" maxlength="500">Why did you choose this plan?</textarea></label><button class="primary" id="ask">Send to provider ↗︎</button><p id="answer" role="status"></p>')
 $('ask').onclick=async()=>{
  const answer=$('answer'),button=$('ask'),key=$('key').value.trim(),model=$('mid').value.trim(),router=$('provider').value
  if(!key||!model||busy||!session.rank_options)return answer.textContent='Wait for the plan and provide both a model and a key.'
  const snap=version
  $('key').value='';button.disabled=true;answer.textContent='Asking your provider…'
  try{
   const e=new Engine({originUrl:base,routerOverride:router,modelOverride:model,byokKey:key})
   e.onConsent=async()=> 'decline'
   const result=await e.run($('q').value+' Simulated settings and verified result: '+JSON.stringify([state,session.rank_options]))
   answer.textContent=snap===version?result:'Practice settings changed. Ask again for the current plan.'
  }catch{answer.textContent='Provider request failed. Check the model, key and provider access. The local planner stays available.'}
  finally{button.disabled=false}
 }
}
$('modal').onclose=()=>$('content').replaceChildren()
plan()
