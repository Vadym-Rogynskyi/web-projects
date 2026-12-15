import {
  p,
  id,
  app,
  $,
  icon,
  read,
  save,
  num,
  range,
  input,
  select,
  btn,
  cv,
  val,
  mount,
  download,
  paint,
  dot,
  text,
  line,
  frames,
  night,
  swatches,
  reduced,
  say,
  sin,
  cos,
  PI,
  tau,
  random,
  round,
  floor,
  min,
  max,
  sqrt,
  abs,
} from './ui.js'
import { drawCity } from './city.js'
const colors = ['#fc398c', '#5fe3ff', '#ffc145', '#a38aff', '#96fe82', '#ff7469', '#ffffff']
const exportBtn = btn('export', icon('down', 18) + ' Save PNG', true)
let render,
  ink = colors[0],
  timer = 0
if (id === 0) {
  const c = mount(
    cv(1200, 840),
    input('word', 'Sign text', 'MIDNIGHT', 18) +
      select('style', 'Lettering', ['Bold', 'Outline', 'Serif'], 1) +
      swatches(colors) +
      range('shine', 'Glow', 0, 100, 72, 1, '%') +
      select('edge', 'Frame', ['Capsule', 'Box', 'Bare']) +
      exportBtn,
  )
  render = () => {
    paint(c, '#0e0f23', 0, 0, 1200, 840)
    for (let j = 0; j < 14; j++)
      for (let k = -1; k < 7; k++)
        paint(c, j % 3 ? '#1d1930' : '#1c192d', k * 210 + 105 * (j % 2), j * 67, 204, 61, 6)
    let g = c.createRadialGradient(600, 430, 30, 600, 430, 633)
    g.addColorStop(0, ink + '50')
    g.addColorStop(1, ink + '00')
    paint(c, g, 0, 0, 1200, 840)
    for (let j of [302, 902]) paint(c, '#131427', j, 0, 8, 245)
    let s = $('word').value || ' ',
      font = ['Bric', 'Space', 'Fraunces'][val('style')]
    c.save()
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = '700 158px ' + font
    c.lineJoin = 'round'
    function shape(stroke, w) {
      c.strokeStyle = stroke
      c.lineWidth = w
      if (val('style') === 1) c.strokeText(s, 600, 426, 932)
      else {
        c.fillStyle = stroke
        c.fillText(s, 600, 426, 922)
      }
      if (val('edge') !== 2) {
        c.beginPath()
        c.roundRect(60, 244, 1080, 356, val('edge') === 0 ? 179 : 27)
        c.stroke()
      }
    }
    c.shadowColor = ink
    c.shadowBlur = val('shine') * 0.91
    shape(ink, 12)
    c.shadowBlur = val('shine') * 0.32
    shape(ink, 10)
    c.shadowBlur = 7
    shape('#fff5fd', 3.1)
    c.restore()
  }
}
if (id === 2) {
  let c = mount(
    cv(1280, 1184),
    range('floor', 'Upper floors', 2, 14, 8) +
      range('width', 'Building width', 14, 31, 22, 1, ' m') +
      range('depth', 'Building depth', 12, 25, 18, 1, ' m') +
      range('view', 'Rotation', 9, 80, 38, 1, '°') +
      '<h2 id="sq"></h2>' +
      exportBtn,
    'Gross floor area includes one ground floor. Each level uses the same rectangular footprint.',
  )
  render = () => {
    drawCity(c, 2, 0, (val('view') * PI) / 180, {
      w: val('width') / 4,
      d: val('depth') / 4,
      h: 2.25 + val('floor') * 1.08,
    })
    $('sq').textContent =
      ((1 + val('floor')) * val('width') * val('depth')).toLocaleString('en-US') + ' m² total'
  }
}
if (id === 6) {
  let c = mount(
    cv(1080, 1350),
    input('heading', 'Event name', 'ECHO CLUB', 22) +
      input('subtitle', 'Details', 'FRIDAY  •  10 PM  /  ROOM 03', 42) +
      select('print', 'Artwork', ['Eclipse', 'Wavelength', 'Staircase']) +
      select('paper', 'Ink palette', ['Mandarin', 'Ink blue', 'Acid', 'Cherry']) +
      btn('shuffle', 'Shuffle design') +
      exportBtn,
  )
  let twist = 0
  $('shuffle').onclick = () => {
    twist = random() * 3
    $('print').value = (val('print') + 1 + floor(random() * 2)) % 3
    $('paper').value = (val('paper') + 1 + floor(random() * 3)) % 4
    render()
  }
  render = () => {
    let [bg, f, a] = [
      ['#f5e8ce', '#211c25', '#ff532f'],
      ['#202559', '#ffdfb7', '#7093ff'],
      ['#d3fa54', '#14222c', '#ff5b76'],
      ['#a82339', '#ffd5c0', '#ff7239'],
    ][val('paper')]
    paint(c, bg, 0, 0, 1080, 1350)
    text(c, $('heading').value, 540, 149, 192, f, 'Bric', 'center', 975)
    paint(c, f, 60, 274, 960, 6)
    c.save()
    c.beginPath()
    c.rect(60, 308, 960, 884)
    c.clip()
    if (!val('print')) {
      dot(c, a, 540, 741, 430)
      for (let i = 0; i < 26; i++) {
        let w = 360 * sqrt(1 - ((i - 13) / 13) ** 2)
        paint(c, f, 534 - w + 116 * sin(twist + i * 0.14), 456 + 22 * i, 2 * w, 16)
      }
    }
    if (val('print') === 1) {
      for (let i = 0; i < 30; i++) {
        c.beginPath()
        for (let x = 0; x <= 980; x += 5)
          c.lineTo(60 + x, 484 + i * 21 + 150 * sin(x * 0.009 + i * 0.15 + twist))
        c.strokeStyle = i < 15 ? a : f
        c.lineWidth = 11
        c.stroke()
      }
    }
    if (val('print') === 2) {
      paint(c, a, 60, 308, 960, 884)
      c.translate(540, 753)
      for (let j = 0; j < 25; j++) {
        let r = 406 - j * 16
        paint(c, j % 2 ? bg : f, -r, -r, 2 * r, 2 * r)
        c.rotate(0.11 + twist * 0.071)
      }
    }
    c.restore()
    paint(c, f, 60, 1211, 960, 6)
    text(c, $('subtitle').value, 540, 1276, 53, f, 'Space', 'center', 950)
  }
}
if (id === 7) {
  let c = mount(
    cv(1000, 1130),
    input('note', 'Card message', 'For you', 32) +
      select('mix', 'Flower mix', ['Peach garden', 'Wild violet', 'High summer']) +
      range('count', 'Stems', 5, 30, 17) +
      range('petals', 'Petals', 4, 15, 8) +
      btn('arrange', 'New arrangement') +
      exportBtn,
  )
  let seed = 7
  $('arrange').onclick = () => {
    seed += 18
    render()
  }
  render = () => {
    let v = seed,
      R = () => (v = (v * 16807) % 2147483647) / 2147483647
    let [paper, ...col] = [
      ['#f5e4ce', '#ee6762', '#ffba68', '#fffaf1', '#ef8cb0'],
      ['#e5e5f2', '#c999ef', '#7156b6', '#fffaff', '#ff982f'],
      ['#fedf8b', '#ff6037', '#e83b39', '#fff6d5', '#f29925'],
    ][val('mix')]
    paint(c, paper, 0, 0, 1000, 1130)
    let flowers = []
    for (let i = 0; i < val('count'); i++) {
      let a = i * 2.39996 + seed,
        r = sqrt((i + 0.4) / val('count')),
        x = 500 + 355 * r * cos(a),
        y = 411 + 248 * r * sin(a)
      line(c, '#266554', 8, [500 + 24 * cos(a), 897], [x, y])
      let l = 0.48 + R() * 0.26
      c.save()
      c.translate(500 + (x - 500) * l, 897 + (y - 897) * l)
      c.rotate(a)
      c.beginPath()
      c.ellipse(0, -64, 22, 76, 0.46, 0, tau)
      c.fillStyle = i % 2 ? '#538c58' : '#296a50'
      c.fill()
      c.restore()
      flowers.push([x, y, 50 + R() * 54, col[i % 4], a])
    }
    for (let [x, y, r, f, a] of flowers) {
      c.save()
      c.translate(x, y)
      c.rotate(a)
      for (let k = 0; k < val('petals'); k++) {
        c.rotate(tau / val('petals'))
        c.beginPath()
        c.ellipse(0, -r * 0.53, r * 0.31, r * 0.58, 0.12, 0, tau)
        c.fillStyle = f
        c.fill()
      }
      dot(c, '#492946', 0, 0, r * 0.23)
      dot(c, '#ffbe36', 0, 0, r * 0.13)
      c.restore()
    }
    paint(c, '#c34636', 435, 807, 130, 39, 16)
    text(c, $('note').value, 500, 1002, 99, '#215846', 'Fraunces', 'center', 880)
  }
}
if (id === 10) {
  let c = mount(
    cv(640, 640),
    '<h2>16 × 16 canvas</h2>' +
      swatches(colors.concat('#15142c')) +
      '<div class="row">' +
      btn('mirror', 'Mirror') +
      btn('erase', 'Eraser') +
      '</div><div class="row">' +
      btn('undo', 'Undo') +
      btn('clear', 'Clear') +
      '</div>' +
      exportBtn,
    'Drag to paint. The PNG uses a transparent background.',
  )
  let pixels = read('pixels', null),
    history = [],
    mirror = false,
    erase = false,
    down = false
  if (!pixels) {
    pixels = Array(256).fill(null)
    ;[
      '10000000001',
      '11000000011',
      '11100000111',
      '11111111111',
      '11111111111',
      '11001110011',
      '11001110011',
      '11111111111',
      '01111011110',
      '00111111100',
    ].forEach((s, i) =>
      [...s].forEach((n, j) => {
        if (+n) pixels[16 * (3 + i) + j + 2] = i < 8 ? '#a7ef66' : '#5fe3ff'
      }),
    )
  }
  function draw(ctx, bg = true) {
    ctx.clearRect(0, 0, 640, 640)
    pixels.forEach((f, i) => {
      let x = i % 16,
        y = floor(i / 16)
      if (bg || f) paint(ctx, f || ((x + y) % 2 ? '#1d2540' : '#27304b'), x * 40, y * 40, 40, 40)
    })
  }
  render = () => {
    draw(c)
    save('pixels', pixels)
  }
  function remember() {
    history.push([...pixels])
    if (history.length > 50) history.shift()
  }
  function stroke(e) {
    let b = c.canvas.getBoundingClientRect(),
      x = floor((16 * (e.clientX - b.left)) / b.width),
      y = floor((16 * (e.clientY - b.top)) / b.height)
    if (!down || x < 0 || x > 15 || y < 0 || y > 15) return
    pixels[y * 16 + x] = erase ? null : ink
    if (mirror) pixels[y * 16 + 15 - x] = erase ? null : ink
    render()
  }
  c.canvas.onpointerdown = (e) => {
    down = true
    remember()
    c.canvas.setPointerCapture(e.pointerId)
    stroke(e)
  }
  c.canvas.onpointermove = stroke
  c.canvas.onlostpointercapture = () => (down = false)
  $('undo').onclick = () => {
    if (history.length) {
      pixels = history.pop()
      render()
    }
  }
  $('mirror').onclick = () => $('mirror').setAttribute('aria-pressed', (mirror = !mirror))
  $('erase').onclick = () => $('erase').setAttribute('aria-pressed', (erase = !erase))
  $('clear').onclick = () => {
    remember()
    pixels.fill(null)
    render()
  }
  $('export').onclick = () => {
    let el = document.createElement('canvas')
    el.width = el.height = 640
    draw(el.getContext('2d'), false)
    download(el)
  }
}
if (id === 13) {
  let c = mount(
    cv(),
    select('shape', 'Formation', ['Heart', 'Spiral', 'Sphere', 'Ripple', 'Butterfly']) +
      range('swarm', 'Lights', 100, 650, 400, 25) +
      range('rate', 'Motion speed', 1, 8, 3) +
      btn('cycle', 'Auto choreography') +
      btn('freeze', 'Pause') +
      exportBtn,
  )
  let paused = reduced,
    auto = !reduced,
    points = [],
    phase = 0
  function labels() {
    $('cycle').setAttribute('aria-pressed', auto)
    $('freeze').textContent = paused ? 'Play' : 'Pause'
  }
  $('cycle').onclick = () => {
    auto = !auto
    paused = false
    phase = 0
    labels()
  }
  $('freeze').onclick = () => {
    paused = !paused
    labels()
  }
  $('shape').onchange = () => {
    auto = false
    labels()
  }
  labels()
  render = () => {
    night(c)
    for (let i = 0; i < val('swarm'); i++) {
      let q = i / val('swarm'),
        a = q * tau,
        r = 260 * sqrt(q),
        b = 2.39996 * i + timer * 0.27,
        x,
        y,
        z = 0
      switch (val('shape')) {
        case 0:
          x = 298 * sin(a) ** 3
          y = -18 * (13 * cos(a) - 5 * cos(2 * a) - 2 * cos(3 * a) - cos(4 * a))
          z = 41 * cos(a * 23 + timer)
          break
        case 1:
          x = r * cos(11 * a + timer)
          y = r * sin(11 * a + timer)
          break
        case 2:
          y = 500 * q - 250
          r = sqrt(62500 - y * y)
          x = r * cos(b)
          z = r * sin(b)
          break
        case 3:
          x = 375 * cos(b) * sqrt(q)
          y = 160 * sin(b) * sqrt(q) + 58 * cos(18 * q - timer)
          break
        case 4:
          r = 80 * (Math.exp(cos(a * 6)) - 2 * cos(a * 24) + sin(a / 2) ** 5)
          x = r * sin(a * 6)
          y = -r * cos(a * 6)
          z = 32 * sin(timer + i)
      }
      let goal = [540 + x + 0.23 * z, 332 + y + z * 0.17],
        old = points[i] || goal
      points[i] = old.map((u, k) => u + (goal[k] - u) * (paused ? 1 : 0.079))
      let f = i % 3 ? p.color : p.alt
      dot(c, f + '30', ...points[i], 8)
      dot(c, f, ...points[i], max(1.2, 3 + z * 0.005))
    }
  }
  frames((dt) => {
    if (paused) return
    timer += dt * val('rate') * 0.55
    phase += dt
    if (auto && phase > 5) {
      phase = 0
      $('shape').value = (val('shape') + 1) % 5
    }
    render()
  })
}
function palette() {
  document.querySelectorAll('[data-col]').forEach((b) => {
    b.setAttribute('aria-pressed', b.dataset.col === ink)
    b.onclick = () => {
      ink = b.dataset.col
      if ($('erase')?.getAttribute('aria-pressed') === 'true') $('erase').click()
      palette()
      render()
    }
  })
}
palette()
if (id !== 10) $('export').onclick = () => download()
app.addEventListener('input', () => render())
render()
document.fonts.ready.then(() => render())
