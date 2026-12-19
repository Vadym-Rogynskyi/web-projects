// High jump. The centre of mass (CoM) follows a parabola set by the take-off
// vertical speed: rise = v²/(2g). The body is a chain of segments draped
// around the CoM. In a Fosbury flop the arched back lets each segment pass
// over the bar in turn while the CoM itself can pass at or even below it.
const NSEG = 9, G = 9.81;
let segs = [], bar, standards = [], lbl, jump;

function body(cx, cy, arch, tech, ph) {
  // ph: 1 = upright at take-off, 0 = horizontal over the bar. A flop arches the ends down.
  const ang = ph * Math.PI / 2, pts = [];
  for (let i = 0; i < NSEG; i++) {
    const s = (i / (NSEG - 1) - 0.5) * 1.8, bend = tech > 0.5 ? arch * 0.55 * s * s : 0.12 * Math.abs(s);
    pts.push([cx + s * Math.cos(ang) * (tech > 0.5 ? 1 : 0.8) + bend * Math.sin(ang), cy + s * Math.sin(ang) - bend * Math.cos(ang), tech > 0.5 ? 0 : s * 0.35 * (1 - ph)]);
  }
  return pts;
}
function margin(P) { return P.tech > 0.5 ? 0.06 - 0.14 * P.arch : 0.10; } // CoM height needed above the bar

export default {
  id: 'high-jump',
  intro: 'A jumper’s centre of mass (gold dot) flies in a fixed arc. In the Fosbury flop the back arches over the bar so each part of the body clears it in turn: the athlete can clear a bar their centre of mass never rises above.',
  params: [
    { key: 'bar', label: 'Bar height (m)', min: 1.6, max: 2.5, step: 0.01, value: 2.2, dp: 2 },
    { key: 'v', label: 'Take-off vertical speed (m/s)', min: 3.5, max: 5, step: 0.01, value: 4.4, dp: 2 },
    { key: 'h0', label: 'CoM height at take-off (m)', min: 1.1, max: 1.5, step: 0.01, value: 1.3, dp: 2 },
    { key: 'arch', label: 'Back arch', min: 0, max: 1, step: 0.01, value: 0.75, dp: 2 },
    { key: 'tech', label: 'Straddle (0) or Fosbury flop (1)', min: 0, max: 1, step: 1, value: 1, dp: 0 },
  ],
  scenarios: [
    { name: 'Flop clears', values: { tech: 1, arch: 0.8, bar: 2.25, v: 4.4 }, desc: 'Peak CoM 2.29 m; a well-arched flop clears 2.25 m with room to spare.' },
    { name: 'Straddle', values: { tech: 0, arch: 0.5, bar: 2.25, v: 4.4 }, desc: 'The same jump in a straddle needs the CoM higher above the bar.' },
    { name: 'Flat back', values: { tech: 1, arch: 0.1, bar: 2.25, v: 4.4 }, desc: 'Without the arch, hips or legs clip the bar.' },
  ],
  metrics: [
    { key: 'peak', label: 'CoM peak height', unit: 'm', dp: 3 },
    { key: 'over', label: 'CoM above the bar at its peak', unit: 'cm', dp: 1 },
    { key: 'clear', label: 'Lowest body clearance over the bar', unit: 'cm', dp: 1 },
    { key: 'res', label: 'Result' },
    { key: 'ft', label: 'Flight time', unit: 's', dp: 2 },
    { key: 'need', label: 'Take-off speed to raise CoM to the bar', unit: 'm/s', dp: 2 },
  ],
  chart: { key: 'clear', label: 'Clearance over the bar' },
  camera: { pos: [0, 2.2, 7], target: [0, 1.7, 0] },
  sky: ['#203a5e', '#0d1626'],
  notes: [
    ['The arc', 'Once airborne, nothing changes the CoM path: it rises h = v²/(2g) above its take-off height. 4.4 m/s gives about 0.99 m of rise.'],
    ['The flop', 'Dick Fosbury won Olympic gold in 1968 going over backwards. Arching the back drapes the body around the bar; biomechanics studies suggest the CoM can pass a few centimetres below it.'],
    ['Clearance', 'The model asks how far above the bar the CoM must pass for the body to get over: about 6 cm minus up to 14 cm for a deep flop arch, and about 10 cm for a straddle. Negative means the bar comes down.'],
  ],
  fine: 'A two-dimensional sketch of the body as a chain; real clearances depend on timing and rotation.',
  setup(ctx) {
    const T = ctx.THREE;
    for (let i = 0; i < NSEG; i++) segs.push(ctx.ball(i === 0 ? 0.14 : 0.1, i === 0 ? '#e0b48f' : '#ff8fb1'));
    this._line = ctx.line([], '#ff8fb1'); this._com = ctx.ball(0.07, '#ffd166'); this._path = ctx.line([], '#ffd166', ctx.scene, { opacity: 0.5 });
    bar = ctx.mesh(new T.CylinderGeometry(0.02, 0.02, 4, 10), '#ffffff'); bar.rotation.x = Math.PI / 2;
    for (const z of [-2, 2]) standards.push(ctx.mesh(new T.CylinderGeometry(0.03, 0.03, 2.6, 8), '#c9ced9')), standards.at(-1).position.set(0, 1.3, z);
    const mat = ctx.box(3, 0.6, 5, '#3a6bd1'); mat.position.set(1.6, 0.3, 0); lbl = ctx.label('', '#ffffff', 0.4); lbl.position.set(0, 3.2, 0);
    const g = ctx.mesh(new T.PlaneGeometry(14, 10), '#b5543c'); g.rotation.x = -Math.PI / 2;
  },
  rebuild(ctx) {
    const P = ctx.P, tp = P.v / G, tf = (P.v + Math.sqrt(P.v * P.v + 2 * G * (P.h0 - 0.9))) / G, path = [];
    for (let t = 0; t <= tf; t += 0.01) path.push([(t - tp) * 1.4, P.h0 + P.v * t - G * t * t / 2, 0]);
    const peak = P.h0 + P.v * P.v / (2 * G);
    jump = { tf, tp, path, clear: peak - P.bar - margin(P) }; ctx.setLine(this._path, path); bar.position.set(0, P.bar, 0);
  },
  update(ctx) {
    const P = ctx.P, T = jump.tf + 1.2, t = Math.min(ctx.t % T, jump.tf), x = (t - jump.tp) * 1.4, y = P.h0 + P.v * t - G * t * t / 2;
    const ph = Math.max(-0.4, Math.min(1, 1 - t / jump.tp)), B = body(x, y, P.arch, P.tech, ph);
    B.forEach((p, i) => segs[i].position.set(...p)); ctx.setLine(this._line, B); this._com.position.set(x, y, 0.15);
    const peak = P.h0 + P.v * P.v / (2 * G), res = jump.clear >= 0 ? 'Cleared' : 'Knocked off';
    bar.material.color.set(jump.clear >= 0 || t < jump.tp ? '#ffffff' : '#ff5a6e'); ctx.setLabel(lbl, res + ' · ' + P.bar.toFixed(2) + ' m');
    return { peak, over: (peak - P.bar) * 100, clear: jump.clear * 100, res, ft: jump.tf, need: Math.sqrt(2 * G * Math.max(0, P.bar - P.h0)) };
  },
};
