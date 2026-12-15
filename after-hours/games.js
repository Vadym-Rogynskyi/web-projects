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
if (id === 3) {
  let foods = ['Salmon', 'Egg', 'Maki', 'Shrimp', 'Tuna', 'Rice']
  function svg(i) {
    let f = ['#ef7553', '#ffc13d', '#253639', '#ff8a5f', '#ca3b51', '#fffbf0'][i]
    let art =
      i === 2
        ? '<ellipse cx="50" cy="42" rx="33" ry="23" fill="#162b29"/><ellipse cx="50" cy="42" rx="26" ry="17" fill="#fffcf1"/><circle cx="46" cy="42" r="9" fill="#f58050"/><circle cx="58" cy="38" r="6" fill="#8caf36"/>'
        : i === 5
          ? '<path fill="#fff" d="M11 47 Q4 33 23 29Q39 7 50 21Q64 11 79 30Q97 31 89 47Z"/><path d="M9 44H91Q86 76 50 76Q14 76 9 44" fill="#ba2c28"/>'
          : '<rect x="12" y="33" width="77" height="36" rx="18" fill="white"/><rect x="6" y="21" width="89" height="32" rx="15" fill="' +
            f +
            '"/>' +
            (i === 1
              ? '<path fill="#193132" d="M41 21H58V69H41Z"/>'
              : i === 3
                ? '<path d="M79 38L98 15V55Z" fill="#c33326"/>'
                : '<path stroke="#ffb38e" stroke-width="4" d="M20 24l15 27m8-28 13 27m6-27 14 26"/>')
    return (
      '<svg viewBox="0 0 100 90" aria-hidden="true"><ellipse cx="50" cy="65" rx="45" ry="10" fill="#7b45272a"/>' +
      art +
      '</svg>'
    )
  }
  mount(
    '<h2 id="prompt">Next order</h2><div class="order" id="order"></div><div class="foods">' +
      foods.map((f, i) => '<button data-food="' + i + '">' + svg(i) + f + '</button>').join('') +
      '</div>',
    '<h2 id="clock">45 seconds</h2><p id="score"></p>' +
      btn('run', 'Start shift', true) +
      '<p id="notice" role="status"></p>',
    'Match each order from left to right. A mistake restarts that order. Finish as many trays as possible in 45 seconds.',
  )
  let active = false,
    score = 0,
    stop = 0,
    best = read('bento', 0),
    order = [0, 1, 2],
    k = 0
  function show() {
    $('order').innerHTML = order
      .map((v, i) => '<span class="' + (i < k ? 'done' : '') + '">' + svg(v) + foods[v] + '</span>')
      .join('')
    $('score').textContent = score + (score === 1 ? ' tray' : ' trays') + ' served  ·  Best ' + best
    document.querySelectorAll('[data-food]').forEach((b) => (b.disabled = !active))
  }
  function next() {
    k = 0
    order = Array.from({ length: score >= 5 ? 4 : 3 }, () => floor(random() * 6))
    show()
  }
  function tick() {
    if (!active) return
    let left = max(0, Math.ceil((stop - performance.now()) / 1000))
    $('clock').textContent = left + ' seconds'
    if (!left) {
      active = false
      best = max(score, best)
      save('bento', best)
      show()
      $('notice').textContent = 'Shift complete. You served ' + score + (score === 1 ? ' tray.' : ' trays.')
      $('run').textContent = 'Play again'
    }
  }
  $('run').onclick = () => {
    stop = performance.now() + 45000
    active = true
    score = 0
    next()
    $('run').textContent = 'Restart shift'
    $('notice').textContent = 'Pick the first dish.'
    tick()
  }
  document.querySelectorAll('[data-food]').forEach(
    (b) =>
      (b.onclick = () => {
        tick()
        if (!active) return
        if (+b.dataset.food !== order[k]) {
          k = 0
          $('notice').textContent = 'Try this order again.'
        } else if (++k === order.length) {
          score++
          next()
          $('notice').textContent = 'Served!'
        } else $('notice').textContent = 'Next dish, please.'
        show()
      }),
  )
  show()
  setInterval(tick, 120)
}
if (id === 5) {
  let c = mount(
    cv(1080, 670),
    '<h2 id="dist"></h2><p id="score"></p>' +
      btn('start', 'Start run', true) +
      btn('jump', 'Jump') +
      btn('pause', 'Pause'),
    'Tap the scene, use Jump or press Space. Jump again in midair for extra height. Collect gold sparks and avoid gaps.',
  )
  let x = 190,
    y = 0,
    vy = 0,
    air = 0,
    speed = 0,
    distance = 0,
    score = 0,
    platforms = [],
    playing = false,
    over = false,
    paused = false,
    best = read('running', 0),
    t = 0
  function expand() {
    let last = platforms.at(-1)
    while (last.x + last.w < 1300) {
      let y = max(324, min(545, last.y + random() * 162 - 81))
      last = { x: last.x + last.w + 91 + random() * 100, y, w: 207 + random() * 205, spark: true }
      platforms.push(last)
    }
  }
  function init() {
    platforms = [{ x: -60, w: 548, y: 470, spark: true }]
    expand()
    y = 470
    air = 0
    vy = 0
    t = 0
    score = distance = 0
    speed = 320
    over = paused = false
    status()
  }
  function status() {
    $('dist').textContent = floor(distance) + ' m  ·  ' + score + ' sparks'
    $('score').textContent = 'Best distance  ' + best + ' m'
    $('pause').disabled = $('jump').disabled = !playing
    $('pause').textContent = paused ? 'Resume' : 'Pause'
    $('start').textContent = over ? 'Play again' : playing ? 'Restart run' : 'Start run'
  }
  function jump() {
    if (playing && !paused && air < 2) {
      vy = -669
      air++
    }
  }
  $('start').onclick = () => {
    playing = true
    init()
  }
  $('pause').onclick = () => {
    paused = !paused
    status()
  }
  $('jump').onclick = jump
  c.canvas.onclick = () => {
    if (!playing) $('start').click()
    else jump()
  }
  document.addEventListener('keydown', (e) => {
    if (e.code === 'Space' && !e.repeat) {
      e.preventDefault()
      c.canvas.click()
    }
  })
  document.onvisibilitychange = () => {
    if (playing && document.hidden) {
      paused = true
      status()
    }
  }
  init()
  frames((dt) => {
    if (playing && !paused) {
      t += dt
      speed = min(535, 320 + t * 5)
      distance += dt * speed * 0.041
      let prev = y
      vy += dt * 1610
      y += vy * dt
      let grounded = false
      for (let o of platforms) {
        o.x -= speed * dt
        if (x >= o.x - 12 && x <= o.x + o.w + 12 && vy >= 0 && prev <= o.y && y >= o.y) {
          vy = 0
          y = o.y
          air = 0
          grounded = true
        }
        if (o.spark && Math.hypot(o.x + o.w * 0.55 - x, o.y - 115 - y + 26) < 49) {
          score++
          o.spark = false
        }
      }
      if (!grounded && !air) air = 1
      platforms = platforms.filter((o) => o.x + o.w > 0)
      expand()
      if (y > 725) {
        over = true
        playing = false
        best = max(best, floor(distance))
        save('running', best)
      }
      status()
    }
    night(c, 1080, 670)
    dot(c, '#ffd6b3', 817, 139, 79)
    for (let i = 0; i < 18; i++) {
      let x = i * 135 - ((distance * 6) % 135) - 130,
        h = 80 + 140 * (0.5 + 0.5 * sin(i * 7.3))
      paint(c, '#272044', x, 480 - h, 120, 270 + h)
      for (let j = 0; j < 6; j++)
        for (let k = 0; k < 4; k++)
          paint(c, (i + j + k) % 3 ? '#534580' : '#ffbb89', x + 14 + k * 25, 502 - h + j * 37, 11, 17)
    }
    for (let o of platforms) {
      paint(c, '#171530', o.x, o.y, o.w, 400)
      paint(c, p.alt, o.x, o.y, o.w, 9)
      for (let k = 0; k < o.w - 22; k += 27) paint(c, '#372f59', o.x + k + 5, o.y + 31, 17, 9)
      if (o.spark) {
        let b = o.y - 115 + 6 * sin(6 * t)
        dot(c, '#ffec7444', o.x + o.w * 0.55, b, 26)
        dot(c, '#ffda47', o.x + o.w * 0.55, b, 14)
      }
    }
    if (!over) {
      c.save()
      c.translate(x, y - 32)
      c.rotate(0.1 * sin(t * 14))
      paint(c, '#f6ffff', -26, -30, 52, 58, 20)
      paint(c, '#2d2955', -7, -14, 7, 16, 4)
      paint(c, '#2d2955', 12, -14, 7, 16, 4)
      for (let i = -1; i <= 1; i++) dot(c, '#fff', i * 17, 24, 9)
      c.restore()
    }
    if (!playing || paused) {
      text(c, paused ? 'Paused' : over ? 'Game over' : 'Ghost Run', 535, 245, 99, '#fff', 'Bric')
      text(c, paused ? 'Press Resume' : 'Tap to run', 540, 323, 34)
    }
  })
}
if (id === 14) {
  let c = mount(
    cv(810, 840),
    '<h2 id="round"></h2><p id="pins"></p>' +
      range('aim', 'Aim', -90, 90, 0) +
      range('curve', 'Spin', -60, 60, 10) +
      btn('bowl', 'Roll ball', true) +
      btn('reset', 'New game'),
    'Five frames with up to two rolls each. Each pin scores one point. A strike ends the frame without a bonus.',
  )
  let pins,
    ball,
    moving,
    total,
    frame,
    roll,
    remaining,
    delay,
    best = read('bowling', 0),
    angle
  function setPins() {
    pins = []
    for (let j = 0; j < 4; j++)
      for (let i = 0; i <= j; i++) pins.push({ x: (i - j / 2) * 60, z: 800 + j * 53, hit: false })
    roll = 1
  }
  function reset() {
    total = 0
    frame = 1
    moving = false
    delay = 0
    setPins()
    status()
  }
  function status() {
    $('round').textContent =
      frame > 5 ? 'Final score ' + total + ' / 50' : 'Frame ' + frame + ' of 5  ·  Roll ' + roll
    $('pins').textContent = total + ' pins down  ·  Best ' + best
    $('bowl').disabled = frame > 5 || moving || delay > 0
    $('curve').disabled = $('aim').disabled = moving || delay > 0
  }
  $('reset').onclick = reset
  reset()
  let pos = (z) => (val('aim') * 1.6 * z) / 870 + val('curve') * 1.1 * (z / 870) ** 2
  $('bowl').onclick = () => {
    ball = { z: 0, x: 0 }
    moving = true
    status()
  }
  function project(x, z) {
    let s = 1 - z * 0.00062
    return [405 + s * x * 1.68, 754 - z * 0.633, s]
  }
  function tick(dt) {
    if (moving) {
      ball.z += dt * 680
      ball.x = pos(ball.z)
      for (let pin of pins)
        if (!pin.hit && abs(ball.x) < 151 && Math.hypot(pin.x - ball.x, pin.z - ball.z) < 42) {
          pin.hit = true
          total++
          for (let other of pins)
            if (
              !other.hit &&
              other.z > pin.z &&
              abs(other.x - pin.x - (other.z - pin.z) * 0.37 * Math.sign(pin.x - ball.x)) < 23
            ) {
              other.hit = true
              total++
            }
        }
      if (ball.z > 1060) {
        moving = false
        delay = 0.68
        status()
      }
    }
    if (delay > 0 && (delay -= dt) <= 0) {
      if (roll === 2 || pins.every((v) => v.hit)) {
        frame++
        if (frame <= 5) setPins()
        else {
          best = max(total, best)
          save('bowling', best)
        }
      } else roll++
      status()
    }
  }
  frames((dt, t) => {
    tick(dt / 2)
    tick(dt / 2)
    paint(c, '#211937', 0, 0, 810, 840)
    text(c, 'LUCKY    LANES', 405, 54, 54, p.color, 'Bric')
    for (let i = -5; i <= 5; i++) {
      let x = i * 30
      c.beginPath()
      for (let [u, z] of [
        [x - 15, 0],
        [x - 15, 1020],
        [x + 15, 1020],
        [x + 15, 0],
      ]) {
        let a = project(u, z)
        c.lineTo(a[0], a[1])
      }
      c.fillStyle = i % 2 ? '#aa664e' : '#c67b51'
      c.fill()
    }
    for (let k of [-1, 1]) line(c, p.alt, 7, project(k * 168, 0), project(k * 168, 1020))
    for (let pin of [...pins].reverse())
      if (!pin.hit) {
        let [x, y, s] = project(pin.x, pin.z)
        dot(c, '#fff5dd', x, y, 34 * s)
        paint(c, '#fff5dd', x - 14 * s, y - 77 * s, 28 * s, 67 * s)
        paint(c, '#e14051', x - 16 * s, y - 61 * s, 32 * s, 19 * s)
        dot(c, '#fff5dd', x, y - 80 * s, 22 * s)
      }
    if (!moving && !delay && frame <= 5)
      for (let z = 60; z < 820; z += 46) {
        let [x, y] = project(pos(z), z)
        dot(c, '#fff8', x, y, 5)
      }
    if ((moving || !delay) && frame <= 5) {
      let [x, y, s] = project(moving ? ball.x : 0, moving ? ball.z : 0)
      dot(c, '#4538ac', x, y, 53 * s)
      dot(c, '#aa81fc', x - 16 * s, y - 17 * s, 15 * s)
      for (let i = 0; i < 3; i++)
        dot(c, '#151539', x + 13 * s * cos((i * tau) / 3), y + 13 * s * sin((i * tau) / 3), 5 * s)
    }
    if (frame > 5) text(c, total + ' / 50', 405, 442, 98, '#fff', 'Bric')
  })
}
