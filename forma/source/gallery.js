import {sites} from './data.mjs'
import {icon,$,dialog} from './common.mjs'
const cats=['All','Sports','Design','Science','Analytics','Math']
let saved=[],view='grid',cat='All',favorites=false
try{saved=JSON.parse(localStorage.formaSaved||'[]');view=localStorage.formaView||'grid'}catch{}
document.querySelectorAll('i').forEach(e=>e.outerHTML=icon(e.dataset.icon))
$('#spark').innerHTML='<svg aria-hidden="true" viewBox="-25 -25 50 50">'+Array.from({length:6},(_,i)=>'<path stroke="currentColor" stroke-width="6.2" transform="rotate('+i*30+')" d="M0 -24V24"/>').join('')+'</svg>'
$('#about').onclick=dialog()
$('#filters').innerHTML=cats.map(c=>'<button>'+c+'</button>').join('')
function render(){
 $('#all').classList.toggle('on',!favorites);$('#saved').classList.toggle('on',favorites)
 $('h1').firstChild.nodeValue=favorites?'Saved sites':'3D Playground'
 $('.intro p').textContent=favorites?'Your favorite experiments, saved on this device.':'50 interactive experiments in sports, design, science, analytics, and math.'
 for(const b of $('#filters').children){b.setAttribute('aria-pressed',cat===b.textContent);b.onclick=()=>{cat=b.textContent;render()}}
 for(const b of $('.switch').children){b.setAttribute('aria-pressed',b.id===view);b.onclick=()=>{view=b.id;try{localStorage.formaView=view}catch{}render()}}
 const terms=$("#find").value.toLowerCase().trim().split(/\s+/);const show=sites.filter(([s,t,c,d,,,,labels,,,notes])=>terms.every(q=>[t,c,d,labels,notes,...(["clifford","hypercube"].includes(s)?["4D"]:[])].join(" ").toLowerCase().includes(q))&&(!favorites||saved.includes(s))&&(cat==='All'||c===cat))
 $('#random').disabled=!show.length
 $('#random').onclick=()=>location.assign(show[Math.floor(Math.random()*show.length)][0]+'/')
 $('#cards').className=view
 $('#cards').innerHTML=show.map(([s,t,c,d,bg],i)=>`<article><a href="${s}/"><div class="preview" style="background:${bg}"><img loading="${i<6?"eager":"lazy"}" alt="" src="${s}/cover.webp"></div><div class="caption"><div><h2>${t}</h2><span>${c}</span></div>${icon('go')}</div><p>${d}</p></a><button data-slug="${s}" aria-label="Save ${t}" aria-pressed="${saved.includes(s)}">${icon('heart')}</button></article>`).join('')||'<section class="empty">No matches in this selection. Try another category or save a favorite.<button>Browse gallery</button></section>'
 if($('.empty'))$('.empty button').onclick=()=>$('#all').click()
 document.querySelectorAll('article button').forEach(b=>b.onclick=()=>{let s=b.dataset.slug;saved=saved.includes(s)?saved.filter(x=>x!==s):[...saved,s];try{localStorage.formaSaved=JSON.stringify(saved)}catch{}if(favorites)render();else b.setAttribute('aria-pressed',saved.includes(s))})
}
$('#all').onclick=()=>{favorites=false;cat='All';$('#find').value='';render()};$('#saved').onclick=()=>{favorites=true;cat='All';$('#find').value='';render()}
render()

$('#find').oninput=render
