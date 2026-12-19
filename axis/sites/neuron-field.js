// A 2 → H → 1 neural network (tanh hidden layer, sigmoid output) trained
// with mini-batch gradient descent on cross-entropy loss, in the browser.
// The surface height is the network's predicted probability of class 1.
const N = 300, G = 36;
let surf, pts, lbl, rand, data, net, epoch, lossV;

function makeData(P) {
  const p = Math.round(P.shape);
  return Array.from({ length: N }, (_, i) => {
    const y = i % 2;
    if (p === 0) { const r = i / N * 1.0 + 0.05, t = 1.75 * i / N * 2 * Math.PI + Math.PI * y; return [r * Math.sin(t) + rand.normal() * P.noise, r * Math.cos(t) + rand.normal() * P.noise, y]; }
    if (p === 1) { const r = y ? 0.75 : 0.3, t = rand() * Math.PI * 2; return [r * Math.cos(t) + rand.normal() * P.noise, r * Math.sin(t) + rand.normal() * P.noise, y]; }
    const x = rand() * 2 - 1, z = rand() * 2 - 1; return [x, z, (x * z > 0) ? 1 : 0];
  });
}
function initNet(H) { const r = () => rand.normal() * 0.9; return { H, W1: Array.from({ length: H }, () => [r(), r()]), b1: Array.from({ length: H }, () => 0), W2: Array.from({ length: H }, r), b2: 0 }; }
function fwd(n, x, z) { const h = n.W1.map((w, j) => Math.tanh(w[0] * x + w[1] * z + n.b1[j])); const o = 1 / (1 + Math.exp(-(h.reduce((a, v, j) => a + v * n.W2[j], 0) + n.b2))); return [h, o]; }
function train(n, lr, iters) {
  let L = 0;
  for (let it = 0; it < iters; it++) {
    const gW1 = n.W1.map(() => [0, 0]), gb1 = new Array(n.H).fill(0), gW2 = new Array(n.H).fill(0); let gb2 = 0;
    for (let b = 0; b < 32; b++) {
      const [x, z, y] = data[Math.floor(rand() * N)], [h, o] = fwd(n, x, z), d = o - y;
      L += -(y * Math.log(o + 1e-9) + (1 - y) * Math.log(1 - o + 1e-9));
      gb2 += d; for (let j = 0; j < n.H; j++) { gW2[j] += d * h[j]; const dh = d * n.W2[j] * (1 - h[j] * h[j]); gW1[j][0] += dh * x; gW1[j][1] += dh * z; gb1[j] += dh; }
    }
    const k = lr / 32; n.b2 -= k * gb2;
    for (let j = 0; j < n.H; j++) { n.W2[j] -= k * gW2[j]; n.W1[j][0] -= k * gW1[j][0]; n.W1[j][1] -= k * gW1[j][1]; n.b1[j] -= k * gb1[j]; }
  }
  return L / (iters * 32);
}

export default {
  id: 'neuron-field',
  intro: 'A small neural network learns to separate two classes. The surface is its predicted probability: high where it thinks pink, low where it thinks blue. Training runs live and restarts every 25 seconds.',
  params: [
    { key: 'shape', label: 'Data (0 spiral, 1 rings, 2 quadrants)', min: 0, max: 2, step: 1, value: 0, dp: 0 },
    { key: 'H', label: 'Hidden neurons', min: 2, max: 24, step: 1, value: 12, dp: 0 },
    { key: 'lr', label: 'Learning rate', min: 0.01, max: 1.5, step: 0.01, value: 0.4, dp: 2 },
    { key: 'noise', label: 'Data noise', min: 0, max: 0.2, step: 0.005, value: 0.04, dp: 3 },
  ],
  scenarios: [
    { name: 'Spiral', values: { shape: 0, H: 16, lr: 0.5 }, desc: 'Two interleaved spirals need a curved boundary and enough neurons.' },
    { name: 'Rings', values: { shape: 1, H: 6, lr: 0.4 }, desc: 'A ring inside a ring: a handful of neurons can draw a closed boundary.' },
    { name: 'Too small', values: { shape: 0, H: 2, lr: 0.4 }, desc: 'Two hidden neurons cannot bend enough to fit the spiral.' },
  ],
  metrics: [
    { key: 'ep', label: 'Training steps', dp: 0 },
    { key: 'loss', label: 'Cross-entropy loss', dp: 4 },
    { key: 'acc', label: 'Accuracy', unit: '%', dp: 1 },
    { key: 'params', label: 'Network parameters', dp: 0 },
    { key: 'conf', label: 'Average confidence', unit: '%', dp: 1 },
    { key: 'H', label: 'Hidden neurons', dp: 0 },
  ],
  chart: { key: 'loss', label: 'Training loss' },
  camera: { pos: [9, 9, 10], target: [0, 1.5, 0] },
  notes: [
    ['The network', 'Two inputs feed H tanh neurons; their weighted sum goes through a sigmoid to give a probability. Parameters = 4H + 1.'],
    ['Training', 'Each frame runs several mini-batches of 32 points. Gradients of the cross-entropy loss are computed by backpropagation and weights step against them.'],
    ['Capacity', 'Each hidden neuron adds one bend to the boundary. Too few neurons underfit; a learning rate that is too high makes the loss jump around.'],
  ],
  setup(ctx) {
    surf = ctx.surface(G, G, 8, 8, ctx.scene, { opacity: 0.85 }); pts = ctx.points(N, 0.22);
    lbl = ctx.label('', '#e9edf5', 0.5); lbl.position.set(0, 5.6, -4);
    ctx.floor(12, 12, -0.02);
  },
  rebuild(ctx) { rand = ctx.rng(29); data = makeData(ctx.P); net = initNet(Math.round(ctx.P.H)); epoch = 0; this._t0 = ctx.t; },
  update(ctx, dt) {
    const P = ctx.P;
    if (ctx.t - this._t0 > 25) this.rebuild(ctx);
    if (dt > 0) { lossV = train(net, P.lr, 6); epoch += 6; }
    ctx.setSurface(surf, (u, v) => { const o = fwd(net, u * 2.4 - 1.2, v * 2.4 - 1.2)[1]; return [o * 3, o]; });
    let ok = 0, conf = 0;
    data.forEach((d, i) => { const o = fwd(net, d[0], d[1])[1]; ok += (o > 0.5) === !!d[2] ? 1 : 0; conf += Math.max(o, 1 - o); ctx.setPoint(pts, i, d[0] / 2.4 * 8, d[2] ? 3.2 : 0.15, d[1] / 2.4 * 8, d[2] ? '#ff5a8a' : '#5a8cff'); });
    ctx.setLabel(lbl, 'Step ' + epoch + ' · accuracy ' + (ok / N * 100).toFixed(0) + '%');
    return { ep: epoch, loss: lossV, acc: ok / N * 100, params: 4 * net.H + 1, conf: conf / N * 100, H: net.H };
  },
};
