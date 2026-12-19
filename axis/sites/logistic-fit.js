// Logistic regression P(y = 1 | x) = σ(w₁x₁ + w₂x₂ + b), fitted by full-batch
// gradient descent on log-loss with L2 regularisation. The surface is the
// fitted probability; points sit at height 0 (class 0) or 1 (class 1).
const N = 300, G = 40, S = 8;
let surf, pts, plane, lbl, rand, D, w, it;
const sig = z => 1 / (1 + Math.exp(-z));

export default {
  id: 'logistic-fit',
  intro: 'Pink and blue examples sit on two levels. The sheet is logistic regression’s probability that a point is pink, learned live by gradient descent. Watch the S-curve sharpen as the model gains confidence.',
  params: [
    { key: 'sep', label: 'Class separation', min: 0, max: 3, step: 0.05, value: 1.6, dp: 2 },
    { key: 'ang', label: 'Direction of the true boundary', min: 0, max: 180, step: 1, value: 35, unit: '°', dp: 0 },
    { key: 'lr', label: 'Learning rate', min: 0.01, max: 2, step: 0.01, value: 0.5, dp: 2 },
    { key: 'l2', label: 'L2 penalty', min: 0, max: 0.5, step: 0.005, value: 0.01, dp: 3 },
  ],
  scenarios: [
    { name: 'Clear split', values: { sep: 2.2, l2: 0.01 }, desc: 'Well separated classes: the boundary becomes steep and confident.' },
    { name: 'Overlap', values: { sep: 0.5, l2: 0.01 }, desc: 'Overlapping classes: the best model stays uncertain in the middle.' },
    { name: 'Heavy penalty', values: { sep: 2.2, l2: 0.3 }, desc: 'Strong regularisation keeps weights small and the slope gentle.' },
  ],
  metrics: [
    { key: 'it', label: 'Iterations', dp: 0 },
    { key: 'loss', label: 'Log-loss', dp: 4 },
    { key: 'acc', label: 'Accuracy', unit: '%', dp: 1 },
    { key: 'auc', label: 'AUC', dp: 3 },
    { key: 'w', label: 'Weights w₁, w₂' },
    { key: 'b', label: 'Bias b', dp: 3 },
  ],
  chart: { key: 'loss', label: 'Log-loss during training' },
  camera: { pos: [9, 8, 9], target: [0, 0.6, 0] },
  notes: [
    ['Model', 'The weighted sum of the two features is squashed by the sigmoid σ(z) = 1/(1 + e^(−z)) into a probability. The 50% contour is a straight line: the decision boundary.'],
    ['Training', 'Each step moves the weights against the gradient of the average log-loss, −[y log p + (1 − y) log(1 − p)], plus the L2 penalty λ‖w‖². Training restarts every 20 seconds.'],
    ['AUC', 'The area under the ROC curve is the chance a random pink point gets a higher score than a random blue one: 0.5 is guessing, 1 is perfect ranking.'],
  ],
  setup(ctx) { surf = ctx.surface(G, G, S, S, ctx.scene, { opacity: 0.8 }); pts = ctx.points(N, 0.2); lbl = ctx.label('', '#ffffff', 0.5); lbl.position.set(0, 3.2, -4); ctx.floor(12, 12, -0.02); },
  rebuild(ctx) {
    const P = ctx.P, a = P.ang * Math.PI / 180; rand = ctx.rng(137);
    D = Array.from({ length: N }, (_, i) => { const y = i % 2, m = (y ? 1 : -1) * P.sep / 2; return [m * Math.cos(a) + rand.normal(), m * Math.sin(a) + rand.normal(), y]; });
    w = [0, 0, 0]; it = 0; this._t0 = ctx.t;
  },
  update(ctx, dt) {
    const P = ctx.P; if (ctx.t - this._t0 > 20) this.rebuild(ctx);
    let loss = 0;
    if (dt > 0) for (let s = 0; s < 2; s++) {
      const g = [0, 0, 0]; loss = 0;
      for (const [x1, x2, y] of D) { const p = sig(w[0] * x1 + w[1] * x2 + w[2]), e = p - y; g[0] += e * x1; g[1] += e * x2; g[2] += e; loss -= y * Math.log(p + 1e-12) + (1 - y) * Math.log(1 - p + 1e-12); }
      w[0] -= P.lr * (g[0] / N + 2 * P.l2 * w[0]); w[1] -= P.lr * (g[1] / N + 2 * P.l2 * w[1]); w[2] -= P.lr * g[2] / N; it++; loss /= N;
    }
    const R = 3.5;
    ctx.setSurface(surf, (u, v) => { const p = sig(w[0] * (u - 0.5) * 2 * R + w[1] * (v - 0.5) * 2 * R + w[2]); return [p * 3, p]; });
    const sc = [];
    D.forEach(([x1, x2, y], i) => { ctx.setPoint(pts, i, x1 / R * S / 2, y ? 3.15 : 0.12, x2 / R * S / 2, y ? '#ff5a8a' : '#5a8cff'); sc.push([sig(w[0] * x1 + w[1] * x2 + w[2]), y]); });
    const acc = sc.filter(([p, y]) => (p > 0.5) === !!y).length / N;
    if (!this._auc || it % 20 === 0) { const pos = sc.filter(s => s[1]).map(s => s[0]), neg = sc.filter(s => !s[1]).map(s => s[0]); let c = 0; for (const a of pos) for (const b of neg) c += a > b ? 1 : a === b ? 0.5 : 0; this._auc = c / (pos.length * neg.length); }
    ctx.setLabel(lbl, 'Accuracy ' + (acc * 100).toFixed(0) + '%');
    return { it, loss: loss || this._loss, acc: acc * 100, auc: this._auc, w: w[0].toFixed(2) + ', ' + w[1].toFixed(2), b: w[2] };
  },
};
