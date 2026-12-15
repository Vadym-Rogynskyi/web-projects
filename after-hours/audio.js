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
let ac,
  master,
  playing = false,
  buffer
function start() {
  if (!ac) {
    ac = new AudioContext()
    master = ac.createGain()
    master.gain.value = 0.42
    master.connect(ac.destination)
    buffer = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate)
    let data = buffer.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = 2 * random() - 1
  }
  ac.resume()
}
function voice(hz, time, duration, level, wave = 'sine', end = hz, out = master) {
  let node = ac.createOscillator(),
    en = ac.createGain()
  node.type = wave
  node.frequency.setValueAtTime(hz, time)
  node.frequency.exponentialRampToValueAtTime(end, time + duration * 0.78)
  en.gain.setValueAtTime(0, time)
  en.gain.linearRampToValueAtTime(level, time + 0.008)
  en.gain.exponentialRampToValueAtTime(0.0001, time + duration)
  node.connect(en).connect(out)
  node.start(time)
  node.stop(time + duration + 0.005)
}
function noise(freq, kind, output, when, decay) {
  let src = ac.createBufferSource(),
    eq = ac.createBiquadFilter(),
    env = ac.createGain()
  src.buffer = buffer
  eq.type = kind
  eq.frequency.value = freq
  src.loop = !decay
  src.connect(eq).connect(env).connect(output)
  if (decay) {
    env.gain.setValueAtTime(0.32, when)
    env.gain.exponentialRampToValueAtTime(0.0001, when + decay)
  }
  src.start(when)
  if (decay) src.stop(when + decay)
  return src
}
if (id === 1) {
  let grid = read(
    'beats',
    ['1000100010001000', '0000100000001000', '1010101010101010', '1000001010010000'].map((r) =>
      [...r].map(Number),
    ),
  )
  let names = ['Kick', 'Snare', 'Hi-hat', 'Bass'],
    colors = ['#9679ff', '#f788cd', '#ffdc7c', '#63efcd']
  let c = mount(
    cv(980, 120) +
      names
        .map(
          (n, i) =>
            '<div class="lane" style="--row:' +
            colors[i] +
            '">' +
            n +
            '<div class="pattern">' +
            Array.from(
              { length: 16 },
              (_, k) =>
                '<button data-k="' +
                (16 * i + k) +
                '" aria-label="' +
                n +
                ' step ' +
                (k + 1) +
                '"></button>',
            ).join('') +
            '</div></div>',
        )
        .join(''),
    '<h2>16-step studio</h2>' +
      range('bpm', 'Tempo', 65, 175, 112, 1, ' BPM') +
      range('volume', 'Volume', 0, 100, 43, 1, '%') +
      btn('run', 'Play loop', true) +
      '<div class="row">' +
      btn('fill', 'New groove') +
      btn('clear', 'Clear') +
      '</div>',
    'Tap steps to toggle sounds. Your pattern is saved on this device.',
  )
  let step = 0,
    next,
    buttons = Array.from(document.querySelectorAll('[data-k]'))
  function update() {
    buttons.forEach((e, i) => e.setAttribute('aria-pressed', !!grid[floor(i / 16)][i % 16]))
    save('beats', grid)
  }
  function hit(i, k, t) {
    if (i === 0) voice(158, t, 0.29, 0.84, 'sine', 40)
    if (i === 1) noise(960, 'highpass', master, t, 0.21)
    if (i === 2) noise(6200, 'highpass', master, t, 0.065)
    if (i === 3) voice([110, 98, 130.81, 82.4][floor(k / 4)], t, 0.34, 0.42, 'triangle')
  }
  buttons.forEach(
    (b, n) =>
      (b.onclick = () => {
        let i = floor(n / 16),
          k = n % 16
        grid[i][k] = 1 - grid[i][k]
        update()
        if (grid[i][k] && !playing) {
          start()
          master.gain.value = val('volume') / 100
          hit(i, k, ac.currentTime)
        }
      }),
  )
  $('fill').onclick = () => {
    grid = grid.map((r, i) =>
      r.map(
        (_, j) =>
          +(i === 0
            ? j % 4 === 0 || random() < 0.1
            : i === 1
              ? j % 8 === 4
              : random() < (i === 2 ? 0.67 : 0.3)),
      ),
    )
    update()
  }
  $('clear').onclick = () => {
    grid = grid.map((r) => r.map(() => 0))
    update()
  }
  $('run').onclick = () => {
    start()
    playing = !playing
    step = 0
    next = ac.currentTime + 0.02
    $('run').textContent = playing ? 'Stop' : 'Play loop'
    master.gain.value = val('volume') / 100
    buttons.forEach((b) => b.classList.remove('now'))
  }
  $('volume').addEventListener('input', () => {
    if (master) master.gain.value = val('volume') / 100
  })
  setInterval(() => {
    if (!playing || document.hidden) return
    if (next < ac.currentTime - 0.1) next = ac.currentTime + 0.02
    while (next < ac.currentTime + 0.08) {
      let k = step % 16
      grid.forEach((r, i) => {
        if (r[k]) hit(i, k, next)
      })
      let delay = (next - ac.currentTime) * 1000
      setTimeout(
        () => {
          if (playing) buttons.forEach((b, i) => b.classList.toggle('now', i % 16 === k))
        },
        max(0, delay),
      )
      next += 15 / val('bpm')
      step++
    }
  }, 20)
  frames((dt, t) => {
    paint(c, '#0d1021', 0, 0, 980, 120)
    for (let i = 0; i < 98; i++) {
      let h = 8 + abs(41 * sin(i * 0.13 + (playing ? t * 6 : 0)) * cos(i * 0.41 + step))
      paint(c, colors[floor(i / 25)], i * 10, 60 - h, 6, h * 2, 4)
    }
  })
  update()
}
if (id === 8) {
  let c = mount(
    cv(),
    range('rain', 'Rain', 0, 100, 52) +
      range('wind', 'Wind', 0, 100, 37) +
      range('chimes', 'Chimes', 0, 100, 29) +
      select('sleep', 'Sleep timer', ['No timer', '5 minutes', '15 minutes', '30 minutes']) +
      btn('run', 'Start listening', true) +
      '<p id="status" class="fine">Audio is off</p>',
  )
  let levels,
    stopAt = 0,
    last = 0
  function mix() {
    if (!levels) return
    ;['rain', 'wind', 'chimes'].forEach((n, i) =>
      levels[i].gain.setTargetAtTime(
        playing ? val(n) * [0.0019, 0.009, 0.003][i] : 0,
        ac.currentTime,
        0.07,
      ),
    )
  }
  function clock() {
    stopAt = [0, 300, 900, 1800][val('sleep')]
    if (stopAt) stopAt += Date.now() / 1000
  }
  $('sleep').onchange = clock
  $('run').onclick = () => {
    start()
    if (!levels) {
      levels = [0, 1, 2].map(() => {
        let a = ac.createGain()
        a.gain.value = 0
        a.connect(master)
        return a
      })
      noise(740, 'highpass', levels[0], ac.currentTime)
      noise(246, 'lowpass', levels[1], ac.currentTime)
    }
    playing = !playing
    mix()
    clock()
    $('run').textContent = playing ? 'Stop audio' : 'Start listening'
    $('status').textContent = playing ? 'Playing' : 'Audio is off'
  }
  app.addEventListener('input', mix)
  setInterval(() => {
    if (!playing) return
    let now = Date.now() / 1000
    if (stopAt && now >= stopAt) {
      $('run').click()
      return
    }
    if (stopAt)
      $('status').textContent =
        'Time left ' + floor((stopAt - now) / 60) + 'm ' + num(floor(stopAt - now) % 60) + 's'
    else $('status').textContent = 'Playing continuously'
    if (now > last) {
      voice(
        [349, 392, 523, 659, 784][floor(random() * 5)],
        ac.currentTime,
        3,
        0.64,
        'sine',
        undefined,
        levels[2],
      )
      last = now + 1.1 + random() * 3
    }
    levels[1].gain.setTargetAtTime(0.007 * val('wind') * (1 + 0.27 * cos(now * 0.93)), ac.currentTime, 0.19)
  }, 450)
  frames((dt, t) => {
    if (reduced && !playing) t = 0
    night(c)
    dot(c, '#accce755', 836, 186, 102)
    dot(c, '#edf8ff', 836, 186, 76)
    for (let i = 0; i < val('rain') * 5; i++) {
      let y = ((i * 1471 + t * (345 + (i % 20) * 10)) % 842) - 50,
        x = (i * 3831 - y * val('wind') * 0.004 + 2160) % 1080
      line(c, '#d0e8ff66', 1 + (i % 3), [x, y], [x + val('wind') * 0.13, y - 32])
    }
    text(c, 'RAIN RADIO', 81, 397, 104, '#eff8ff', 'Bric', 'left')
    text(c, playing ? 'ON AIR' : 'STANDBY', 87, 493, 34, '#95deff', 'Space', 'left')
  })
}
if (id === 12) {
  let code =
      '.- -... -.-. -.. . ..-. --. .... .. .--- -.- .-.. -- -. --- .--. --.- .-. ... - ..- ...- .-- -..- -.-- --.. ----- .---- ..--- ...-- ....- ..... -.... --... ---.. ----.'.split(
        ' ',
      ),
    chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
  let c = mount(
    cv(),
    select('mode', 'Direction', ['Text to Morse', 'Morse to text']) +
      '<label>Message<textarea maxlength="75" id="msg">HELLO</textarea></label>' +
      range('speed', 'Speed', 6, 28, 14, 1, ' WPM') +
      btn('run', 'Play signal', true) +
      btn('copy', 'Copy output'),
    'Use A–Z and 0–9. Separate Morse letters with spaces and words with a slash.',
  )
  let output = document.createElement('p')
  output.style = 'color:#ffbe87;overflow-wrap:anywhere;font:18px monospace;letter-spacing:1px'
  $('msg').parentElement.after(output)
  let units = [],
    startTime,
    node,
    valid = false
  function stop() {
    if (node) {
      node.stop()
      node = null
    }
    playing = false
    $('run').textContent = 'Play signal'
  }
  function translate() {
    stop()
    let decode = val('mode'),
      s = $('msg').value.toUpperCase().trim()
    let words = decode
      ? s
          .split(/\s*\/\s*/)
          .map((w) =>
            w
              .split(/\s+/)
              .map((v) => chars[code.indexOf(v)] || '?')
              .join(''),
          )
          .join(' ')
      : s.replace(/\s+/g, ' ')
    valid = /^[A-Z0-9 ]+$/.test(words)
    $('run').disabled = $('copy').disabled = !valid
    if (!valid) {
      output.textContent = 'Check the message format.'
      return
    }
    let morse = words
      .split(' ')
      .map((w) => [...w].map((l) => code[chars.indexOf(l)]).join(' '))
      .join(' / ')
    output.textContent = decode ? words : morse
    units = []
    for (let w of morse.split(' / ')) {
      for (let letter of w.split(' ')) {
        for (let ch of letter) {
          units.push(...(ch === '.' ? [1] : [1, 1, 1]), 0)
        }
        units.push(0, 0)
      }
      units.push(0, 0, 0, 0)
    }
    units.splice(-7)
  }
  $('mode').onchange = () => {
    $('msg').value = val('mode') ? '.... . .-.. .-.. ---' : 'HELLO'
    translate()
  }
  $('msg').oninput = translate
  $('speed').addEventListener('input', stop)
  $('copy').onclick = async () => {
    try {
      await navigator.clipboard.writeText(output.textContent)
      say('Copied')
    } catch {
      prompt('Signal', output.textContent)
    }
  }
  $('run').onclick = () => {
    if (playing) return stop()
    start()
    playing = true
    $('run').textContent = 'Stop'
    node = ac.createOscillator()
    node.frequency.value = 568
    let en = ac.createGain()
    node.connect(en).connect(master)
    startTime = ac.currentTime + 0.05
    let d = 1.2 / val('speed')
    en.gain.value = 0
    units.forEach((v, i) => {
      if (v !== units[i - 1]) en.gain.setTargetAtTime(v * 0.28, startTime + i * d, 0.002)
    })
    node.start(startTime)
    node.stop(startTime + units.length * d)
  }
  translate()
  frames(() => {
    let k = playing ? floor(((ac.currentTime - startTime) * val('speed')) / 1.2) : -1
    if (k >= units.length) stop()
    night(c)
    let a = units[k] ? '#ff9052' : '#424565'
    for (let i = 0; i < 7; i++) {
      let x = 45 * i
      line(
        c,
        '#191831',
        19,
        [540 - x * 0.52, 278 + x * 1.38],
        [540 + (x + 45) * 0.52, 278 + (x + 45) * 1.38],
      )
      line(
        c,
        '#191831',
        19,
        [540 + x * 0.52, 278 + x * 1.38],
        [540 - (x + 45) * 0.52, 278 + (x + 45) * 1.38],
      )
    }
    for (let r = 4; r > 0; r--) dot(c, a + '28', 540, 222, 48 * r)
    dot(c, a, 540, 222, 55)
    text(c, playing ? 'TRANSMITTING' : 'READY', 540, 568, 33)
    units.forEach((v, i) => {
      if (v)
        paint(
          c,
          k === i ? '#fff' : i < k ? '#ff8844' : '#757490',
          64 + (i * 950) / units.length,
          685,
          950 / units.length + 1,
          23,
        )
    })
  })
}
