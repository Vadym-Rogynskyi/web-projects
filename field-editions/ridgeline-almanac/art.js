// Parametric wire models projected onto a two-dimensional canvas.
export function drawModel(canvas, family, edition, rotation, first, second, color) {
  const width = canvas.clientWidth || 600
  const height = canvas.clientHeight || 380
  const ratio = Math.min(window.devicePixelRatio || 1, 1.6)
  if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) {
    canvas.width = Math.round(width * ratio)
    canvas.height = Math.round(height * ratio)
  }
  const ctx = canvas.getContext('2d')
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
  ctx.clearRect(0, 0, width, height)
  const {sin, cos, PI, pow, abs} = Math
  const scale = Math.min(width / 4.5, height / 3)
  const phase = edition * 0.43
  const twist = .24 + first * .76
  const lobes = 3 + edition % 6
  const planes = 27
  const samples = 96
  function vertex(t, v) {
    const angle = 2 * PI * t
    let y = (v - .5) * 1.85
    let radius = 1
    let x, z
    switch (family) {
      case 'contour':
        radius = (1.6 - 1.16 * v) * (1 + .13 * sin(lobes * angle + twist * v + phase) + .08 * cos(3 * angle))
        y += .11 * sin(3 * angle + v * 3) * (1 - v)
        break
      case 'iris':
        radius = 1.05 + .17 * cos(8 * PI * v) + .22 * cos(PI * v)
        y *= .97
        break
      case 'wave':
        x = 3 * (t - .5)
        y = .64 * sin((lobes * t * 2 + v * twist) * PI + phase) * sin(PI * t) + .18 * cos(t * 15 - v * 5)
        z = (v - .5) * 1.8
        return [x, y, z]
      case 'grain':
        radius = .5 + .8 * pow(sin(PI * v), .68)
        x = 1.25 * radius * cos(angle)
        z = .72 * radius * sin(angle)
        y += .09 * sin(3 * angle + v * 4)
        return [x, y, z]
      case 'glyph':
        radius = (.45 + .79 * abs(sin(PI * (.22 + v * .72)))) / Math.max(abs(cos(angle)), abs(sin(angle)))
        return [radius * cos(angle + twist * v), y, .77 * radius * sin(angle + twist * v)]
      case 'vessel':
        radius = .6 + .51 * sin(PI * v) + .19 * sin(PI * 2 * v + phase)
        radius += .08 * cos(lobes * angle + v * twist)
        break
      case 'ripple':
        radius = .12 + v * 1.65
        y = .47 * cos(v * 3 * PI + first * PI) + .13 * cos(angle * lobes + phase) * v
        break
      case 'sail':
        x = (t - .5) * (2.9 - 2.4 * v) + v * .52
        y = (v - .5) * 2.1
        z = .9 * sin(PI * t) * (1 - v * .75) + .32 * v * (2 * t - 1)
        return [x, y, z]
      case 'stack':
        radius = (.78 + .15 * cos(lobes * v + phase)) / Math.max(abs(cos(angle)), abs(sin(angle)))
        return [1.35 * radius * cos(angle + .31 * twist * v), y * .84, .77 * radius * sin(angle + .31 * twist * v)]
      case 'marquee':
        radius = (1.52 - .94 * v) * (1 + .12 * sin(lobes * angle + phase))
        y = -.78 + v * v * 1.83 - .17 * cos(angle * lobes) * (1 - v)
        break
    }
    return [radius * cos(angle), y, radius * sin(angle)]
  }
  function project(t, v) {
    const [x, y, z] = vertex(t, v)
    const depth = x * sin(rotation) + z * cos(rotation)
    return [width * .5 + scale * (x * cos(rotation) - z * sin(rotation)), height * .51 + scale * (depth * .32 - y * (.82 + second * .16)), depth]
  }
  ctx.lineJoin = 'round'
  function stroke(points, opacity, weight) {
    ctx.beginPath()
    points.forEach(([x, y], index) => index ? ctx.lineTo(x, y) : ctx.moveTo(x, y))
    ctx.globalAlpha = opacity
    ctx.strokeStyle = color
    ctx.lineWidth = weight
    ctx.stroke()
  }
  for (let row = 0; row <= planes; row++) {
    const v = row / planes
    const pts = Array.from({length:samples + 1}, (_, i) => project(i / samples, v))
    stroke(pts, .37 + .5 * v, row % 5 === 0 ? 1.8 : 1)
  }
  for (let i = 0; i < 32; i++) {
    const pts = Array.from({length:planes + 1}, (_, j) => project(i / 32, j / planes))
    stroke(pts, .2 + .1 * (i % 3), .75)
  }
  ctx.globalAlpha = 1
}

