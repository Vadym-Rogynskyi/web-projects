const $=id=>document.getElementById(id),id=+document.body.dataset.id,form=forms[id],stage=$('stage'),inputs=['shape','count','speed'].map($)
let yaw=.26,pitch=-.13,zoom=1,time=0,last=0,playing=!matchMedia('(prefers-reduced-motion: reduce)').matches,auto=false
const params=new URLSearchParams(location.search)
function values(){return inputs.map(x=>Number(x.value))}
function render(){
 const [a,n,s]=values(),r=Math.min(2,devicePixelRatio,1700/stage.clientWidth)
 let w=Math.round(stage.clientWidth*r),h=Math.round(stage.clientHeight*r)
 if(w!==stage.width||h!==stage.height){stage.width=w;stage.height=h}
 draw(stage,id,time,a/100,n,yaw,pitch,zoom)
}
function update(){
 const [a,n,s]=values()
 $('shapeVal').textContent=a+'%'
 $('countVal').textContent=n
 $('speedVal').textContent=(s/100).toFixed(2)+'×'
 render()
}
function mode(){
 $('play').textContent=playing?'Ⅱ':'▶'
 $('play').setAttribute('aria-label',playing?'Pause motion':'Play motion')
}
function preset(){
 let v=$('preset').value
 auto=v==='Evolve'
 let [lo,hi,base]=ranges[id]
 let vals=v==='Still water'?[25,lo+1,35]:v==='Surge'?[85,hi,160]:[50,base,100]
 inputs.forEach((el,i)=>el.value=vals[i])
 if(v==='Original'){yaw=.26;pitch=-.13;zoom=1;time=0}
 if(auto)playing=true
 mode();update()
}
inputs.forEach((el,i)=>{
 let v=params.get(el.id)
 if(v!==null&&Number.isFinite(+v))el.value=v
 el.oninput=()=>{auto=false;$('preset').value='Custom';update()}
})
if(params.has('shape'))$('preset').value='Custom'
$('preset').onchange=preset
$('play').onclick=()=>{playing=!playing;mode()}
$('in').onclick=()=>{zoom=Math.min(1.8,zoom+.15);render()}
$('out').onclick=()=>{zoom=Math.max(.55,zoom-.15);render()}
$('reset').onclick=()=>{$('preset').value='Original';preset()}
stage.onpointerdown=e=>stage.setPointerCapture(e.pointerId)
stage.onpointermove=e=>{if(stage.hasPointerCapture(e.pointerId)){yaw+=e.movementX*.009;pitch+=e.movementY*.009;render()}}
stage.onkeydown=e=>{if(e.key.startsWith('Arrow')){e.preventDefault();yaw+=(e.key==='ArrowLeft'?-.15:e.key==='ArrowRight'?.15:0);pitch+=(e.key==='ArrowUp'?-.15:e.key==='ArrowDown'?.15:0);render()}}
$('save').onclick=()=>{
 let image=document.createElement('canvas');image.width=image.height=2160
 let [a,n]=values();draw(image,id,time,a/100,n,yaw,pitch,zoom)
 const preview=document.createElement('dialog')
 preview.style.width='min(540px,94vw)'
 preview.innerHTML='<div class="flex"><h2>Save artwork</h2><button>Close ×</button></div><img style="display:block;width:100%;max-height:52svh;object-fit:contain;margin:18px auto" alt="Artwork preview"><a class="pill" style="display:inline-block">Download PNG ↓</a><p>2160 × 2160 pixels. On mobile, you can also press and hold the image to save it.</p>'
 const link=preview.querySelector('a')
 link.href=preview.querySelector('img').src=image.toDataURL('image/png')
 link.download=form[0].replace(' ','-')+'.png'
 preview.querySelector('button').onclick=()=>preview.close()
 preview.onclose=()=>preview.remove()
 document.body.append(preview)
 preview.showModal()
}
$('share').onclick=async()=>{
 const url=new URL(location.href)
 inputs.forEach(el=>url.searchParams.set(el.id,el.value))
 try{await navigator.clipboard.writeText(url.href);$('share').textContent='Copied ✓';setTimeout(()=>$('share').textContent='Copy settings link ↗',1800)}
 catch{prompt('Copy this settings link',url.href)}
}
$('about').onclick=()=>$('notes').showModal()
$('browse').onclick=()=>{
 $('gallery').showModal()
 if(!$('grid').children.length)forms.forEach(([name],i)=>{
 let link=document.createElement('a'),thumb=document.createElement('canvas')
 link.href='../'+name.toLowerCase().replace(' ','-')+'/';thumb.width=360;thumb.height=266
 link.append(thumb,name);$('grid').append(link)
 draw(thumb,i,.6,.5,ranges[i][2],.26,-.13,1,true)
 })
}
function frame(now){
 if(playing&&now-last>32){
 let dt=Math.min(.075,(now-last)/1000);last=now;time+=dt*inputs[2].value/100;yaw+=dt*.075
 if(auto){inputs[0].value=50+44*sin(time*.48);inputs[1].value=ranges[id][0]+(ranges[id][1]-ranges[id][0])*(.5+.46*sin(time*.24));update()}
 else render()
 }
 requestAnimationFrame(frame)
}
window.onresize=render;mode();update();requestAnimationFrame(frame)
