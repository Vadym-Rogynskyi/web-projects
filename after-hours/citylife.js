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
if (id === 4) {
  let names = [
    'Port',
    'Gallery',
    'Circle',
    'Mint',
    'Docks',
    'Museum',
    'Cafe',
    'Arcade',
    'Garden',
    'Theatre',
    'Hill',
    'Lake',
    'Park',
  ]
  let pts = [
    [109, 161],
    [363, 161],
    [592, 388],
    [786, 388],
    [960, 212],
    [104, 584],
    [362, 584],
    [792, 584],
    [961, 584],
    [363, 388],
    [592, 161],
    [786, 161],
    [592, 584],
  ]
  let routes = [
      [0, 1, 2, 3, 4],
      [5, 6, 12, 7, 8],
      [1, 9, 6],
      [10, 2, 12],
      [4, 11, 10, 1],
      [9, 2],
      [3, 7],
    ],
    times = [[5, 9, 5, 6], [4, 6, 4, 5], [4, 6], [6, 4], [3, 5, 4], [3], [5]],
    ln = [0, 1, 2, 3, 4, 0, 1],
    colors = ['#ef6582', '#48dbcb', '#fda958', '#ac8afe', '#65bcff']
  let c = mount(
    cv(),
    select('source', 'From', names) +
      select('goal', 'To', names, 8) +
      range('transfer', 'Transfer penalty', 0, 12, 4, 1, ' min') +
      btn('swap', 'Swap stations') +
      '<h2 id="duration"></h2><p id="directions"></p>',
    'Fictional timetable. Times include line changes and exclude initial waiting. Tap the map to choose endpoints.',
  )
  let edges = []
  routes.forEach((r, k) =>
    r.slice(1).forEach((b, i) => {
      let a = r[i]
      for (let [x, y] of [
        [a, b],
        [b, a],
      ])
        edges.push({ x, y, t: times[k][i], l: ln[k] })
    }),
  )
  let nextPick = 'source',
    path = []
  function calc() {
    let seen = new Set(),
      q = [{ station: val('source'), cost: 0, last: -1, steps: [] }],
      answer
    while (q.length) {
      q.sort((a, b) => b.cost - a.cost)
      let v = q.pop(),
        key = v.station + '-' + v.last
      if (seen.has(key)) continue
      seen.add(key)
      if (v.station === val('goal')) {
        answer = v
        break
      }
      for (let e of edges.filter((e) => e.x === v.station))
        q.push({
          station: e.y,
          last: e.l,
          cost: v.cost + e.t + (v.last < 0 || v.last === e.l ? 0 : val('transfer')),
          steps: v.steps.concat(e),
        })
    }
    path = answer.steps
    $('duration').textContent = answer.cost + ' min'
    let transfers = path.filter((e, i) => i && e.l !== path[i - 1].l).length
    $('directions').innerHTML = path.length
      ? '<span class="fine">' +
        transfers +
        ' transfer' +
        (transfers === 1 ? '' : 's') +
        '</span><br>' +
        names[val('source')] +
        path.map((e) => ' <span style="color:' + colors[e.l] + '">→ ' + names[e.y] + '</span>').join('')
      : 'You’re already there.'
  }
  app.addEventListener('input', calc)
  $('swap').onclick = () => {
    let a = val('source')
    $('source').value = val('goal')
    $('goal').value = a
    calc()
  }
  c.canvas.onclick = (e) => {
    let r = c.canvas.getBoundingClientRect(),
      i = pts.findIndex(
        ([x, y]) =>
          Math.hypot(
            x - ((e.clientX - r.left) / r.width) * 1080,
            y - ((e.clientY - r.top) / r.height) * 760,
          ) < 58,
      )
    if (i < 0) return
    $(nextPick).value = i
    nextPick = nextPick === 'source' ? 'goal' : 'source'
    calc()
  }
  calc()
  frames((dt, t) => {
    paint(c, '#11182a', 0, 0, 1080, 760)
    c.lineCap = 'round'
    for (let x = 20; x < 1080; x += 33) for (let y = 25; y < 760; y += 33) dot(c, '#ffffff22', x, y, 1.8)
    text(c, 'NIGHT  /  TRANSIT', 52, 55, 27, '#88a0bc', 'Space', 'left')
    for (let e of edges) line(c, colors[e.l] + '65', 10, pts[e.x], pts[e.y])
    for (let e of path) line(c, colors[e.l], 16, pts[e.x], pts[e.y])
    pts.forEach(([x, y], i) => {
      let on = [val('source'), val('goal')].includes(i)
      dot(c, on ? p.color : '#fff', x, y, on ? 25 : 14)
      dot(c, '#11182a', x, y, on ? 13 : 7)
      text(c, names[i], x, y + (y > 500 ? 51 : -47), 27, on ? p.color : '#eff1ff')
    })
    if (path.length && !reduced) {
      let j = (t * 0.67) % path.length,
        e = path[floor(j)],
        a = pts[e.x],
        b = pts[e.y]
      dot(c, '#fff', a[0] + (j % 1) * (b[0] - a[0]), a[1] + (j % 1) * (b[1] - a[1]), 10)
    }
    text(c, 'LINE', 54, 704, 20, '#a1aecf', 'Space', 'left')
    colors.forEach((f, i) => {
      dot(c, f, 165 + 75 * i, 704, 21)
      text(c, String(i + 1), 165 + 75 * i, 705, 22, '#11182a')
    })
  })
}
if (id === 9) {
  let c = mount(
    cv(),
    range('sales', 'Cups sold', 0, 400, 145) +
      range('price', 'Price per cup · USD', 1, 12, 5.5, 0.25) +
      range('cost', 'Variable cost · USD', 0.5, 8, 1.75, 0.25) +
      range('fixed', 'Fixed shift costs · USD', 0, 850, 365, 5) +
      btn('reset', 'Reset scenario'),
    'Illustrative one-shift model. All cups have the same price and cost. Fixed costs include staffing. Excludes taxes.',
  )
  function draw() {
    let q = val('sales'),
      margin = val('price') - val('cost'),
      fixed = val('fixed'),
      net = q * margin - fixed,
      be = margin > 0 ? Math.ceil(fixed / margin) : fixed === 0 ? 0 : null
    let money = (v) => v.toLocaleString('en-US', { style: 'currency', currency: 'USD' })
    paint(c, '#341e21', 0, 0, 1080, 760)
    text(c, 'SHIFT PROFIT', 69, 72, 24, p.color, 'Space', 'left')
    text(c, money(net), 65, 167, 100, net >= 0 ? '#ffedce' : '#ff9384', 'Fraunces', 'left', 610)
    text(c, 'BREAK-EVEN', 995, 72, 24, p.color, 'Space', 'right')
    text(c, be === null ? 'Unreachable' : be + ' cups', 995, 162, 49, '#fff', 'Space', 'right', 330)
    let hi = max(30, margin * 400 - fixed),
      lo = min(-fixed, margin * 400 - fixed, -30),
      x = (n) => 94 + n * 2.24,
      y = (n) => 286 + ((hi - n) * 340) / (hi - lo)
    for (let v = 0; v <= 400; v += 100) {
      line(c, '#ffffff28', 2, [x(v), 259], [x(v), 636])
      text(c, v, x(v), 670, 25, '#eac4af')
    }
    line(c, '#ffb8a1', 2, [x(0), y(0)], [x(400), y(0)])
    text(c, '$0', 53, y(0), 25, '#fff')
    line(c, '#f9c355', 7, [x(0), y(-fixed)], [x(400), y(400 * margin - fixed)])
    line(c, '#fff8', 3, [x(q), y(net)], [x(q), 635])
    dot(c, '#fff', x(q), y(net), 13)
    text(c, 'Cups sold', 543, 725, 26, '#fff0dc')
  }
  app.oninput = draw
  $('reset').onclick = () => {
    for (let el of app.querySelectorAll('input')) {
      el.value = el.defaultValue
      el.oninput()
    }
    draw()
  }
  draw()
  document.fonts.ready.then(draw)
}
if (id === 11) {
  let films = ['North Pier', 'Letters to June', 'Last Exit', 'Violet Rain', 'Second Serve', 'Hotel Orion'],
    minutes = [113, 99, 127, 84, 105, 141],
    options = films.map((v, i) => v + ' · ' + minutes[i] + ' min')
  let when = (t) =>
    '<label>' + t[1] + '<input type="time" id="' + t[0] + '" value="' + t[2] + '" required></label>'
  mount(
    '<div class="ticket" id="ticket"></div>',
    select('first', 'Feature one', options) +
      select('second', 'Feature two', options, 3) +
      '<div class="row">' +
      when(['start', 'Showtime', '19:30']) +
      when(['train', 'Last train', '23:35']) +
      '</div>' +
      range('break', 'Intermission', 0, 60, 15, 5, ' min') +
      range('walk', 'Walk to station', 0, 45, 12, 1, ' min') +
      btn('shuffle', 'Pick a double bill'),
    'Fictional films and times. A train before showtime runs the next day. No trailers included.',
  )
  let mins = (k) => $(k).valueAsNumber / 60000,
    clock = (t) => num(floor(t / 60) % 24) + ':' + num(t % 60) + (t >= 1440 ? ' +1d' : '')
  function render() {
    let a = val('first'),
      b = val('second'),
      s = mins('start'),
      t = mins('train')
    if (!Number.isFinite(s + t)) {
      $('ticket').textContent = 'Enter both times.'
      return
    }
    if (t < s) t += 1440
    let two = s + minutes[a] + val('break'),
      end = two + minutes[b],
      gap = t - end - val('walk')
    $('ticket').innerHTML =
      '<h2>Double feature</h2><div>' +
      films[a] +
      '<b>' +
      clock(s) +
      '</b></div><div>' +
      films[b] +
      '<b>' +
      clock(two) +
      '</b></div><div>Credits end<b>' +
      clock(end) +
      '</b></div><div>Arrive at station<b>' +
      clock(end + val('walk')) +
      '</b></div><div><b>' +
      (gap < 0 ? 'Miss by ' + -gap : gap === 0 ? 'No time to spare' : gap + ' minutes to spare') +
      (gap < 0 ? ' min' : '') +
      '</b></div>'
  }
  $('shuffle').onclick = () => {
    $('first').value = floor(random() * 6)
    $('second').value = (val('first') + 1 + floor(random() * 5)) % 6
    render()
  }
  app.oninput = render
  render()
}
