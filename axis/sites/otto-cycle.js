// Air-standard Otto cycle: adiabatic compression 1→2, constant-volume heat
// addition 2→3, adiabatic expansion 3→4, constant-volume rejection 4→1.
// Efficiency η = 1 − r^(1−γ). Shown as a piston and a 3D P–V loop.
let piston, rod, crank, cyl, loop, dot, glow, lbl, st;

function cycle(P) {
  const g = P.gamma, V1 = 0.5e-3, V2 = V1 / P.r, p1 = 100e3, T1 = 300, cv = 718, m = p1 * V1 / (287 * T1);
  const p2 = p1 * P.r ** g, T2 = T1 * P.r ** (g - 1), T3 = T2 + P.q * 1000 / cv, p3 = p2 * T3 / T2, p4 = p3 * (1 / P.r) ** g, T4 = T3 * (1 / P.r) ** (g - 1);
  const Qin = m * cv * (T3 - T2), Qout = m * cv * (T4 - T1), W = Qin - Qout;
  return { V1, V2, p1, p2, p3, p4, T2, T3, W, Qin, eta: W / Qin, mep: W / (V1 - V2) };
}

export default {
  id: 'otto-cycle',
  intro: 'A petrol engine cylinder running its four-stroke cycle. As the piston moves, the gold dot traces the pressure–volume loop; the area inside the loop is the work done each cycle. Squeeze the mixture harder (higher compression) and the engine gets more efficient.',
  params: [
    { key: 'r', label: 'Compression ratio', min: 4, max: 16, step: 0.1, value: 10, dp: 1 },
    { key: 'q', label: 'Heat added per kg of air (kJ)', min: 500, max: 2500, step: 10, value: 1800, dp: 0 },
    { key: 'gamma', label: 'Heat capacity ratio γ', min: 1.25, max: 1.4, step: 0.005, value: 1.4, dp: 3 },
    { key: 'rpm', label: 'Engine speed (rpm)', min: 800, max: 7000, step: 50, value: 3000, dp: 0 },
  ],
  scenarios: [
    { name: 'Modern petrol', values: { r: 10.5, q: 1800, gamma: 1.4 }, desc: 'Ideal efficiency near 61%; real engines get about 35% after losses.' },
    { name: 'Ford Model T', values: { r: 4.5, q: 1800, gamma: 1.4 }, desc: 'Low compression to avoid knock on 1908 fuel: about 45% ideal.' },
    { name: 'Real gas γ', values: { r: 10.5, q: 1800, gamma: 1.3 }, desc: 'Hot combustion gases have a lower γ, cutting ideal efficiency to about 51%.' },
  ],
  metrics: [
    { key: 'eta', label: 'Ideal thermal efficiency', unit: '%', dp: 1 },
    { key: 'W', label: 'Work per cycle (0.5 L cylinder)', unit: 'J', dp: 0 },
    { key: 'pmax', label: 'Peak pressure', unit: 'bar', dp: 0 },
    { key: 'Tmax', label: 'Peak temperature', unit: '°C', dp: 0 },
    { key: 'mep', label: 'Mean effective pressure', unit: 'bar', dp: 1 },
    { key: 'kw', label: 'Power from 4 such cylinders', unit: 'kW', dp: 0 },
  ],
  chart: { key: 'eta', label: 'Ideal efficiency' },
  camera: { pos: [4.5, 2.5, 5.5], target: [1.4, 1.2, 0] },
  sky: ['#1b2338', '#0a0f1c'],
  notes: [
    ['The loop', 'Compression (1→2) and expansion (3→4) happen too fast for heat to escape: p·V^γ stays constant. Combustion (2→3) is treated as instant heating at fixed volume.'],
    ['Efficiency', 'η = 1 − 1/r^(γ−1). It depends only on the compression ratio and the gas, not on how much fuel is burned.'],
    ['Why not r = 20?', 'In a petrol engine, compressing the fuel–air mix too hard makes it ignite on its own (knock). Diesels avoid this by injecting fuel after compression, and run ratios of 15–22.'],
  ],
  fine: 'Air-standard ideal cycle; friction, heat loss and pumping work are ignored.',
  setup(ctx) {
    const T = ctx.THREE;
    cyl = ctx.mesh(new T.CylinderGeometry(0.42, 0.42, 1.6, 32, 1, true), '#9fb4d8', { transparent: true, opacity: 0.18, side: T.DoubleSide }); cyl.position.y = 1.2;
    glow = ctx.mesh(new T.CylinderGeometry(0.4, 0.4, 1, 32), '#ff8a3d', { transparent: true, opacity: 0.4, emissive: '#ff5a1e' });
    piston = ctx.mesh(new T.CylinderGeometry(0.4, 0.4, 0.25, 32), '#c9ced9', { metalness: 0.7, roughness: 0.3 });
    rod = ctx.line([], '#c9ced9'); crank = ctx.mesh(new T.CylinderGeometry(0.35, 0.35, 0.1, 24), '#6b7280', { metalness: 0.6 }); crank.rotation.x = Math.PI / 2; crank.position.y = -0.9;
    const spark = ctx.box(0.08, 0.2, 0.08, '#e9edf5'); spark.position.y = 2.1;
    loop = ctx.line([], '#7cf0c5'); dot = ctx.ball(0.05, '#ffd166', ctx.scene, { emissive: '#ffd166' });
    ctx.line([[1, 0, 0], [3.6, 0, 0], [1, 0, 0], [1, 2.8, 0]], '#8d97ab', ctx.scene, { segments: true });
    const lv = ctx.label('Volume', '#8d97ab', 0.18); lv.position.set(3.2, -0.15, 0); const lp = ctx.label('Pressure', '#8d97ab', 0.18); lp.position.set(1, 3, 0);
    lbl = ctx.label('', '#ffffff', 0.2); lbl.position.set(0, 2.5, 0);
  },
  rebuild(ctx) { const P = ctx.P; st = cycle(P); const c = st, g = P.gamma; const toXY = (V, p) => [1 + (V - c.V2) / (c.V1 - c.V2) * 2.4, Math.log10(p / 5e4) / Math.log10(c.p3 / 5e4) * 2.6, 0];
    const pts = []; for (let i = 0; i <= 30; i++) { const V = c.V1 - (c.V1 - c.V2) * i / 30; pts.push(toXY(V, c.p1 * (c.V1 / V) ** g)); } pts.push(toXY(c.V2, c.p3)); for (let i = 0; i <= 30; i++) { const V = c.V2 + (c.V1 - c.V2) * i / 30; pts.push(toXY(V, c.p3 * (c.V2 / V) ** g)); } pts.push(toXY(c.V1, c.p1));
    ctx.setLine(loop, pts); st.toXY = toXY; },
  update(ctx) {
    const P = ctx.P, c = st, g = P.gamma, th = (ctx.t * 0.5) % 1; // one compression+power revolution, scaled for viewing
    // 0–0.5: compression (BDC→TDC), 0.5: spark, 0.5–1: power stroke
    const x = th < 0.5 ? th * 2 : (th - 0.5) * 2, posFrac = th < 0.5 ? 0.5 + 0.5 * Math.cos(Math.PI * x) : 0.5 - 0.5 * Math.cos(Math.PI * x); // 1 = BDC
    const V = c.V2 + (c.V1 - c.V2) * posFrac, p = th < 0.5 ? c.p1 * (c.V1 / V) ** g : c.p3 * (c.V2 / V) ** g;
    const py = 1.9 - posFrac * 1.2; piston.position.y = py; const ca = th * 2 * Math.PI; crank.rotation.y = ca;
    ctx.setLine(rod, [[0, py, 0], [Math.sin(ca) * 0.3, -0.9, Math.cos(ca) * 0.3]]);
    glow.scale.y = Math.max(0.01, 2.0 - py - 0.12); glow.position.y = (2.0 + py + 0.12) / 2; glow.material.opacity = th < 0.5 ? 0.12 : 0.55 * (1 - x) + 0.1;
    dot.position.set(...c.toXY(V, p)); ctx.setLabel(lbl, th < 0.5 ? 'Compression' : x < 0.08 ? 'Spark!' : 'Power stroke');
    return { eta: c.eta * 100, W: c.W, pmax: c.p3 / 1e5, Tmax: c.T3 - 273.15, mep: c.mep / 1e5, kw: c.W * 4 * P.rpm / 120 / 1000 };
  },
};
