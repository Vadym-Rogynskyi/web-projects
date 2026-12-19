// Hydropower: P = η ρ g Q H. The reservoir (area A) gains inflow and loses
// turbine flow and spill; its level sets the head. Energy stored above the
// turbines ≈ ρ g A ∫ h dh. Defaults sized like a mid-size dam.
const G = 9.81, RHO = 1000;
let water, dam, turb = [], river, lbl, st, spill;

export default {
  id: 'hydro-dam',
  intro: 'A dam turns falling water into electricity. The power depends on how much water flows through the turbines and how far it falls. The autopilot opens the turbines during the day when demand is high, and the reservoir rises and falls with it.',
  params: [
    { key: 'H', label: 'Water head when full (m)', min: 20, max: 200, step: 1, value: 100, dp: 0 },
    { key: 'Q', label: 'Turbine flow at full power (m³/s)', min: 50, max: 1500, step: 10, value: 400, dp: 0 },
    { key: 'inflow', label: 'River inflow (m³/s)', min: 50, max: 1500, step: 10, value: 300, dp: 0 },
    { key: 'A', label: 'Reservoir area (km²)', min: 5, max: 200, step: 1, value: 40, dp: 0 },
    { key: 'eta', label: 'Turbine-generator efficiency', min: 0.7, max: 0.95, step: 0.01, value: 0.9, dp: 2 },
  ],
  scenarios: [
    { name: 'Mid-size dam', values: { H: 100, Q: 400, inflow: 300, A: 40 }, desc: 'About 350 MW at full flow, enough for roughly 250,000 homes.' },
    { name: 'Hoover-like', values: { H: 160, Q: 1300, inflow: 600, A: 150 }, desc: 'Close to the Hoover Dam’s 2 GW rating.' },
    { name: 'Dry season', values: { H: 100, Q: 400, inflow: 120, A: 40 }, desc: 'Less inflow: the reservoir draws down and the head shrinks.' },
  ],
  metrics: [
    { key: 'Pnow', label: 'Power now', unit: 'MW', dp: 0 },
    { key: 'Pmax', label: 'Power at full flow and head', unit: 'MW', dp: 0 },
    { key: 'head', label: 'Head now', unit: 'm', dp: 1 },
    { key: 'day', label: 'Energy per day (simulated)', unit: 'GWh', dp: 2 },
    { key: 'homes', label: 'Homes powered (avg 1.2 kW)', dp: 0 },
    { key: 'store', label: 'Energy stored in top 10 m', unit: 'GWh', dp: 1 },
  ],
  chart: { key: 'Pnow', label: 'Power output' },
  camera: { pos: [-30, 140, 100], target: [0, 20, 0] },
  sky: ['#6fa3d6', '#d5e6f3'],
  fog: false,
  notes: [
    ['Power', 'P = η·ρ·g·Q·H. Every cubic metre per second falling 100 m carries about 1 MW of power.'],
    ['Storage', 'A reservoir is a battery: lifting a 40 km² lake by 1 m stores about 100 MWh at 100 m of head.'],
    ['Peaking', 'Hydro can ramp from idle to full power in minutes, so it is used to follow demand through the day.'],
  ],
  setup(ctx) {
    const T = ctx.THREE; const g = ctx.mesh(new T.PlaneGeometry(300, 200), '#6b8f4e'); g.rotation.x = -Math.PI / 2;
    for (const s of [-1, 1]) { const hill = ctx.mesh(new T.BoxGeometry(130, 66, 30), '#7a7466'); hill.position.set(-67, 33, s * 47); }
    water = ctx.mesh(new T.BoxGeometry(120, 1, 60), '#2f6bc2', { transparent: true, opacity: 0.85, roughness: 0.15 });
    dam = ctx.mesh(new T.BoxGeometry(10, 1, 64), '#c9ced9'); river = ctx.mesh(new T.PlaneGeometry(120, 14), '#2f7fd0'); river.rotation.x = -Math.PI / 2; river.position.set(70, 0.1, 0);
    for (let i = 0; i < 4; i++) { const t = ctx.mesh(new T.CylinderGeometry(2, 2, 2, 16), '#ffd166', { emissive: '#ffb000' }); t.position.set(12, 2, -12 + i * 8); turb.push(t); }
    spill = ctx.points(200, 0.6); lbl = ctx.label('', '#1b2433', 4); for (let i = 0; i < 10; i++) { const t = ctx.tree(); t.scale.setScalar(4); t.position.set(40 + i * 9, 0, (i % 2 ? 18 : -18)); }
  },
  rebuild(ctx) { const P = ctx.P; st = { h: P.H * 0.92, E: 0, t: 0, Eday: 0 }; },
  update(ctx, dt) {
    const P = ctx.P, sim = dt * 3600 * 2; // 2 h per second
    st.t += sim; const hour = (st.t / 3600) % 24, dem = 0.35 + 0.65 * Math.max(0, Math.sin((hour - 6) / 16 * Math.PI)); // daytime peak
    const Qt = P.Q * dem, A = P.A * 1e6; let Qs = 0;
    st.h += (P.inflow - Qt) / A * sim; if (st.h > P.H) { Qs = (st.h - P.H) * A / sim; st.h = P.H; } st.h = Math.max(P.H * 0.5, st.h);
    const Pw = P.eta * RHO * G * Qt * st.h / 1e6; st.E += Pw * sim / 3600; if (st.t >= 86400) { st.Eday = st.E / 1000; st.E = 0; st.t = 0; }
    const s = 60 / P.H; dam.scale.y = P.H * s + 4; dam.position.set(0, (P.H * s + 4) / 2, 0); water.scale.y = st.h * s; water.position.set(-60, st.h * s / 2, 0);
    turb.forEach((t, i) => { t.rotation.y += dem * 0.3; t.material.emissiveIntensity = dem; });
    for (let i = 0; i < 200; i++) { const ph = (ctx.t + i / 200) % 1; ctx.setPoint(spill, i, 5 + ph * 15, Qs > 0 ? P.H * s * (1 - ph * ph) : -10, -25 + (i % 50), '#e8f4ff'); }
    ctx.setLabel(lbl, `${Math.round(Pw)} MW · ${String(Math.floor(hour)).padStart(2, '0')}:00`); lbl.position.set(0, P.H * s + 14, 0);
    return { Pnow: Pw, Pmax: P.eta * RHO * G * P.Q * P.H / 1e6, head: st.h, day: st.Eday || st.E / 1000, homes: Pw * 1e3 / 1.2, store: RHO * G * A * 10 * (P.H - 5) / 3.6e12 };
  },
};
