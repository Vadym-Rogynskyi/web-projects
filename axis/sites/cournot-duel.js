// Cournot duopoly with linear demand P = a − (q1 + q2) and constant unit
// costs. Best response of firm i: qi = (a − ci − qj)/2. Alternating best
// responses converge to the Nash equilibrium qi* = (a − 2ci + cj)/3.
const S = 10;
let surf, br1, br2, ball, path, star, lbls = [], st;
const prof1 = (P, q1, q2) => (Math.max(0, P.a - q1 - q2) - P.c1) * q1;

export default {
  id: 'cournot-duel',
  intro: 'Two rival firms choose how much to produce. The terrain is firm A’s profit for every pair of outputs. Each beat one firm picks its best reply to the other; the ball zig-zags along the reply lines to the Nash equilibrium.',
  params: [
    { key: 'a', label: 'Demand intercept a', min: 40, max: 160, step: 1, value: 100, unit: '$', dp: 0 },
    { key: 'c1', label: 'Firm A unit cost', min: 0, max: 60, step: 1, value: 10, unit: '$', dp: 0 },
    { key: 'c2', label: 'Firm B unit cost', min: 0, max: 60, step: 1, value: 10, unit: '$', dp: 0 },
  ],
  scenarios: [
    { name: 'Equal rivals', values: { c1: 10, c2: 10, a: 100 }, desc: 'Identical costs: each produces a third of the competitive gap.' },
    { name: 'Cost edge', values: { c1: 5, c2: 35, a: 100 }, desc: 'Firm A’s lower cost lets it take most of the market.' },
    { name: 'Big market', values: { c1: 10, c2: 15, a: 150 }, desc: 'Higher demand: both expand, the equilibrium moves out.' },
  ],
  metrics: [
    { key: 'q1', label: 'Firm A output', dp: 1 },
    { key: 'q2', label: 'Firm B output', dp: 1 },
    { key: 'price', label: 'Market price', unit: '$', dp: 2 },
    { key: 'p1', label: 'Firm A profit', unit: '$', dp: 0 },
    { key: 'p2', label: 'Firm B profit', unit: '$', dp: 0 },
    { key: 'gap', label: 'Distance to Nash', dp: 2 },
  ],
  chart: { key: 'gap', label: 'Distance from the Nash equilibrium' },
  camera: { pos: [11, 11, 11], target: [0, 1, 0] },
  notes: [
    ['Best replies', 'Given the rival’s output qⱼ, firm i maximises (a − qᵢ − qⱼ − cᵢ)·qᵢ, which gives qᵢ = (a − cᵢ − qⱼ)/2. These are the two lines on the floor.'],
    ['Nash equilibrium', 'Where the reply lines cross, neither firm wants to change: qᵢ* = (a − 2cᵢ + cⱼ)/3. Alternating replies converge because each line is less steep than 45°.'],
    ['Compared with', 'Total Cournot output is between a monopoly (less output, higher price) and perfect competition (price equals cost).'],
  ],
  setup(ctx) {
    surf = ctx.surface(40, 40, S, S, ctx.scene, { opacity: 0.85 });
    br1 = ctx.line([], '#7cf0c5'); br2 = ctx.line([], '#ff8fb1'); path = ctx.line([], '#ffffff');
    ball = ctx.ball(0.22, '#ffffff'); star = ctx.mesh(new ctx.THREE.OctahedronGeometry(0.3), '#ffd166');
    lbls = [ctx.label('A’s output →', '#7cf0c5', 0.45), ctx.label('B’s output →', '#ff8fb1', 0.45), ctx.label('Nash', '#ffd166', 0.5)];
  },
  rebuild(ctx) {
    const P = ctx.P, qmax = P.a * 0.75; this._q = qmax;
    const pm = prof1(P, (P.a - P.c1) / 2, 0);
    ctx.setSurface(surf, (u, v) => { const p = prof1(P, u * qmax, v * qmax); return [Math.max(-0.5, p / pm * 4), 0.15 + Math.max(0, p / pm) * 0.8]; });
    const X = q => q / qmax * S - S / 2;
    const L1 = [], L2 = []; for (let i = 0; i <= 20; i++) { const q2 = i / 20 * qmax, q1 = Math.max(0, (P.a - P.c1 - q2) / 2); L1.push([X(q1), 0.05, X(q2)]); const q1b = i / 20 * qmax, q2b = Math.max(0, (P.a - P.c2 - q1b) / 2); L2.push([X(q1b), 0.05, X(q2b)]); }
    ctx.setLine(br1, L1); ctx.setLine(br2, L2);
    const n1 = (P.a - 2 * P.c1 + P.c2) / 3, n2 = (P.a - 2 * P.c2 + P.c1) / 3; this._n = [n1, n2]; this._pm = pm; this._X = X;
    star.position.set(X(n1), prof1(P, n1, n2) / pm * 4 + 0.4, X(n2)); lbls[2].position.copy(star.position).add(new ctx.THREE.Vector3(0, 0.7, 0));
    lbls[0].position.set(0, -0.3, -S / 2 - 0.8); lbls[1].position.set(-S / 2 - 1.2, -0.3, 0);
    st = { q1: qmax * 0.95, q2: qmax * 0.05, turn: 0, t: 0, trail: [] };
  },
  update(ctx, dt) {
    const P = ctx.P, X = this._X; st.t += dt;
    if (st.t > 1) { st.t = 0; if (st.turn % 2 === 0) st.q1 = Math.max(0, (P.a - P.c1 - st.q2) / 2); else st.q2 = Math.max(0, (P.a - P.c2 - st.q1) / 2); st.turn++;
      if (st.turn > 14) { st.q1 = this._q * Math.random(); st.q2 = this._q * Math.random(); st.turn = 0; st.trail = []; } }
    const y = prof1(P, st.q1, st.q2) / this._pm * 4 + 0.25; ball.position.lerp(new ctx.THREE.Vector3(X(st.q1), y, X(st.q2)), Math.min(1, dt * 5));
    st.trail.push(ball.position.toArray()); if (st.trail.length > 300) st.trail.shift(); ctx.setLine(path, st.trail);
    const price = Math.max(0, P.a - st.q1 - st.q2);
    return { q1: st.q1, q2: st.q2, price, p1: (price - P.c1) * st.q1, p2: (price - P.c2) * st.q2, gap: Math.hypot(st.q1 - this._n[0], st.q2 - this._n[1]) };
  },
};
