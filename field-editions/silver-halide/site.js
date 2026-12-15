import {collection, studies} from './catalog.js'
import {drawModel} from './art.js'
const get = id => document.getElementById(id)
const number = value => new Intl.NumberFormat('en-US',{maximumFractionDigits: Math.abs(value) < 1 ? 4 : 2}).format(value)
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
const current = Number(document.body.dataset.study)
const isGallery = !Number.isInteger(current)
const sample = studies[isGallery ? 0 : current]
const canvas = get('model')
let rotation = .68 + (isGallery ? 0 : current * .08)
let playing = !reduced
let dirty = true
let first = .5, second = .5, drag = null
let shown = isGallery ? 0 : current
function draw(){
  drawModel(canvas,collection.family,shown,rotation,first,second,collection.accent)
}
function tick(time){
  requestAnimationFrame(tick)
  if(document.hidden || time - tick.previous < 46) return
  const dt = Math.min(.1,(time - tick.previous)/1000)
  tick.previous = time
  if(playing && drag === null) rotation += dt * .17
  if(playing || dirty){draw();dirty = false}
}
tick.previous = 0
new ResizeObserver(()=>{dirty=true}).observe(canvas)
canvas.onpointerdown = e => {drag = e.clientX; canvas.setPointerCapture(e.pointerId)}
canvas.onlostpointercapture = () => {drag = null}
canvas.onpointermove = e => {
  if(drag === null) return
  rotation += (e.clientX - drag)*.011
  drag = e.clientX
  dirty = true
}
canvas.onkeydown = e => {
  if(!['ArrowRight','ArrowLeft'].includes(e.key)) return
  e.preventDefault()
  rotation += e.key === 'ArrowRight' ? .16 : -.16
  dirty = true
}
function motion(){
  get('motion').textContent = playing ? 'Pause rotation' : 'Rotate model'
  get('motion').setAttribute('aria-pressed',String(playing))
}
get('motion').onclick = () => {playing = !playing;motion()}
motion()
requestAnimationFrame(tick)
if(isGallery){
  const cards = Array.from(document.querySelectorAll('.entry'))
  get('search').oninput = e => {
    const terms = e.target.value.trim().toLowerCase().split(/\s+/)
    let hits = 0
    for(const card of cards){
      card.hidden = !terms.every(term=>card.textContent.toLowerCase().includes(term))
      if(!card.hidden) hits++
    }
    get('matches').textContent = hits === 15 ? '15 studies' : hits+' of 15 studies'
    get('empty').hidden = hits !== 0
  }
  for(const [i, card] of cards.entries()){
    const preview = () => {shown=i; dirty=true}
    card.onfocus = preview
    card.onpointerenter = preview
  }
}else{
  const controls = [get('a'),get('b')]
  const defaults = sample.inputs.map(x=>x.value)
  let reference = [...defaults]
  const evaluate = arr=>sample.calculate(...arr)
  const vals = ()=>controls.map(el=>Number(el.value))
  const out = n=>number(n)+(sample.unit?' '+sample.unit:'')
  function plot(){
    const graph = get('plot')
    const c = graph.getContext('2d')
    const width = graph.clientWidth, height = graph.clientHeight
    graph.width=Math.round(width*2);graph.height=Math.round(height*2)
    c.scale(2,2)
    const index=Number(get('axis').value), input=sample.inputs[index], chosen=vals()
    const points=Array.from({length:101},(_,i)=>{
      const args=[...chosen]
      const v=input.min+(input.max-input.min)*i/100
      args[index]=Math.min(input.max,Math.max(input.min,input.min+Math.round((v-input.min)/input.step)*input.step))
      return evaluate(args)
    })
    const low=Math.min(...points),high=Math.max(...points)
    const left=12,right=width-12,top=12,bottom=height-12
    const y=n=>high===low?(height/2):bottom-(n-low)/(high-low)*(bottom-top)
    c.strokeStyle='#89939b55';c.lineWidth=1
    for(let i=0;i<4;i++){let h=top+(bottom-top)*i/3;c.beginPath();c.moveTo(left,h);c.lineTo(right,h);c.stroke()}
    c.beginPath()
    points.forEach((n,i)=>{let x=left+(right-left)*i/100;i?c.lineTo(x,y(n)):c.moveTo(x,y(n))})
    c.strokeStyle=collection.ink;c.lineWidth=2.6;c.stroke()
    const mark=left+(right-left)*(chosen[index]-input.min)/(input.max-input.min)
    c.fillStyle=collection.ink;c.beginPath();c.arc(mark,y(evaluate(chosen)),5.2,0,2*Math.PI);c.fill()
    get('plot-label').textContent=number(input.min)+' – '+number(input.max)+' · '+input.label
    get('plot-span').textContent='Output range '+out(low)+' to '+out(high)
  }
  function update(){
    const v=vals()
    first=(v[0]-sample.inputs[0].min)/(sample.inputs[0].max-sample.inputs[0].min)
    second=(v[1]-sample.inputs[1].min)/(sample.inputs[1].max-sample.inputs[1].min)
    dirty=true
    controls.forEach((el,i)=>{get('value-'+i).textContent=number(v[i])})
    const result=evaluate(v),base=evaluate(reference),change=result-base
    get('result').textContent=out(result)
    get('change').textContent=(change>0?'+':'')+out(change)+' from reference'
    get('baseline').textContent='Reference '+out(base)
    plot()
  }
  controls.forEach(el=>el.oninput=update)
  get('axis').onchange=plot
  get('pin').onclick=()=>{reference=vals();update()}
  get('reset').onclick=()=>{controls.forEach((el,i)=>el.value=defaults[i]);reference=[...defaults];update()}
  new ResizeObserver(plot).observe(get('plot'))
  update()
}
