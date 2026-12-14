const id=+document.body.dataset.id,m=models[id],$=s=>document.getElementById(s),view=$('scene'),modal=$('modal'),spec=m.slice(3,6).map(x=>x.split('|')),inputs=spec.map(([name,min,max,v,unit],i)=>{
$('fields').insertAdjacentHTML('beforeend','<label for="v'+i+'">'+name+'<output id="o'+i+'"></output></label><input type="range" id="v'+i+'" min="'+min+'" max="'+max+'" value="'+v+'">')
let el=$('v'+i),q=new URLSearchParams(location.search).get('v'+i)
if(q!==null&&Number.isInteger(+q)&&+q>=min&&+q<=max)el.value=q
el.oninput=update;return el})
let values,results
function fmt(v){return v.toLocaleString('en-US',{maximumFractionDigits:2})}
function update(){
values=inputs.map((el,i)=>{$('o'+i).textContent=el.value+' '+spec[i][4];return +el.value})
results=m[11](...values)
results.forEach((v,i)=>$('r'+i).textContent=fmt(v))
history.replaceState(null,'','?'+values.map((v,i)=>'v'+i+'='+v).join('&'))
paint()
}
function set(v){inputs.forEach((el,i)=>el.value=v[i]);update()}
$('reset').onclick=()=>{angle=.57;zoom=1;set(spec.map(s=>s[3]))}
$('case').onclick=()=>set(m[12])
function show(title,html){$('title').textContent=title;$('content').innerHTML=html;modal.showModal()}
$('browse').onclick=()=>show('Freight Lab / 11 sites',models.map((x,i)=>'<a href="../'+x[0].toLowerCase()+'/">'+(i===id?'● ':'')+x[0]+'<span>'+x[1]+'</span></a>').join(''))
$('method').onclick=()=>show(m[1],'<p>'+m[10]+'</p><p>Illustrative inputs, rounded to at most two decimals. The 3D scene shows representative equipment and may show only part of a shipment. Motion is illustrative and independent of elapsed model time.</p><button class="primary" onclick="download()">Export scenario ↓</button>')
function download(){
let link=document.createElement('a')
link.href='data:text/csv;charset=utf-8,'+encodeURIComponent(['Metric,Value,Unit',...spec.map((s,i)=>[s[0],values[i],s[4]].join(',')),m[6]+','+results[0]+','+m[7],m[8]+','+results[1],m[9]+','+results[2]].join('\n'))
link.download=m[0]+'.csv';link.click()}
$('share').onclick=async()=>{try{await navigator.clipboard.writeText(location.href);$('share').textContent='Copied ✓';setTimeout(()=>$('share').textContent='Share ↗',1800)}catch{show('Copy scenario link','<input type="text" style="height:40px" readonly>');modal.querySelector('input').value=location.href;modal.querySelector('input').select()}}
function motion(){$('play').textContent=playing?'Ⅱ  Pause':'▶  Play'}
$('play').onclick=()=>{playing=!playing;motion()}
function rotate(n){angle=Math.max(.12,Math.min(1.4,angle+n));paint()}
view.onpointerdown=e=>{view.setPointerCapture(e.pointerId)}
view.onpointermove=e=>{if(view.hasPointerCapture(e.pointerId))rotate(e.movementX*.006)}
$('left').onclick=()=>rotate(-.18);$('right').onclick=()=>rotate(.18)
$('plus').onclick=()=>{zoom=Math.min(1.8,zoom+.2);paint()}
$('minus').onclick=()=>{zoom=Math.max(.6,zoom-.2);paint()}
if([1,2,3,4,5,6,8,9,10].includes(id))$('play').hidden=true
onresize=paint;motion();update();requestAnimationFrame(tick)
