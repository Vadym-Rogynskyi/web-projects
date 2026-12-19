// Electric field of point charges in a plane. Field lines are traced from
// each positive charge (and from negatives when there are none) with RK2
// steps along E/|E|. The terrain underneath is the electric potential.
const MAXC = 3, LINES = 16, S = 9;
let surf, balls = [], lines = [], lbls = [];

function charges(P, t) {
  const a = t * P.orbit, d = P.sep / 2;
  return [[-d * Math.cos(a), -d * Math.sin(a), P.q1], [d * Math.cos(a), d * Math.sin(a), P.q2], [0.6 * Math.sin(t * P.orbit * 0.7) * d, 2.2 + Math.cos(t * P.orbit * 0.5), P.q3]];
}
function E(cs, x, y) { let ex = 0, ey = 0; for (const [cx, cy, q] of cs) { if (!q) continue; const dx = x - cx, dy = y - cy, r2 = dx * dx + dy * dy + 0.01, r3 = r2 * Math.sqrt(r2); ex += q * dx / r3; ey += q * dy / r3; } return [ex, ey]; }
function V(cs, x, y) { let v = 0; for (const [cx, cy, q] of cs) if (q) v += q / Math.sqrt((x - cx) ** 2 + (y - cy) ** 2 + 0.04); return v; }

export default {
  id: 'field-lines',
  intro: 'Three electric charges circle slowly. Lines show the direction of the electric field, leaving positive charges and ending on negative ones. The glowing terrain is the potential: hills over positive charge, wells over negative.',
  params: [
    { key: 'q1', label: 'Charge 1', min: -3, max: 3, step: 0.1, value: 2, dp: 1 },
    { key: 'q2', label: 'Charge 2', min: -3, max: 3, step: 0.1, value: -2, dp: 1 },
    { key: 'q3', label: 'Charge 3', min: -3, max: 3, step: 0.1, value: 0, dp: 1 },
    { key: 'sep', label: 'Separation', min: 1, max: 6, step: 0.05, value: 3.5, dp: 2 },
    { key: 'orbit', label: 'Orbit speed', min: 0, max: 0.6, step: 0.01, value: 0.15, dp: 2 },
  ],
  scenarios: [
    { name: 'Dipole', values: { q1: 2, q2: -2, q3: 0 }, desc: 'Equal and opposite charges: every line leaving one ends on the other.' },
    { name: 'Like charges', values: { q1: 2, q2: 2, q3: 0 }, desc: 'Two positive charges: lines repel and a neutral point appears between them.' },
    { name: 'Three bodies', values: { q1: 2.5, q2: -1.5, q3: -1 }, desc: 'Net positive charge: some lines escape to infinity.' },
  ],
  metrics: [
    { key: 'net', label: 'Net charge', dp: 1 },
    { key: 'f12', label: 'Force between 1 and 2', dp: 3 },
    { key: 'kind', label: 'Force type' },
    { key: 'e0', label: '|E| at the centre', dp: 3 },
    { key: 'v0', label: 'Potential at the centre', dp: 3 },
    { key: 'esc', label: 'Lines escaping', dp: 0 },
  ],
  chart: { key: 'e0', label: 'Field strength at the centre' },
  camera: { pos: [0, 12, 11], target: [0, 0, 0] },
  notes: [
    ['Coulomb’s law', 'Each charge creates a field E = kq r̂ / r². Fields from several charges add as vectors (superposition). Units here have k = 1.'],
    ['Field lines', 'Starting next to each positive charge, the line is stepped along the field direction with a midpoint (RK2) method until it reaches a negative charge or leaves the view.'],
    ['Potential', 'V = Σ kq/r. The field points downhill on this terrain, at right angles to its contour lines.'],
  ],
  setup(ctx) {
    surf = ctx.surface(70, 70, S * 2, S * 2, ctx.scene, { opacity: 0.55 }); surf.position.y = -1.2;
    for (let i = 0; i < MAXC; i++) { balls.push(ctx.ball(0.28, '#ffffff')); lbls.push(ctx.label('', '#ffffff', 0.45)); }
    for (let i = 0; i < MAXC * LINES; i++) lines.push(ctx.line([], '#ffd166', ctx.scene, { opacity: 0.85 }));
  },
  rebuild() {},
  update(ctx) {
    const P = ctx.P, cs = charges(P, ctx.t);
    ctx.setSurface(surf, (u, v) => { const x = (u - 0.5) * S * 2 / 1.6, y = (v - 0.5) * S * 2 / 1.6, val = V(cs, x, y); return [Math.max(-3, Math.min(3, val)) * 0.45, 0.5 + Math.max(-1, Math.min(1, val / 3)) * 0.5]; });
    cs.forEach(([x, y, q], i) => { balls[i].visible = !!q; balls[i].position.set(x * 1.6, 0, y * 1.6); balls[i].material.color.set(q > 0 ? '#ff5a6e' : '#5a8cff'); ctx.setLabel(lbls[i], (q > 0 ? '+' : '') + q.toFixed(1)); lbls[i].position.set(x * 1.6, 0.7, y * 1.6); lbls[i].visible = !!q; });
    const pos = cs.filter(c => c[2] > 0), src = pos.length ? pos : cs.filter(c => c[2] < 0), dir = pos.length ? 1 : -1;
    let li = 0, esc = 0;
    for (const [cx, cy, q] of src) {
      const nl = Math.max(4, Math.round(LINES * Math.abs(q) / 3));
      for (let k = 0; k < nl && li < lines.length; k++) {
        const a = k / nl * Math.PI * 2 + 0.1; let x = cx + 0.12 * Math.cos(a), y = cy + 0.12 * Math.sin(a); const pts = [[x * 1.6, 0, y * 1.6]];
        let out = true;
        for (let s = 0; s < 260; s++) {
          const e1 = E(cs, x, y), n1 = Math.hypot(...e1) || 1, mx = x + dir * 0.04 * e1[0] / n1, my = y + dir * 0.04 * e1[1] / n1, e2 = E(cs, mx, my), n2 = Math.hypot(...e2) || 1;
          x += dir * 0.08 * e2[0] / n2; y += dir * 0.08 * e2[1] / n2; pts.push([x * 1.6, 0, y * 1.6]);
          if (cs.some(([px, py, pq]) => pq * dir < 0 && Math.hypot(x - px, y - py) < 0.12)) { out = false; break; }
          if (Math.abs(x) > S / 1.6 || Math.abs(y) > S / 1.6) break;
        }
        if (out) esc++;
        ctx.setLine(lines[li], pts); lines[li].material.color.set(out ? '#ffd166' : '#7cf0c5'); li++;
      }
    }
    for (; li < lines.length; li++) ctx.setLine(lines[li], []);
    const d = Math.hypot(cs[0][0] - cs[1][0], cs[0][1] - cs[1][1]), f = cs[0][2] * cs[1][2] / (d * d);
    const e0 = E(cs, 0, 0);
    return { net: P.q1 + P.q2 + P.q3, f12: Math.abs(f), kind: f > 0 ? 'Repel' : f < 0 ? 'Attract' : 'None', e0: Math.hypot(...e0), v0: V(cs, 0, 0), esc };
  },
};
