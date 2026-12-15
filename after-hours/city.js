// Orthographic projection of a city block. World units run east, south, and up.
// Each facade is painted in its own local coordinate system.
import { places } from './places.js'
const { sin, cos, abs, PI } = Math
export function drawCity(c, id, t = 0, angle = 0.672, custom = {}) {
  let p = places[id],
    A = p.color,
    B = p.alt,
    W = custom.w || p.width,
    D = custom.d || p.depth,
    H = custom.h || p.height
  let seed = 5001 + id,
    rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  let s = c.canvas.width / 800,
    unit = Math.min(41.8, 370 / (H + 1.2)),
    co = cos(angle),
    si = sin(angle),
    pitch = 0.466
  let wall = [
    '#543059',
    '#353250',
    '#234864',
    '#813934',
    '#244955',
    '#46265d',
    '#623b39',
    '#3d4b58',
    '#303d62',
    '#70423b',
    '#356158',
    '#71394b',
    '#505777',
    '#3a4566',
    '#755050',
  ][id]
  let P = (x, z, y) => [400 + unit * (x * co - z * si), 478 + unit * ((z * co + x * si) * pitch - y * 0.89)]
  c.setTransform(s, 0, 0, s, 0, 0)
  c.clearRect(0, 0, 800, 740)
  c.lineJoin = 'round'
  c.lineCap = 'round'
  function rect(x, y, w, h, f) {
    c.fillStyle = f
    c.fillRect(x, y, w, h)
  }
  function circle(x, y, r, f) {
    c.beginPath()
    c.arc(x, y, r, 0, PI * 2)
    c.fillStyle = f
    c.fill()
  }
  function poly(f, ...points) {
    c.beginPath()
    for (let a of points) c.lineTo(...a)
    c.closePath()
    c.fillStyle = f
    c.fill()
  }
  function line(f, w, ...points) {
    c.beginPath()
    for (let a of points) c.lineTo(...a)
    c.lineWidth = w
    c.strokeStyle = f
    c.stroke()
  }
  function glow(x, y, r, f) {
    let g = c.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, f)
    g.addColorStop(1, f.slice(0, 7) + '00')
    circle(x, y, r, g)
  }
  function disk(a, r, f) {
    circle(...a, r, f)
  }
  function edge(a, b, col, w = 1.1) {
    line(col, w, P(...a), P(...b))
  }
  function lamp(a, r, f) {
    let pos = P(...a)
    glow(...pos, r * 6, f + '58')
    disk(pos, r, f)
    disk(pos, r * 0.5, '#fffade')
  }
  function level(x, z, y, w, d, f) {
    poly(f, P(x, z, y), P(x + w, z, y), P(x + w, z + d, y), P(x, z + d, y))
  }
  function block(x, z, y, w, d, h, top, front = '#22233b', side = '#171931') {
    poly(front, P(x, z + d, y), P(x + w, z + d, y), P(x + w, z + d, y + h), P(x, z + d, y + h))
    poly(side, P(x + w, z, y), P(x + w, z + d, y), P(x + w, z + d, y + h), P(x + w, z, y + h))
    level(x, z, y + h, w, d, top)
  }
  function face(side, x, z, y, w, h, fn) {
    c.save()
    let pt = P(x, z, y + h)
    let u = unit / 100
    c.transform((side ? si : co) * u, (side ? -co : si) * u * pitch, 0, u * 0.89, ...pt)
    fn(w * 100, h * 100)
    c.restore()
  }
  function text(str, x, y, size, col, max = 2000, weight = 900, font = 'Arial') {
    c.fillStyle = col
    c.font = weight + ' ' + size + 'px ' + font
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText(str, x, y, max)
  }
  function neon(str, x, y, size, f, w) {
    c.save()
    c.shadowColor = f
    c.shadowBlur = 18 * s
    text(str, x, y, size, f, w)
    c.shadowBlur = 6 * s
    text(str, x, y, size, '#fff4f4', w)
    c.restore()
  }
  function banner(side, x, z, y, w, h, word, f, frame = true) {
    face(side, x, z, y, w, h, (a, b) => {
      rect(0, 0, a, b, '#14122c')
      if (frame) {
        rect(3, 3, a - 6, b - 6, f)
        rect(7, 7, a - 14, b - 14, '#251b3a')
      }
      neon(word, a / 2, b * 0.545, b * 0.79, f, a * 0.88)
    })
  }
  function ornament(side, x, z, y, w, h) {
    face(side, x, z, y, w, h, (a, b) => {
      c.save()
      c.scale(a / 100, b / 100)
      rect(0, 0, 100, 100, '#182036')
      rect(3, 3, 94, 94, A)
      rect(5, 5, 90, 90, '#141632')
      c.shadowColor = A
      c.shadowBlur = 10 * s
      if ([0, 5, 12].includes(id)) {
        poly(A, [55, 9], [19, 57], [45, 57], [33, 92], [84, 37], [55, 38], [70, 9])
        poly('#fffce0', [56, 16], [27, 53], [50, 53], [40, 80], [76, 41], [50, 42], [65, 16])
      } else if ([1, 8].includes(id)) {
        for (let i = 0; i < 9; i++) {
          let v = 10 + 22 * abs(sin(i + t * 2))
          rect(10 + i * 9, 50 - v, 5, v * 2, i % 2 ? A : B)
        }
      } else if ([3, 9].includes(id)) {
        circle(49, 58, 29, A)
        rect(14, 21, 70, 35, '#141632')
        rect(18, 49, 64, 4, B)
        for (let i = 0; i < 3; i++) line(B, 3, [32 + i * 16, 42], [38 + i * 16, 33], [31 + i * 16, 22])
      } else if (id === 7) {
        for (let i = 0; i < 6; i++) circle(50 + 22 * cos((i * PI) / 3), 50 + 22 * sin((i * PI) / 3), 13, A)
        circle(50, 50, 14, B)
      } else if (id === 10) {
        ;['0110110', '1111111', '1111111', '0111110', '0011100', '0001000'].forEach((row, i) =>
          [...row].forEach((v, j) => {
            if (+v) rect(15 + j * 10, 20 + i * 10, 10.2, 10.2, A)
          }),
        )
      } else {
        circle(50, 50, 34, A)
        circle(50, 50, 27, '#191731')
        text(['', '', 'S', '', 'M', '', 'P', '', '', '', '', 'II', '', '✦', '8'][id], 50, 54, 40, B)
      }
      c.restore()
    })
  }
  // Foundation, paving stones, painted crossings and luminous curbs.
  let road = '#262840',
    soft = '#3d405d',
    steel = '#636587',
    ink = '#11162e'
  glow(400, 494, 352, A + '27')
  block(-6.27, -6.27, -0.93, 12.54, 12.54, 0.83, road, '#211e42', '#151732')
  block(-6.28, -6.28, -0.77, 12.56, 12.56, 0.047, A, A, B)
  block(-6.35, -6.35, -0.29, 12.7, 12.7, 0.29, road, '#393859', '#2d3051')
  for (let i = -6; i < 6; i += 1.38) {
    level(i, 4.95, 0.01, 0.79, 0.056, '#f9d588')
    level(4.96, i, 0.01, 0.055, 0.79, '#f9d588')
    level(i, -5.81, 0.01, 0.79, 0.048, '#999fc3')
    level(-5.79, i, 0.01, 0.05, 0.78, '#999fc3')
  }
  for (let i = 0; i < 8; i++) {
    level(3.69 + i * 0.34, 2.58, 0.01, 0.2, 0.92, '#aab5ce')
    level(2.47, 3.7 + i * 0.34, 0.92 * 0.01, 0.94, 0.22, '#aab5ce')
  }
  level(-6.33, 6.04, 0.01, 12.62, 0.045, steel)
  level(6.05, -6.33, 0.01, 0.045, 12.63, steel)
  block(-5.1, -5.1, 0, 8.74, 8.74, 0.17, '#535374', steel, '#464967')
  for (let i = 0; i < 10; i++) {
    level(-5 + i * 0.866, -5, 0.18, 0.018, 8.55, soft)
    level(-5, -5 + i * 0.866, 0.18, 8.55, 0.018, soft)
  }
  function tree(x, z, k) {
    let y = 0.18
    block(x - 0.38, z - 0.38, y, 0.76, 0.76, 0.28, soft)
    block(x - 0.066, z - 0.066, 0.4, 0.13, 0.13, 1.38, '#4e4157', '#382c48')
    for (let i = 0; i < 3; i++) {
      let r = k * (1 - 0.18 * i)
      block(
        x - r / 2,
        z - r / 2,
        1.12 + i * k * 0.48,
        r,
        r,
        r * 0.78,
        i === 2 ? '#4da997' : '#318178',
        '#215e64',
        '#153e4f',
      )
    }
  }
  function vent(x, z, y, k = 1) {
    block(x, z, y, k, k, 0.55 * k, steel, soft, '#272742')
    let [a, b] = P(x + k * 0.5, z + k * 0.5, y + 0.56 * k)
    c.save()
    c.translate(a, b)
    c.scale(1, 0.46)
    circle(0, 0, unit * k * 0.365, ink)
    for (let i = 0; i < 7; i++) {
      c.rotate(0.9)
      rect(-1.4, 1, 3, unit * k * 0.26, steel)
    }
    c.restore()
    for (let i = 0; i < 3; i++)
      edge(
        [x + 0.12 * k, z + k, y + 0.1 * k + i * k * 0.12],
        [x + 0.88 * k, z + k, y + 0.1 * k + i * k * 0.12],
        ink,
        1.6,
      )
  }
  function pole(x, z) {
    block(x - 0.12, z - 0.12, 0.18, 0.24, 0.24, 0.36, steel)
    edge([x, z, 0.29], [x, z, 2.77], ink, 4.4)
    edge([x, z, 2.74], [x + 0.32, z, 3.1], ink, 4.5)
    edge([x + 0.32, z, 3.1], [x + 0.82, z, 3.1], ink, 6)
    edge([x + 0.34, z, 3.06], [x + 0.79, z, 3.06], '#fffec1', 3)
    lamp([x + 0.57, z, 3.03], 3.5, '#ffcb72')
    glow(...P(x + 0.58, z, 0.21), 47, '#ffd66844')
  }
  tree(-4.37, -3.98, 1.36)
  tree(2.82, -4.12, 1.2)
  let x = -0.68 - W / 2,
    z = -0.79 - D / 2,
    X = x + W,
    Z = z + D,
    Y = H + 0.2
  block(x, z, 0.19, W, D, H, soft, wall, '#282340')
  block(x - 0.06, z - 0.06, 0.21, W + 0.12, D + 0.12, 0.23, steel)
  function glass(side, x, z, y, w, h, n, lit) {
    face(side, x, z, y, w, h, (a, b) => {
      rect(0, 0, a, b, '#171730')
      let k = a / n
      for (let j = 0; j < n; j++) {
        let col = lit ? ([3, 9, 11, 14].includes(id) ? '#ffba65' : B) : rnd() > 0.5 ? A : B
        if (!lit && rnd() < 0.42) col = '#445482'
        let g = c.createLinearGradient(0, 0, 0, b)
        g.addColorStop(0, col + '68')
        g.addColorStop(1, col + 'de')
        rect(j * k + 4, 5, k - 8, b - 10, g)
        if (lit) {
          for (let l = 0; l < 6; l++)
            rect(j * k + 7 + (l * (k - 11)) / 6, b - 28 - rnd() * 32, 9 + rnd() * 5, 44, '#1817319c')
          poly(
            '#fafaff20',
            [j * k + 7, b * 0.48],
            [j * k + k * 0.4, 6],
            [j * k + k * 0.66, 6],
            [j * k + 6, b * 0.74],
          )
        }
        rect(j * k + 4, 5, k - 8, 4, col)
      }
      rect(0, b * 0.27, a, 5, '#20243e')
      rect(0, b - 9, a, 9, '#181a30')
    })
  }
  let many = Math.max(0, Math.floor((H - 2.24) / 1.08))
  for (let i = 0; i < many; i++) {
    let base = 2.52 + (i * (H - 2.22)) / many,
      h = (H - 2.22) / many - 0.22
    glass(0, x + 0.21, Z, base, W - 0.42, h, Math.round(W * 1.34), false)
    glass(1, X, Z - 0.19, base, D - 0.38, h, Math.round(D * 1.41), false)
  }
  if (id === 2) for (let i = 1; i < W; i += 0.76) edge([x + i, Z, 0.56], [x + i, Z, Y], B, 1)
  glass(0, x + 0.17, Z, 0.54, W - 0.34, 1.43, 6, true)
  glass(1, X, Z - 0.16, 0.57, D - 0.32, 1.37, 4, true)
  let door = x + W * 0.42
  block(door, Z, 0.18, 1.1, 0.063, 1.72, ink, ink)
  glass(0, door + 0.07, Z + 0.066, 0.24, 0.96, 1.58, 2, true)
  level(door - 0.18, Z + 0.1, 0.195, 1.46, 0.51, ink)
  for (let i of [0, 1]) {
    let y = Y - 0.15 + i * 0.21
    block(x - 0.112, z - 0.112, y, W + 0.224, D + 0.224, 0.14, soft, i ? wall : A, i ? ink : B)
  }
  block(x + 0.05, z + 0.05, Y + 0.18, W - 0.1, D - 0.1, 0.039, '#343555')
  for (let i = 0; i < 4; i++)
    edge(
      [x + 0.25 + i * 0.32, z + 0.25, Y + 0.23],
      [x + 0.25 + i * 0.32, Z - 0.28, Y + 0.23],
      '#555775',
      0.9,
    )
  let awning = [3, 6, 7, 9, 11, 14].includes(id)
  if (awning) {
    for (let i = 0; i < 16; i++) {
      let a = x + (i * W) / 16,
        b = a + W / 16,
        f = i % 2 ? '#fff1c5' : A
      poly(f, P(a, Z, 2.31), P(b, Z, 2.31), P(b, Z + 0.66, 2.01), P(a, Z + 0.66, 2.01))
      block(a, Z + 0.58, 1.84, W / 16, 0.09, 0.18, f, f, f)
    }
  } else {
    block(x - 0.12, Z, 1.96, W + 0.26, 0.37, 0.17, soft, ink, ink)
    block(X, z, 1.96, 0.14, D, 0.17, soft, ink, ink)
    edge([x - 0.1, Z + 0.372, 2.02], [X + 0.13, Z + 0.372, 2.02], B, 3.5)
    edge([X + 0.15, Z + 0.375, 2.02], [X + 0.15, z, 2.02], A, 3.5)
  }
  // Shop signs and rooftops
  if ([2, 8, 12].includes(id)) {
    let h = Math.min(4.6, H - 0.43)
    block(x + 0.25, Z, 0.55, 0.94, 0.29, h, steel)
    face(0, x + 0.26, Z + 0.3, 0.55, 0.9, h, (a, b) => {
      rect(0, 0, a, b, ink)
      let word = id === 12 ? 'FM' : p.sign
      ;[...word].forEach((l, i) =>
        neon(l, 45, ((i + 0.53) * b) / word.length, Math.min(92, b / word.length), A, 75),
      )
    })
  } else if (id !== 0) banner(0, x + 0.16, Z + 0.07, 2.31, W - 0.32, Math.min(0.98, H - 2.11), p.sign, A)
  ornament(
    1,
    X + 0.02,
    Z - 0.42,
    Math.max(1.8, Y - 2.29),
    Math.min(2.12, D - 0.7),
    Math.min(2.12, H - 1.67),
  )
  for (let i = 0; i < 3; i++)
    edge(
      [X + 0.03, z + 0.28 + i * 0.18, 0.49],
      [X + 0.03, z + 0.28 + i * 0.18, Y - 0.23],
      i === 1 ? A : steel,
      1.8,
    )
  vent(x + 0.39, z + 0.43, Y + 0.23, 1.08)
  if (W > 5) vent(x + 1.64, z + 0.45, Y + 0.23, 0.84)
  if ([8, 12].includes(id)) {
    let h = id === 12 ? 6.05 : 3.13,
      l = -0.39,
      q = -0.85
    for (let side of [-1, 1]) edge([l + side, q, Y + 0.18], [l, q, Y + h], steel, 4)
    for (let i = 0; i < h; i += 0.62) {
      let k = 1 - i / h
      edge([l - k, q, Y + i], [l + k, q, Y + i + 0.63], A, 1.6)
      edge([l + k, q, Y + i], [l - k, q, Y + i + 0.63], steel, 2)
    }
    edge([l, q, Y], [l, q, Y + h + 0.73], ink, 4)
    lamp([l, q, Y + h + 0.72], 3 + sin(t * 4), A)
    for (let i = 0; i < 3; i++) {
      let r = (t * 0.5 + i / 3) % 1
      let [a, b] = P(l, q, Y + h + 0.72)
      c.strokeStyle = A
      c.lineWidth = 1.9
      c.globalAlpha = 1 - r
      c.beginPath()
      c.ellipse(a, b, 96 * r, 37 * r, 0, 0, PI * 2)
      c.stroke()
      c.globalAlpha = 1
    }
  } else if ([0, 1, 5, 6, 10, 11].includes(id)) {
    let bw = W * 0.96,
      sh = id === 0 ? 2.07 : 1.58,
      sz = Z - 0.58
    for (let i = 0; i < 4; i++) {
      let a = x + 0.43 + ((bw - 0.66) * i) / 3
      edge([a, sz - 0.69, Y + 0.2], [a, sz, Y + sh + 0.62], ink, 3.8)
      edge([a, sz, Y + 0.2], [a, sz, Y + sh + 0.62], steel, 3.8)
    }
    block(x + 0.11, sz - 0.2, Y + 0.63, bw, 0.21, sh, steel)
    banner(0, x + 0.11, sz + 0.015, Y + 0.63, bw, sh, p.sign, A)
    if (id === 0 || id === 11) {
      for (let i = 0; i < 21; i++)
        lamp(
          [x + 0.2 + (i * (bw - 0.18)) / 20, sz + 0.027, Y + 0.7],
          1.8,
          i % 3 === Math.floor(t * 6) % 3 ? B : A,
        )
    }
  } else if (id === 7) {
    for (let i = 0; i < 7; i++) {
      let x0 = x + 0.58 + i * 0.82
      block(x0, Z - 1, Y + 0.23, 0.53, 0.48, 0.4, '#745c61')
      for (let j = 0; j < 5; j++) {
        let a = P(x0 + rnd() * 0.44, Z - 0.65, Y + 0.65 + rnd() * 0.43)
        disk(a, 7, i % 2 ? A : B)
      }
    }
  } else if (id === 13) {
    for (let i = 0; i < 22; i++) {
      let a = (i * PI) / 11 + t * 0.23
      lamp([3.33 * cos(a), 0.9 * sin(a), Y + 2 + 0.76 * sin(a * 2 + t)], 3, i % 2 ? A : B)
    }
  } else if (id === 14 || id === 9 || id === 3) {
    let v = P(-0.42, -0.29, Y + 1.24)
    disk(v, 47, ink)
    disk(v, 43, A)
    disk(v, 37, wall)
    neon(id === 14 ? '8' : id === 9 ? '24' : 'B', v[0], v[1] + 3, 50, B, 70)
  } else {
    block(x + 0.48, z + 0.48, Y + 0.21, W - 0.96, D - 0.96, 0.63, steel, wall, soft)
    edge([-0.3, -0.63, Y + 0.6], [-0.3, -0.63, Y + 1.42], B, 2)
    lamp([-0.3, -0.63, Y + 1.42], 2.6, A)
  }
  // Freestanding street details
  tree(-4.61, 2.56, 1.18)
  if (id === 0 || id === 4 || id === 5 || id === 14) {
    let a = x + 0.052
    block(a, Z + 0.135, 0.24, 0.74, 0.58, 3.55, steel)
    face(0, a, Z + 0.722, 0.24, 0.74, 3.55, (w, h) => {
      rect(0, 0, w, h, ink)
      rect(4, 6, w - 8, h - 12, B)
      rect(8, 10, w - 16, h - 20, '#192138')
      ;[...'OPEN'].forEach((ch, i) => neon(ch, 37, 53 + i * 83, 67, B, 55))
    })
  }
  for (let j = 0; j < 2; j++) {
    let a = X - 0.94 + j * 0.42
    block(a, Z + 0.65, 0.18, 0.34, 0.26, 0.63, steel, wall, ink)
    face(0, a, Z + 0.91, 0.22, 0.34, 0.51, () => {
      rect(3, 2, 28, 20, j ? A : B)
      rect(5, 27, 23, 4, steel)
    })
  }
  glow(...P(door, Z + 0.48, 0.19), 88, B + '35')
  pole(-2.64, 3.32)
  pole(3.29, -2.3)
  for (let i = 0; i < 5; i++) {
    let a = 3.32,
      b = 1.1 + i * 0.43
    block(a, b, 0.18, 0.079, 0.079, 0.49, '#ffd569', '#181a34', ink)
    lamp([a, b, 0.63], 1.6, '#ffcb80')
  }
  function car(a, b, f) {
    block(a, b, 0.07, 2.43, 1.08, 0.37, f, f, '#555067')
    block(a + 0.33, b + 0.05, 0.44, 1.41, 0.98, 0.41, f, '#242244', '#1b223a')
    block(a + 0.32, b + 0.04, 0.83, 1.48, 1, 0.066, f, f, f)
    edge([a + 0.99, b + 1.05, 0.44], [a + 0.99, b + 1.05, 0.86], f, 3)
    for (let i of [0.49, 1.99]) {
      let [x0, y0] = P(a + i, b + 1.08, 0.18)
      c.save()
      c.translate(x0, y0)
      c.scale(co, 1)
      circle(0, 0, 8, ink)
      circle(0, 0, 4, steel)
      c.restore()
    }
    for (let i of [0.16, 0.94]) lamp([a + 2.44, b + i, 0.35], 2.3, '#ffedaa')
    lamp([a + 0.08, b + 1.1, 0.34], 2, '#ff534e')
  }
  car(-2.9 + 0.75 * sin(0.39 * t), 5.2, id % 2 ? '#ee647e' : '#ffbf46')
  if (id === 0 || id === 9 || id === 3)
    for (let i = 0; i < 9; i++) {
      let a = (i / 9 + t * 0.27) % 1
      let pos = P(x + 0.85 + sin(a * 5) * 0.31, z + 0.92, Y + 0.83 + a * 2.13)
      c.globalAlpha = 0.18 * (1 - a)
      disk(pos, 4 + 15 * a, '#dad7ff')
    }
  c.globalAlpha = 1
  c.resetTransform()
}
