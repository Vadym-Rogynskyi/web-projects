import { places, $, icon, logo, read, save, num } from './places.js'
export { places, $, icon, read, save, num }
export const p = places[+document.body.dataset.place],
  id = p.id,
  app = $('app'),
  { sin, cos, PI, random, abs, floor, round, min, max, sqrt } = Math,
  tau = 2 * PI
document.querySelector('.brand').innerHTML = logo
$('next').innerHTML = icon('right')
$('share').innerHTML = icon('share', 17) + ' Share'
$('share').onclick = async () => {
  try {
    await navigator.clipboard.writeText(location.href)
    say('Link copied')
  } catch {
    prompt('Copy the link to this place', location.href)
  }
}
export const input = (key, name, val, l = 24) =>
  `<label>${name}<input id="${key}" maxlength="${l}" value="${val}" autocomplete="off"></label>`
export const range = (key, name, a, b, val, step = 1, u = '') =>
  `<label><span>${name} <b id="${key}Val">${val}${u}</b></span><input type="range" id="${key}" min="${a}" max="${b}" step="${step}" value="${val}" data-unit="${u}"></label>`
export const select = (key, name, items, i = 0) =>
  `<label>${name}<select id="${key}">${items.map((item, k) => '<option value="' + k + '" ' + (k === i ? 'selected' : '') + '>' + item + '</option>').join('')}</select></label>`
export const btn = (key, word, main = false) =>
  '<button class="' + (main ? 'action' : 'pill') + '" id="' + key + '">' + word + '</button>'
export const val = (k) => +$(k).value,
  cv = (w = 1080, h = 760) =>
    '<canvas id="screen" width="' +
    w +
    '" height="' +
    h +
    '" aria-label="' +
    p.name +
    ' interactive display"></canvas>'
export function mount(visual, controls, caption = '') {
  app.innerHTML =
    '<div class="visual">' +
    visual +
    '</div><aside>' +
    controls +
    (caption ? '<p class="fine">' + caption + '</p>' : '') +
    '</aside>'
  document
    .querySelectorAll('input[type=range]')
    .forEach((e) => (e.oninput = () => ($(e.id + 'Val').textContent = e.value + e.dataset.unit)))
  return $('screen')?.getContext('2d')
}
let toast
export function say(s) {
  $('message').textContent = s
  clearTimeout(toast)
  toast = setTimeout(() => ($('message').textContent = ''), 3500)
}
export function download(canvas = $('screen')) {
  let a = document.createElement('a')
  a.href = canvas.toDataURL('image/png')
  a.download = p.slug + '.png'
  a.click()
}
export function paint(c, f, x, y, w, h, r = 0) {
  c.fillStyle = f
  if (!r) c.fillRect(x, y, w, h)
  else {
    c.beginPath()
    c.roundRect(x, y, w, h, r)
    c.fill()
  }
}
export function dot(c, f, x, y, r) {
  c.beginPath()
  c.arc(x, y, r, 0, tau)
  c.fillStyle = f
  c.fill()
}
export function text(c, s, x, y, size, color = '#fff', font = 'Space', align = 'center', w = 2000) {
  c.fillStyle = color
  c.textAlign = align
  c.textBaseline = 'middle'
  c.font = '700 ' + size + 'px ' + font
  c.fillText(s, x, y, w)
}
export function line(c, f, w, ...points) {
  c.beginPath()
  for (let a of points) c.lineTo(...a)
  c.lineWidth = w
  c.strokeStyle = f
  c.stroke()
}
export const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
export function frames(draw) {
  let last = 0
  function loop(now) {
    requestAnimationFrame(loop)
    if (now - last < 16) return
    let dt = min(0.05, (now - last) / 1000)
    last = now
    if (!document.hidden) draw(dt, now / 1000)
  }
  requestAnimationFrame(loop)
}
export function night(c, w = 1080, h = 760) {
  let bg = c.createLinearGradient(0, 0, 0, h)
  bg.addColorStop(0, '#080c26')
  bg.addColorStop(1, '#633c89')
  paint(c, bg, 0, 0, w, h)
  for (let j = 0; j < 160; j++) dot(c, '#ffffff77', (j * 3191) % w, (j * 5791) % h, (j % 3) * 0.65)
  for (let j = 0; j < 36; j++) {
    let x = (j * w) / 36,
      bh = h * (0.035 + 0.139 * sin(j * 42) ** 2)
    paint(c, '#11152a', x, h - bh, w / 35, bh)
    for (let i = 0; i < bh - 12; i += 13)
      if (cos(i + j) > 0) paint(c, i % 2 ? '#e69864' : '#acc5f3', x + 5, h - bh + 6 + i, 8, 4)
  }
}
export function swatches(colors) {
  return (
    '<div class="swatches">' +
    colors
      .map(
        (f, i) =>
          '<button aria-label="Color ' +
          (i + 1) +
          '" style="--sw:' +
          f +
          '" data-col="' +
          f +
          '"></button>',
      )
      .join('') +
    '</div>'
  )
}
