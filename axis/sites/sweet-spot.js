// A tennis racquet modelled as a free–free beam, held at the handle. Two
// "sweet spots": the node of the first bending mode (least vibration,
// ~ 0.224 L from the tip region for a uniform beam, shifted by the head mass)
// and the centre of percussion (no jolt to the hand): x_cop = I/(m·d) from the
// grip pivot. The ball's impact point moves along the string bed and the
// shock and vibration at the hand are shown.
const L = 0.686; // 27 in
let frame, head, strings, ballM, arm, handle, hits = [], lbl, sw;

function racquet(Pg) {
  const P = { ...Pg, m: Pg.m / 1000 };
  // mass split: handle/throat uniform rod + head mass at its centre
  const mh = P.m * P.headShare, mr = P.m - mh, xh = L - 0.16; // head centre from butt
  const cm = (mr * L / 2 + mh * xh) / P.m;
  const Icm = mr * L * L / 12 + mr * (L / 2 - cm) ** 2 + mh * (xh - cm) ** 2 + mh * 0.008;
  const pivot = 0.1; // hand pivot 10 cm from butt
  const d = cm - pivot, Ip = Icm + P.m * d * d;
  const cop = pivot + Ip / (P.m * d); // from butt
  const node = L - 0.224 * L * (1 - 0.35 * (P.headShare - 0.5)); // vibration node from butt, shifted by head weighting
  const sw = Ip + P.m * 0; // proxy: swingweight about 10 cm
  return { cm, cop, node, Ip, d };
}

export default {
  id: 'sweet-spot',
  intro: 'Every racquet has spots where a hit feels clean. Hit at the centre of percussion (gold ring) and the handle does not jolt the hand; hit at the vibration node (blue ring) and the frame barely rings. Watch the ball land at different points across the strings.',
  params: [
    { key: 'm', label: 'Racquet mass strung (g)', min: 260, max: 360, step: 1, value: 315, dp: 0 },
    { key: 'headShare', label: 'Share of mass in the head', min: 0.3, max: 0.65, step: 0.01, value: 0.48, dp: 2 },
    { key: 'hit', label: 'Impact point from tip (cm)', min: 4, max: 26, step: 0.5, value: 12, dp: 1 },
    { key: 'spread', label: 'Autopilot impact scatter (cm)', min: 0, max: 8, step: 0.5, value: 4, dp: 1 },
  ],
  scenarios: [
    { name: 'Player racquet', values: { m: 320, headShare: 0.46, hit: 12 }, desc: 'Head-light and heavier: the comfortable zone sits in the middle of the strings.' },
    { name: 'Light head-heavy', values: { m: 270, headShare: 0.6, hit: 12 }, desc: 'A light, head-heavy frame moves the centre of percussion toward the tip.' },
    { name: 'Off-centre hits', values: { m: 315, headShare: 0.48, hit: 6, spread: 6 }, desc: 'Hits near the tip jar the hand and the frame vibrates.' },
  ],
  metrics: [
    { key: 'cop', label: 'Centre of percussion from tip', unit: 'cm', dp: 1 },
    { key: 'node', label: 'Vibration node from tip', unit: 'cm', dp: 1 },
    { key: 'jolt', label: 'Jolt at the hand (last hit)', unit: '%', dp: 0 },
    { key: 'vib', label: 'Frame vibration (last hit)', unit: '%', dp: 0 },
    { key: 'bal', label: 'Balance point from butt', unit: 'cm', dp: 1 },
    { key: 'sw', label: 'Inertia about the hand', unit: 'kg·cm²', dp: 0 },
  ],
  chart: { key: 'jolt', label: 'Jolt at the hand' },
  camera: { pos: [0.25, 0.35, 0.75], target: [0.4, 0, 0] },
  sky: ['#1c2c48', '#0b1220'],
  notes: [
    ['Centre of percussion', 'A ball striking a pivoted body pushes the centre of mass forward and spins it about the centre of mass. At one point these motions cancel at the pivot: no reaction force at the hand.'],
    ['Vibration node', 'A racquet ringing in its first bending mode has two still points. Hitting one excites almost no vibration, so the shot feels solid.'],
    ['Feel', 'The ring shows the force at the hand and the vibration amplitude for each hit, relative to the worst point on the strings.'],
  ],
  fine: 'A rigid-rod-plus-head model; real frames and strings change the numbers by a few centimetres.',
  setup(ctx) {
    const T = ctx.THREE; frame = ctx.group();
    handle = ctx.mesh(new T.CylinderGeometry(0.014, 0.014, 0.3, 8), '#2a3142', {}, frame); handle.rotation.z = Math.PI / 2; handle.position.x = 0.15;
    const throat = ctx.mesh(new T.CylinderGeometry(0.008, 0.008, 0.14, 8), '#3a6bd1', {}, frame); throat.rotation.z = Math.PI / 2; throat.position.x = 0.36;
    head = ctx.mesh(new T.TorusGeometry(1, 0.012, 8, 48), '#3a6bd1', {}, frame); head.scale.set(0.165, 0.13, 1); head.position.x = L - 0.165; head.rotation.x = Math.PI / 2; head.material.side = T.DoubleSide;
    const sp = []; for (let i = -5; i <= 5; i++) { const y = i * 0.022, x = 0.165 * Math.sqrt(Math.max(0, 1 - (y / 0.13) ** 2)); sp.push([L - 0.165 - x, 0, y], [L - 0.165 + x, 0, y]); } for (let i = -7; i <= 7; i++) { const x = i * 0.022, y = 0.13 * Math.sqrt(Math.max(0, 1 - (x / 0.165) ** 2)); sp.push([L - 0.165 + x, 0, -y], [L - 0.165 + x, 0, y]); }
    strings = ctx.line(sp, '#e9edf5', frame, { segments: true, opacity: 0.5 });
    this._cop = ctx.mesh(new T.TorusGeometry(0.022, 0.003, 6, 32), '#ffd166', { emissive: '#ffd166' }, frame); this._cop.rotation.x = Math.PI / 2;
    this._node = ctx.mesh(new T.TorusGeometry(0.03, 0.003, 6, 32), '#5ab0ff', { emissive: '#5ab0ff' }, frame); this._node.rotation.x = Math.PI / 2;
    ballM = ctx.ball(0.033, '#d7f24a'); this._hand = ctx.ball(0.03, '#e0b48f'); this._hand.position.set(0.1, 0, 0);
    this._arrow = ctx.line([], '#ff5a6e'); lbl = ctx.label('', '#ffffff', 0.05); sw = { k: -1, hit: 0, jolt: 0, vib: 0 };
  },
  rebuild(ctx) { const r = racquet(ctx.P); this._r = r; this._cop.position.set(r.cop, 0.004, 0); this._node.position.set(r.node, 0.006, 0); },
  update(ctx) {
    const P = { ...ctx.P, m: ctx.P.m / 1000 }, r = this._r, cyc = 1.6, k = Math.floor(ctx.t / cyc), ph = (ctx.t % cyc) / cyc;
    if (k !== sw.k) { sw.k = k; const rnd = ctx.rng(k + 7); sw.hit = Math.max(1, Math.min(30, P.hit + P.spread * rnd.normal())); sw.side = 0.03 * rnd.normal(); }
    const x = L - sw.hit / 100, J = Math.abs(1 - (x - 0.1) * r.d * P.m / r.Ip) , jMax = Math.max(Math.abs(1 - (L - 0.1) * r.d * P.m / r.Ip), Math.abs(1 - (L - 0.3 - 0.1) * r.d * P.m / r.Ip));
    sw.jolt = Math.min(100, J / jMax * 100); sw.vib = Math.min(100, Math.abs(x - r.node) / 0.18 * 100);
    const bz = ph < 0.4 ? 0.6 * (1 - ph / 0.4) : -(ph - 0.4) * 1.2; ballM.position.set(x, bz < 0 ? -bz * 0.6 : bz * 0.6 + 0.02, sw.side);
    const shake = ph > 0.4 && ph < 0.8 ? Math.sin(ph * 120) * 0.006 * sw.vib / 100 * (0.8 - ph) * 2.5 : 0; frame.position.y = shake;
    ctx.setLine(this._arrow, ph > 0.4 ? [[0.1, 0, 0], [0.1, 0.0015 * sw.jolt, 0]] : []);
    ctx.setLabel(lbl, ph > 0.4 ? `jolt ${Math.round(sw.jolt)}% · ring ${Math.round(sw.vib)}%` : ''); lbl.position.set(x, 0.12, 0);
    return { cop: (L - r.cop) * 100, node: (L - r.node) * 100, jolt: sw.jolt, vib: sw.vib, bal: r.cm * 100, sw: r.Ip * 1e4 };
  },
};
