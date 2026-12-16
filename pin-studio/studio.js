"use strict";
const $ = (s) => document.querySelector(s),
  canvas = $("canvas"),
  ctx = canvas.getContext("2d");
const { id, pat, color, wave, slug } = instrument,
  TAU = Math.PI * 2,
  names = ["C4", "D4", "E4", "F4", "G4", "A4", "B4", "C5"],
  semis = [0, 2, 4, 5, 7, 9, 11, 12];
let score = [...pat],
  bpm = 96,
  beat = 0,
  previous = -1,
  running = !matchMedia("(prefers-reduced-motion: reduce)").matches,
  audio = null,
  audible = false,
  yaw = 0.57,
  drag = null;
try {
  const saved = JSON.parse(localStorage.getItem(slug));
  if (
    saved?.score?.length === 8 &&
    saved.score.every((n) => Number.isInteger(n) && n >= -1 && n <= 7)
  ) {
    score = saved.score;
    if (Number.isInteger(saved.bpm) && saved.bpm >= 50 && saved.bpm <= 160)
      bpm = saved.bpm;
  }
} catch {}
function save() {
  try {
    localStorage.setItem(slug, JSON.stringify({ score, bpm }));
  } catch {}
}
const cells = [];
function axis(text) {
  const a = document.createElement("span");
  a.className = "axis";
  a.textContent = text;
  $("#score").append(a);
}
axis("");
for (let s = 1; s <= 8; s++) axis(s);
for (let n = 7; n >= 0; n--) {
  axis(names[n]);
  for (let s = 0; s < 8; s++) {
    const b = document.createElement("button");
    b.className = "cell";
    b.setAttribute("aria-label", names[n] + ", step " + (s + 1));
    b.onclick = () => {
      score[s] = score[s] === n ? -1 : n;
      save();
      paintGrid();
    };
    $("#score").append(b);
    cells.push({ b, n, s });
  }
}
function paintGrid() {
  for (const { b, n, s } of cells) {
    const on = score[s] === n;
    b.classList.toggle("on", on);
    b.classList.toggle("now", s === Math.floor(beat) % 8);
    b.setAttribute("aria-pressed", String(on));
  }
}
function tempo() {
  $("#speed").value = bpm;
  $("#tempo").value = bpm + " BPM";
}
tempo();
paintGrid();
$("#speed").oninput = (e) => {
  bpm = +e.target.value;
  tempo();
  save();
};
$("#vary").onclick = () => {
  score = score.map(() => Math.floor(Math.random() * 8));
  save();
  paintGrid();
};
$("#reset").onclick = () => {
  score = [...pat];
  bpm = 96;
  beat = 0;
  previous = -1;
  tempo();
  save();
  paintGrid();
};
function playLabel() {
  $("#play").textContent = running ? "Pause" : "Play";
}
playLabel();
$("#play").onclick = () => {
  running = !running;
  previous = -1;
  playLabel();
};
$("#audio").onclick = async () => {
  try {
    audio ??= new AudioContext();
    await audio.resume();
    audible = !audible;
    $("#audio").textContent = audible ? "Mute sound" : "Enable sound";
    previous = -1;
  } catch {
    $("#audio").textContent = "Audio unavailable";
  }
};
function tone(n) {
  if (!audible || n < 0) return;
  const t = audio.currentTime;
  for (const [ratio, level] of [
    [1, 0.095],
    [id === 2 ? 2.72 : 2, 0.024],
  ]) {
    const osc = audio.createOscillator(),
      g = audio.createGain();
    osc.type = wave;
    osc.frequency.value =
      (id === 7 ? 90 : 261.6256) * 2 ** (semis[n] / 12) * ratio;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(level, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + (id === 7 ? 0.16 : 0.48));
    osc.connect(g).connect(audio.destination);
    osc.start(t);
    osc.stop(t + 0.5);
  }
}
canvas.onpointerdown = (e) => {
  drag = e.clientX;
  canvas.setPointerCapture(e.pointerId);
};
canvas.onpointermove = (e) => {
  if (drag !== null) {
    yaw += (e.clientX - drag) * 0.008;
    drag = e.clientX;
  }
};
canvas.onpointerup = canvas.onpointercancel = () => (drag = null);
canvas.onkeydown = (e) => {
  if (["ArrowLeft", "ArrowRight"].includes(e.key)) {
    e.preventDefault();
    yaw += e.key === "ArrowLeft" ? -0.12 : 0.12;
  }
};
let width,
  height,
  scale,
  faces = [];
const brass = "#c2a464",
  wood = "#986b4d",
  dark = "#25342f",
  steel = "#97afa9",
  ivory = "#d7d4b8";
function project([x, y, z]) {
  let a = x * Math.cos(yaw) + z * Math.sin(yaw),
    b = -x * Math.sin(yaw) + z * Math.cos(yaw);
  return [
    width / 2 + a * scale,
    height * 0.54 + (b * 0.48 - y * 0.88) * scale,
    b * 0.88 + y * 0.48,
  ];
}
function face(points, fill, light = 1) {
  const ps = points.map(project);
  faces.push({
    ps,
    depth: ps.reduce((a, p) => a + p[2], 0) / ps.length,
    fill,
    light,
  });
}
function box(x, y, z, w, h, d, c) {
  const p = [
    [-1, -1, -1],
    [1, -1, -1],
    [1, -1, 1],
    [-1, -1, 1],
    [-1, 1, -1],
    [1, 1, -1],
    [1, 1, 1],
    [-1, 1, 1],
  ].map(([a, b, e]) => [x + (a * w) / 2, y + (b * h) / 2, z + (e * d) / 2]);
  [
    [[0, 1, 2, 3], 0.5],
    [[0, 1, 5, 4], 0.7],
    [[1, 2, 6, 5], 0.82],
    [[2, 3, 7, 6], 0.64],
    [[3, 0, 4, 7], 0.77],
    [[4, 5, 6, 7], 1],
  ].forEach(([ids, l]) =>
    face(
      ids.map((i) => p[i]),
      c,
      l,
    ),
  );
}
function tiltBox(x, y, z, w, h, d, c, angle) {
  const start = faces.length;
  const pivot = project([x, y, z]);
  box(x, y, z, w, h, d, c);
  for (const f of faces.slice(start)) {
    for (const q of f.ps) {
      const dy = (q[1] - pivot[1]) / scale,
        dz = q[2] - pivot[2],
        height = -0.88 * dy + 0.48 * dz;
      const delta = height * Math.sin(angle);
      q[0] += delta * Math.sin(yaw) * scale;
      q[1] += delta * Math.cos(yaw) * 0.48 * scale;
      q[2] += delta * Math.cos(yaw) * 0.88;
    }
  }
}
function ring(x, y, z, r1, r2, len, c, axis = "y", rot = 0) {
  let last = [],
    first = [];
  for (let j = 0; j <= 24; j++) {
    const a = (j / 24) * TAU + rot,
      pt = (r, h) =>
        axis === "y"
          ? [x + r * Math.cos(a), y + h, z + r * Math.sin(a)]
          : [x + h, y + r * Math.cos(a), z + r * Math.sin(a)];
    const q = [pt(r1, -len / 2), pt(r2, len / 2)];
    if (j)
      face([last[0], q[0], q[1], last[1]], c, 0.62 + 0.32 * Math.cos(a - 0.8));
    first.push(q[1]);
    last = q;
  }
  face(first, c, 0.94);
}
function render() {
  width = canvas.clientWidth;
  height = canvas.clientHeight;
  const dpr = Math.min(devicePixelRatio || 1, 2);
  if (
    canvas.width !== Math.round(width * dpr) ||
    canvas.height !== Math.round(height * dpr)
  ) {
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, width, height);
  scale = Math.min(width / 7.8, height / 5.7);
  faces = [];
  const phase = (beat / 8) * TAU,
    step = Math.floor(beat) % 8,
    note = score[step],
    strike = (n) => (n === note ? Math.exp(-5 * (beat % 1)) : 0),
    xx = (i) => (i - 3.5) * 0.52;
  for (let i = -7; i <= 7; i++) {
    for (const ends of [
      [
        [-7, -1.08, i],
        [7, -1.08, i],
      ],
      [
        [i, -1.08, -7],
        [i, -1.08, 7],
      ],
    ]) {
      let [a, b] = ends.map(project);
      ctx.strokeStyle = "#758a752a";
      ctx.beginPath();
      ctx.moveTo(a[0], a[1]);
      ctx.lineTo(b[0], b[1]);
      ctx.stroke();
    }
  }
  box(0, -0.86, 0, 4.95, 0.34, 2.76, wood);
  box(0, -0.64, 0, 4.74, 0.12, 2.56, dark);
  if (id === 0 || id === 8) {
    for (let x of [-2.17, 2.17]) {
      box(x, -0.05, 0, 0.2, 1.2, 0.7, brass);
      ring(x, 0.49, 0, 0.2, 0.2, 0.25, steel, "x");
    }
    ring(0, 0.49, 0, 0.135, 0.135, 4.65, brass, "x");
    if (id === 0) {
      ring(0, 0.49, 0, 0.74, 0.74, 3.98, brass, "x", phase);
      for (let i = 0; i < 8; i++) {
        let a = phase - (i * TAU) / 8 + 1.4;
        if (score[i] >= 0)
          box(
            xx(score[i]),
            0.49 + 0.76 * Math.cos(a),
            0.76 * Math.sin(a),
            0.13,
            0.12,
            0.12,
            color,
          );
        box(xx(i), -0.14 + strike(i) * 0.055, 0.85, 0.33, 0.06, 0.78, steel);
      }
    } else
      for (let i = 0; i < 8; i++) {
        let r = 0.94 - i * 0.075;
        ring(
          xx(i),
          0.49,
          0,
          r * 0.55,
          r,
          0.46,
          i === note ? color : steel,
          "x",
          phase,
        );
      }
  }
  for (let i = 0; i < 8; i++) {
    const x = xx(i),
      s = strike(i),
      c = i === note ? color : brass,
      a = (i / 8) * TAU,
      rx = 1.74 * Math.cos(a),
      rz = 1.02 * Math.sin(a);
    switch (id) {
      case 1:
        box(x, -0.38, 0.66, 0.46, 0.17, 1.03 - s * 0.12, ivory);
        box(x, -0.23, -0.48, 0.5, 0.06, 1.65, "#c5ac79");
        for (let j = 0; j < 8; j++)
          if (score[j] === i)
            box(
              x,
              -0.192,
              -1.25 + ((j - (beat % 8) + 8) % 8) * 0.19,
              0.16,
              0.018,
              0.12,
              dark,
            );
        break;
      case 2: {
        const z = 0.22 * s;
        ring(x, 0.34, z, 0.25, 0.11, 0.48, c);
        ring(x, 0.64, z, 0.11, 0.05, 0.14, c);
        box(x, 0.91, z, 0.032, 0.51, 0.032, steel);
        ring(x, 0.07, z, 0.06, 0.06, 0.13, wood);
        break;
      }
      case 3: {
        const h = 2.36 - i * 0.19;
        ring(x, -0.48 + h / 2, -0.12, 0.2, 0.2, h, c);
        ring(x, -0.475 + h, -0.12, 0.145, 0.145, 0.013, dark);
        box(x, -0.47, 0.76, 0.33, 0.17 + s * 0.23, 0.37, c);
        break;
      }
      case 4:
        box(x, -0.33, 0, 0.43, 0.18, 1.75 - i * 0.13, wood);
        box(x, 0.31 - s * 0.43, -0.26, 0.045, 0.08, 0.83, brass);
        ring(x, 0.3 - s * 0.43, 0.18, 0.13, 0.13, 0.19, ivory);
        break;
      case 5: {
        const z = 0.94 - Math.abs(i - 3.5) * 0.16;
        box(x, -0.35, -0.38, 0.2, 0.08, 0.95, steel);
        box(x, -0.34 + s * 0.16, z / 2, 0.2, 0.07, z, c);
        break;
      }
      case 6:
        ring(rx, -0.1, rz, 0.23, 0.17, 0.96, c);
        ring(rx, 0.4, rz, 0.15, 0.12, 0.06, dark);
        break;
      case 7: {
        let z = ((i % 2) - 0.5) * 1.11;
        ring(x, -0.19, z, 0.3, 0.32, 0.65, wood);
        ring(x, 0.15, z, 0.34, 0.34, 0.07, c);
        ring(x, 0.66 - s * 0.42, z, 0.11, 0.13, 0.19, steel);
        break;
      }
      case 9:
        for (let j = 0; j < 14; j++) {
          let bend =
            s *
            0.095 *
            Math.sin((j * Math.PI) / 13) *
            Math.cos(24 * (beat % 1));
          box(x + bend, -0.23, -1.03 + j * 0.155, 0.025, 0.035, 0.17, steel);
        }
        box(x + s * 0.06, 0.05, 0.15, 0.075, 0.47, 0.09, c);
        break;
      case 10:
        tiltBox(
          rx,
          0.39,
          rz + s * 0.12,
          0.38,
          0.85 - i * 0.055,
          0.095,
          c,
          s * 0.39,
        );
        box(rx, 1.02, rz, 0.025, 0.49, 0.025, steel);
        break;
    }
  }
  if (id === 1) box(0, -0.16, -0.44, 4.35, 0.06, 0.045, brass);
  if (id === 2 || id === 9) {
    for (let x of [-2.18, 2.18]) box(x, 0.22, -0.1, 0.12, 1.68, 0.19, wood);
    box(0, id === 2 ? 1.23 : 0.34, -0.1, 4.52, 0.13, 0.21, brass);
  }
  if (id === 5) box(0, -0.24, -0.16, 4.2, 0.11, 0.17, wood);
  if (id === 6) {
    ring(0, 0.12, 0, 0.12, 0.12, 1.3, steel);
    for (let j = 0; j < 12; j++)
      box(
        Math.cos(phase) * j * 0.13,
        0.8,
        Math.sin(phase) * j * 0.086,
        0.16,
        0.08,
        0.12,
        brass,
      );
  }
  if (id === 10) {
    for (let j = 0; j < 48; j++) {
      let a = (j * TAU) / 48;
      box(1.74 * Math.cos(a), 1.3, 1.02 * Math.sin(a), 0.22, 0.09, 0.14, wood);
    }
  }
  faces.sort((a, b) => a.depth - b.depth);
  for (const { ps, fill, light } of faces) {
    ctx.beginPath();
    ps.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.fillStyle = "rgba(0,0,0," + (1 - light) + ")";
    ctx.fill();
  }
}
let last = 0;
function frame(t) {
  let dt = last ? Math.min((t - last) / 1000, 0.06) : 0;
  last = t;
  if (running) beat = (beat + (dt * bpm) / 60) % 8;
  let step = Math.floor(beat);
  if (previous !== step) {
    previous = step;
    paintGrid();
    if (running) tone(score[step]);
  }
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
