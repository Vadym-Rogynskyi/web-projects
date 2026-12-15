import { places, $, logo, icon, num, save, read } from './places.js'
import { drawCity } from './city.js'
let current = Math.max(
    0,
    places.findIndex((p) => p.slug === location.hash.slice(1)),
  ),
  reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
let active = !reduced,
  angle = 0.69,
  elapsed = 0,
  dragging = false,
  category = 'All',
  saved = read('saved', [])
const g = $('art').getContext('2d')
const tile = (p) =>
  `<button class="thumb" data-id="${p.id}" aria-label="Show ${p.name}" style="--local:${p.color}"><img src="${p.slug}/block.webp" alt=""><b>${num(p.id + 1)}</b></button>`
$('top').innerHTML =
  '<a class="brand" href="./">' +
  logo +
  '</a><nav><a class="portfolio" href="../">Portfolio ' +
  icon('arrow', 15) +
  '</a><button class="pill" id="open">' +
  icon('grid', 17) +
  ' All 15 places</button></nav>'
$('strip').innerHTML = places.map(tile).join('')
$('back').innerHTML = icon('left')
$('next').innerHTML = icon('right')
$('hint').innerHTML = icon('orbit', 19) + ' Drag to rotate'
$('close').innerHTML = icon('close')
$('filters').innerHTML = ['All', 'Design', 'Sound', 'Games', 'City', 'Saved']
  .map((n) => '<button>' + n + '</button>')
  .join('')
function list() {
  let q = $('search').value.trim().toLowerCase()
  let items = places.filter(
    (p) =>
      (category === 'All' || category === p.category || (category === 'Saved' && saved.includes(p.id))) &&
      [p.name, p.category, p.description].join(' ').toLowerCase().includes(q),
  )
  $('all').innerHTML =
    items
      .map(
        (p) =>
          `<a href="${p.slug}/"><img src="${p.slug}/block.webp" alt=""><div><b>${p.name}</b><small>${p.category}</small></div>${icon('arrow', 17)}</a>`,
      )
      .join('') ||
    '<p>' +
      (category === 'Saved' && !saved.length
        ? 'Use the bookmark beside a place to save it here.'
        : 'No places found. Try another search.') +
      '</p>'
  for (let b of $('filters').children) b.classList.toggle('selected', b.textContent === category)
}
$('filters').onclick = (e) => {
  if (e.target.tagName === 'BUTTON') {
    category = e.target.textContent
    list()
  }
}
$('search').oninput = list
$('open').onclick = () => {
  list()
  $('directory').showModal()
}
$('close').onclick = () => $('directory').close()
$('directory').onclick = (e) => {
  if (e.target === $('directory')) $('directory').close()
}
function keep() {
  let on = saved.includes(current)
  $('bookmark').innerHTML = icon('save', 22)
  $('bookmark').setAttribute('aria-pressed', on)
  $('bookmark').title = on ? 'Remove from saved' : 'Save place'
  $('bookmark').setAttribute('aria-label', $('bookmark').title)
}
$('bookmark').onclick = () => {
  saved = saved.includes(current) ? saved.filter((x) => x !== current) : [...saved, current]
  save('saved', saved)
  keep()
}
function setPlay() {
  $('play').innerHTML = icon(active ? 'pause' : 'play', 15) + (active ? 'Pause tour' : 'Play tour')
  $('play').setAttribute('aria-pressed', active)
}
function render() {
  drawCity(g, current, time, angle + 0.046 * Math.sin(time * 0.63))
}
function select(i, manual = false) {
  current = (i + 15) % 15
  elapsed = 0
  angle = 0.69
  let p = places[current]
  if (manual) {
    active = false
    setPlay()
  }
  $('place').innerHTML = p.name.split(' ').join(' <br>')
  $('category').textContent = p.category
  $('counter').textContent = num(current + 1) + ' / 15'
  $('tag').textContent = p.description
  $('enter').innerHTML = p.cta + icon('arrow')
  $('enter').href = p.slug + '/'
  $('art').setAttribute('aria-label', p.name + ' in 3D. Drag or use arrow keys to rotate.')
  document.documentElement.style.setProperty('--glow', p.color)
  for (let b of $('strip').children) b.setAttribute('aria-pressed', +b.dataset.id === current)
  let b = $('strip').children[current]
  $('strip').scrollTo({
    left: b.offsetLeft + b.offsetWidth / 2 - $('strip').clientWidth / 2,
    behavior: reduced ? 'instant' : 'smooth',
  })
  history.replaceState(null, '', '#' + p.slug)
  keep()
  render()
  $('progress').style.transform = 'scaleX(0)'
}
let time = 0,
  last = 0
$('strip').onclick = (e) => {
  let b = e.target.closest('button')
  if (b) select(+b.dataset.id, true)
}
$('back').onclick = () => select(current - 1, true)
$('next').onclick = () => select(current + 1, true)
$('play').onclick = () => {
  active = !active
  setPlay()
}
function resize() {
  let size = Math.max(720, Math.min(1640, Math.round($('art').clientWidth * devicePixelRatio)))
  $('art').width = size
  $('art').height = Math.round(size * 0.925)
  render()
}
addEventListener('resize', resize)
let x = 0
$('art').onpointerdown = (e) => {
  dragging = true
  x = e.clientX
  $('art').setPointerCapture(e.pointerId)
}
$('art').onlostpointercapture = () => (dragging = false)
function rotate(by) {
  angle = Math.max(0.12, Math.min(1.42, angle + by))
  active = false
  setPlay()
  render()
}
$('art').onpointermove = (e) => {
  if (dragging) {
    rotate((e.clientX - x) * 0.008)
    x = e.clientX
  }
}
document.onkeydown = (e) => {
  if ($('directory').open || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return
  let step = e.key === 'ArrowLeft' ? -1 : 1
  e.preventDefault()
  if (e.target === $('art')) rotate(step * 0.09)
  else select(current + step, true)
}
function loop(t) {
  requestAnimationFrame(loop)
  if (t - last < 33) return
  let dt = Math.min(0.12, (t - last) / 1000)
  last = t
  if (document.hidden || $('directory').open || dragging || !active) return
  time += dt
  elapsed += dt
  if (elapsed >= 10) select(current + 1)
  $('progress').style.transform = 'scaleX(' + elapsed / 10 + ')'
  render()
}
select(current)
setPlay()
resize()
requestAnimationFrame(loop)
